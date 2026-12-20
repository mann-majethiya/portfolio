import sharp from 'sharp';
import {
  getFileExtension,
  MIME_TO_EXTENSIONS,
  type AllowedUploadMime,
} from '@/lib/media-validation';

/**
 * Detect the real MIME type from file bytes (never trust declared extension or MIME alone).
 * Returns `null` if the bytes do not match any allowed format.
 */
export function detectMimeFromMagicBytes(buf: Uint8Array): AllowedUploadMime | null {
  if (buf.length < 4) return null;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }

  // GIF: GIF87a / GIF89a
  if (
    buf.length >= 6 &&
    buf[0] === 0x47 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x38 &&
    (buf[4] === 0x37 || buf[4] === 0x39) &&
    buf[5] === 0x61
  ) {
    return 'image/gif';
  }

  // WebP: RIFF....WEBP
  if (
    buf.length >= 12 &&
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return 'image/webp';
  }

  // PDF: %PDF-
  if (
    buf.length >= 5 &&
    buf[0] === 0x25 &&
    buf[1] === 0x50 &&
    buf[2] === 0x44 &&
    buf[3] === 0x46 &&
    buf[4] === 0x2d
  ) {
    return 'application/pdf';
  }

  // WebM (EBML header): 1A 45 DF A3
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) {
    return 'video/webm';
  }

  // ISO BMFF (AVIF or MP4): ....ftyp<brand>
  if (
    buf.length >= 12 &&
    buf[4] === 0x66 &&
    buf[5] === 0x74 &&
    buf[6] === 0x79 &&
    buf[7] === 0x70
  ) {
    const brand = String.fromCharCode(buf[8]!, buf[9]!, buf[10]!, buf[11]!);
    if (brand === 'avif' || brand === 'avis' || brand === 'mif1' || brand === 'msf1') {
      return 'image/avif';
    }
    return 'video/mp4';
  }

  // SVG: text starting (after BOM/whitespace/XML declaration/comments) with `<svg`
  const headText = Buffer.from(buf.subarray(0, Math.min(buf.length, 4096)))
    .toString('utf8')
    .replace(/^\uFEFF/, '')
    .replace(/^(?:\s|<!--[\s\S]*?-->|<\?xml[\s\S]*?\?>|<!DOCTYPE[\s\S]*?>)*/i, '');

  if (/^<svg[\s>]/i.test(headText)) {
    return 'image/svg+xml';
  }

  return null;
}

/**
 * Reject SVGs containing active or dangerous constructs.
 */
export function validateSvgSafety(
  svgText: string,
): { safe: true } | { safe: false; reason: string } {
  const normalized = svgText.replace(/&#x([0-9a-f]+);?/gi, (_, hex) => {
    const code = Number.parseInt(hex, 16);
    return Number.isFinite(code) ? String.fromCharCode(code) : '';
  });
  const decNormalized = normalized.replace(/&#([0-9]+);?/g, (_, dec) => {
    const code = Number.parseInt(dec, 10);
    return Number.isFinite(code) ? String.fromCharCode(code) : '';
  });

  if (/<\s*script\b/i.test(decNormalized)) {
    return { safe: false, reason: 'SVG contains a <script> tag and was rejected.' };
  }
  if (/<\s*foreignObject\b/i.test(decNormalized)) {
    return { safe: false, reason: 'SVG contains a <foreignObject> tag and was rejected.' };
  }
  if (/<\s*(iframe|embed|object)\b/i.test(decNormalized)) {
    return { safe: false, reason: 'SVG contains an embedded active element and was rejected.' };
  }
  if (/\s+on[a-z]+\s*=/i.test(decNormalized)) {
    return {
      safe: false,
      reason: 'SVG contains an inline event-handler attribute and was rejected.',
    };
  }
  if (/javascript\s*:/i.test(decNormalized) || /vbscript\s*:/i.test(decNormalized)) {
    return { safe: false, reason: 'SVG contains a javascript: URL and was rejected.' };
  }
  if (/data\s*:\s*text\/html/i.test(decNormalized)) {
    return { safe: false, reason: 'SVG contains a data:text/html URL and was rejected.' };
  }

  return { safe: true };
}

export function doesExtensionMatchMime(pathname: string, detectedMime: AllowedUploadMime): boolean {
  const ext = getFileExtension(pathname);
  return MIME_TO_EXTENSIONS[detectedMime].includes(ext);
}

function parseSvgDimensions(svgText: string): { width: number | null; height: number | null } {
  const widthMatch = svgText.match(/\bwidth=["']([0-9.]+)(?:px)?["']/i);
  const heightMatch = svgText.match(/\bheight=["']([0-9.]+)(?:px)?["']/i);
  if (widthMatch?.[1] && heightMatch?.[1]) {
    const w = Math.round(Number(widthMatch[1]));
    const h = Math.round(Number(heightMatch[1]));
    if (w > 0 && h > 0) return { width: w, height: h };
  }

  const viewBoxMatch = svgText.match(
    /\bviewBox=["'][\d.\-]+\s+[\d.\-]+\s+([\d.]+)\s+([\d.]+)["']/i,
  );
  if (viewBoxMatch?.[1] && viewBoxMatch?.[2]) {
    const w = Math.round(Number(viewBoxMatch[1]));
    const h = Math.round(Number(viewBoxMatch[2]));
    if (w > 0 && h > 0) return { width: w, height: h };
  }

  return { width: null, height: null };
}

/**
 * Extract dimensions and blur placeholder using `sharp` for raster images.
 */
export async function extractMediaMetadata(
  buffer: Buffer,
  mime: AllowedUploadMime,
): Promise<{ width: number | null; height: number | null; blurDataUrl: string | null }> {
  if (mime === 'image/svg+xml') {
    const dims = parseSvgDimensions(buffer.toString('utf8'));
    return { ...dims, blurDataUrl: null };
  }

  if (!mime.startsWith('image/')) {
    return { width: null, height: null, blurDataUrl: null };
  }

  const image = sharp(buffer, { animated: false });
  const meta = await image.metadata();
  const width = meta.width ?? null;
  const height = meta.height ?? null;

  const blurBuf = await sharp(buffer, { animated: false })
    .resize(16, 16, { fit: 'inside' })
    .webp({ quality: 40 })
    .toBuffer();

  const blurDataUrl = `data:image/webp;base64,${blurBuf.toString('base64')}`;
  return { width, height, blurDataUrl };
}
