import type { MediaItem } from '@/actions/media';

/**
 * Neutral thumbnail preview for the Media Library and MediaPicker.
 * SVGs are always rendered via `<img>` (never inlined).
 */
export function MediaThumbnail({
  item,
  className = 'h-full w-full',
}: {
  item: Pick<MediaItem, 'url' | 'mime' | 'alt' | 'filename'>;
  className?: string;
}) {
  if (item.mime.startsWith('image/')) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={item.url}
        alt={item.alt || item.filename}
        loading="lazy"
        className={`${className} ${
          item.mime === 'image/svg+xml' ? 'object-contain p-4' : 'object-cover'
        }`}
      />
    );
  }

  if (item.mime.startsWith('video/')) {
    return (
      <div
        className={`${className} flex flex-col items-center justify-center gap-1.5 bg-neutral-100 text-neutral-600`}
      >
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          aria-hidden="true"
        >
          <rect x="2" y="4" width="20" height="16" rx="2" />
          <path d="m10 9 5 3-5 3V9z" fill="currentColor" stroke="none" />
        </svg>
        <span className="text-[11px] font-medium tracking-wide uppercase">Video</span>
      </div>
    );
  }

  if (item.mime === 'application/pdf') {
    return (
      <div
        className={`${className} flex flex-col items-center justify-center gap-1.5 bg-neutral-100 text-neutral-600`}
      >
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          aria-hidden="true"
        >
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6" />
        </svg>
        <span className="text-[11px] font-medium tracking-wide uppercase">PDF</span>
      </div>
    );
  }

  return (
    <div
      className={`${className} flex flex-col items-center justify-center bg-neutral-100 text-xs font-medium text-neutral-500`}
    >
      File
    </div>
  );
}
