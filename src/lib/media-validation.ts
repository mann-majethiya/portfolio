/**
 * Shared client + server upload rules and validation helpers.
 * No Node-only imports (safe for client components).
 */

export const MB = 1024 * 1024;

export const MAX_IMAGE_BYTES = 15 * MB;
export const MAX_PDF_BYTES = 20 * MB;
export const MAX_VIDEO_BYTES = 100 * MB;

export const ALLOWED_IMAGE_MIMES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
  'image/svg+xml',
] as const;

export const ALLOWED_PDF_MIMES = ['application/pdf'] as const;
export const ALLOWED_VIDEO_MIMES = ['video/mp4', 'video/webm'] as const;

export const ALLOWED_UPLOAD_MIMES = [
  ...ALLOWED_IMAGE_MIMES,
  ...ALLOWED_PDF_MIMES,
  ...ALLOWED_VIDEO_MIMES,
] as const;

export type AllowedUploadMime = (typeof ALLOWED_UPLOAD_MIMES)[number];

export const EXTENSION_TO_MIME: Record<string, AllowedUploadMime> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  avif: 'image/avif',
  gif: 'image/gif',
  svg: 'image/svg+xml',
  pdf: 'application/pdf',
  mp4: 'video/mp4',
  webm: 'video/webm',
};

export const MIME_TO_EXTENSIONS: Record<AllowedUploadMime, readonly string[]> = {
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'image/webp': ['webp'],
  'image/avif': ['avif'],
  'image/gif': ['gif'],
  'image/svg+xml': ['svg'],
  'application/pdf': ['pdf'],
  'video/mp4': ['mp4'],
  'video/webm': ['webm'],
};

export type MediaFilterType = 'all' | 'image' | 'svg' | 'video' | 'pdf';

export function isAllowedMime(mime: string): mime is AllowedUploadMime {
  return (ALLOWED_UPLOAD_MIMES as readonly string[]).includes(mime);
}

export function isImageMime(mime: string): boolean {
  return mime.startsWith('image/');
}

export type MediaKind = 'image' | 'video' | 'pdf' | 'other';

export function getMediaKind(mime: string): MediaKind {
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('video/')) return 'video';
  if (mime === 'application/pdf') return 'pdf';
  return 'other';
}

export function getAcceptForMediaKind(kind: MediaKind): string {
  if (kind === 'image') return ALLOWED_IMAGE_MIMES.join(',');
  if (kind === 'video') return ALLOWED_VIDEO_MIMES.join(',');
  if (kind === 'pdf') return ALLOWED_PDF_MIMES.join(',');
  return ALLOWED_UPLOAD_MIMES.join(',');
}

export function getMaxSizeForMime(mime: string): number {
  if (mime.startsWith('video/')) return MAX_VIDEO_BYTES;
  if (mime === 'application/pdf') return MAX_PDF_BYTES;
  return MAX_IMAGE_BYTES;
}

export function getFileExtension(filename: string): string {
  const dot = filename.lastIndexOf('.');
  if (dot === -1 || dot === filename.length - 1) return '';
  return filename.slice(dot + 1).toLowerCase();
}

export function sanitizeFilename(rawName: string): string {
  const baseName = rawName.split(/[/\\]/).pop() ?? 'file';
  const dot = baseName.lastIndexOf('.');
  const rawStem = dot > 0 ? baseName.slice(0, dot) : baseName;
  const rawExt = dot > 0 ? baseName.slice(dot + 1).toLowerCase() : '';

  const stem =
    rawStem
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || 'file';

  const safeExt = rawExt.replace(/[^a-z0-9]/g, '');
  return safeExt ? `${stem}.${safeExt}` : stem;
}

export function buildUploadPathname(rawFilename: string): string {
  return `uploads/${sanitizeFilename(rawFilename)}`;
}

export function isAllowedUploadPathname(pathname: string): boolean {
  if (!pathname.startsWith('uploads/')) return false;
  if (pathname.includes('..') || pathname.includes('\\') || pathname.includes('//')) return false;
  const ext = getFileExtension(pathname);
  return Boolean(ext && EXTENSION_TO_MIME[ext]);
}

export function isVercelBlobUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    return parsed.hostname.endsWith('.public.blob.vercel-storage.com');
  } catch {
    return false;
  }
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < MB) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / MB).toFixed(2)} MB`;
}

export function getMediaAcceptAttribute(imagesOnly = false): string {
  if (imagesOnly) {
    return ALLOWED_IMAGE_MIMES.join(',');
  }
  return ALLOWED_UPLOAD_MIMES.join(',');
}
