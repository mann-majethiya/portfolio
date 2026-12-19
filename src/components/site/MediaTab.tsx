export interface MediaTabProps {
  label: string;
  active?: boolean;
  activeStatusLabel?: string;
  inactiveStatusLabel?: string;
  onClick?: () => void;
  className?: string;
}

/**
 * Project media toggle tab (visual primitive in Phase 1).
 * Matches live Framer active (`PLAYING` orange + translucent fill) vs inactive (`PLAY` muted) styles.
 */
export function MediaTab({
  label,
  active = false,
  activeStatusLabel = 'PLAYING',
  inactiveStatusLabel = 'PLAY',
  onClick,
  className = '',
}: MediaTabProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`site-focus-ring flex w-full flex-col items-start gap-[6px] rounded-[var(--radius-frame)] border px-[14px] py-3 text-left ${
        active
          ? 'bg-tab-active border-[var(--color-border-tab-active)]'
          : 'bg-tab-inactive border-[var(--color-border-tab-inactive)]'
      } ${className}`.trim()}
    >
      <span className="type-ui text-cream">{label}</span>
      <span className={`type-ui ${active ? 'text-accent' : 'text-muted'}`}>
        {active ? activeStatusLabel : inactiveStatusLabel}
      </span>
    </button>
  );
}
