'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { listMediaAction, type MediaItem } from '@/actions/media';
import { uploadMediaFile } from '@/lib/media-upload-client';
import { getMediaAcceptAttribute, type MediaFilterType } from '@/lib/media-validation';
import { MediaThumbnail } from './MediaThumbnail';
import { Select } from './Select';
import { TextInput } from './TextInput';
import { useToast } from './Toast';

export interface MediaPickerProps {
  open: boolean;
  onClose: () => void;
  onSelect: (item: MediaItem) => void;
  imagesOnly?: boolean;
  pdfOnly?: boolean;
  videoOnly?: boolean;
  title?: string;
}

/**
 * Reusable modal media picker for Settings, Pages, Disciplines, Projects, and Skills editors.
 * Supports searching, type filtering, `imagesOnly`, `pdfOnly`, `videoOnly`, and inline direct-to-Blob upload.
 */
export function MediaPicker({
  open,
  onClose,
  onSelect,
  imagesOnly = false,
  pdfOnly = false,
  videoOnly = false,
  title = 'Select media',
}: MediaPickerProps) {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [type, setType] = useState<MediaFilterType>(
    imagesOnly ? 'image' : pdfOnly ? 'pdf' : videoOnly ? 'video' : 'all',
  );
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [total, setTotal] = useState(0);
  const [pageSize, setPageSize] = useState(24);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const load = useCallback(
    async (opts: { search: string; type: MediaFilterType; page: number }) => {
      setLoading(true);
      try {
        const res = await listMediaAction({
          search: opts.search,
          type: pdfOnly
            ? 'pdf'
            : videoOnly
              ? 'video'
              : imagesOnly && opts.type !== 'svg'
                ? 'image'
                : opts.type,
          page: opts.page,
          imagesOnly,
          pdfOnly,
          videoOnly,
        });
        if (res.ok) {
          setItems(res.data.items);
          setTotal(res.data.total);
          setPageSize(res.data.pageSize);
        } else {
          toast.error(res.error);
        }
      } finally {
        setLoading(false);
      }
    },
    [imagesOnly, pdfOnly, videoOnly, toast],
  );

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      void load({ search, type, page });
    }, 150);
    return () => window.clearTimeout(timer);
  }, [open, search, type, page, load]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !uploading) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, uploading, onClose]);

  if (!open) return null;

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const handleInlineUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setUploadProgress(0);
    try {
      const result = await uploadMediaFile(file, {
        onProgress: setUploadProgress,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(`Uploaded ${result.media.filename}.`);
      onSelect(result.media);
      onClose();
    } finally {
      setUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-neutral-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="media-picker-title"
    >
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-neutral-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3.5">
          <div>
            <h2 id="media-picker-title" className="text-base font-semibold text-neutral-900">
              {title}
            </h2>
            {imagesOnly ? (
              <p className="text-xs text-neutral-500">Showing images only.</p>
            ) : pdfOnly ? (
              <p className="text-xs text-neutral-500">Showing PDF files only.</p>
            ) : videoOnly ? (
              <p className="text-xs text-neutral-500">Showing video files only.</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2.5 py-1 text-sm text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
          >
            Close
          </button>
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-3 border-b border-neutral-200 bg-neutral-50 px-5 py-3">
          <div className="min-w-48 flex-1">
            <TextInput
              type="search"
              placeholder="Search filename or alt text..."
              aria-label="Search media"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          {!imagesOnly && !pdfOnly && !videoOnly ? (
            <div className="w-36">
              <Select
                aria-label="Filter media type"
                value={type}
                onChange={(e) => {
                  setType(e.target.value as MediaFilterType);
                  setPage(1);
                }}
              >
                <option value="all">All types</option>
                <option value="image">Images</option>
                <option value="svg">SVG</option>
                <option value="video">Video</option>
                <option value="pdf">PDF</option>
              </Select>
            </div>
          ) : null}

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept={
                pdfOnly
                  ? 'application/pdf'
                  : videoOnly
                    ? 'video/mp4,video/webm'
                    : getMediaAcceptAttribute(imagesOnly)
              }
              className="hidden"
              onChange={(e) => void handleInlineUpload(e.target.files?.[0])}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="rounded-md bg-neutral-900 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:opacity-60"
            >
              {uploading ? `Uploading ${uploadProgress}%` : 'Upload new'}
            </button>
          </div>
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <p className="py-12 text-center text-sm text-neutral-500">Loading media...</p>
          ) : items.length === 0 ? (
            <p className="py-12 text-center text-sm text-neutral-500">No matching media found.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelect(item);
                    onClose();
                  }}
                  className="group overflow-hidden rounded-md border border-neutral-200 bg-white text-left transition hover:border-neutral-900 focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:outline-none"
                >
                  <div className="relative aspect-square w-full overflow-hidden bg-neutral-100">
                    <MediaThumbnail item={item} />
                    {item.mime.startsWith('image/') && !item.alt.trim() ? (
                      <span className="absolute top-1.5 left-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-900">
                        Missing alt
                      </span>
                    ) : null}
                  </div>
                  <div className="truncate px-2.5 py-2 text-xs font-medium text-neutral-800">
                    {item.filename}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer pagination */}
        <div className="flex items-center justify-between border-t border-neutral-200 px-5 py-3 text-xs text-neutral-600">
          <span>
            Page {page} of {totalPages} ({total} {total === 1 ? 'item' : 'items'})
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded border border-neutral-300 bg-white px-2.5 py-1 hover:bg-neutral-100 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded border border-neutral-300 bg-white px-2.5 py-1 hover:bg-neutral-100 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
