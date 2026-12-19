export interface TapeProps {
  className?: string;
}

/** Decorative masking tape strip used over the About Polaroid frame. */
export function Tape({ className = '' }: TapeProps) {
  return (
    <div
      aria-hidden="true"
      className={`bg-tape h-[46px] w-[123px] [transform:rotate(var(--rotate-tape))] ${className}`.trim()}
    />
  );
}
