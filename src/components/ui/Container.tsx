import type { ReactNode } from 'react';

export interface ContainerProps {
  children: ReactNode;
  fullBleed?: boolean;
  className?: string;
}

/**
 * Fluid container matching live Framer site:
 * - Inner content spans up to `--container-max` (1328px) plus horizontal padding on each side,
 *   so border-box max-width is `1328px + 2 * --pad-x` (giving exact 1313px content at 1440px).
 * - `fullBleed` omits the max-width cap (used for fixed nav and Hero).
 */
export function Container({ children, fullBleed = false, className = '' }: ContainerProps) {
  return (
    <div
      className={`mx-auto w-full px-[var(--pad-x)] ${fullBleed ? '' : 'max-w-[calc(var(--container-max)+var(--pad-x)*2)]'} ${className}`.trim()}
    >
      {children}
    </div>
  );
}
