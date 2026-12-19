import { and, asc, eq } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { pages, sections } from '@/db/schema';
import { CACHE_TAGS, applyCacheTags } from '@/lib/cache';
import { isSectionType, sectionRegistry, type SectionType } from '@/sections/registry';

export interface ParsedSection {
  id: string;
  type: SectionType;
  sortOrder: number;
  anchor: string | null;
  content: unknown;
}

export interface PublishedPageResult {
  page: typeof pages.$inferSelect;
  sections: ParsedSection[];
}

/**
 * Fetch a published page and its ordered visible sections.
 * Invalid section types or content failing Zod validation are skipped and logged (fail-soft).
 */
export async function getPublishedPageBySlug(slug: string): Promise<PublishedPageResult | null> {
  'use cache';
  applyCacheTags(CACHE_TAGS.page(slug), CACHE_TAGS.site, CACHE_TAGS.media);

  const db = getDb();
  const [page] = await db
    .select()
    .from(pages)
    .where(and(eq(pages.slug, slug), eq(pages.status, 'published')))
    .limit(1);

  if (!page) return null;

  const rows = await db
    .select()
    .from(sections)
    .where(and(eq(sections.pageId, page.id), eq(sections.visible, true)))
    .orderBy(asc(sections.sortOrder));

  const parsed: ParsedSection[] = [];
  for (const row of rows) {
    if (!isSectionType(row.type)) {
      if (process.env.NODE_ENV === 'development') {
        console.warn(`[sections] Unknown section type "${row.type}" on page "${slug}" — skipped.`);
      }
      continue;
    }

    const entry = sectionRegistry[row.type];
    const result = entry.schema.safeParse(row.content);
    if (!result.success) {
      if (process.env.NODE_ENV === 'development') {
        console.warn(
          `[sections] Invalid content for section "${row.type}" (${row.id}) on page "${slug}" — skipped.`,
          result.error.issues,
        );
      }
      continue;
    }

    parsed.push({
      id: row.id,
      type: row.type,
      sortOrder: row.sortOrder,
      anchor: row.anchor,
      content: result.data,
    });
  }

  return { page, sections: parsed };
}
