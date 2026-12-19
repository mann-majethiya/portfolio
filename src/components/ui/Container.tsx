import type { ReactNode } from 'react';

export interface ContainerProps {
  children: ReactNode;
  fullBleed?: boolean;
  className?: string;
}

/**
 * Fluid container matching live Framer site:
 * - Inner section wrappers cap at `--container-max` (1328px) and center above desktop widths.
 * - `fullBleed` omits the max-width cap (used for fixed nav and Hero).
 */
export function Container({ children, fullBleed = false, className = '' }: ContainerProps) {
  return (
    <div
      className={`mx-auto w-full px-[var(--pad-x)] ${fullBleed ? '' : 'max-w-[var(--container-max)]'} ${className}`.trim()}
    >
      {children}
    </div>
  );
}
