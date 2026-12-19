'use client';

import { useState } from 'react';

const VIEWPORTS = [
  { label: '1920', width: 1920, note: 'Desktop layout + Desktop type' },
  { label: '1440', width: 1440, note: 'Desktop layout + Desktop type' },
  { label: '1280', width: 1280, note: 'Tablet layout + Desktop type' },
  { label: '1024', width: 1024, note: 'Tablet layout + Tablet type' },
  { label: '900', width: 900, note: 'Tablet layout + Tablet type' },
  { label: '768', width: 768, note: 'Mobile layout + Mobile type' },
  { label: '390', width: 390, note: 'Mobile layout + Mobile type' },
] as const;

export function StyleguideFrame() {
  const [selected, setSelected] = useState<number | 'full'>(1440);
  const current = selected === 'full' ? null : VIEWPORTS.find((v) => v.width === selected);

  return (
    <div className="bg-ink flex min-h-screen flex-col">
      <div className="bg-nav-surface sticky top-0 z-50 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-rule-dark)] px-5 py-3 backdrop-blur-[var(--blur-nav)]">
        <div className="flex items-center gap-3">
          <span className="type-ui text-accent">Styleguide</span>
          <span className="type-meta text-muted">temporary · noindex</span>
          {current ? <span className="type-meta text-cream-70">({current.note})</span> : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelected('full')}
            className={`site-focus-ring type-ui rounded-[var(--radius-btn)] border px-3 py-1 ${
              selected === 'full'
                ? 'bg-accent text-ink border-[var(--color-border-button-accent)]'
                : 'text-cream border-[var(--color-rule-dark)] bg-transparent'
            }`}
          >
            Full
          </button>
          {VIEWPORTS.map((vp) => (
            <button
              key={vp.width}
              type="button"
              onClick={() => setSelected(vp.width)}
              className={`site-focus-ring type-ui rounded-[var(--radius-btn)] border px-3 py-1 ${
                selected === vp.width
                  ? 'bg-accent text-ink border-[var(--color-border-button-accent)]'
                  : 'text-cream border-[var(--color-rule-dark)] bg-transparent'
              }`}
            >
              {vp.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-1 justify-center overflow-x-auto bg-[var(--color-surface-tab-inactive)] p-4">
        <iframe
          title="Styleguide preview"
          src="/styleguide?embed=1"
          style={{
            width: selected === 'full' ? '100%' : `${selected}px`,
            minWidth: selected === 'full' ? undefined : `${selected}px`,
          }}
          className="bg-ink min-h-[calc(100vh-88px)] border border-[var(--color-rule-dark)]"
        />
      </div>
    </div>
  );
}
