import type { Transition } from 'motion/react';

/**
 * Motion constants mirroring CSS tokens in src/styles/tokens.css.
 * Values were rAF-sampled directly from the live Framer site (see design/tokens.md).
 */
export const MOTION_EASE = {
  appear: [0.22, 1, 0.36, 1] as const,
};

export const MOTION_DURATION = {
  navHover: 0.2, // measured 198ms
  rowHover: 0.3, // measured 291ms
  revealSettle: 0.85, // measured ~0.85s
  heroText: 0.9,
  heroSlab: 1.0,
  heroSideIndex: 1.0,
  heroMedia: 1.2,
} as const;

export const MOTION_DISTANCE = {
  heroGreetingY: 24,
  heroHeadlineY: 40,
  heroTaglineY: 24,
  heroCtaY: 24,
  heroSlabY: -60,
  heroMediaX: 40,
  revealY: 48,
  rowHoverX: 16,
} as const;

export const MOTION_DELAY = {
  heroSlab: 0,
  heroGreeting: 0.05,
  heroMedia: 0.1,
  heroHeadline: 0.15,
  heroTagline: 0.35,
  heroCta: 0.45,
  heroSideIndex: 0.7,
} as const;

export const MOTION_OPACITY = {
  initialHidden: 0,
  appearStart: 0.001,
  navHover: 0.55,
  visible: 1,
} as const;

/** Critically damped spring for below-the-fold reveals (bounce: 0, settles ~0.85s). */
export const REVEAL_SPRING: Transition = {
  type: 'spring',
  stiffness: 175,
  damping: 28,
  mass: 1,
};

/** Underdamped spring for discipline row hover shift (translateX 16px, ~10% undershoot on exit). */
export const ROW_HOVER_SPRING: Transition = {
  type: 'spring',
  stiffness: 400,
  damping: 30,
  mass: 1,
};

/** Standard tween helper matching Framer's hero appear animations. */
export function heroAppearTransition(duration: number, delay: number): Transition {
  return {
    type: 'tween',
    ease: MOTION_EASE.appear,
    duration,
    delay,
  };
}

/** Exact Framer hero appear presets. */
export const HERO_APPEAR = {
  slab: {
    initial: { opacity: MOTION_OPACITY.appearStart, y: MOTION_DISTANCE.heroSlabY },
    animate: { opacity: MOTION_OPACITY.visible, y: 0 },
    transition: heroAppearTransition(MOTION_DURATION.heroSlab, MOTION_DELAY.heroSlab),
  },
  greeting: {
    initial: { opacity: MOTION_OPACITY.appearStart, y: MOTION_DISTANCE.heroGreetingY },
    animate: { opacity: MOTION_OPACITY.visible, y: 0 },
    transition: heroAppearTransition(MOTION_DURATION.heroText, MOTION_DELAY.heroGreeting),
  },
  media: {
    initial: { opacity: MOTION_OPACITY.appearStart, x: MOTION_DISTANCE.heroMediaX },
    animate: { opacity: MOTION_OPACITY.visible, x: 0 },
    transition: heroAppearTransition(MOTION_DURATION.heroMedia, MOTION_DELAY.heroMedia),
  },
  headline: {
    initial: { opacity: MOTION_OPACITY.appearStart, y: MOTION_DISTANCE.heroHeadlineY },
    animate: { opacity: MOTION_OPACITY.visible, y: 0 },
    transition: heroAppearTransition(MOTION_DURATION.heroText, MOTION_DELAY.heroHeadline),
  },
  tagline: {
    initial: { opacity: MOTION_OPACITY.appearStart, y: MOTION_DISTANCE.heroTaglineY },
    animate: { opacity: MOTION_OPACITY.visible, y: 0 },
    transition: heroAppearTransition(MOTION_DURATION.heroText, MOTION_DELAY.heroTagline),
  },
  cta: {
    initial: { opacity: MOTION_OPACITY.appearStart, y: MOTION_DISTANCE.heroCtaY },
    animate: { opacity: MOTION_OPACITY.visible, y: 0 },
    transition: heroAppearTransition(MOTION_DURATION.heroText, MOTION_DELAY.heroCta),
  },
  sideIndex: {
    initial: { opacity: MOTION_OPACITY.appearStart },
    animate: { opacity: MOTION_OPACITY.visible },
    transition: heroAppearTransition(MOTION_DURATION.heroSideIndex, MOTION_DELAY.heroSideIndex),
  },
} as const;

export const REVEAL_VIEWPORT = { once: true, amount: 'some' as const };
