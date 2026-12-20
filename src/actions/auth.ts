'use server';

import { eq } from 'drizzle-orm';
import { AuthError } from 'next-auth';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { adminUsers } from '@/db/schema';
import { GENERIC_LOGIN_ERROR, signIn, signOut } from '@/lib/auth';
import { requireAdmin } from '@/lib/auth-guard';
import { hashPassword, MIN_PASSWORD_LENGTH, verifyPassword } from '@/lib/password';

export interface LoginActionState {
  error: string | null;
}

export interface ChangePasswordState {
  ok: boolean;
  error: string | null;
  message: string | null;
  fieldErrors?: Record<string, string[] | undefined>;
}

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
  next: z.string().optional(),
});

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.'),
    newPassword: z
      .string()
      .min(MIN_PASSWORD_LENGTH, `New password must be at least ${MIN_PASSWORD_LENGTH} characters.`),
    confirmPassword: z.string().min(1, 'Please confirm your new password.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'New passwords do not match.',
    path: ['confirmPassword'],
  });

function getSafeAdminNext(raw?: string): string {
  if (!raw) return '/admin';
  if (
    (raw.startsWith('/admin') || raw.startsWith('/preview')) &&
    !raw.startsWith('//') &&
    !raw.startsWith('/admin/login')
  ) {
    return raw;
  }
  return '/admin';
}

export async function loginAction(
  _prevState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
    next: formData.get('next') ?? undefined,
  });

  if (!parsed.success) {
    return { error: GENERIC_LOGIN_ERROR };
  }

  const destination = getSafeAdminNext(parsed.data.next);

  try {
    await signIn('credentials', {
      email: parsed.data.email,
      password: parsed.data.password,
      redirect: false,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: GENERIC_LOGIN_ERROR };
    }
    return { error: GENERIC_LOGIN_ERROR };
  }

  redirect(destination);
}

export async function logoutAction(): Promise<void> {
  await signOut({ redirectTo: '/admin/login' });
}

export async function changePasswordAction(
  _prevState: ChangePasswordState,
  formData: FormData,
): Promise<ChangePasswordState> {
  let admin: { id: string; email: string };
  try {
    admin = await requireAdmin();
  } catch {
    return {
      ok: false,
      error: 'Authentication required. Please sign in again.',
      message: null,
    };
  }

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get('currentPassword'),
    newPassword: formData.get('newPassword'),
    confirmPassword: formData.get('confirmPassword'),
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string[] | undefined> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join('.') || '_form';
      if (!fieldErrors[key]) fieldErrors[key] = [];
      fieldErrors[key].push(issue.message);
    }
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Please check the form fields.',
      message: null,
      fieldErrors,
    };
  }

  const db = getDb();
  const [user] = await db
    .select({ id: adminUsers.id, passwordHash: adminUsers.passwordHash })
    .from(adminUsers)
    .where(eq(adminUsers.id, admin.id))
    .limit(1);

  if (!user) {
    return { ok: false, error: 'Account not found.', message: null };
  }

  const currentValid = await verifyPassword(user.passwordHash, parsed.data.currentPassword);
  if (!currentValid) {
    return {
      ok: false,
      error: 'Current password is incorrect.',
      message: null,
      fieldErrors: { currentPassword: ['Current password is incorrect.'] },
    };
  }

  const newHash = await hashPassword(parsed.data.newPassword);
  await db
    .update(adminUsers)
    .set({
      passwordHash: newHash,
      failedAttempts: 0,
      lockedUntil: null,
    })
    .where(eq(adminUsers.id, user.id));

  return {
    ok: true,
    error: null,
    message: 'Password updated successfully.',
  };
}
