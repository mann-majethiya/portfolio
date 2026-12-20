import type { MetadataRoute } from 'next';
import { getVisibleDisciplines } from '@/db/queries/disciplines';
import { buildCanonicalUrl } from '@/lib/seo';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { disciplines } = await getVisibleDisciplines();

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
  ];
}
