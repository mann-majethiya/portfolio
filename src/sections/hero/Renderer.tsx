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
 * Hero section Renderer (full-bleed, DB-driven).
 *
 * Exact measured layout breakpoints (design/tokens.md & live QA):
 * - Desktop (`>= 1378px`): height 900px, pad `120px 56px 44px`, full-bleed slab/media/paper-scrap.
 * - Tablet (`810–1377.98px`): height 780px, pad `110px 40px 40px`, desktop type down to 1200px.
 * - Mobile (`<= 809.98px`): height 880px, stacked top text / bottom portrait overlapping 30% orange
 *   slab (`mix-blend-mode: lighten`), side index hidden, tagline wraps normally (approved deviation),
 *   flat paper bottom bar inside the 880px frame.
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
          className="bg-accent absolute top-0 bottom-0 left-[38.5%] z-0 w-[17%]"
        >
          <div className="h-full w-full" />
        </HeroSequence>

        {portrait ? (
          <HeroSequence
            slot="media"
            className="absolute top-0 bottom-0 left-[42%] z-10 w-[58%] mix-blend-lighten"
          >
            <Image
              src={portrait.url}
              alt={portraitAlt}
              fill
              priority
              sizes="(min-width: 810px) 58vw, 100vw"
              placeholder={portrait.blurDataUrl ? 'blur' : 'empty'}
              blurDataURL={portrait.blurDataUrl ?? undefined}
              className="object-cover object-[50%_28%] brightness-[0.92] contrast-[1.18] grayscale"
            />
          </HeroSequence>
        ) : null}

        <PaperScrap className="absolute right-[-2%] bottom-[-52px] left-[58%] z-20 h-[150px]" />
      </div>

      {/* Desktop & Tablet right-side vertical discipline index */}
      {content.sideIndex.length > 0 ? (
        <HeroSequence
          slot="sideIndex"
          className="tablet:flex tablet:right-[var(--pad-x-tablet)] layout-desktop:right-[var(--pad-x-desktop)] pointer-events-none absolute top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-[10px]"
        >
          {content.sideIndex.map((item) => (
            <span key={item} className="type-ui text-cream whitespace-nowrap">
              {item}
            </span>
          ))}
        </HeroSequence>
      ) : null}

      {/* Main foreground content */}
      <div className="tablet:flex-1 tablet:px-[var(--pad-x-tablet)] tablet:pt-[110px] tablet:pb-10 layout-desktop:px-[var(--pad-x-desktop)] layout-desktop:pt-[120px] layout-desktop:pb-11 relative z-30 flex flex-col justify-between px-[var(--pad-x-mobile)] pt-20 pb-0">
        <div className="flex max-w-[778px] flex-col items-start gap-7">
          <HeroSequence slot="greeting">
            <GreetingPill>{content.greeting}</GreetingPill>
          </HeroSequence>

          <HeroSequence slot="headline">
            <Heading
              as="h1"
              variant="display"
              className="text-cream tablet:max-w-none max-w-[335px]"
            >
              {content.headline}
            </Heading>
          </HeroSequence>

          <HeroSequence slot="tagline">
            <p className="type-tagline text-cream max-w-[46ch]">{content.tagline}</p>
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

      {/* Mobile stacked lower visual area: full-width blend portrait overlapping 30% right slab + flat paper bar */}
      <div className="tablet:hidden relative z-20 flex min-h-0 flex-1 flex-col pt-4">
        <div className="relative min-h-0 flex-1 overflow-hidden">
          <HeroSequence
            slot="slab"
            className="bg-accent absolute top-0 right-0 bottom-0 z-0 w-[30%]"
          >
            <div className="h-full w-full" />
          </HeroSequence>

          {portrait ? (
            <HeroSequence slot="media" className="absolute inset-0 z-10 mix-blend-lighten">
              <Image
                src={portrait.url}
                alt={portraitAlt}
                fill
                priority
                sizes="100vw"
                placeholder={portrait.blurDataUrl ? 'blur' : 'empty'}
                blurDataURL={portrait.blurDataUrl ?? undefined}
                className="object-cover object-[50%_28%] brightness-[0.92] contrast-[1.18] grayscale"
              />
            </HeroSequence>
          ) : null}
        </div>

        <div className="bg-paper relative z-20 flex h-[74px] w-full shrink-0 items-center justify-between px-[var(--pad-x-mobile)]">
          <ScrollDown
            href={content.scrollDown.href}
            label={content.scrollDown.label}
            className="[&_span]:text-ink [&_span:first-child]:border-[var(--color-border-chip)]"
          />
          <span className="type-ui text-dim whitespace-nowrap">{content.eyebrow}</span>
        </div>
      </div>
    </section>
  );
}
