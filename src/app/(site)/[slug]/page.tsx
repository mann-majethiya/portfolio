import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ComponentType } from 'react';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Heading } from '@/components/ui/Heading';
import { SiteLink } from '@/components/ui/Link';
import { Pill } from '@/components/ui/Pill';
import { NavPill } from '@/components/site/NavPill';
import { ProjectMedia } from '@/components/site/ProjectMedia';
import { Reveal } from '@/components/site/Reveal';
import { getDisciplineBySlug, getVisibleDisciplines } from '@/db/queries/disciplines';
import { getMediaMapByIds } from '@/db/queries/media';
import { getPublishedPageBySlug } from '@/db/queries/pages';
import { getSiteSettings } from '@/db/queries/site';
import { buildPageMetadata, getOgImageUrl } from '@/lib/seo';
import { sectionRegistry, type SectionRendererProps } from '@/sections/registry';

interface SlugPageProps {
  params: Promise<{ slug: string }>;
}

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

function normalizeSubpageHref(href: string): string {
  if (href.startsWith('./#')) return `/${href.slice(2)}`;
  return href;
}

export async function generateStaticParams() {
  const { disciplines } = await getVisibleDisciplines();
  return disciplines.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: SlugPageProps): Promise<Metadata> {
  const { slug } = await params;
  const [disciplineData, settings] = await Promise.all([
    getDisciplineBySlug(slug),
    getSiteSettings(),
  ]);

  if (disciplineData) {
    const { discipline } = disciplineData;
    const title = discipline.seo.title ?? `${discipline.title} — ${settings?.siteName ?? ''}`;
    const description = discipline.seo.description ?? discipline.tagline;
    const overrideOgId = discipline.seo.ogMediaId;
    const overrideMedia = overrideOgId ? await getMediaMapByIds([overrideOgId]) : undefined;
    const ogImageUrl = getOgImageUrl(settings, overrideOgId, overrideMedia);

    return buildPageMetadata({
      title,
      description,
      path: `/${discipline.slug}`,
      settings,
      ogImageUrl,
      noindex: discipline.seo.noindex,
    });
  }

  const pageData = await getPublishedPageBySlug(slug);
  if (pageData) {
    const title = pageData.page.seo.title ?? pageData.page.title;
    const description = pageData.page.seo.description ?? settings?.seoDefaults.description;
    const overrideOgId = pageData.page.seo.ogMediaId;
    const overrideMedia = overrideOgId ? await getMediaMapByIds([overrideOgId]) : undefined;
    const ogImageUrl = getOgImageUrl(settings, overrideOgId, overrideMedia);

    return buildPageMetadata({
      title,
      description,
      path: `/${pageData.page.slug}`,
      settings,
      ogImageUrl,
      noindex: pageData.page.seo.noindex,
    });
  }

  return buildPageMetadata({
    title: 'Page Not Found',
    path: `/${slug}`,
    settings,
    noindex: true,
  });
}

/**
 * Opt out of Next.js 16 instant-navigation validation so `notFound()` runs before
 * streaming starts and unknown slugs return a real HTTP 404 status code.
 */
export const instant = false;

