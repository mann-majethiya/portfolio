import type { ReactNode } from 'react';

export type PillVariant = 'eyebrow' | 'eyebrow-muted' | 'eyebrow-accent' | 'outline' | 'status';

const pillClasses: Record<PillVariant, string> = {
  eyebrow: 'type-ui text-ink',
  'eyebrow-muted': 'type-ui text-muted',
  'eyebrow-accent': 'type-ui text-accent',
  outline:
    'type-ui text-cream inline-flex items-center rounded-[var(--radius-pill)] border border-[var(--color-border-outline-pill)] px-6 py-3',
  status: 'type-ui text-muted inline-flex items-center',
};

export interface PillProps {
  variant?: PillVariant;
  children: ReactNode;
  className?: string;
}

export function Pill({ variant = 'eyebrow-muted', children, className = '' }: PillProps) {
  return <span className={`${pillClasses[variant]} ${className}`.trim()}>{children}</span>;
}
