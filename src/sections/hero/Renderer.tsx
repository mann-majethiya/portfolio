import Image from 'next/image';
import { Button } from '@/components/ui/Button';
import { Heading } from '@/components/ui/Heading';
import { GreetingPill } from '@/components/site/GreetingPill';
import { HeroSequence } from '@/components/site/HeroSequence';
import { PaperScrap } from '@/components/site/PaperScrap';
import { ScrollDown } from '@/components/site/ScrollDown';
import type { MediaRow } from '@/db/queries/media';
import type { HeroContent } from './schema';

export interface HeroRendererProps {
  content: HeroContent;
  anchor?: string | null;
  resolvedMedia: Record<string, MediaRow>;
}

/**
 * Hero section Renderer (full-bleed, DB-driven, tokens-only).
 * Portrait B&W filter and `mix-blend-mode: lighten` are applied in CSS (`.hero-portrait-img`)
 * so they automatically apply to any image uploaded in `/admin`.
 */
export function HeroRenderer({ content, anchor, resolvedMedia }: HeroRendererProps) {
  const portrait = content.media ? resolvedMedia[content.media.mediaId] : undefined;
  const portraitAlt = content.media?.alt ?? portrait?.alt ?? '';

  return (
    <section
      id={anchor ?? 'top'}
      className="bg-ink text-cream tablet:h-[var(--hero-h-tablet)] layout-desktop:h-[var(--hero-h-desktop)] relative flex h-[var(--hero-h-mobile)] w-full flex-col justify-between overflow-hidden"
    >
      {/* Desktop & Tablet layered background: orange slab, blend-lightened portrait, tilted paper scrap */}
      <div className="tablet:block pointer-events-none hidden" aria-hidden="true">
        <HeroSequence
          slot="slab"
          className="bg-accent absolute top-0 bottom-0 left-[var(--hero-slab-left)] z-0 w-[var(--hero-slab-w)]"
        >
          <div className="h-full w-full" />
        </HeroSequence>

        {portrait ? (
          <HeroSequence
            slot="media"
            className="absolute top-0 bottom-0 left-[var(--hero-media-left)] z-10 w-[var(--hero-media-w)] mix-blend-lighten"
          >
            <Image
              src={portrait.url}
              alt={portraitAlt}
              fill
              priority
              sizes="(min-width: 810px) 58vw, 1px"
              placeholder={portrait.blurDataUrl ? 'blur' : 'empty'}
              blurDataURL={portrait.blurDataUrl ?? undefined}
              className="hero-portrait-img"
            />
          </HeroSequence>
        ) : null}

        <PaperScrap className="absolute right-[var(--hero-scrap-right)] bottom-[var(--hero-scrap-bottom)] left-[var(--hero-scrap-left)] z-20 h-[var(--hero-scrap-h)]" />
      </div>

      {/* Desktop & Tablet right-side vertical discipline index */}
      {content.sideIndex.length > 0 ? (
        <HeroSequence
          slot="sideIndex"
          className="tablet:flex tablet:right-[var(--pad-x-tablet)] layout-desktop:right-[var(--pad-x-desktop)] pointer-events-none absolute top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-[var(--hero-side-index-gap)]"
        >
          {content.sideIndex.map((item) => (
            <span key={item} className="type-ui text-cream whitespace-nowrap">
              {item}
            </span>
          ))}
        </HeroSequence>
      ) : null}

      {/* Main foreground content */}
      <div className="tablet:flex-1 tablet:px-[var(--pad-x-tablet)] tablet:pt-[var(--hero-pad-top-tablet)] tablet:pb-[var(--hero-pad-bottom-tablet)] layout-desktop:px-[var(--pad-x-desktop)] layout-desktop:pt-[var(--hero-pad-top-desktop)] layout-desktop:pb-[var(--hero-pad-bottom-desktop)] relative z-30 flex flex-col justify-between px-[var(--pad-x-mobile)] pt-[var(--hero-pad-top-mobile)] pb-0">
        <div className="flex max-w-[var(--hero-content-max)] flex-col items-start gap-7">
          <HeroSequence slot="greeting">
            <GreetingPill>{content.greeting}</GreetingPill>
          </HeroSequence>

          <HeroSequence slot="headline">
            <Heading
              as="h1"
              variant="display"
              className="text-cream tablet:max-w-none max-w-[var(--hero-h1-max-mobile)]"
            >
              {content.headline}
            </Heading>
          </HeroSequence>

          <HeroSequence slot="tagline">
            <p className="type-tagline text-cream max-w-[var(--hero-tagline-max)]">
              {content.tagline}
            </p>
          </HeroSequence>

          <HeroSequence slot="cta">
            <Button
              variant="primary"
              href={content.primaryCta.href}
              external={content.primaryCta.external}
            >
              {content.primaryCta.label}
            </Button>
          </HeroSequence>
        </div>

        {/* Desktop & Tablet bottom row */}
        <div className="tablet:flex hidden w-full items-center justify-between pt-6">
          <ScrollDown href={content.scrollDown.href} label={content.scrollDown.label} />
          <span className="type-ui text-dim whitespace-nowrap">{content.eyebrow}</span>
        </div>
      </div>

      {/* Mobile stacked lower visual area */}
      <div className="tablet:hidden relative z-20 flex min-h-0 flex-1 flex-col pt-4">
        <div className="relative min-h-0 flex-1 overflow-hidden">
          <HeroSequence
            slot="slab"
            className="hero-mobile-slab bg-accent absolute top-0 bottom-0 z-0"
          >
            <div className="h-full w-full" />
          </HeroSequence>

          {portrait ? (
            <HeroSequence slot="media" className="absolute inset-0 z-10 mix-blend-lighten">
              <Image
                src={portrait.url}
                alt={portraitAlt}
                fill
                sizes="(max-width: 809px) 100vw, 1px"
                placeholder={portrait.blurDataUrl ? 'blur' : 'empty'}
                blurDataURL={portrait.blurDataUrl ?? undefined}
                className="hero-portrait-img"
              />
            </HeroSequence>
          ) : null}
        </div>

        <div className="bg-paper relative z-20 flex h-[var(--hero-mobile-bar-h)] w-full shrink-0 items-center justify-between px-[var(--pad-x-mobile)]">
          <ScrollDown
            href={content.scrollDown.href}
            label={content.scrollDown.label}
            className="[&_span]:text-ink [&_span:first-child]:border-[var(--color-border-chip)]"
          />
          <span className="type-ui text-ink-70 whitespace-nowrap">{content.eyebrow}</span>
        </div>
      </div>
    </section>
  );
}