export default async function SlugPage({ params }: SlugPageProps) {
  const { slug } = await params;
  const [disciplineData, settings] = await Promise.all([
    getDisciplineBySlug(slug),
    getSiteSettings(),
  ]);

  const logoInitial = settings?.siteName?.trim()?.[0];
  const logoText = logoInitial ? `${logoInitial.toUpperCase()}.` : '';
  const navItems = (settings?.navSubpages ?? []).map((item) => ({
    label: item.label,
    href: normalizeSubpageHref(item.href),
  }));

  if (disciplineData) {
    const { discipline, projects, resolvedMedia } = disciplineData;
    const footer = settings?.footer;

    return (
      <div className="bg-ink text-cream flex min-h-screen flex-col">
        {navItems.length > 0 ? (
          <header className="tablet:px-[var(--pad-x-tablet)] tablet:py-5 type-desktop:px-[var(--pad-x-desktop)] type-desktop:py-6 pointer-events-none fixed top-0 right-0 left-0 z-50 px-[var(--pad-x-mobile)] py-[14px]">
            <div className="pointer-events-auto">
              <NavPill logoText={logoText} logoHref="/#top" items={navItems} stackOnMobile />
            </div>
          </header>
        ) : null}

        <main
          id="main-content"
          tabIndex={-1}
          className="tablet:pt-[var(--nav-scroll-margin-tablet)] type-desktop:pt-[var(--nav-scroll-margin-desktop)] flex-1 pt-[var(--nav-scroll-margin-mobile)]"
        >
          <div className="tablet:px-[var(--pad-x-tablet)] tablet:py-[var(--space-section-y-tablet)] type-desktop:px-[var(--pad-x-desktop)] type-desktop:py-[var(--discipline-gallery-gap)] mx-auto flex w-full max-w-[calc(var(--container-max)+var(--pad-x-desktop)*2)] flex-col gap-[var(--discipline-gallery-gap)] px-[var(--pad-x-mobile)] py-[var(--space-section-y-mobile)]">
            {/* Header */}
            <header className="flex flex-col gap-5">
              <Pill variant="eyebrow-accent">{`PORTFOLIO / ${discipline.number}`}</Pill>
              <Heading as="h1" variant="section" className="text-cream">
                {discipline.title}
              </Heading>
              <p className="type-body text-muted max-w-[var(--discipline-empty-max)]">
                {discipline.tagline}
              </p>
            </header>

            {/* Projects grid or single empty-state link */}
            {projects.length > 0 ? (
              <div className="tablet:grid-cols-2 grid grid-cols-1 gap-x-[var(--discipline-grid-gap-x)] gap-y-[var(--discipline-grid-gap-y)]">
                {projects.map(({ project, sortOrder }, index) => {
                  const number = String(sortOrder).padStart(2, '0');
                  const card = (
                    <article className="group/card flex min-w-0 flex-col gap-5 transition-transform duration-300 ease-out hover:-translate-y-1">
                      <ProjectMedia
                        projectTitle={project.title}
                        tabs={project.mediaTabs}
                        resolvedMedia={resolvedMedia}
                        eager={index === 0}
                      />
                      <div className="flex flex-col gap-2">
                        <span className="type-ui text-accent inline-block transition-transform duration-300 ease-out group-hover/card:translate-x-0.5">
                          {number}
                        </span>
                        <Heading
                          as="h2"
                          variant="video-card"
                          className="text-cream transition-transform duration-300 ease-out group-hover/card:translate-x-1"
                        >
                          {project.title}
                        </Heading>
                        <p className="type-body text-muted">{project.description}</p>
                      </div>
                    </article>
                  );
                  return index < 2 ? (
                    <div key={project.id}>{card}</div>
                  ) : (
                    <Reveal key={project.id} delay={(index % 2) * 0.08}>
                      {card}
                    </Reveal>
                  );
                })}
              </div>
            ) : discipline.emptyState ? (
              <div className="pt-2 pb-16">
                <SiteLink
                  href={discipline.emptyState.href}
                  dimOnHover
                  className="type-body text-cream max-w-[var(--discipline-empty-max)]"
                >
                  {discipline.emptyState.text}
                </SiteLink>
              </div>
            ) : null}
          </div>
        </main>

        {footer ? (
          <footer className="tablet:px-[var(--pad-x-tablet)] tablet:py-[var(--space-footer-y-tablet)] type-desktop:px-[var(--pad-x-desktop)] type-desktop:py-[var(--space-footer-y-desktop)] mx-auto flex w-full max-w-[calc(var(--container-max)+var(--pad-x-desktop)*2)] flex-col items-start gap-[var(--discipline-footer-gap)] px-[var(--pad-x-mobile)] py-[var(--space-footer-y-mobile)]">
            <span className="type-ui text-cream">{footer.disciplineLabel}</span>
            <Button
              variant="outline-pill"
              href={normalizeSubpageHref(footer.disciplineCta.href)}
              external={footer.disciplineCta.external}
              className="min-h-[var(--discipline-pill-h)] min-w-[var(--discipline-pill-w)]"
            >
              {footer.disciplineCta.label}
            </Button>
          </footer>
        ) : null}
      </div>
    );
  }

  // Fallback: published custom page rendered through the section registry
  const pageData = await getPublishedPageBySlug(slug);
  if (!pageData) {
    notFound();
  }

  const mediaIds: string[] = [];
  for (const section of pageData.sections) {
    collectMediaIdsFromUnknown(section.content, mediaIds);
  }
  const resolvedMedia = await getMediaMapByIds(mediaIds);

  const hasFooterSection = pageData.sections.some((s) => s.type === 'footer');
  const footer = settings?.footer;

  return (
    <div className="bg-ink text-cream flex min-h-screen flex-col">
      {navItems.length > 0 ? (
        <header className="tablet:px-[var(--pad-x-tablet)] tablet:py-5 type-desktop:px-[var(--pad-x-desktop)] type-desktop:py-6 pointer-events-none fixed top-0 right-0 left-0 z-50 px-[var(--pad-x-mobile)] py-[14px]">
          <div className="pointer-events-auto">
            <NavPill logoText={logoText} logoHref="/#top" items={navItems} stackOnMobile />
          </div>
        </header>
      ) : null}
      <main id="main-content" tabIndex={-1} className="flex-1">
        <Container fullBleed className="px-0">
          {pageData.sections.length === 0 ? (
            <div className="mx-auto max-w-[var(--container-max)] px-[var(--pad-x)] pt-36 pb-20">
              <Heading as="h1" variant="section" className="text-cream">
                {pageData.page.title}
              </Heading>
            </div>
          ) : (
            pageData.sections.map((section) => {
              const entry = sectionRegistry[section.type];
              const Renderer =
                'Renderer' in entry
                  ? (entry.Renderer as ComponentType<SectionRendererProps<unknown>> | undefined)
                  : undefined;
              if (!Renderer) return null;
              return (
                <Renderer
                  key={section.id}
                  content={section.content}
                  anchor={section.anchor}
                  resolvedMedia={resolvedMedia}
                />
              );
            })
          )}
        </Container>
      </main>
      {!hasFooterSection && footer ? (
        <footer className="tablet:px-[var(--pad-x-tablet)] tablet:py-[var(--space-footer-y-tablet)] type-desktop:px-[var(--pad-x-desktop)] type-desktop:py-[var(--space-footer-y-desktop)] mx-auto flex w-full max-w-[calc(var(--container-max)+var(--pad-x-desktop)*2)] flex-col items-start gap-[var(--discipline-footer-gap)] px-[var(--pad-x-mobile)] py-[var(--space-footer-y-mobile)]">
          <span className="type-ui text-cream">{footer.disciplineLabel}</span>
          <Button
            variant="outline-pill"
            href={normalizeSubpageHref(footer.disciplineCta.href)}
            external={footer.disciplineCta.external}
            className="min-h-[var(--discipline-pill-h)] min-w-[var(--discipline-pill-w)]"
          >
            {footer.disciplineCta.label}
          </Button>
        </footer>
      ) : null}
    </div>
  );
}
