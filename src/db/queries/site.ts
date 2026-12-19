import { eq } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { siteSettings } from '@/db/schema';
import { CACHE_TAGS, applyCacheTags } from '@/lib/cache';
import { getMediaMapByIds, type MediaRow } from './media';

export type SiteSettingsRow = typeof siteSettings.$inferSelect;

export interface SiteSettingsWithMedia extends SiteSettingsRow {
  resolvedMedia: Record<string, MediaRow>;
}

/** Load the singleton `site_settings` row with referenced media resolved. */
export async function getSiteSettings(): Promise<SiteSettingsWithMedia | null> {
  'use cache';
  applyCacheTags(CACHE_TAGS.site, CACHE_TAGS.media);

  const db = getDb();
  const [row] = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.key, 'default'))
    .limit(1);

  if (!row) return null;

  const mediaIds = [
    row.logoMediaId,
    row.faviconMediaId,
    row.ogImageMediaId,
    row.resumeMediaId,
  ].filter((id): id is string => Boolean(id));

  const resolvedMedia = await getMediaMapByIds(mediaIds);
  return { ...row, resolvedMedia };
}
