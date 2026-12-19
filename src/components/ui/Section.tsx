import type { ReactNode } from 'react';

export type SectionSurface = 'ink' | 'paper';
export type SectionPadding = 'default' | 'flush-bottom' | 'tight-top' | 'contact' | 'none';

const surfaceClasses: Record<SectionSurface, string> = {
  ink: 'bg-ink text-cream',
  paper: 'bg-paper text-ink',
};

const paddingClasses: Record<SectionPadding, string> = {
  default: 'py-[var(--space-section-y)]',
  'flush-bottom': 'pt-[var(--space-section-y)] pb-0',
  'tight-top': 'pt-[var(--space-section-y-tablet)] pb-[var(--space-section-y)]',
  contact: 'pt-[var(--space-section-y)] pb-[var(--space-footer-y)]',
  none: '',
};

export interface SectionProps {
  id?: string;
  surface?: SectionSurface;
  padding?: SectionPadding;
  children: ReactNode;
  className?: string;
}

export function Section({
  id,
  surface = 'ink',
  padding = 'default',
  children,
  className = '',
}: SectionProps) {
  return (
    <section
      id={id}
      className={`relative w-full overflow-x-clip ${surfaceClasses[surface]} ${paddingClasses[padding]} ${className}`.trim()}
    >
      {children}
    </section>
  );
}
