import { SiteLink } from '@/components/ui/Link';

export interface ScrollDownProps {
  href?: string;
  label: string;
  className?: string;
}

/** Circular downward arrow link paired with uppercase mono label (`SCROLL DOWN`). */
export function ScrollDown({ href = '#about', label, className = '' }: ScrollDownProps) {
  return (
    <SiteLink
      href={href}
      dimOnHover
      className={`group/scroll inline-flex items-center gap-[14px] ${className}`.trim()}
    >
      <span
        aria-hidden="true"
        className="type-ui text-cream flex size-[var(--size-scroll-circle)] shrink-0 items-center justify-center rounded-[var(--radius-pill)] border border-[var(--color-border-scroll-arrow)] leading-none tracking-normal transition-transform duration-200 ease-out group-hover/scroll:translate-y-0.5"
      >
        ↓
      </span>
      <span className="type-ui text-muted whitespace-nowrap">{label}</span>
    </SiteLink>
  );
}
