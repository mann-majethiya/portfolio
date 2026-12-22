import type { ReactNode } from 'react';

export interface StickyNoteProps {
  children: ReactNode;
  className?: string;
}

/** Tilted paper sticky note used in the Contact section (`#ece8e0`, `+4deg`, Caveat 34px). */
export function StickyNote({ children, className = '' }: StickyNoteProps) {
  return (
    <div
      className={`bg-paper type-script text-ink max-w-[330px] [transform:rotate(var(--rotate-sticky))] px-7 pt-[22px] pb-[26px] transition-transform duration-300 ease-out hover:-translate-y-1 hover:rotate-1 ${className}`.trim()}
    >
      {children}
    </div>
  );
}
