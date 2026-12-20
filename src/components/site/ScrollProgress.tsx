'use client';

import { motion, useScroll, useSpring } from 'motion/react';

/**
 * Razor-thin scroll progress bar pinned to the top edge of the public site.
 * Respects `prefers-reduced-motion` via MotionConfig and is hidden in print.
 */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      className="bg-accent pointer-events-none fixed top-0 right-0 left-0 z-[60] h-[2px] origin-left print:hidden"
      style={{ scaleX }}
    />
  );
}
