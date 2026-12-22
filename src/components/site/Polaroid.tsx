import type { ReactNode } from 'react';
import { Tape } from './Tape';

export interface PolaroidProps {
  children: ReactNode;
  showTape?: boolean;
  className?: string;
}

/** Tilted Polaroid portrait frame (`#f7f4ee`, `14px 14px 64px` padding, `-2deg`). */
export function Polaroid({ children, showTape = true, className = '' }: PolaroidProps) {
  return (
    <div
      className={`bg-polaroid relative inline-block [transform:rotate(var(--rotate-polaroid))] px-[14px] pt-[14px] pb-16 transition-transform duration-300 ease-out hover:-translate-y-1 hover:rotate-0 ${className}`.trim()}
    >
      {showTape ? (
        <Tape className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2" />
      ) : null}
      {children}
    </div>
  );
}
