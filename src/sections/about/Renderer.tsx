import Image from 'next/image';
import { Container } from '@/components/ui/Container';
import { Heading } from '@/components/ui/Heading';
import { Pill } from '@/components/ui/Pill';
import { Rule } from '@/components/ui/Rule';
import { Section } from '@/components/ui/Section';
import { Polaroid } from '@/components/site/Polaroid';
import { Reveal } from '@/components/site/Reveal';
import type { MediaRow } from '@/db/queries/media';
import type { AboutContent } from './schema';

export interface AboutRendererProps {
  content: AboutContent;
  anchor?: string | null;
  resolvedMedia: Record<string, MediaRow>;
}

/**
 * About section Renderer (light `paper` surface, DB-driven, tokens-only).
 * Top block and main block reveal simultaneously (no stagger) with the measured spring.
 */
export function AboutRenderer({ content, anchor, resolvedMedia }: AboutRendererProps) {
  const portrait = content.portrait ? resolvedMedia[content.portrait.mediaId] : undefined;
  const portraitAlt = content.portrait?.alt ?? portrait?.alt ?? '';

  return (
    <Section id={anchor ?? 'about'} surface="paper" padding="flush-bottom">
      <Container className="tablet:px-[var(--pad-x-tablet-tight)] layout-desktop:px-[var(--pad-x-desktop)]">
        <div className="flex flex-col gap-[var(--about-inner-gap)]">
          {/* Top block: eyebrow left, Caveat tagline right (single row across all breakpoints) */}
          <Reveal className="flex items-baseline justify-between gap-3">
            <Pill variant="eyebrow" className="shrink-0">
              {content.label}
            </Pill>
            <p className="type-script text-accent tablet:text-[var(--text-script-size)] tablet:leading-[var(--text-script-lh)] text-right leading-[var(--about-script-lh-mobile)] text-[var(--about-script-size-mobile)]">
              {content.scriptTagline}
            </p>
          </Reveal>

          {/* Main block: Polaroid portrait + H3 + paragraphs */}
          <Reveal className="tablet:gap-[var(--about-main-gap-tablet)] layout-desktop:flex-row layout-desktop:items-start layout-desktop:gap-[var(--about-main-gap-desktop)] flex flex-col gap-[var(--about-main-gap-mobile)]">
            {portrait ? (
              <div className="layout-desktop:w-[var(--about-polaroid-w)] layout-desktop:shrink-0 flex justify-center pt-4">
                <Polaroid showTape className="w-full max-w-[var(--about-polaroid-w)]">
                  <div className="relative aspect-[var(--about-portrait-aspect)] w-full overflow-hidden">
                    <Image
                      src={portrait.url}
                      alt={portraitAlt}
                      width={portrait.width ?? 1176}
                      height={portrait.height ?? 1248}
                      sizes="(min-width: 1378px) 439px, (min-width: 810px) 467px, 90vw"
                      placeholder={portrait.blurDataUrl ? 'blur' : 'empty'}
                      blurDataURL={portrait.blurDataUrl ?? undefined}
                      className="about-portrait-img h-full w-full"
                    />
                  </div>
                </Polaroid>
              </div>
            ) : null}

            <div className="flex w-full max-w-[var(--about-copy-max)] flex-col gap-[var(--about-copy-gap)]">
              <Heading as="h3" variant="group" className="text-ink">
                {content.heading}
              </Heading>

              <div className="tablet:flex-row tablet:gap-[var(--about-para-gap-tablet)] layout-desktop:gap-[var(--about-para-gap-desktop)] flex flex-col gap-[var(--about-para-gap-tablet)]">
                {content.paragraphs.map((paragraph, index) => (
                  <p key={index} className="type-body text-ink flex-1">
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>
          </Reveal>
        </div>

        {/* Section divider between About and Disciplines */}
        <div className="tablet:pt-[var(--about-divider-gap-tablet)] layout-desktop:pt-[var(--about-divider-gap-desktop)] pt-[var(--about-divider-gap-mobile)]">
          <Rule tone="light-about" />
        </div>
      </Container>
    </Section>
  );
}
