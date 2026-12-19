import { inArray } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { media } from '@/db/schema';
import { CACHE_TAGS, applyCacheTags } from '@/lib/cache';

export type MediaRow = typeof media.$inferSelect;

/** Resolve a list of media UUIDs into a lookup record. Tagged with `media`. */
export async function getMediaMapByIds(ids: string[]): Promise<Record<string, MediaRow>> {
  'use cache';
  applyCacheTags(CACHE_TAGS.media);

  const uniqueIds = Array.from(new Set(ids.filter(Boolean)));
  if (uniqueIds.length === 0) return {};

  const db = getDb();
  const rows = await db.select().from(media).where(inArray(media.id, uniqueIds));

  const map: Record<string, MediaRow> = {};
  for (const row of rows) {
    map[row.id] = row;
  }
  return map;
}
