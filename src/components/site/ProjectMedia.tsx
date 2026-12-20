'use client';

import Image from 'next/image';
import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { MediaTab } from '@/components/site/MediaTab';
import { PreviewWindow } from '@/components/site/PreviewWindow';
import type { MediaRow } from '@/db/queries/media';
import type { MediaTabJson } from '@/db/schema';
import { getYouTubeEmbedUrl, getYouTubeThumbnailUrls } from '@/lib/youtube';

export interface ProjectMediaProps {
  projectTitle: string;
  tabs: MediaTabJson[];
  resolvedMedia: Record<string, MediaRow>;
}

function formatWindowBarLabel(tab: MediaTabJson, total: number): string {
  if (total <= 1) return tab.label;
  return `${tab.label} / ${String(total).padStart(2, '0')}`;
}

function YouTubeFacade({
  youtubeUrl,
  title,
  onPlay,
}: {
  youtubeUrl: string;
  title: string;
  onPlay: () => void;
}) {
  const thumbs = getYouTubeThumbnailUrls(youtubeUrl);
  const [useFallback, setUseFallback] = useState(false);

  const src = thumbs ? (useFallback ? thumbs.fallback : thumbs.primary) : null;

  return (
    <button
      type="button"
      onClick={onPlay}
      aria-label={`Play video: ${title}`}
      className="site-focus-ring group relative flex h-full w-full items-center justify-center overflow-hidden"
    >
      {src ? (
        <Image
          src={src}
          alt={title}
          fill
          sizes="(min-width: 1378px) 630px, 100vw"
          unoptimized
          onError={() => {
            if (!useFallback) setUseFallback(true);
          }}
          className="object-cover"
        />
      ) : null}
      <span
        aria-hidden="true"
        className="relative z-10 flex size-[var(--projects-play-size)] items-center justify-center rounded-[var(--radius-pill)] border border-[var(--projects-play-border)] bg-[var(--projects-play-bg)] transition-opacity duration-[var(--dur-nav-hover)] group-hover:opacity-85"
      >
        <svg width="16" height="18" viewBox="0 0 16 18" fill="none" className="text-cream ml-0.5">
          <path d="M1 1.5L15 9L1 16.5V1.5Z" fill="currentColor" />
        </svg>
      </span>
    </button>
  );
}

/**
 * Interactive media viewer for a single project card.
 * - Single-tab cards (`05`, `06`) render only the PreviewWindow (no tab strip).
 * - Multi-tab cards render accessible `role="tablist"` buttons with Arrow/Home/End navigation.
 * - YouTube iframes (`youtube-nocookie.com`) mount ONLY on click and unmount on tab switch.
 */
export function ProjectMedia({ projectTitle, tabs, resolvedMedia }: ProjectMediaProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [playingIndex, setPlayingIndex] = useState<number | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const panelId = useId();

  const safeIndex = tabs[activeIndex] ? activeIndex : 0;
  const activeTab = tabs[safeIndex];
  if (!activeTab) return null;

  const isVertical = activeTab.aspect === '9:16';
  const showTabList = tabs.length > 1;
  const mediaItem = activeTab.mediaId ? resolvedMedia[activeTab.mediaId] : undefined;
  const embedUrl =
    activeTab.kind === 'youtube' && activeTab.youtubeUrl
      ? getYouTubeEmbedUrl(activeTab.youtubeUrl, { autoplay: true })
      : null;
  const ytThumbs =
    activeTab.kind === 'youtube' && activeTab.youtubeUrl
      ? getYouTubeThumbnailUrls(activeTab.youtubeUrl)
      : null;

  const selectTab = (index: number, focus = false) => {
    setActiveIndex(index);
    setPlayingIndex(null);
    if (focus) {
      tabRefs.current[index]?.focus();
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!showTabList) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      selectTab((safeIndex + 1) % tabs.length, true);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      selectTab((safeIndex - 1 + tabs.length) % tabs.length, true);
    } else if (event.key === 'Home') {
      event.preventDefault();
      selectTab(0, true);
    } else if (event.key === 'End') {
      event.preventDefault();
      selectTab(tabs.length - 1, true);
    }
  };

  const backdropContent =
    activeTab.kind === 'image' && mediaItem ? (
      <Image
        src={mediaItem.url}
        alt=""
        fill
        sizes="(min-width: 1378px) 630px, 100vw"
        placeholder={mediaItem.blurDataUrl ? 'blur' : 'empty'}
        blurDataURL={mediaItem.blurDataUrl ?? undefined}
        className="object-cover"
      />
    ) : ytThumbs ? (
      <Image
        src={ytThumbs.fallback}
        alt=""
        fill
        sizes="(min-width: 1378px) 630px, 100vw"
        unoptimized
        className="object-cover"
      />
    ) : undefined;

  const tabGridClass =
    tabs.length === 2
      ? 'grid grid-cols-2 gap-[var(--projects-tabs-gap-mobile)] tablet:gap-[var(--projects-tabs-gap)]'
      : 'grid grid-cols-3 gap-[var(--projects-tabs-gap-mobile)] tablet:gap-[var(--projects-tabs-gap)]';

  return (
    <div className="flex flex-col gap-[var(--projects-tabs-gap)]">
      <div
        id={panelId}
        role={showTabList ? 'tabpanel' : undefined}
        aria-label={showTabList ? `${projectTitle} — ${activeTab.label}` : undefined}
      >
        <PreviewWindow
          label={formatWindowBarLabel(activeTab, tabs.length)}
          variant={isVertical ? 'vertical-over-blur' : 'landscape'}
          backdrop={isVertical ? backdropContent : undefined}
        >
          {activeTab.kind === 'image' && mediaItem ? (
            <div className="relative h-full w-full">
              <Image
                src={mediaItem.url}
                alt={mediaItem.alt || `${projectTitle} — ${activeTab.label}`}
                fill
                sizes="(min-width: 1378px) 630px, 100vw"
                placeholder={mediaItem.blurDataUrl ? 'blur' : 'empty'}
                blurDataURL={mediaItem.blurDataUrl ?? undefined}
                className="object-cover"
              />
            </div>
          ) : activeTab.kind === 'youtube' && activeTab.youtubeUrl ? (
            playingIndex === safeIndex && embedUrl ? (
              <iframe
                key={embedUrl}
                src={embedUrl}
                title={`${projectTitle} — ${activeTab.label}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="h-full w-full border-0"
              />
            ) : (
              <YouTubeFacade
                youtubeUrl={activeTab.youtubeUrl}
                title={`${projectTitle} — ${activeTab.label}`}
                onPlay={() => setPlayingIndex(safeIndex)}
              />
            )
          ) : null}
        </PreviewWindow>
      </div>

      {showTabList ? (
        <div
          role="tablist"
          aria-label={`${projectTitle} media`}
          onKeyDown={handleKeyDown}
          className={tabGridClass}
        >
          {tabs.map((tab, index) => {
            const isActive = index === safeIndex;
            return (
              <div
                key={`${tab.label}-${index}`}
                className="min-w-0"
                ref={(el) => {
                  tabRefs.current[index] = el?.querySelector('button') ?? null;
                }}
              >
                <MediaTab
                  role="tab"
                  ariaSelected={isActive}
                  ariaControls={panelId}
                  tabIndex={isActive ? 0 : -1}
                  label={tab.label}
                  active={isActive}
                  onClick={() => selectTab(index)}
                  className="tablet:min-h-[var(--projects-tab-min-h)] h-full min-h-[var(--projects-tab-min-h-mobile)]"
                />
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
