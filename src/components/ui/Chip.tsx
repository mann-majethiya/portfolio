import type { ReactNode } from 'react';

export interface ChipProps {
  children: ReactNode;
  className?: string;
}

/** Outlined pill chip used in Technical Skills Row 04 (Generative AI & workflow). */
export function Chip({ children, className = '' }: ChipProps) {
  return (
    <span
      className={`type-ui text-ink hover:bg-ink hover:text-paper inline-flex items-center rounded-[var(--radius-pill)] border border-[var(--color-border-chip)] px-4 py-2 transition-[background-color,color,border-color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:border-[var(--color-ink)] ${className}`.trim()}
    >
      {children}
    </span>
  );
}
