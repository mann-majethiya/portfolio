import type { HeroContent } from './schema';

export const heroDefaults: HeroContent = {
  greeting: 'Hi, I’m',
  headline: '',
  tagline: '',
  primaryCta: { label: 'Explore Work →', href: '#disciplines', external: false },
  scrollDown: { label: 'Scroll down', href: '#about' },
  eyebrow: 'Portfolio — 2026',
  sideIndex: ['Video', 'Graphic Design', '3D', 'Motion'],
};
