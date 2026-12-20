'use client';

import { upload } from '@vercel/blob/client';
import { createMediaFromBlob, replaceMedia, type MediaItem } from '@/actions/media';
import { buildUploadPathname, getMaxSizeForMime, isAllowedMime, MB } from '@/lib/media-validation';

export interface UploadFileResult {
  ok: true;
  media: MediaItem;
}

export interface UploadFileError {
  ok: false;
  error: string;
}

function resolveMime(file: File): string {
  if (file.type) return file.type;
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  switch (ext) {
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'png':
      return 'image/png';
    case 'webp':
      return 'image/webp';
    case 'avif':
      return 'image/avif';
    case 'gif':
      return 'image/gif';
    case 'svg':
      return 'image/svg+xml';
    case 'pdf':
      return 'application/pdf';
    case 'mp4':
      return 'video/mp4';
    case 'webm':
      return 'video/webm';
    default:
      return '';
  }
}

/**
 * Upload a file directly from the browser to Vercel Blob via `/api/upload`,
 * then register (or replace) it via Server Action so magic-byte/SVG checks run locally too.
 */
export async function uploadMediaFile(
  file: File,
  options?: {
    replaceId?: string;
    onProgress?: (percentage: number) => void;
  },
): Promise<UploadFileResult | UploadFileError> {
  const mime = resolveMime(file);
  if (!mime || !isAllowedMime(mime)) {
    return { ok: false, error: `Unsupported file type: ${file.name}` };
  }

  const maxBytes = getMaxSizeForMime(mime);
  if (file.size > maxBytes) {
    return {
      ok: false,
      error: `${file.name} exceeds max size (${Math.round(maxBytes / MB)} MB).`,
    };
  }

  try {
    const pathname = buildUploadPathname(file.name);
    const blob = await upload(pathname, file, {
      access: 'public',
      handleUploadUrl: '/api/upload',
      contentType: mime,
      multipart: file.size > 10 * MB,
      clientPayload: JSON.stringify({ contentType: mime, size: file.size }),
      onUploadProgress: (progress) => {
        options?.onProgress?.(Math.round(progress.percentage));
      },
    });

    const result = options?.replaceId
      ? await replaceMedia({
          id: options.replaceId,
          url: blob.url,
          pathname: blob.pathname,
          filename: file.name,
        })
      : await createMediaFromBlob({
          url: blob.url,
          pathname: blob.pathname,
          filename: file.name,
        });

    if (!result.ok) {
      return { ok: false, error: result.error };
    }

    return { ok: true, media: result.data };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Upload failed.',
    };
  }
}
