export interface MediaTabProps {
  label: string;
  active?: boolean;
  activeStatusLabel?: string;
  inactiveStatusLabel?: string;
  role?: 'tab';
  ariaSelected?: boolean;
  ariaControls?: string;
  tabIndex?: number;
  onClick?: () => void;
  className?: string;
}

/**
 * Project media toggle tab.
 * Matches live Framer active (`PLAYING` orange + translucent fill) vs inactive (`PLAY` muted) styles.
 */
export function MediaTab({
  label,
  active = false,
  activeStatusLabel = 'PLAYING',
  inactiveStatusLabel = 'PLAY',
  role,
  ariaSelected,
  ariaControls,
  tabIndex,
  onClick,
  className = '',
}: MediaTabProps) {
  return (
    <button
      type="button"
      role={role}
      aria-selected={role === 'tab' ? (ariaSelected ?? active) : undefined}
      aria-pressed={role === 'tab' ? undefined : active}
      aria-controls={ariaControls}
      tabIndex={tabIndex}
      onClick={onClick}
      className={`site-focus-ring tablet:px-[14px] flex w-full min-w-0 flex-col items-start justify-between gap-[6px] rounded-[var(--radius-frame)] border px-[10px] py-3 text-left ${
        active
          ? 'bg-tab-active border-[var(--color-border-tab-active)]'
          : 'bg-tab-inactive border-[var(--color-border-tab-inactive)]'
      } ${className}`.trim()}
    >
      <span className="type-ui text-cream max-w-full break-words">{label}</span>
      <span className={`type-ui ${active ? 'text-accent' : 'text-muted'}`}>
        {active ? activeStatusLabel : inactiveStatusLabel}
      </span>
    </button>
  );
}
