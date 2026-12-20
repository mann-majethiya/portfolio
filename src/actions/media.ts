'use server';

import { del } from '@vercel/blob';
import { and, count, desc, eq, ilike, inArray, or } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { media } from '@/db/schema';
import { adminAction } from '@/lib/auth-guard';
import { CACHE_TAGS, invalidateTagsNow } from '@/lib/cache';
import {
  detectMimeFromMagicBytes,
  doesExtensionMatchMime,
  extractMediaMetadata,
  validateSvgSafety,
} from '@/lib/media-meta';
import {
  collectUniqueCacheTags,
  getAllUsedMediaIds,
  getMediaUsage,
  type MediaUsageItem,
} from '@/lib/media-usage';
import {
  ALLOWED_IMAGE_MIMES,
  ALLOWED_PDF_MIMES,
  ALLOWED_VIDEO_MIMES,
  getMaxSizeForMime,
  getMediaKind,
  isAllowedUploadPathname,
  isVercelBlobUrl,
  MAX_VIDEO_BYTES,
  sanitizeFilename,
} from '@/lib/media-validation';

export type MediaItem = typeof media.$inferSelect;

const MEDIA_PAGE_SIZE = 24;

const registerBlobSchema = z.object({
  url: z.string().url(),
  pathname: z.string().min(1),
  filename: z.string().min(1).max(200),
});

const updateMediaSchema = z.object({
  id: z.string().uuid(),
  filename: z.string().trim().min(1, 'Filename is required.').max(200),
  alt: z.string().trim().max(500),
});

const replaceMediaSchema = z.object({
  id: z.string().uuid(),
  url: z.string().url(),
  pathname: z.string().min(1),
  filename: z.string().min(1).max(200),
});

const deleteMediaSchema = z.object({
  id: z.string().uuid(),
});

const listMediaSchema = z.object({
  search: z.string().trim().max(120).optional().default(''),
  type: z.enum(['all', 'image', 'svg', 'video', 'pdf']).optional().default('all'),
  page: z.number().int().min(1).optional().default(1),
  imagesOnly: z.boolean().optional().default(false),
  pdfOnly: z.boolean().optional().default(false),
  videoOnly: z.boolean().optional().default(false),
});

const usageSchema = z.object({
  id: z.string().uuid(),
});

async function safeDeleteBlob(url: string): Promise<void> {
  if (!isVercelBlobUrl(url)) return;
  try {
    await del(url);
  } catch {
    // Best-effort cleanup so DB errors or already-deleted blobs don't mask real errors.
  }
}

