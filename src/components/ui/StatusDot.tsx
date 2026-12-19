export interface StatusDotProps {
  className?: string;
}

/** Decorative orange status dot shown inside the floating navigation pill. */
export function StatusDot({ className = '' }: StatusDotProps) {
  return (
    <span
      aria-hidden="true"
      className={`bg-accent inline-block size-[var(--size-status-dot)] shrink-0 rounded-[var(--radius-pill)] ${className}`.trim()}
    />
  );
}
