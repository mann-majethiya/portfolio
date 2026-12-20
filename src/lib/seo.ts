import type { Metadata } from 'next';
import type { SiteSettingsWithMedia } from '@/db/queries/site';

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return 'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

export function buildCanonicalUrl(path: string): string {
  const base = getSiteUrl();
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return normalized === '/' ? `${base}/` : `${base}${normalized}`;
}

export function getFaviconUrl(settings: SiteSettingsWithMedia | null): string | undefined {
  if (!settings?.faviconMediaId) return undefined;
  return settings.resolvedMedia[settings.faviconMediaId]?.url;
}

export function getOgImageUrl(
  settings: SiteSettingsWithMedia | null,
  overrideMediaId?: string,
  overrideResolvedMedia?: Record<string, { url: string }>,
): string | undefined {
  if (overrideMediaId && overrideResolvedMedia?.[overrideMediaId]?.url) {
    return overrideResolvedMedia[overrideMediaId].url;
  }
  if (settings?.ogImageMediaId) {
    return settings.resolvedMedia[settings.ogImageMediaId]?.url;
  }
  return undefined;
}

export function buildPageMetadata(input: {
  title: string;
  description?: string;
  path: string;
  settings: SiteSettingsWithMedia | null;
  ogImageUrl?: string;
  noindex?: boolean;
}): Metadata {
  const siteUrl = getSiteUrl();
  const canonical = buildCanonicalUrl(input.path);
  const faviconUrl = getFaviconUrl(input.settings);
  const ogImages = input.ogImageUrl
    ? [{ url: input.ogImageUrl }]
    : [
        {
          url: buildCanonicalUrl('/opengraph-image'),
          width: 1200,
          height: 630,
          type: 'image/png',
        },
      ];

  const rawTitle = input.title;
  const formattedTitle =
    input.path !== '/' &&
    settingsHasTitleTemplate(input.settings) &&
    !rawTitle.includes(input.settings?.siteName ?? '\0')
      ? input.settings!.seoDefaults.titleTemplate!.replace('%s', rawTitle)
      : rawTitle;
  const description = input.description ?? input.settings?.seoDefaults.description;

  return {
    metadataBase: new URL(siteUrl),
    title: formattedTitle,
    description,
    alternates: { canonical },
    icons: faviconUrl ? { icon: faviconUrl, apple: faviconUrl } : undefined,
    robots: input.noindex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      type: 'website',
      url: canonical,
      title: formattedTitle,
      description,
      siteName: input.settings?.siteName,
      images: ogImages,
    },
    twitter: {
      card: 'summary_large_image',
      title: formattedTitle,
      description,
      images: ogImages,
    },
  };
}

function settingsHasTitleTemplate(settings: SiteSettingsWithMedia | null): boolean {
  return Boolean(settings?.seoDefaults?.titleTemplate?.includes('%s'));
}
