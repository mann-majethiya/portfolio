import type { ReactNode } from 'react';

export interface GreetingPillProps {
  children: ReactNode;
  className?: string;
}

/** Hero greeting badge: orange 8-point asterisk + tilted hairline pill in Caveat 34px. */
export function GreetingPill({ children, className = '' }: GreetingPillProps) {
  return (
    <div className={`inline-flex items-center gap-[14px] ${className}`.trim()}>
      <svg
        width="34"
        height="34"
        viewBox="0 0 34 34"
        fill="none"
        aria-hidden="true"
        className="text-accent shrink-0"
      >
        <path
          d="M17 2V32M4.01 9.5L29.99 24.5M29.99 9.5L4.01 24.5"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="butt"
        />
      </svg>
      <span className="type-script text-cream inline-flex [transform:rotate(var(--rotate-greeting))] items-center rounded-[var(--radius-pill)] border border-[var(--color-border-greeting)] px-6 pt-[6px] pb-2">
        {children}
      </span>
    </div>
  );
}
