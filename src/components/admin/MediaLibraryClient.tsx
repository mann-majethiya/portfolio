'use client';

import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';
import {
  deleteMedia,
  getMediaUsageAction,
  listMediaAction,
  updateMedia,
  type ListMediaResult,
  type MediaItem,
} from '@/actions/media';
import type { MediaUsageItem } from '@/lib/media-usage';
import { uploadMediaFile } from '@/lib/media-upload-client';
import {
  formatFileSize,
  getMediaAcceptAttribute,
  isImageMime,
  type MediaFilterType,
} from '@/lib/media-validation';
import { ConfirmDialog } from './ConfirmDialog';
import { Field } from './Field';
import { FormError } from './FormError';
import { MediaPicker } from './MediaPicker';
import { MediaThumbnail } from './MediaThumbnail';
import { Select } from './Select';
import { SubmitButton } from './SubmitButton';
import { Textarea } from './Textarea';
import { TextInput } from './TextInput';
import { useToast } from './Toast';
import { useUnsavedChanges } from './useUnsavedChanges';

interface UploadQueueItem {
  id: string;
  name: string;
  progress: number;
  status: 'uploading' | 'done' | 'error';
  error?: string;
}

const FILTER_TABS: { value: MediaFilterType; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'image', label: 'Images' },
  { value: 'svg', label: 'SVG' },
  { value: 'video', label: 'Video' },
  { value: 'pdf', label: 'PDF' },
];

