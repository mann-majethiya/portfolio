import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth-guard';
import {
  ALLOWED_UPLOAD_MIMES,
  getFileExtension,
  getMaxSizeForMime,
  isAllowedMime,
  isAllowedUploadPathname,
  MIME_TO_EXTENSIONS,
} from '@/lib/media-validation';

const clientPayloadSchema = z.object({
  contentType: z.string(),
  size: z.number().int().positive(),
});

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    const reqHost = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
    return Boolean(reqHost && originHost === reqHost);
  } catch {
    return false;
  }
}

/**
 * Vercel Blob client-upload token endpoint.
 * - Requires authenticated admin session (401 otherwise).
 * - Does NOT rely on `onUploadCompleted` webhook (unreachable on localhost);
 *   instead the client calls `createMediaFromBlob` / `replaceMedia` after upload.
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  }

  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  // Explicitly reject webhook completion callbacks; registration happens via Server Action.
  if (body?.type !== 'blob.generate-client-token') {
    return NextResponse.json({ error: 'Unsupported upload event.' }, { status: 400 });
  }

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        if (!isAllowedUploadPathname(pathname)) {
          throw new Error('Upload path must start with uploads/ and use an allowed extension.');
        }

        let declaredMime: string | null = null;
        let declaredSize: number | null = null;
        if (clientPayload) {
          const parsed = clientPayloadSchema.safeParse(JSON.parse(clientPayload));
          if (!parsed.success) {
            throw new Error('Invalid upload metadata.');
          }
          declaredMime = parsed.data.contentType;
          declaredSize = parsed.data.size;
        }

        if (!declaredMime || !isAllowedMime(declaredMime)) {
          throw new Error('File type is not allowed.');
        }

        const ext = getFileExtension(pathname);
        if (!MIME_TO_EXTENSIONS[declaredMime].includes(ext)) {
          throw new Error('File extension does not match declared MIME type.');
        }

        const maxBytes = getMaxSizeForMime(declaredMime);
        if (declaredSize !== null && declaredSize > maxBytes) {
          throw new Error(
            `File exceeds the maximum allowed size (${Math.round(maxBytes / (1024 * 1024))} MB).`,
          );
        }

        return {
          allowedContentTypes: [declaredMime],
          maximumSizeInBytes: maxBytes,
          addRandomSuffix: true,
          validUntil: Date.now() + 10 * 60 * 1000, // 10 minutes
        };
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to authorize upload.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export { ALLOWED_UPLOAD_MIMES };
