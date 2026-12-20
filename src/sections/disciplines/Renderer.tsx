import Image from 'next/image';
import { Container } from '@/components/ui/Container';
import { Heading } from '@/components/ui/Heading';
import { SiteLink } from '@/components/ui/Link';
import { Pill } from '@/components/ui/Pill';
import { Rule } from '@/components/ui/Rule';
import { Section } from '@/components/ui/Section';
import { DisciplineHoverRow } from '@/components/site/DisciplineHoverRow';
import { Reveal } from '@/components/site/Reveal';
import { getVisibleDisciplines } from '@/db/queries/disciplines';
import type { MediaRow } from '@/db/queries/media';
import type { DisciplinesContent } from './schema';

export interface DisciplinesRendererProps {
  content: DisciplinesContent;
  anchor?: string | null;
  resolvedMedia: Record<string, MediaRow>;
}

/**
 * Disciplines section Renderer (light `paper` surface, DB-driven, tokens-only).
 * Loads visible rows from `disciplines` directly so registry stays decoupled.
 */
export async function DisciplinesRenderer({
  content,
  anchor,
  resolvedMedia,
}: DisciplinesRendererProps) {
  const { disciplines } = await getVisibleDisciplines();
  const artwork = content.artwork ? resolvedMedia[content.artwork.mediaId] : undefined;
  const artworkAlt = content.artwork?.alt ?? artwork?.alt ?? '';

  return (
    <Section id={anchor ?? 'disciplines'} surface="paper" padding="tight-top">
      <Container>
        <div className="flex flex-col gap-[var(--disciplines-inner-gap)]">
          {/* Header block: eyebrow + H2 + chrome artwork over orange circle */}
          <Reveal className="tablet:gap-6 flex flex-col gap-[var(--disciplines-header-gap-mobile)]">
            <Pill variant="eyebrow">{content.label}</Pill>

            <div className="layout-desktop:flex-row layout-desktop:items-center layout-desktop:justify-between flex flex-col gap-10 pt-2">
              <Heading
                as="h2"
                variant="section"
                className="text-ink layout-desktop:max-w-[var(--disciplines-heading-max)] max-w-[var(--about-copy-max)]"
              >
                {content.heading}
              </Heading>

              {artwork ? (
                <div className="relative flex aspect-[520/320] w-full max-w-[var(--disciplines-art-w)] shrink-0 items-center justify-center overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="bg-accent z-0 aspect-square w-[50%] max-w-[var(--disciplines-sun-size)] translate-x-[var(--disciplines-sun-shift-x)] rounded-[var(--radius-pill)]"
                  />
                  <Image
                    src={artwork.url}
                    alt={artworkAlt}
                    width={artwork.width ?? 1400}
                    height={artwork.height ?? 700}
                    sizes="(min-width: 1378px) 520px, 90vw"
                    placeholder={artwork.blurDataUrl ? 'blur' : 'empty'}
                    blurDataURL={artwork.blurDataUrl ?? undefined}
                    className="disciplines-chrome-img pointer-events-none absolute inset-0 z-10 h-full w-full"
                  />
                </div>
              ) : null}
            </div>
          </Reveal>

          {/* Discipline rows (linked to /<slug>) */}
          <Reveal className="flex flex-col">
            <Rule tone="light" />
            {disciplines.map((item) => (
              <div key={item.id} className="flex flex-col">
                <SiteLink
                  href={`/${item.slug}`}
                  className="tablet:py-[var(--disciplines-row-py-desktop)] w-full py-[var(--disciplines-row-py-mobile)]"
                >
                  <DisciplineHoverRow className="tablet:flex-row tablet:items-center tablet:gap-[var(--disciplines-row-gap-tablet)] layout-desktop:gap-[var(--disciplines-row-gap-desktop)] flex w-full flex-col gap-[var(--disciplines-row-gap-mobile)]">
                    <span className="type-ui text-accent-deep tablet:w-[var(--disciplines-num-w)] shrink-0">
                      {item.number}
                    </span>

                    <Heading as="h3" variant="group" className="text-ink flex-1">
                      {item.title}
                    </Heading>

                    <p className="type-body text-ink-70 tablet:max-w-[var(--disciplines-desc-max)] tablet:flex-1">
                      {item.cardDescription ?? item.tagline}
                    </p>

                    <span
                      aria-hidden="true"
                      className="type-arrow text-ink tablet:inline hidden shrink-0"
                    >
                      ↗
                    </span>
                  </DisciplineHoverRow>
                </SiteLink>
                <Rule tone="light" />
              </div>
            ))}
          </Reveal>
        </div>
      </Container>
    </Section>
  );
}
