import type { ReactNode } from 'react';

export interface PreviewWindowProps {
  label: string;
  variant?: 'landscape' | 'vertical-over-blur';
  backdrop?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Framed media preview window matching the live Framer site:
 * - Thin window chrome bar with 3 dots (first accent orange, next two muted) + uppercase mono label
 * - `landscape`: standard 16:9 media area
 * - `vertical-over-blur`: centers a 9:16 portrait slot inside the 16:9 frame over a blurred, darkened backdrop
 */
export function PreviewWindow({
  label,
  variant = 'landscape',
  backdrop,
  children,
  className = '',
}: PreviewWindowProps) {
  return (
    <div
      className={`bg-ink w-full overflow-hidden rounded-[var(--radius-frame)] border border-[var(--color-border-preview)] transition-colors duration-300 ease-out group-hover/card:border-[var(--color-border-tab-active)] ${className}`.trim()}
    >
      <div className="flex h-[var(--size-window-bar-h)] items-center gap-2 border-b border-[var(--color-border-preview)] px-4 transition-colors duration-300 ease-out group-hover/card:border-[var(--color-border-tab-active)]">
        <span
          aria-hidden="true"
          className="bg-accent size-[var(--size-window-dot)] shrink-0 rounded-[var(--radius-pill)] transition-transform duration-200 ease-out group-hover/card:scale-125"
        />
        <span
          aria-hidden="true"
          className="bg-dot-muted size-[var(--size-window-dot)] shrink-0 rounded-[var(--radius-pill)] transition-transform delay-[60ms] duration-200 ease-out group-hover/card:scale-125"
        />
        <span
          aria-hidden="true"
          className="bg-dot-muted size-[var(--size-window-dot)] shrink-0 rounded-[var(--radius-pill)] transition-transform delay-[120ms] duration-200 ease-out group-hover/card:scale-125"
        />
        <span className="type-ui text-muted group-hover/card:text-cream ml-1 truncate transition-colors duration-300 ease-out">
          {label}
        </span>
      </div>

      <div className="relative aspect-video w-full overflow-hidden">
        {variant === 'vertical-over-blur' ? (
          <>
            <div aria-hidden="true" className="absolute inset-0 scale-110 opacity-45 blur-xl">
              {backdrop ?? children}
            </div>
            <div className="bg-ink/45 absolute inset-0" aria-hidden="true" />
            <div className="absolute inset-0 z-10 flex items-center justify-center">
              <div className="relative aspect-[9/16] h-full overflow-hidden">{children}</div>
            </div>
          </>
        ) : (
          <div className="h-full w-full">{children}</div>
        )}
      </div>
    </div>
  );
}
