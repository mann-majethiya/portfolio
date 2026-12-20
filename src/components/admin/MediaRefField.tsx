'use client';

import { useState } from 'react';
import type { MediaItem } from '@/actions/media';
import type { MediaRef } from '@/lib/validators';
import { MediaPicker } from './MediaPicker';
import { MediaThumbnail } from './MediaThumbnail';
import { TextInput } from './TextInput';

export function MediaRefField({
  label,
  value,
  mediaMap,
  onMediaResolved,
  onChange,
  imagesOnly = true,
}: {
  label: string;
  value?: MediaRef;
  mediaMap: Record<string, MediaItem>;
  onMediaResolved: (item: MediaItem) => void;
  onChange: (next?: MediaRef) => void;
  imagesOnly?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const current = value?.mediaId ? mediaMap[value.mediaId] : undefined;

  return (
    <div className="space-y-2">
      <span className="block text-sm font-medium text-neutral-800">{label}</span>
      <div className="flex flex-wrap items-center gap-3">
        <div className="size-16 shrink-0 overflow-hidden rounded-md border border-neutral-200 bg-neutral-100">
          {current ? (
            <MediaThumbnail item={current} />
          ) : (
            <div className="flex h-full items-center justify-center text-[11px] text-neutral-400">
              None
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
          >
            {current ? 'Change image' : 'Choose image'}
          </button>
          {value?.mediaId ? (
            <button
              type="button"
              onClick={() => onChange(undefined)}
              className="rounded-md px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
            >
              Remove
            </button>
          ) : null}
        </div>
      </div>

      {value?.mediaId ? (
        <TextInput
          placeholder="Optional alt override (defaults to media library alt)"
          aria-label={`${label} alt override`}
          value={value.alt ?? ''}
          onChange={(e) => onChange({ mediaId: value.mediaId, alt: e.target.value || undefined })}
        />
      ) : null}

      <MediaPicker
        open={open}
        onClose={() => setOpen(false)}
        imagesOnly={imagesOnly}
        title={`Select ${label.toLowerCase()}`}
        onSelect={(item) => {
          onMediaResolved(item);
          onChange({ mediaId: item.id, alt: value?.alt });
        }}
      />
    </div>
  );
}
