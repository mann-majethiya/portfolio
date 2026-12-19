export interface PaperScrapProps {
  className?: string;
}

/** Decorative tilted paper strip (empty in live DOM). */
export function PaperScrap({ className = '' }: PaperScrapProps) {
  return (
    <div
      aria-hidden="true"
      className={`bg-paper [transform:rotate(var(--rotate-scrap))] ${className}`.trim()}
    />
  );
}
