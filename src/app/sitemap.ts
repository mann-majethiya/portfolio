import type { MetadataRoute } from 'next';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { pages } from '@/db/schema';
import { getVisibleDisciplines } from '@/db/queries/disciplines';
import { applyCacheTags, CACHE_TAGS } from '@/lib/cache';
import { buildCanonicalUrl } from '@/lib/seo';

async function getPublishedPages() {
  'use cache';
  applyCacheTags(CACHE_TAGS.sitemap, CACHE_TAGS.site);

  const db = getDb();
  return db
    .select({ slug: pages.slug, updatedAt: pages.updatedAt })
    .from(pages)
    .where(eq(pages.status, 'published'));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ disciplines }, publishedPages] = await Promise.all([
    getVisibleDisciplines(),
    getPublishedPages(),
  ]);

  const homePage = publishedPages.find((p) => p.slug === '/');
  const customPages = publishedPages.filter((p) => p.slug !== '/');

  return [
    {
      url: buildCanonicalUrl('/'),
      ...(homePage?.updatedAt ? { lastModified: homePage.updatedAt } : {}),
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
