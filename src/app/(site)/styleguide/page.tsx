import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Container } from '@/components/ui/Container';
import { Heading } from '@/components/ui/Heading';
import { SiteLink } from '@/components/ui/Link';
import { Pill } from '@/components/ui/Pill';
import { Rule } from '@/components/ui/Rule';
import { Section } from '@/components/ui/Section';
import { SkillBar } from '@/components/ui/SkillBar';
import { StatusDot } from '@/components/ui/StatusDot';
import { DisciplineHoverRow } from '@/components/site/DisciplineHoverRow';
import { GreetingPill } from '@/components/site/GreetingPill';
import { NavPill } from '@/components/site/NavPill';
import { PaperScrap } from '@/components/site/PaperScrap';
import { Polaroid } from '@/components/site/Polaroid';
import { PreviewWindow } from '@/components/site/PreviewWindow';
import { Reveal } from '@/components/site/Reveal';
import { ScrollDown } from '@/components/site/ScrollDown';
import { Stagger, StaggerItem } from '@/components/site/Stagger';
import { StickyNote } from '@/components/site/StickyNote';
import { HeroSequenceDemo, MediaTabDemo } from '@/components/site/StyleguideDemos';
import { StyleguideFrame } from '@/components/site/StyleguideFrame';

export const metadata: Metadata = {
  title: 'Styleguide (Temporary)',
  robots: { index: false, follow: false },
};

const COLOR_SWATCHES = [
  { name: '--color-ink', className: 'bg-ink border border-[var(--color-rule-dark)]' },
  { name: '--color-paper', className: 'bg-paper' },
  { name: '--color-cream', className: 'bg-cream' },
  { name: '--color-accent', className: 'bg-accent' },
  { name: '--color-accent-deep', className: 'bg-accent-deep' },
  { name: '--color-muted', className: 'bg-muted' },
  { name: '--color-dim', className: 'bg-dim' },
  { name: '--color-polaroid', className: 'bg-polaroid' },
  { name: '--color-tape', className: 'bg-tape' },
  {
    name: '--color-nav-surface',
    className: 'bg-nav-surface border border-[var(--color-rule-dark)]',
  },
] as const;

const SAMPLE_SKILLS = [
  { label: 'ADOBE PHOTOSHOP', percentage: 88, code: 'Ps' },
  { label: 'ADOBE ILLUSTRATOR', percentage: 83, code: 'Ai' },
  { label: 'ADOBE LIGHTROOM', percentage: 79, code: 'Lr' },
  { label: 'ADOBE INDESIGN', percentage: 69, code: 'Id' },
  { label: 'ADOBE PREMIERE PRO', percentage: 88, code: 'Pr' },
  { label: 'ADOBE AFTER EFFECTS', percentage: 79, code: 'Ae' },
  { label: 'BLENDER 3D', percentage: 75, code: '3D' },
] as const;

const SAMPLE_CHIPS = [
  'PROMPT ENGINEERING',
  'NANO BANANA',
  'GPT IMAGE',
  'SEEDREAM',
  'KLING',
  'SEEDANCE',
  'MINIMAX',
  'FLUX',
  'CLAUDE',
] as const;

interface StyleguidePageProps {
  searchParams: Promise<{ embed?: string }>;
}

export default function StyleguidePage({ searchParams }: StyleguidePageProps) {
  return (
    <Suspense fallback={<div className="bg-ink min-h-screen" />}>
      <StyleguideContent searchParams={searchParams} />
    </Suspense>
  );
}