export function MediaLibraryClient({ initialData }: { initialData: ListMediaResult }) {
  const toast = useToast();
  const [items, setItems] = useState<MediaItem[]>(initialData.items);
  const [total, setTotal] = useState(initialData.total);
  const [page, setPage] = useState(initialData.page);
  const [pageSize] = useState(initialData.pageSize);
  const [usedIds, setUsedIds] = useState<Set<string>>(() => new Set(initialData.usedIds));
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<MediaFilterType>('all');
  const [loading, setLoading] = useState(false);

  // Drag-and-drop upload queue
  const [isDragging, setIsDragging] = useState(false);
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Detail drawer state
  const [selected, setSelected] = useState<MediaItem | null>(null);
  const [editFilename, setEditFilename] = useState('');
  const [editAlt, setEditAlt] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [usage, setUsage] = useState<MediaUsageItem[]>([]);
  const [usageLoading, setUsageLoading] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const [replaceProgress, setReplaceProgress] = useState(0);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);

  // Delete confirm dialog
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Reusable MediaPicker demo
  const [pickerDemoOpen, setPickerDemoOpen] = useState(false);

  const isDirty = Boolean(
    selected && (editFilename !== selected.filename || editAlt !== selected.alt),
  );
  useUnsavedChanges(isDirty);

  const refresh = useCallback(
    async (opts?: { search?: string; type?: MediaFilterType; page?: number }) => {
      setLoading(true);
      try {
        const res = await listMediaAction({
          search: opts?.search ?? search,
          type: opts?.type ?? filterType,
          page: opts?.page ?? page,
        });
        if (res.ok) {
          setItems(res.data.items);
          setTotal(res.data.total);
          setUsedIds(new Set(res.data.usedIds));
        } else {
          toast.error(res.error);
        }
      } finally {
        setLoading(false);
      }
    },
    [search, filterType, page, toast],
  );

  // Debounced search/filter/page reload (skip very first mount)
  const didMountRef = useRef(false);
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    const timer = window.setTimeout(() => {
      void refresh({ search, type: filterType, page });
    }, 180);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, filterType, page]);

  const openDetail = async (item: MediaItem) => {
    setSelected(item);
    setEditFilename(item.filename);
    setEditAlt(item.alt);
    setSaveError(null);
    setUsage([]);
    setUsageLoading(true);
    try {
      const res = await getMediaUsageAction({ id: item.id });
      if (res.ok) {
        setUsage(res.data);
      }
    } finally {
      setUsageLoading(false);
    }
  };

  const closeDetail = () => {
    if (isDirty && !window.confirm('You have unsaved changes. Discard them?')) {
      return;
    }
    setSelected(null);
    setSaveError(null);
  };

  const handleFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    const batch: UploadQueueItem[] = files.map((file, i) => ({
      id: `${Date.now()}-${i}-${file.name}`,
      name: file.name,
      progress: 0,
      status: 'uploading',
    }));
    setUploadQueue((prev) => [...batch, ...prev]);

    for (let i = 0; i < files.length; i++) {
      const file = files[i]!;
      const qid = batch[i]!.id;

      const result = await uploadMediaFile(file, {
        onProgress: (percentage) => {
          setUploadQueue((prev) =>
            prev.map((q) => (q.id === qid ? { ...q, progress: percentage } : q)),
          );
        },
      });

      if (result.ok) {
        setUploadQueue((prev) =>
          prev.map((q) => (q.id === qid ? { ...q, progress: 100, status: 'done' } : q)),
        );
        toast.success(`Uploaded ${result.media.filename}`);
      } else {
        setUploadQueue((prev) =>
          prev.map((q) => (q.id === qid ? { ...q, status: 'error', error: result.error } : q)),
        );
        toast.error(result.error);
      }
    }

    await refresh({ page: 1 });
    setPage(1);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (event.dataTransfer.files?.length) {
      void handleFiles(event.dataTransfer.files);
    }
  };

  const handleSaveDetail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;

    if (isImageMime(selected.mime) && !editAlt.trim()) {
      setSaveError('Alt text is required for images to mark this asset complete.');
      return;
    }

    setSaving(true);
    setSaveError(null);
    try {
      const res = await updateMedia({
        id: selected.id,
        filename: editFilename.trim(),
        alt: editAlt.trim(),
      });
      if (!res.ok) {
        setSaveError(res.error);
        toast.error(res.error);
        return;
      }
      setSelected(res.data);
      setEditFilename(res.data.filename);
      setEditAlt(res.data.alt);
      setItems((prev) => prev.map((it) => (it.id === res.data.id ? res.data : it)));
      toast.success('Media details saved.');
    } finally {
      setSaving(false);
    }
  };

  const handleReplaceFile = async (file: File | undefined) => {
    if (!file || !selected) return;
    setReplacing(true);
    setReplaceProgress(0);
    try {
      const result = await uploadMediaFile(file, {
        replaceId: selected.id,
        onProgress: setReplaceProgress,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setSelected(result.media);
      setEditFilename(result.media.filename);
      setItems((prev) => prev.map((it) => (it.id === result.media.id ? result.media : it)));
      toast.success(`Replaced file with ${result.media.filename}.`);
    } finally {
      setReplacing(false);
      setReplaceProgress(0);
      if (replaceInputRef.current) replaceInputRef.current.value = '';
    }
  };

  const handleConfirmDelete = async () => {
    if (!selected) return;
    setDeleting(true);
    try {
      const res = await deleteMedia({ id: selected.id });
      if (!res.ok) {
        toast.error(res.error);
        setDeleteOpen(false);
        return;
      }
      toast.success(`Deleted ${selected.filename}.`);
      setDeleteOpen(false);
      setSelected(null);
      await refresh();
    } finally {
      setDeleting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">Media library</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Upload, edit alt text, replace, and inspect usage for all portfolio assets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPickerDemoOpen(true)}
            className="rounded-md border border-neutral-300 bg-white px-3.5 py-2 text-sm font-medium text-neutral-700 transition hover:bg-neutral-100"
          >
            Open MediaPicker demo
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-800"
          >
            Upload files
          </button>
        </div>
      </div>

      {/* Drag-and-drop upload zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-lg border-2 border-dashed px-6 py-8 text-center transition ${
          isDragging ? 'border-neutral-900 bg-neutral-100' : 'border-neutral-300 bg-white'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={getMediaAcceptAttribute(false)}
          className="hidden"
          onChange={(e) => {
            if (e.target.files) void handleFiles(e.target.files);
          }}
        />
        <p className="text-sm font-medium text-neutral-900">Drag and drop files here to upload</p>
        <p className="mt-1 text-xs text-neutral-500">
          Images (JPG, PNG, WebP, AVIF, GIF, SVG — max 15 MB) · PDF (max 20 MB) · Video (MP4, WebM —
          max 100 MB)
        </p>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="mt-3 rounded-md border border-neutral-300 bg-white px-3.5 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
        >
          Browse files
        </button>
      </div>

      {/* Upload queue */}
      {uploadQueue.length > 0 ? (
        <div className="space-y-2 rounded-lg border border-neutral-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold tracking-wide text-neutral-600 uppercase">
              Uploads
            </h2>
            <button
              type="button"
              onClick={() => setUploadQueue((prev) => prev.filter((q) => q.status === 'uploading'))}
              className="text-xs text-neutral-500 hover:text-neutral-900"
            >
              Clear finished
            </button>
          </div>
          <ul className="space-y-2">
            {uploadQueue.map((q) => (
              <li key={q.id} className="space-y-1 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium text-neutral-800">{q.name}</span>
                  <span
                    className={
                      q.status === 'error'
                        ? 'text-red-700'
                        : q.status === 'done'
                          ? 'text-emerald-700'
                          : 'text-neutral-500'
                    }
                  >
                    {q.status === 'error'
                      ? 'Failed'
                      : q.status === 'done'
                        ? 'Done'
                        : `${q.progress}%`}
                  </span>
                </div>
                {q.status === 'uploading' ? (
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200">
                    <div
                      className="h-full bg-neutral-900 transition-all"
                      style={{ width: `${q.progress}%` }}
                    />
                  </div>
                ) : null}
                {q.error ? <p className="text-red-700">{q.error}</p> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Search & filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter media by type">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={filterType === tab.value}
              onClick={() => {
                setFilterType(tab.value);
                setPage(1);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                filterType === tab.value
                  ? 'bg-neutral-900 text-white'
                  : 'border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex w-full items-center gap-2 sm:w-72">
          <TextInput
            type="search"
            placeholder="Search filename or alt..."
            aria-label="Search media library"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <Select
            className="sr-only"
            aria-hidden="true"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as MediaFilterType)}
          >
            {FILTER_TABS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <p className="py-12 text-center text-sm text-neutral-500">Loading media...</p>
      ) : items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-neutral-300 bg-white p-12 text-center">
          <p className="text-sm font-medium text-neutral-900">No media files found</p>
          <p className="mt-1 text-xs text-neutral-500">
            Upload a file or try clearing your search and filters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
          {items.map((item) => {
            const missingAlt = isImageMime(item.mime) && !item.alt.trim();
            const inUse = usedIds.has(item.id);

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => void openDetail(item)}
                className={`group overflow-hidden rounded-lg border bg-white text-left transition hover:border-neutral-900 focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:outline-none ${
                  selected?.id === item.id
                    ? 'border-neutral-900 ring-2 ring-neutral-900/15'
                    : 'border-neutral-200'
                }`}
              >
                <div className="relative aspect-square w-full overflow-hidden bg-neutral-100">
                  <MediaThumbnail item={item} />
                  <div className="absolute top-1.5 left-1.5 flex flex-wrap gap-1">
                    {missingAlt ? (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                        Missing alt
                      </span>
                    ) : null}
                    {inUse ? (
                      <span className="rounded bg-neutral-900/80 px-1.5 py-0.5 text-[10px] font-medium text-white">
                        In use
                      </span>
                    ) : null}
                  </div>
                </div>
                <div className="space-y-0.5 px-2.5 py-2">
                  <p className="truncate text-xs font-medium text-neutral-900">{item.filename}</p>
                  <p className="text-[11px] text-neutral-500">{formatFileSize(item.size)}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 ? (
        <div className="flex items-center justify-between border-t border-neutral-200 pt-4 text-xs text-neutral-600">
          <span>
            Page {page} of {totalPages} ({total} files)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded border border-neutral-300 bg-white px-3 py-1.5 hover:bg-neutral-100 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded border border-neutral-300 bg-white px-3 py-1.5 hover:bg-neutral-100 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      ) : null}

      {/* Detail Drawer */}
      {selected ? (
        <div className="fixed inset-0 z-[70] flex justify-end bg-neutral-950/40">
          <button
            type="button"
            aria-label="Close detail drawer"
            onClick={closeDetail}
            className="flex-1"
          />
          <aside className="flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-neutral-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3.5">
              <h2 className="text-sm font-semibold text-neutral-900">Media details</h2>
              <button
                type="button"
                onClick={closeDetail}
                className="rounded-md px-2 py-1 text-xs font-medium text-neutral-600 hover:bg-neutral-100"
              >
                Close
              </button>
            </div>

            <div className="flex-1 space-y-5 p-5">
              {/* Preview */}
              <div className="aspect-video w-full overflow-hidden rounded-md border border-neutral-200 bg-neutral-100">
                <MediaThumbnail item={selected} />
              </div>

              {/* Technical metadata */}
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-md border border-neutral-200 bg-neutral-50 p-3 text-xs">
                <div>
                  <dt className="text-neutral-500">MIME</dt>
                  <dd className="font-medium break-all text-neutral-900">{selected.mime}</dd>
                </div>
                <div>
                  <dt className="text-neutral-500">Size</dt>
                  <dd className="font-medium text-neutral-900">{formatFileSize(selected.size)}</dd>
                </div>
                <div>
                  <dt className="text-neutral-500">Dimensions</dt>
                  <dd className="font-medium text-neutral-900">
                    {selected.width && selected.height
                      ? `${selected.width} × ${selected.height} px`
                      : '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-neutral-500">Path</dt>
                  <dd className="truncate font-medium text-neutral-900" title={selected.pathname}>
                    {selected.pathname}
                  </dd>
                </div>
              </dl>

              {/* Blob URL */}
              <div className="space-y-1">
                <label className="block text-xs font-medium text-neutral-600">Blob URL</label>
                <div className="flex gap-2">
                  <input
                    readOnly
                    value={selected.url}
                    aria-label="Blob URL"
                    className="min-w-0 flex-1 rounded-md border border-neutral-300 bg-neutral-50 px-2.5 py-1.5 text-xs text-neutral-700"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(selected.url);
                      toast.info('URL copied to clipboard.');
                    }}
                    className="shrink-0 rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
                  >
                    Copy
                  </button>
                </div>
              </div>

              {/* Edit form */}
              <form
                onSubmit={handleSaveDetail}
                className="space-y-4 border-t border-neutral-200 pt-4"
              >
                <Field id="media-filename" label="Display filename" required>
                  <TextInput
                    id="media-filename"
                    value={editFilename}
                    onChange={(e) => setEditFilename(e.target.value)}
                    required
                  />
                </Field>

                <Field
                  id="media-alt"
                  label="Alt text"
                  required={isImageMime(selected.mime)}
                  description={
                    isImageMime(selected.mime)
                      ? 'Required for images so the portfolio stays accessible.'
                      : 'Optional label for non-image files.'
                  }
                >
                  <Textarea
                    id="media-alt"
                    rows={3}
                    value={editAlt}
                    onChange={(e) => setEditAlt(e.target.value)}
                    placeholder={
                      isImageMime(selected.mime) ? 'Describe what is shown in the image...' : ''
                    }
                  />
                </Field>

                <FormError message={saveError} />

                <div className="flex items-center gap-2">
                  <SubmitButton isPending={saving} disabled={!isDirty && !saveError}>
                    Save changes
                  </SubmitButton>
                  {isDirty ? <span className="text-xs text-amber-700">Unsaved changes</span> : null}
                </div>
              </form>

              {/* Used in list */}
              <div className="space-y-2 border-t border-neutral-200 pt-4">
                <h3 className="text-xs font-semibold tracking-wide text-neutral-600 uppercase">
                  Used in
                </h3>
                {usageLoading ? (
                  <p className="text-xs text-neutral-500">Checking references...</p>
                ) : usage.length === 0 ? (
                  <p className="text-xs text-neutral-500">Not currently referenced anywhere.</p>
                ) : (
                  <ul className="space-y-1.5 text-xs">
                    {usage.map((u, idx) => (
                      <li
                        key={`${u.entity}-${u.location}-${idx}`}
                        className="rounded border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-neutral-800"
                      >
                        {u.location}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Replace & Delete */}
              <div className="flex flex-wrap items-center gap-2 border-t border-neutral-200 pt-4">
                <input
                  ref={replaceInputRef}
                  type="file"
                  accept={getMediaAcceptAttribute(false)}
                  className="hidden"
                  onChange={(e) => void handleReplaceFile(e.target.files?.[0])}
                />
                <button
                  type="button"
                  disabled={replacing}
                  onClick={() => replaceInputRef.current?.click()}
                  className="rounded-md border border-neutral-300 bg-white px-3.5 py-2 text-xs font-medium text-neutral-800 hover:bg-neutral-100 disabled:opacity-60"
                >
                  {replacing ? `Replacing ${replaceProgress}%` : 'Replace file'}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteOpen(true)}
                  className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-800 hover:bg-red-100"
                >
                  Delete
                </button>
              </div>
            </div>
          </aside>
        </div>
      ) : null}

      {/* Confirm delete dialog */}
      <ConfirmDialog
        open={deleteOpen}
        title="Delete media file"
        itemName={selected?.filename}
        description={
          usage.length > 0
            ? 'This file is currently in use and cannot be deleted:'
            : 'This will permanently delete the Blob file and database record for'
        }
        confirmLabel="Delete permanently"
        confirmDisabled={usage.length > 0 || usageLoading}
        isPending={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteOpen(false)}
      >
        {usage.length > 0 ? (
          <ul className="max-h-40 space-y-1 overflow-y-auto rounded-md border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
            {usage.map((u, idx) => (
              <li key={`${u.location}-${idx}`}>{u.location}</li>
            ))}
          </ul>
        ) : null}
      </ConfirmDialog>

      {/* MediaPicker demo */}
      <MediaPicker
        open={pickerDemoOpen}
        onClose={() => setPickerDemoOpen(false)}
        onSelect={(item) => {
          toast.info(`Picked: ${item.filename}`);
          void openDetail(item);
        }}
        title="MediaPicker demo"
      />
    </div>
  );
}
