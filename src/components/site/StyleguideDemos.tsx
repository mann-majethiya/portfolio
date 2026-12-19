'use client';

import { useState } from 'react';
import { MediaTab } from './MediaTab';
import { HeroSequence } from './HeroSequence';
import { PreviewWindow } from './PreviewWindow';

const SAMPLE_TABS = [
  { id: 'final', label: 'FINAL RENDER', windowLabel: 'FINAL RENDER / 03' },
  { id: 'base', label: 'BASE MODEL', windowLabel: 'BASE MODEL / 03' },
  { id: 'real', label: 'REAL STALL', windowLabel: 'REAL STALL / 03' },
] as const;

export function MediaTabDemo() {
  const [activeId, setActiveId] = useState<string>('final');
  const activeTab = SAMPLE_TABS.find((t) => t.id === activeId) ?? SAMPLE_TABS[0];

  return (
    <div className="flex flex-col gap-4">
      <PreviewWindow label={activeTab.windowLabel} variant="landscape">
        <div
          className={`flex h-full w-full items-center justify-center ${
            activeId === 'final'
              ? 'bg-accent/20 text-cream'
              : activeId === 'base'
                ? 'bg-muted/20 text-cream'
                : 'bg-paper/15 text-cream'
          }`}
        >
          <span className="type-ui">Sample 16:9 slot — {activeTab.label}</span>
        </div>
      </PreviewWindow>

      <div className="tablet:grid-cols-3 grid grid-cols-1 gap-3">
        {SAMPLE_TABS.map((tab) => (
          <MediaTab
            key={tab.id}
            label={tab.label}
            active={tab.id === activeId}
            onClick={() => setActiveId(tab.id)}
          />
        ))}
      </div>
    </div>
  );
}

export function HeroSequenceDemo() {
  const [runKey, setRunKey] = useState(0);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <button
          type="button"
          onClick={() => setRunKey((k) => k + 1)}
          className="site-focus-ring type-ui text-cream rounded-[var(--radius-pill)] border border-[var(--color-border-outline-pill)] px-5 py-2"
        >
          Replay Hero Sequence
        </button>
      </div>

      <div key={runKey} className="grid grid-cols-1 gap-3">
        <HeroSequence slot="slab">
          <div className="bg-accent type-ui text-ink inline-block px-4 py-2">
            Slab (y: -60, 0s / 1.0s)
          </div>
        </HeroSequence>
        <HeroSequence slot="greeting">
          <div className="type-script text-cream">Greeting (y: 24, 0.05s / 0.9s)</div>
        </HeroSequence>
        <HeroSequence slot="media">
          <div className="type-ui text-muted">Media (x: 40, 0.1s / 1.2s)</div>
        </HeroSequence>
        <HeroSequence slot="headline">
          <div className="type-group text-cream">HEADLINE (y: 40, 0.15s / 0.9s)</div>
        </HeroSequence>
        <HeroSequence slot="tagline">
          <div className="type-tagline text-cream-70">Tagline (y: 24, 0.35s / 0.9s)</div>
        </HeroSequence>
        <HeroSequence slot="cta">
          <div className="type-ui text-accent">CTA (y: 24, 0.45s / 0.9s)</div>
        </HeroSequence>
        <HeroSequence slot="sideIndex">
          <div className="type-ui text-cream">Side Index (fade, 0.7s / 1.0s)</div>
        </HeroSequence>
      </div>
    </div>
  );
}
