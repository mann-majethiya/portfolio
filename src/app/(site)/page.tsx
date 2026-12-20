import type { Metadata } from 'next';
import type { ComponentType } from 'react';
import { NavPill } from '@/components/site/NavPill';
import { getMediaMapByIds } from '@/db/queries/media';
import { getPublishedPageBySlug } from '@/db/queries/pages';
import { getSiteSettings } from '@/db/queries/site';
import { buildCanonicalUrl, buildPageMetadata, getOgImageUrl } from '@/lib/seo';
import { sectionRegistry, type SectionRendererProps } from '@/sections/registry';

function collectMediaIdsFromUnknown(value: unknown, out: string[]): void {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    for (const item of value) collectMediaIdsFromUnknown(item, out);
    return;
  }
  const record = value as Record<string, unknown>;
  if (typeof record.mediaId === 'string') {
    out.push(record.mediaId);
  }
  for (const nested of Object.values(record)) {
    collectMediaIdsFromUnknown(nested, out);
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const [pageData, settings] = await Promise.all([getPublishedPageBySlug('/'), getSiteSettings()]);

  const title = pageData?.page.seo.title ?? settings?.siteName ?? 'Portfolio';
  const description =
    pageData?.page.seo.description ?? settings?.seoDefaults.description ?? settings?.tagline;
  const overrideOgId = pageData?.page.seo.ogMediaId;
  const overrideMedia = overrideOgId ? await getMediaMapByIds([overrideOgId]) : undefined;
  const ogImageUrl = getOgImageUrl(settings, overrideOgId, overrideMedia);

  return buildPageMetadata({
    title,
    description,
    path: '/',
    settings,
    ogImageUrl,
    noindex: pageData?.page.seo.noindex,
  });
}

export default async function HomePage() {
  const [pageData, settings] = await Promise.all([getPublishedPageBySlug('/'), getSiteSettings()]);

  const mediaIds: string[] = [];
  if (pageData) {
    for (const section of pageData.sections) {
      collectMediaIdsFromUnknown(section.content, mediaIds);
    }
  }
  const resolvedMedia = await getMediaMapByIds(mediaIds);

  const navItems = (settings?.navHome ?? []).map((item) => ({
    label: item.label,
    href: item.href,
  }));
  const logoInitial = settings?.siteName?.trim()?.[0];
  const logoText = logoInitial ? `${logoInitial.toUpperCase()}.` : '';

  const personJsonLd = settings
    ? {
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: settings.siteName,
        jobTitle: settings.tagline,
        url: buildCanonicalUrl('/'),
        sameAs: settings.socials.map((s) => s.url),
      }
    : null;

  const websiteJsonLd = settings
    ? {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: settings.siteName,
        description: settings.seoDefaults.description ?? settings.tagline,
        url: buildCanonicalUrl('/'),
      }
    : null;

  return (
    <>
      {personJsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(personJsonLd).replace(/</g, '\\u003c'),
          }}
        />
      ) : null}
      {websiteJsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(websiteJsonLd).replace(/</g, '\\u003c'),
          }}
        />
      ) : null}

      {navItems.length > 0 ? (
        <header className="tablet:px-[var(--pad-x-tablet-tight)] tablet:py-5 layout-desktop:px-[var(--pad-x-desktop)] layout-desktop:py-6 pointer-events-none fixed top-0 right-0 left-0 z-50 px-[var(--pad-x-mobile)] py-[14px]">
          <div className="pointer-events-auto">
            <NavPill logoText={logoText} logoHref="#top" items={navItems} />
          </div>
        </header>
      ) : null}

      <main id="main-content" tabIndex={-1}>
        {pageData?.sections.map((section) => {
          const entry = sectionRegistry[section.type];
          const Renderer =
            'Renderer' in entry
              ? (entry.Renderer as ComponentType<SectionRendererProps<unknown>> | undefined)
              : undefined;

          if (!Renderer) {
            if (process.env.NODE_ENV === 'development') {
              console.warn(
                `[sections] No Renderer registered yet for "${section.type}" — skipped.`,
              );
            }
            return null;
          }

          return (
            <Renderer
              key={section.id}
              content={section.content}
              anchor={section.anchor}
              resolvedMedia={resolvedMedia}
            />
          );
        })}
      </main>
    </>
  );
}
