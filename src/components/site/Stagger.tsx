'use client';

import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { MOTION_DISTANCE, MOTION_OPACITY, REVEAL_SPRING, REVEAL_VIEWPORT } from '@/lib/motion';

export interface StaggerProps {
  children: ReactNode;
  staggerChildren?: number;
  delayChildren?: number;
  className?: string;
}

/** Optional stagger container (default 0s matches About Top/Main simultaneous start). */
export function Stagger({
  children,
  staggerChildren = 0,
  delayChildren = 0,
  className = '',
}: StaggerProps) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={REVEAL_VIEWPORT}
      variants={{
        hidden: {},
        visible: {
          transition: { staggerChildren, delayChildren },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export interface StaggerItemProps {
  children: ReactNode;
  y?: number;
  className?: string;
}

export function StaggerItem({
  children,
  y = MOTION_DISTANCE.revealY,
  className = '',
}: StaggerItemProps) {
  return (
    <motion.div
      data-reveal=""
      variants={{
        hidden: { opacity: MOTION_OPACITY.initialHidden, y },
        visible: {
          opacity: MOTION_OPACITY.visible,
          y: 0,
          transition: REVEAL_SPRING,
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
