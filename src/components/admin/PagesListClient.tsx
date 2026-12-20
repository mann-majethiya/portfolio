'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  createPageAction,
  deletePageAction,
  publishPageAction,
  unpublishPageAction,
} from '@/actions/pages';
import type { PageListItem } from '@/lib/admin/pages-service';
import { ConfirmDialog } from './ConfirmDialog';
import { Field } from './Field';
import { FormError } from './FormError';
import { SubmitButton } from './SubmitButton';
import { TextInput } from './TextInput';
import { useToast } from './Toast';

export function PagesListClient({ initialPages }: { initialPages: PageListItem[] }) {
  const router = useRouter();
  const toast = useToast();
  const [pages, setPages] = useState<PageListItem[]>(initialPages);

  // Create modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [slugError, setSlugError] = useState<string | undefined>();

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState<PageListItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyPageId, setBusyPageId] = useState<string | null>(null);

  const handleTogglePublish = async (pg: PageListItem) => {
    setBusyPageId(pg.id);
    try {
      if (pg.status === 'published') {
        const res = await unpublishPageAction({ id: pg.id });
        if (!res.ok) {
          toast.error(res.error);
          return;
        }
        setPages((prev) => prev.map((p) => (p.id === pg.id ? { ...p, status: 'draft' } : p)));
        toast.info(`Unpublished "${pg.title}".`);
      } else {
        const res = await publishPageAction({ id: pg.id });
        if (!res.ok) {
          toast.error(res.error);
          return;
        }
        setPages((prev) => prev.map((p) => (p.id === pg.id ? { ...p, status: 'published' } : p)));
        if (res.data.warnings.length > 0) {
          toast.info(`Published with warnings: ${res.data.warnings.join(' ')}`);
        } else {
          toast.success(`Published "${pg.title}".`);
        }
      }
    } finally {
      setBusyPageId(null);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);
    setSlugError(undefined);
    try {
      const res = await createPageAction({ title: newTitle, slug: newSlug });
      if (!res.ok) {
        setCreateError(res.error);
        setSlugError(res.fieldErrors?.slug?.[0]);
        return;
      }
      toast.success(`Created page "${res.data.title}".`);
      setCreateOpen(false);
      setNewTitle('');
      setNewSlug('');
      router.push(`/admin/pages/${res.data.id}`);
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await deletePageAction({ id: deleteTarget.id });
      if (!res.ok) {
        toast.error(res.error);
        setDeleteOpenNull();
        return;
      }
      toast.success(`Deleted page "${deleteTarget.title}".`);
      setPages((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setDeleteOpenNull();
    } finally {
      setDeleting(false);
    }
  };

  const setDeleteOpenNull = () => setDeleteTarget(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">Pages</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Manage site pages, section stacks, and per-page SEO metadata.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setCreateError(null);
            setSlugError(undefined);
            setCreateOpen(true);
          }}
          className="w-fit rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-800"
        >
          + New page
        </button>
      </div>

      <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
        <table className="w-full min-w-[640px] divide-y divide-neutral-200 text-left text-sm">
          <thead className="bg-neutral-50 text-xs font-medium tracking-wide text-neutral-600 uppercase">
            <tr>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Sections</th>
              <th className="px-4 py-3">Last updated</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {pages.map((pg) => {
              const isHome = pg.slug === '/';
              return (
                <tr key={pg.id} className="hover:bg-neutral-50">
                  <td className="px-4 py-3 font-medium text-neutral-900">{pg.title}</td>
                  <td className="px-4 py-3 font-mono text-xs text-neutral-600">
                    {isHome ? '/' : `/${pg.slug}`}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                        pg.status === 'published'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {pg.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-neutral-700">{pg.sectionCount}</td>
                  <td className="px-4 py-3 text-xs text-neutral-500">
                    {new Date(pg.updatedAt).toISOString().slice(0, 16).replace('T', ' ')} UTC
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Link
                        href={`/preview/${pg.id}`}
                        className="rounded border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
                      >
                        Preview
                      </Link>
                      {pg.status === 'published' ? (
                        <Link
                          href={isHome ? '/' : `/${pg.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
                        >
                          View live
                        </Link>
                      ) : null}
                      {!(isHome && pg.status === 'published') ? (
                        <button
                          type="button"
                          disabled={busyPageId === pg.id}
                          onClick={() => void handleTogglePublish(pg)}
                          className="rounded border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-100 disabled:opacity-50"
                        >
                          {pg.status === 'published' ? 'Unpublish' : 'Publish'}
                        </button>
                      ) : null}
                      <Link
                        href={`/admin/pages/${pg.id}`}
                        className="rounded border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
                      >
                        Edit
                      </Link>
                      {!isHome ? (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(pg)}
                          className="rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-800 hover:bg-red-100"
                        >
                          Delete
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* New page dialog */}
      {createOpen ? (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-neutral-950/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-page-title"
        >
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md space-y-4 rounded-lg border border-neutral-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 id="new-page-title" className="text-base font-semibold text-neutral-900">
                New page
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="text-xs text-neutral-500 hover:text-neutral-900"
              >
                Close
              </button>
            </div>

            <Field id="new-page-title-input" label="Title" required>
              <TextInput
                id="new-page-title-input"
                value={newTitle}
                onChange={(e) => {
                  const val = e.target.value;
                  setNewTitle(val);
                  if (!newSlug) {
                    setNewSlug(
                      val
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '-')
                        .replace(/^-+|-+$/g, ''),
                    );
                  }
                }}
                placeholder="About Studio"
                required
              />
            </Field>

            <Field
              id="new-page-slug-input"
              label="Slug"
              required
              description="URL will be /<slug>. Lowercase letters, digits, and hyphens only."
              error={slugError}
            >
              <TextInput
                id="new-page-slug-input"
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value.toLowerCase())}
                placeholder="about-studio"
                required
              />
            </Field>

            <FormError message={createError} />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100"
              >
                Cancel
              </button>
              <SubmitButton isPending={creating} pendingLabel="Creating...">
                Create page
              </SubmitButton>
            </div>
          </form>
        </div>
      ) : null}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete page"
        itemName={deleteTarget?.title}
        description="This will permanently delete this page and all its sections:"
        confirmLabel="Delete page"
        isPending={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={setDeleteOpenNull}
      />
    </div>
  );
}