async function StyleguideContent({ searchParams }: StyleguidePageProps) {
  const params = await searchParams;

  if (params.embed !== '1') {
    return <StyleguideFrame />;
  }

  return (
    <main id="top" className="min-h-screen">
      {/* Navigation pill specimen (full-bleed) */}
      <div className="bg-ink w-full border-b border-[var(--color-rule-dark)] py-6">
        <Container fullBleed>
          <NavPill
            items={[
              { label: 'ABOUT', href: '#colors' },
              { label: 'SKILLS', href: '#primitives-paper' },
              { label: 'CONTACT', href: '#motion' },
            ]}
          />
        </Container>
      </div>

      {/* Colors & tokens */}
      <Section id="colors" surface="ink">
        <Container className="flex flex-col gap-12">
          <div className="flex flex-col gap-4">
            <Pill variant="eyebrow-muted">(01) — DESIGN TOKENS</Pill>
            <Heading as="h1" variant="section" className="text-cream">
              COLOR &amp; SURFACE
            </Heading>
          </div>

          <Rule tone="dark" />

          <div className="tablet:grid-cols-3 layout-desktop:grid-cols-5 grid grid-cols-2 gap-6">
            {COLOR_SWATCHES.map((swatch) => (
              <div key={swatch.name} className="flex flex-col gap-2">
                <div className={`h-24 w-full rounded-[var(--radius-frame)] ${swatch.className}`} />
                <span className="type-meta text-cream">{swatch.name}</span>
              </div>
            ))}
          </div>

          <div className="tablet:grid-cols-3 grid grid-cols-1 gap-6">
            <div className="bg-tab-inactive flex flex-col gap-3 rounded-[var(--radius-frame)] border border-[var(--color-border-preview)] p-6">
              <span className="type-ui text-muted">Radii</span>
              <div className="flex flex-wrap items-center gap-4">
                <span className="bg-accent type-meta text-ink rounded-[var(--radius-btn)] px-3 py-2">
                  btn (2px)
                </span>
                <span className="bg-cream type-meta text-ink rounded-[var(--radius-frame)] px-3 py-2">
                  frame (4px)
                </span>
                <span className="bg-paper type-meta text-ink rounded-[var(--radius-pill)] px-4 py-2">
                  pill (999px)
                </span>
              </div>
            </div>

            <div className="bg-tab-inactive flex flex-col gap-3 rounded-[var(--radius-frame)] border border-[var(--color-border-preview)] p-6">
              <span className="type-ui text-muted">Status &amp; Hairlines</span>
              <div className="flex items-center gap-3">
                <StatusDot />
                <span className="type-meta text-cream-70">Status dot (10px)</span>
              </div>
              <Rule tone="dark" />
            </div>

            <div className="bg-tab-inactive flex flex-col gap-3 rounded-[var(--radius-frame)] border border-[var(--color-border-preview)] p-6 shadow-[var(--shadow-subtle)]">
              <span className="type-ui text-muted">Blur &amp; Shadow</span>
              <p className="type-meta text-cream-70">
                nav glass blur(--blur-nav) · subtle card shadow token
              </p>
            </div>
          </div>
        </Container>
      </Section>

      {/* Typography scale */}
      <Section id="typography" surface="paper">
        <Container className="flex flex-col gap-12">
          <div className="flex flex-col gap-4">
            <Pill variant="eyebrow">(02) — TYPOGRAPHY</Pill>
            <Heading as="h2" variant="section" className="text-ink">
              TYPE SCALE
            </Heading>
          </div>

          <Rule tone="light" />

          <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-2">
              <span className="type-meta text-ink-70">display — Anton 400 (190 / 150 / 76px)</span>
              <Heading as="h2" variant="display" className="text-ink">
                DISPLAY
              </Heading>
            </div>
            <Rule tone="light-about" />

            <div className="flex flex-col gap-2">
              <span className="type-meta text-ink-70">section — Anton 400 (120 / 92 / 56px)</span>
              <Heading as="h2" variant="section" className="text-ink">
                SECTION HEADING
              </Heading>
            </div>
            <Rule tone="light-about" />

            <div className="flex flex-col gap-2">
              <span className="type-meta text-ink-70">group — Anton 400 (76 / 56 / 36px)</span>
              <Heading as="h3" variant="group" className="text-ink">
                GROUP OR ROW HEADING
              </Heading>
            </div>
            <Rule tone="light-about" />

            <div className="flex flex-col gap-2">
              <span className="type-meta text-ink-70">card — Anton 400 (52 / 42 / 34px)</span>
              <Heading as="h3" variant="card" className="text-ink">
                PROJECT CARD TITLE
              </Heading>
            </div>
            <Rule tone="light-about" />

            <div className="flex flex-col gap-2">
              <span className="type-meta text-ink-70">video-card — Anton 400 (40 / 32 / 30px)</span>
              <Heading as="h3" variant="video-card" className="text-ink">
                VIDEO CARD TITLE
              </Heading>
            </div>
            <Rule tone="light-about" />

            <div className="flex flex-col gap-3">
              <span className="type-meta text-ink-70">script — Caveat 600 (34px)</span>
              <p className="type-script text-accent">
                Creative direction, from first idea to final frame.
              </p>
            </div>
            <Rule tone="light-about" />

            <div className="flex flex-col gap-3">
              <span className="type-meta text-ink-70">
                tagline — IBM Plex Mono 400 (20 / 18 / 17px, normal wrap at 390px)
              </span>
              <p className="type-tagline text-ink max-w-xl">
                Multimedia Designer &amp; Visual Storyteller.
              </p>
            </div>
            <Rule tone="light-about" />

            <div className="flex flex-col gap-3">
              <span className="type-meta text-ink-70">body — IBM Plex Mono 400 (16px / 1.7)</span>
              <p className="type-body text-ink-70 max-w-2xl">
                Sample body copy for verifying rhythm, contrast, and wrapping across every viewport
                breakpoint without hardcoding real portfolio content.
              </p>
            </div>
            <Rule tone="light-about" />

            <div className="flex flex-wrap items-center gap-8">
              <div className="flex flex-col gap-1">
                <span className="type-meta text-ink-70">ui — IBM Plex Mono 500 (13px)</span>
                <span className="type-ui text-accent-deep">01 — INDEX LABEL</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="type-meta text-ink-70">cv — Inter 600 (22px)</span>
                <span className="type-cv text-ink">Download my CV ↓</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="type-meta text-ink-70">meta — IBM Plex Mono 400 (12px)</span>
                <span className="type-meta text-ink-70">PDF · Curriculum Vitae</span>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      {/* Dark surface primitives */}
      <Section id="primitives-ink" surface="ink">
        <Container className="flex flex-col gap-12">
          <div className="flex flex-col gap-4">
            <Pill variant="eyebrow-accent">(03) — DARK SURFACE PRIMITIVES</Pill>
            <Heading as="h2" variant="section" className="text-cream">
              COMPONENTS
            </Heading>
          </div>

          <Rule tone="dark" />

          <div className="flex flex-wrap items-center gap-6">
            <Button variant="primary" href="#primitives-ink">
              EXPLORE WORK →
            </Button>
            <Button variant="primary" size="lg">
              PRIMARY LG
            </Button>
            <Button variant="outline-pill" href="#primitives-ink">
              ALL DISCIPLINES
            </Button>
            <Button variant="ghost">GHOST ACTION</Button>
            <SiteLink href="#top" dimOnHover className="type-ui text-cream">
              DIM HOVER LINK
            </SiteLink>
          </div>

          <div className="flex flex-wrap items-center gap-10">
            <GreetingPill>Hi, I’m</GreetingPill>
            <ScrollDown href="#primitives-paper" label="Scroll down" />
            <Pill variant="outline">OUTLINE PILL</Pill>
            <Pill variant="status">PREVIEW</Pill>
          </div>

          <div className="layout-desktop:grid-cols-2 grid grid-cols-1 gap-12">
            <MediaTabDemo />

            <div className="flex flex-col gap-4">
              <PreviewWindow label="VERTICAL 9:16 OVER BLUR" variant="vertical-over-blur">
                <div className="bg-accent/35 text-cream flex h-full w-full items-center justify-center p-4 text-center">
                  <span className="type-ui">9:16 Slot</span>
                </div>
              </PreviewWindow>
              <span className="type-meta text-muted">
                Vertical 9:16 centered inside 16:9 frame over blurred backdrop fill.
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-12 pt-4">
            <StickyNote>Get in touch about roles, collaborations or project enquiries.</StickyNote>
            <PaperScrap className="h-24 w-64 max-w-full" />
          </div>
        </Container>
      </Section>

      {/* Light surface primitives */}
      <Section id="primitives-paper" surface="paper">
        <Container className="flex flex-col gap-12">
          <div className="flex flex-col gap-4">
            <Pill variant="eyebrow">(04) — LIGHT SURFACE PRIMITIVES</Pill>
            <Heading as="h2" variant="section" className="text-ink">
              SKILLS &amp; FRAMES
            </Heading>
          </div>

          <Rule tone="light" />

          <div className="layout-desktop:grid-cols-2 grid grid-cols-1 items-start gap-12">
            <div className="flex flex-col gap-6">
              <div className="grid grid-cols-1 gap-6">
                {SAMPLE_SKILLS.map((skill) => (
                  <SkillBar
                    key={skill.label}
                    label={skill.label}
                    percentage={skill.percentage}
                    icon={
                      <span className="bg-ink text-cream type-meta flex size-full items-center justify-center rounded-[var(--radius-sm)]">
                        {skill.code}
                      </span>
                    }
                  />
                ))}
              </div>

              <div className="flex max-w-[520px] flex-wrap gap-[10px] pt-4">
                {SAMPLE_CHIPS.map((chip) => (
                  <Chip key={chip}>{chip}</Chip>
                ))}
              </div>
            </div>

            <div className="flex justify-center pt-6">
              <Polaroid showTape className="max-w-full">
                <div className="bg-ink text-cream-70 flex h-80 w-64 max-w-full items-center justify-center">
                  <span className="type-ui">Polaroid Slot</span>
                </div>
              </Polaroid>
            </div>
          </div>

          <Rule tone="light" />

          <div className="flex flex-col">
            <DisciplineHoverRow className="flex items-center justify-between gap-6 py-7">
              <div className="flex items-center gap-6">
                <span className="type-ui text-accent-deep">01</span>
                <Heading as="h3" variant="group" className="text-ink">
                  HOVER SHIFT (+16PX)
                </Heading>
              </div>
              <span className="type-arrow text-ink">↗</span>
            </DisciplineHoverRow>
            <Rule tone="light" />
          </div>
        </Container>
      </Section>

      {/* Motion specimens */}
      <Section id="motion" surface="ink">
        <Container className="flex flex-col gap-12">
          <div className="flex flex-col gap-4">
            <Pill variant="eyebrow-muted">(05) — MOTION</Pill>
            <Heading as="h2" variant="section" className="text-cream">
              REVEAL &amp; APPEAR
            </Heading>
          </div>

          <Rule tone="dark" />

          <Reveal>
            <div className="bg-tab-inactive rounded-[var(--radius-frame)] border border-[var(--color-border-preview)] p-8">
              <p className="type-ui text-accent">Below-fold Reveal</p>
              <p className="type-body text-cream-70 mt-2">
                opacity 0, y: 48 → 1, 0 · critically damped spring (~0.85s) · fires once.
              </p>
            </div>
          </Reveal>

          <Stagger staggerChildren={0} className="tablet:grid-cols-2 grid grid-cols-1 gap-6">
            <StaggerItem>
              <div className="bg-tab-inactive rounded-[var(--radius-frame)] border border-[var(--color-border-preview)] p-6">
                <span className="type-ui text-cream">Stagger Item A</span>
              </div>
            </StaggerItem>
            <StaggerItem>
              <div className="bg-tab-inactive rounded-[var(--radius-frame)] border border-[var(--color-border-preview)] p-6">
                <span className="type-ui text-cream">Stagger Item B (0s default)</span>
              </div>
            </StaggerItem>
          </Stagger>

          <Rule tone="dark" />

          <HeroSequenceDemo />
        </Container>
      </Section>
    </main>
  );
}