async function fetchAndValidateUploadedBlob(input: {
  url: string;
  pathname: string;
  filename: string;
}) {
  if (!isAllowedUploadPathname(input.pathname)) {
    throw new Error('Invalid upload pathname. Files must be stored under uploads/.');
  }
  if (!isVercelBlobUrl(input.url)) {
    throw new Error('Invalid Blob URL.');
  }

  const response = await fetch(input.url, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Could not fetch uploaded blob (HTTP ${response.status}).`);
  }

  const contentLengthHeader = response.headers.get('content-length');
  if (contentLengthHeader) {
    const declared = Number(contentLengthHeader);
    if (Number.isFinite(declared) && declared > MAX_VIDEO_BYTES) {
      await safeDeleteBlob(input.url);
      throw new Error('Uploaded file exceeds maximum allowed size.');
    }
  }

  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (buffer.length === 0) {
    await safeDeleteBlob(input.url);
    throw new Error('Uploaded file is empty.');
  }

  const detectedMime = detectMimeFromMagicBytes(buffer);
  if (!detectedMime) {
    await safeDeleteBlob(input.url);
    throw new Error(
      'File contents do not match any allowed format (rejected by magic-byte check).',
    );
  }

  if (!doesExtensionMatchMime(input.pathname, detectedMime)) {
    await safeDeleteBlob(input.url);
    throw new Error(`File extension does not match actual file type (${detectedMime}).`);
  }

  const maxBytes = getMaxSizeForMime(detectedMime);
  if (buffer.length > maxBytes) {
    await safeDeleteBlob(input.url);
    throw new Error(
      `File exceeds the maximum allowed size (${Math.round(maxBytes / (1024 * 1024))} MB).`,
    );
  }

  if (detectedMime === 'image/svg+xml') {
    const svgCheck = validateSvgSafety(buffer.toString('utf8'));
    if (!svgCheck.safe) {
      await safeDeleteBlob(input.url);
      throw new Error(svgCheck.reason);
    }
  }

  const { width, height, blurDataUrl } = await extractMediaMetadata(buffer, detectedMime);

  return {
    url: input.url,
    pathname: input.pathname,
    filename: sanitizeFilename(input.filename),
    mime: detectedMime,
    size: buffer.length,
    width,
    height,
    blurDataUrl,
  };
}

/**
 * Register a client-uploaded Vercel Blob after server-side magic-byte, SVG safety,
 * size, and sharp metadata verification. Deletes rejected blobs immediately.
 */
export const createMediaFromBlob = adminAction(
  registerBlobSchema,
  async (input) => {
    const validated = await fetchAndValidateUploadedBlob(input);
    const db = getDb();

    const [row] = await db
      .insert(media)
      .values({
        ...validated,
        alt: '',
      })
      .returning();

    if (!row) {
      throw new Error('Failed to create media record.');
    }

    return row;
  },
  { revalidateTags: [CACHE_TAGS.media] },
);

/**
 * Update display filename and alt text for a media row.
 * Revalidates `media` plus any tag referencing this asset.
 */
export const updateMedia = adminAction(updateMediaSchema, async (input) => {
  const db = getDb();
  const [existing] = await db.select().from(media).where(eq(media.id, input.id)).limit(1);
  if (!existing) {
    throw new Error('Media item not found.');
  }

  const [updated] = await db
    .update(media)
    .set({
      filename: input.filename,
      alt: input.alt,
    })
    .where(eq(media.id, input.id))
    .returning();

  if (!updated) {
    throw new Error('Failed to update media item.');
  }

  const usage = await getMediaUsage(input.id);
  invalidateTagsNow(...collectUniqueCacheTags(usage));

  return updated;
});

/**
 * Replace the backing Blob file while preserving the same `media.id` and `alt`.
 * Deletes the old blob only after the DB update succeeds.
 */
export const replaceMedia = adminAction(replaceMediaSchema, async (input) => {
  const db = getDb();
  const [existing] = await db.select().from(media).where(eq(media.id, input.id)).limit(1);
  if (!existing) {
    await safeDeleteBlob(input.url);
    throw new Error('Media item not found.');
  }

  const validated = await fetchAndValidateUploadedBlob(input);

  const existingKind = getMediaKind(existing.mime);
  const newKind = getMediaKind(validated.mime);
  if (existingKind !== newKind) {
    await safeDeleteBlob(validated.url);
    const article = (kind: string) => (kind === 'image' ? 'an' : 'a');
    throw new Error(
      `Cannot replace ${article(existingKind)} ${existingKind} with ${article(newKind)} ${newKind}. Please upload ${article(existingKind)} ${existingKind} file (SVG counts as an image).`,
    );
  }

  const [updated] = await db
    .update(media)
    .set({
      url: validated.url,
      pathname: validated.pathname,
      filename: validated.filename,
      mime: validated.mime,
      size: validated.size,
      width: validated.width,
      height: validated.height,
      blurDataUrl: validated.blurDataUrl,
    })
    .where(eq(media.id, input.id))
    .returning();

  if (!updated) {
    await safeDeleteBlob(input.url);
    throw new Error('Failed to update media record.');
  }

  if (existing.url !== validated.url) {
    await safeDeleteBlob(existing.url);
  }

  const usage = await getMediaUsage(input.id);
  invalidateTagsNow(...collectUniqueCacheTags(usage));

  return updated;
});

/**
 * Delete a media item and its Vercel Blob file. Blocked with a human-readable
 * usage list if referenced anywhere in the database.
 */
export const deleteMedia = adminAction(deleteMediaSchema, async (input) => {
  const db = getDb();
  const [existing] = await db.select().from(media).where(eq(media.id, input.id)).limit(1);
  if (!existing) {
    throw new Error('Media item not found.');
  }

  const usage = await getMediaUsage(input.id);
  if (usage.length > 0) {
    const locations = usage.map((u) => u.location).join('; ');
    throw new Error(`Cannot delete: file is in use (${locations}).`);
  }

  await db.delete(media).where(eq(media.id, input.id));
  await safeDeleteBlob(existing.url);

  invalidateTagsNow(CACHE_TAGS.media);
  return { deletedId: input.id };
});

export interface ListMediaResult {
  items: MediaItem[];
  total: number;
  page: number;
  pageSize: number;
  usedIds: string[];
}

export const listMediaAction = adminAction(
  listMediaSchema,
  async (input): Promise<ListMediaResult> => {
    const db = getDb();
    const conditions = [];

    if (input.search) {
      const pattern = `%${input.search}%`;
      conditions.push(or(ilike(media.filename, pattern), ilike(media.alt, pattern)));
    }

    if (input.imagesOnly) {
      conditions.push(inArray(media.mime, [...ALLOWED_IMAGE_MIMES]));
    } else if (input.pdfOnly) {
      conditions.push(inArray(media.mime, [...ALLOWED_PDF_MIMES]));
    } else if (input.videoOnly) {
      conditions.push(inArray(media.mime, [...ALLOWED_VIDEO_MIMES]));
    } else if (input.type === 'image') {
      conditions.push(inArray(media.mime, [...ALLOWED_IMAGE_MIMES]));
    } else if (input.type === 'svg') {
      conditions.push(eq(media.mime, 'image/svg+xml'));
    } else if (input.type === 'video') {
      conditions.push(inArray(media.mime, [...ALLOWED_VIDEO_MIMES]));
    } else if (input.type === 'pdf') {
      conditions.push(inArray(media.mime, [...ALLOWED_PDF_MIMES]));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const offset = (input.page - 1) * MEDIA_PAGE_SIZE;

    const [[totalRow], items, usedSet] = await Promise.all([
      db.select({ value: count() }).from(media).where(whereClause),
      db
        .select()
        .from(media)
        .where(whereClause)
        .orderBy(desc(media.createdAt))
        .limit(MEDIA_PAGE_SIZE)
        .offset(offset),
      getAllUsedMediaIds(),
    ]);

    return {
      items,
      total: totalRow?.value ?? 0,
      page: input.page,
      pageSize: MEDIA_PAGE_SIZE,
      usedIds: [...usedSet],
    };
  },
);

export const getMediaUsageAction = adminAction(
  usageSchema,
  async (input): Promise<MediaUsageItem[]> => {
    return getMediaUsage(input.id);
  },
);
