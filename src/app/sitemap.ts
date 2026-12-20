import type { MetadataRoute } from 'next';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { pages } from '@/db/schema';
import { getVisibleDisciplines } from '@/db/queries/disciplines';
import { applyCacheTags, CACHE_TAGS } from '@/lib/cache';
import { buildCanonicalUrl } from '@/lib/seo';

async function getPublishedCustomPages() {
  'use cache';
  applyCacheTags(CACHE_TAGS.sitemap, CACHE_TAGS.site);

  const db = getDb();
  const rows = await db
    .select({ slug: pages.slug, updatedAt: pages.updatedAt })
    .from(pages)
    .where(eq(pages.status, 'published'));

  return rows.filter((p) => p.slug !== '/');
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ disciplines }, customPages] = await Promise.all([
    getVisibleDisciplines(),
    getPublishedCustomPages(),
  ]);

  return [
    {
      url: buildCanonicalUrl('/'),
      changeFrequency: 'weekly',
      priority: 1,
    },
    ...disciplines.map((d) => ({
      url: buildCanonicalUrl(`/${d.slug}`),
      lastModified: d.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...customPages.map((p) => ({
      url: buildCanonicalUrl(`/${p.slug}`),
      lastModified: p.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
  ];
}
