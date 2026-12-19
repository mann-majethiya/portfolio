'use client';

import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { HERO_APPEAR } from '@/lib/motion';

export type HeroSequenceSlot = keyof typeof HERO_APPEAR;

export interface HeroSequenceProps {
  slot: HeroSequenceSlot;
  children: ReactNode;
  className?: string;
}

/** Mount appear wrapper matching Framer's exact hero tween sequence. */
export function HeroSequence({ slot, children, className = '' }: HeroSequenceProps) {
  const preset = HERO_APPEAR[slot];

  return (
    <motion.div
      data-reveal=""
      initial={preset.initial}
      animate={preset.animate}
      transition={preset.transition}
      className={className}
    >
      {children}
    </motion.div>
  );
}
