'use client';

import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { MOTION_DISTANCE, MOTION_OPACITY, REVEAL_SPRING, REVEAL_VIEWPORT } from '@/lib/motion';

export interface RevealProps {
  children: ReactNode;
  y?: number;
  x?: number;
  delay?: number;
  className?: string;
}

/**
 * Below-the-fold scroll reveal matching the live Framer site:
 * opacity 0, translateY(48px) -> 1, 0 with a critically damped spring (~0.85s), fires ONCE.
 * `data-reveal` pairs with the `<noscript>` style override in (site)/layout.tsx.
 */
export function Reveal({
  children,
  y = MOTION_DISTANCE.revealY,
  x = 0,
  delay = 0,
  className = '',
}: RevealProps) {
  return (
    <motion.div
      data-reveal=""
      initial={{ opacity: MOTION_OPACITY.initialHidden, y, x }}
      whileInView={{ opacity: MOTION_OPACITY.visible, y: 0, x: 0 }}
      viewport={REVEAL_VIEWPORT}
      transition={{ ...REVEAL_SPRING, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
