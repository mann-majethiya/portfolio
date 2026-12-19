import type { ReactNode } from 'react';

export interface ChipProps {
  children: ReactNode;
  className?: string;
}

/** Outlined pill chip used in Technical Skills Row 04 (Generative AI & workflow). */
export function Chip({ children, className = '' }: ChipProps) {
  return (
    <span
      className={`type-ui text-ink inline-flex items-center rounded-[var(--radius-pill)] border border-[var(--color-border-chip)] px-4 py-2 ${className}`.trim()}
    >
      {children}
    </span>
  );
}
