import type { MetadataRoute } from 'next';
import { buildCanonicalUrl } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin', '/preview', '/styleguide'],
    },
    sitemap: buildCanonicalUrl('/sitemap.xml'),
  };
}
