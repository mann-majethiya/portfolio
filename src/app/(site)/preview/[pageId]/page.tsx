import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ComponentType } from 'react';
import { asc, eq, inArray } from 'drizzle-orm';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Heading } from '@/components/ui/Heading';
import { NavPill } from '@/components/site/NavPill';
import { getDb } from '@/db/client';
import { media, pages, sections, siteSettings } from '@/db/schema';
import { collectMediaIdsFromJson } from '@/lib/admin/pages-service';
import { requireAdminSession } from '@/lib/auth-guard';
import { isSectionType, sectionRegistry, type SectionRendererProps } from '@/sections/registry';

export const instant = false;

export const metadata: Metadata = {
  title: 'Preview (Not Public)',
  robots: {
    index: false,
    follow: false,
  },
};

function normalizeSubpageHref(href: string): string {
  if (href.startsWith('./#')) return `/${href.slice(2)}`;
  return href;
}

/**
 * Authenticated, uncached preview route inside `(site)` so it uses the real site
 * theme, fonts, and section Renderers for BOTH draft and published pages.
 * Supports `?hidden=1` to render hidden sections with a dashed outline.
 */
export default async function PreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ pageId: string }>;
  searchParams: Promise<{ hidden?: string }>;
}) {
  await requireAdminSession();
  const { pageId } = await params;
  const { hidden } = await searchParams;
  const showHidden = hidden === '1';

  const db = getDb();
  const [[page], sectionRows, [settings]] = await Promise.all([
    db.select().from(pages).where(eq(pages.id, pageId)).limit(1),
    db.select().from(sections).where(eq(sections.pageId, pageId)).orderBy(asc(sections.sortOrder)),
    db.select().from(siteSettings).where(eq(siteSettings.key, 'default')).limit(1),
  ]);

  if (!page) {
    notFound();
  }

  const mediaIds = new Set<string>();
  for (const sec of sectionRows) {
    collectMediaIdsFromJson(sec.content, mediaIds);
  }
  const mediaRows =
    mediaIds.size > 0
      ? await db
          .select()
          .from(media)
          .where(inArray(media.id, [...mediaIds]))
      : [];
  const resolvedMedia = Object.fromEntries(mediaRows.map((m) => [m.id, m]));

  const isHome = page.slug === '/';
  const logoInitial = settings?.siteName?.trim()?.[0];
  const logoText = logoInitial ? `${logoInitial.toUpperCase()}.` : '';
  const navItems =
    (isHome ? settings?.navHome : settings?.navSubpages)?.map((item) => ({
      label: item.label,
      href: isHome ? item.href : normalizeSubpageHref(item.href),
    })) ?? [];

  const renderedSections = showHidden ? sectionRows : sectionRows.filter((s) => s.visible);
  const hasFooterSection = renderedSections.some((s) => s.type === 'footer');
  const toggleHref = showHidden ? `/preview/${page.id}` : `/preview/${page.id}?hidden=1`;

  return (
    <div className="bg-ink text-cream flex min-h-screen flex-col pt-11">
      {/* Slim fixed admin preview banner (neutral styling) */}
      <div
        role="region"
        aria-label="Preview controls"
        className="fixed top-0 right-0 left-0 z-[100] flex h-11 items-center justify-between gap-3 border-b border-amber-300 bg-amber-100 px-4 font-sans text-xs text-amber-950"
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="font-semibold">Preview, not public</span>
          <span className="hidden truncate text-amber-800 sm:inline">
            ({page.title} · {page.status})
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <Link
            href={toggleHref}
            className="rounded border border-amber-400 bg-white px-2.5 py-1 font-medium text-amber-950 hover:bg-amber-50"
          >
            {showHidden ? 'Hide hidden sections' : 'Show hidden sections'}
          </Link>
          <Link
            href={`/admin/pages/${page.id}`}
            className="rounded bg-amber-950 px-2.5 py-1 font-medium text-white hover:bg-amber-900"
          >
            Back to editor
          </Link>
        </div>
      </div>

      {navItems.length > 0 ? (
        <header className="tablet:px-[var(--pad-x-tablet)] tablet:py-5 type-desktop:px-[var(--pad-x-desktop)] type-desktop:py-6 pointer-events-none fixed top-11 right-0 left-0 z-50 px-[var(--pad-x-mobile)] py-[14px]">
          <div className="pointer-events-auto">
            <NavPill
              logoText={logoText}
              logoHref={isHome ? '#top' : '/#top'}
              items={navItems}
              stackOnMobile={!isHome}
            />
          </div>
        </header>
      ) : null}

      <main className="flex-1">
        <Container fullBleed className="px-0">
          {renderedSections.length === 0 ? (
            <div className="mx-auto max-w-[var(--container-max)] px-[var(--pad-x)] pt-36 pb-20">
              <Heading as="h1" variant="section" className="text-cream">
                {page.title}
              </Heading>
              <p className="type-body text-muted mt-4">No visible sections on this page.</p>
            </div>
          ) : (
            renderedSections.map((sec) => {
              if (!isSectionType(sec.type)) return null;
              const entry = sectionRegistry[sec.type];
              const parsed = entry.schema.safeParse(sec.content);
              if (!parsed.success) {
                return (
                  <div
                    key={sec.id}
                    className="mx-auto my-6 max-w-4xl rounded border border-red-400 bg-red-950/60 p-4 font-sans text-sm text-red-100"
                  >
                    Invalid content in &ldquo;{entry.label}&rdquo; section. Edit it before
                    publishing.
                  </div>
                );
              }
              const Renderer =
                'Renderer' in entry
                  ? (entry.Renderer as ComponentType<SectionRendererProps<unknown>> | undefined)
                  : undefined;
              if (!Renderer) return null;

              const node = (
                <Renderer content={parsed.data} anchor={sec.anchor} resolvedMedia={resolvedMedia} />
              );

              if (!sec.visible) {
                return (
                  <div
                    key={sec.id}
                    className="relative opacity-60 outline-2 outline-amber-400 outline-dashed"
                  >
                    <span className="absolute top-3 right-3 z-40 rounded bg-amber-300 px-2 py-0.5 font-sans text-[11px] font-semibold text-amber-950">
                      Hidden section: {entry.label}
                    </span>
                    {node}
                  </div>
                );
              }

              return <div key={sec.id}>{node}</div>;
            })
          )}
        </Container>
      </main>

      {!isHome && !hasFooterSection && settings?.footer ? (
        <footer className="tablet:px-[var(--pad-x-tablet)] tablet:py-[var(--space-footer-y-tablet)] type-desktop:px-[var(--pad-x-desktop)] type-desktop:py-[var(--space-footer-y-desktop)] mx-auto flex w-full max-w-[calc(var(--container-max)+var(--pad-x-desktop)*2)] flex-col items-start gap-[var(--discipline-footer-gap)] px-[var(--pad-x-mobile)] py-[var(--space-footer-y-mobile)]">
          <span className="type-ui text-cream">{settings.footer.disciplineLabel}</span>
          <Button
            variant="outline-pill"
            href={normalizeSubpageHref(settings.footer.disciplineCta.href)}
            external={settings.footer.disciplineCta.external}
            className="min-h-[var(--discipline-pill-h)] min-w-[var(--discipline-pill-w)]"
          >
            {settings.footer.disciplineCta.label}
          </Button>
        </footer>
      ) : null}
    </div>
  );
}
