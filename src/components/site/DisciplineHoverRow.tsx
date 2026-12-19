'use client';

import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { MOTION_DISTANCE, ROW_HOVER_SPRING } from '@/lib/motion';

export interface DisciplineHoverRowProps {
  children: ReactNode;
  className?: string;
}

/**
 * Interactive hover wrapper matching the live Framer discipline row:
 * translates horizontally by 16px with an underdamped spring (~0.3s, ~10% exit undershoot).
 */
export function DisciplineHoverRow({ children, className = '' }: DisciplineHoverRowProps) {
  return (
    <motion.div
      initial={{ x: 0 }}
      whileHover={{ x: MOTION_DISTANCE.rowHoverX }}
      transition={ROW_HOVER_SPRING}
      className={className}
    >
      {children}
    </motion.div>
  );
}
