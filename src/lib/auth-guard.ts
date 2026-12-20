import { redirect } from 'next/navigation';
import type { z } from 'zod';
import { auth } from '@/lib/auth';
import { invalidateTagsNow } from '@/lib/cache';

export interface AdminIdentity {
  id: string;
  email: string;
}

export class AdminAuthError extends Error {
  readonly status = 401;

  constructor(message = 'Unauthorized') {
    super(message);
    this.name = 'AdminAuthError';
  }
}

export type AdminActionResult<TOutput> =
  | { ok: true; data: TOutput }
  | {
      ok: false;
      error: string;
      fieldErrors?: Record<string, string[] | undefined>;
      status?: number;
    };

/**
 * Strict server-side guard for Server Actions and Route Handlers.
 * Throws `AdminAuthError` (401) when unauthenticated.
 */
export async function requireAdmin(): Promise<AdminIdentity> {
  const session = await auth();
  const id = session?.user?.id;
  const email = session?.user?.email;

  if (!id || !email) {
    throw new AdminAuthError('Authentication required.');
  }

  return { id, email };
}

/**
 * Guard for `/admin/(panel)` Server Components and layouts.
 * Redirects unauthenticated visitors to `/admin/login`.
 */
export async function requireAdminSession(): Promise<AdminIdentity> {
  const session = await auth();
  const id = session?.user?.id;
  const email = session?.user?.email;

  if (!id || !email) {
    redirect('/admin/login');
  }

  return { id, email };
}

/**
 * Standard wrapper for Phase 6+ admin mutations:
 * requireAdmin -> zod parse -> execute -> invalidate cache tags -> typed result.
 */
export function adminAction<TSchema extends z.ZodType, TOutput>(
  schema: TSchema,
  handler: (input: z.output<TSchema>, admin: AdminIdentity) => Promise<TOutput>,
  options?: {
    revalidateTags?: string[] | ((output: TOutput, input: z.output<TSchema>) => string[]);
  },
): (rawInput: unknown) => Promise<AdminActionResult<TOutput>> {
  return async (rawInput: unknown): Promise<AdminActionResult<TOutput>> => {
    let admin: AdminIdentity;
    try {
      admin = await requireAdmin();
    } catch {
      return { ok: false, error: 'Unauthorized', status: 401 };
    }

    const parsed = schema.safeParse(rawInput);
    if (!parsed.success) {
      const fieldErrors: Record<string, string[] | undefined> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join('.') || '_form';
        if (!fieldErrors[key]) fieldErrors[key] = [];
        fieldErrors[key].push(issue.message);
      }
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'Invalid input.',
        fieldErrors,
        status: 400,
      };
    }

    try {
      const data = await handler(parsed.data, admin);
      const tags =
        typeof options?.revalidateTags === 'function'
          ? options.revalidateTags(data, parsed.data)
          : (options?.revalidateTags ?? []);

      if (tags.length > 0) {
        invalidateTagsNow(...tags);
      }

      return { ok: true, data };
    } catch (error) {
      if (error instanceof AdminAuthError) {
        return { ok: false, error: error.message, status: 401 };
      }
      if (
        error instanceof Error &&
        'fieldErrors' in error &&
        typeof error.fieldErrors === 'object' &&
        error.fieldErrors !== null
      ) {
        return {
          ok: false,
          error: error.message,
          fieldErrors: error.fieldErrors as Record<string, string[] | undefined>,
          status: 400,
        };
      }
      const message = error instanceof Error ? error.message : 'Something went wrong.';
      return { ok: false, error: message, status: 500 };
    }
  };
}
