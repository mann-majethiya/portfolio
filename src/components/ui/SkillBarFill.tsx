'use client';

import { motion } from 'motion/react';
import { MOTION_EASE, REVEAL_VIEWPORT } from '@/lib/motion';

export function SkillBarFill({ percentage }: { percentage: number }) {
  return (
    <motion.div
      className="bg-accent h-full origin-left rounded-[var(--radius-pill)]"
      style={{ width: `${percentage}%` }}
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={REVEAL_VIEWPORT}
      transition={{ duration: 0.75, ease: MOTION_EASE.appear }}
    />
  );
}
