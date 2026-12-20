import type { ReactNode } from 'react';

export interface SkillBarProps {
  label: string;
  percentage: number;
  icon?: ReactNode;
  className?: string;
}

/** Software skill row item with icon slot, uppercase mono label, and orange progress bar. */
export function SkillBar({ label, percentage, icon, className = '' }: SkillBarProps) {
  const clamped = Math.max(0, Math.min(100, percentage));

  return (
    <div className={`flex items-center gap-4 ${className}`.trim()}>
      {icon ? (
        <div
          className="flex size-[var(--size-skill-icon)] shrink-0 items-center justify-center"
          aria-hidden="true"
        >
          {icon}
        </div>
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <span className="type-ui text-ink">{label}</span>
        <div
          role="progressbar"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={clamped}
          className="bg-bar-track tablet:w-[var(--size-skill-track-w)] h-[var(--size-skill-track-h)] w-full max-w-full overflow-hidden rounded-[var(--radius-pill)]"
        >
          <div
            className="bg-accent h-full rounded-[var(--radius-pill)]"
            style={{ width: `${clamped}%` }}
          />
        </div>
      </div>
    </div>
  );
}
