'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { MediaItem } from '@/actions/media';
import {
  addSectionAction,
  checkAnchorNavWarningsAction,
  deleteSectionAction,
  duplicateSectionAction,
  publishPageAction,
  reorderSectionsAction,
  toggleSectionAction,
  unpublishPageAction,
  updatePageAction,
  updateSectionAction,
} from '@/actions/pages';
import type { pages, sections } from '@/db/schema';
import type { AnchorNavWarning } from '@/lib/admin/sections-service';
import { sectionAdminForms } from '@/sections/admin-forms';
import type { SectionType } from '@/sections/registry';
import { ConfirmDialog } from './ConfirmDialog';
import { Field } from './Field';
import { FormError } from './FormError';
import { HistoryDrawer } from './HistoryDrawer';
import { MediaPicker } from './MediaPicker';
import { MediaThumbnail } from './MediaThumbnail';
import { DragHandleButton, SortableList } from './SortableList';
import { SubmitButton } from './SubmitButton';
import { Switch } from './Switch';
import { Textarea } from './Textarea';
import { TextInput } from './TextInput';
import { useToast } from './Toast';

type PageRow = typeof pages.$inferSelect;
type SectionRow = typeof sections.$inferSelect;

interface RegistryMetaItem {
  type: SectionType;
  label: string;
  description: string;
}

function summarize(type: string, content: Record<string, unknown>): string {
  const s = (k: string) => (typeof content[k] === 'string' ? (content[k] as string).trim() : '');
  switch (type) {
    case 'hero':
      return s('headline') || s('greeting') || 'Hero intro';
    case 'about':
      return s('heading') || s('label') || 'About';
    case 'disciplines':
      return s('heading') || 'Live disciplines list';
    case 'selected-projects':
      return s('heading') || 'Live projects';
    case 'skills':
      return s('heading') || 'Live skill groups';
    case 'contact':
      return s('heading') || s('label') || 'Contact CTA';
    case 'footer':
      return 'Reads copyright & links from Settings > Footer';
    default:
      return type;
  }
}

export function PageEditorClient({
  initialPage,
  initialSections,
  initialMedia,
  registryMeta,
}: {
  initialPage: PageRow;
  initialSections: SectionRow[];
  initialMedia: Record<string, MediaItem>;
  registryMeta: RegistryMetaItem[];
}) {
  const toast = useToast();
  const [page, setPage] = useState<PageRow>(initialPage);
  const [sectionList, setSectionList] = useState<SectionRow[]>(initialSections);
  const [mediaMap, setMediaMap] = useState<Record<string, MediaItem>>(initialMedia);
  const [activeTab, setActiveTab] = useState<'sections' | 'seo'>('sections');

  // Page header & SEO state
  const [title, setTitle] = useState(initialPage.title);
  const [slug, setSlug] = useState(initialPage.slug);
  const [seoTitle, setSeoTitle] = useState(initialPage.seo?.title ?? '');
  const [seoDesc, setSeoDesc] = useState(initialPage.seo?.description ?? '');
  const [seoOgId, setSeoOgId] = useState<string | undefined>(initialPage.seo?.ogMediaId);
  const [seoNoindex, setSeoNoindex] = useState(Boolean(initialPage.seo?.noindex));
  const [savingPage, setSavingPage] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);
  const [ogPickerOpen, setOgPickerOpen] = useState(false);

  // Add section picker
  const [addOpen, setAddOpen] = useState(false);
  const [addingType, setAddingType] = useState<string | null>(null);

  // Edit section drawer
  const [editing, setEditing] = useState<SectionRow | null>(null);
  const [editAnchor, setEditAnchor] = useState('');
  const [savingSection, setSavingSection] = useState(false);
  const [sectionError, setSectionError] = useState<string | null>(null);
  const [anchorWarnings, setAnchorWarnings] = useState<AnchorNavWarning[]>([]);

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<SectionRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Publish / unpublish state
  const [publishing, setPublishing] = useState(false);
  const [publishProblems, setPublishProblems] = useState<string[]>([]);
  const [publishWarnings, setPublishWarnings] = useState<string[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);

  const handlePublish = async () => {
    setPublishing(true);
    setPublishProblems([]);
    setPublishWarnings([]);
    try {
      const res = await publishPageAction({ id: page.id });
      if (!res.ok) {
        const list = res.fieldErrors?.publish ?? [res.error];
        setPublishProblems(list);
        toast.error('Cannot publish page — see problems above.');
        return;
      }
      setPage(res.data.page);
      setPublishWarnings(res.data.warnings);
      toast.success(
        res.data.warnings.length > 0 ? 'Page published with warnings.' : 'Page published.',
      );
    } finally {
      setPublishing(false);
    }
  };

  const handleUnpublish = async () => {
    setPublishing(true);
    setPublishProblems([]);
    setPublishWarnings([]);
    try {
      const res = await unpublishPageAction({ id: page.id });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setPage(res.data.page);
      toast.info('Page unpublished (draft).');
    } finally {
      setPublishing(false);
    }
  };

  const isHome = page.slug === '/';
  const metaByType = new Map(registryMeta.map((m) => [m.type, m]));

  const handleSavePage = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPage(true);
    setPageError(null);
    try {
      const res = await updatePageAction({
        id: page.id,
        title: title.trim(),
        slug: isHome ? '/' : slug.trim(),
        seo: {
          title: seoTitle.trim() || undefined,
          description: seoDesc.trim() || undefined,
          ogMediaId: seoOgId || undefined,
          noindex: seoNoindex || undefined,
        },
      });
      if (!res.ok) {
        setPageError(res.error);
        toast.error(res.error);
        return;
      }
      setPage(res.data);
      setTitle(res.data.title);
      setSlug(res.data.slug);
      toast.success('Page saved.');
    } finally {
      setSavingPage(false);
    }
  };

  const handleAddSection = async (type: SectionType) => {
    setAddingType(type);
    try {
      const res = await addSectionAction({ pageId: page.id, type });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setSectionList((prev) => [...prev, res.data]);
      setAddOpen(false);
      toast.success(`Added ${metaByType.get(type)?.label ?? type} section.`);
    } finally {
      setAddingType(null);
    }
  };

  const handleReorder = async (next: SectionRow[]) => {
    const prev = sectionList;
    setSectionList(next);
    const res = await reorderSectionsAction({
      pageId: page.id,
      orderedIds: next.map((s) => s.id),
    });
    if (!res.ok) {
      setSectionList(prev);
      toast.error(res.error);
      return;
    }
    toast.success('Section order saved.');
  };

  const handleToggleVisible = async (sec: SectionRow, visible: boolean) => {
    setSectionList((prev) => prev.map((s) => (s.id === sec.id ? { ...s, visible } : s)));
    const res = await toggleSectionAction({ id: sec.id, visible });
    if (!res.ok) {
      setSectionList((prev) =>
        prev.map((s) => (s.id === sec.id ? { ...s, visible: sec.visible } : s)),
      );
      toast.error(res.error);
      return;
    }
    toast.info(visible ? 'Section shown.' : 'Section hidden.');
  };

  const handleDuplicate = async (sec: SectionRow) => {
    const res = await duplicateSectionAction({ id: sec.id });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    const idx = sectionList.findIndex((s) => s.id === sec.id);
    const next = [...sectionList];
    next.splice(idx + 1, 0, res.data);
    setSectionList(next);
    toast.success('Section duplicated.');
  };

  const handleDeleteSection = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await deleteSectionAction({ id: deleteTarget.id });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setSectionList((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      setDeleteTarget(null);
      toast.success('Section deleted.');
    } finally {
      setDeleting(false);
    }
  };

  const openEditor = async (sec: SectionRow) => {
    setEditing(sec);
    setEditAnchor(sec.anchor ?? '');
    setSectionError(null);
    setAnchorWarnings([]);
    if (sec.anchor) {
      const res = await checkAnchorNavWarningsAction({ anchor: sec.anchor });
      if (res.ok) setAnchorWarnings(res.data);
    }
  };

  const handleSaveSectionContent = async (content: Record<string, unknown>) => {
    if (!editing) return;
    setSavingSection(true);
    setSectionError(null);
    try {
      const res = await updateSectionAction({
        id: editing.id,
        anchor: editAnchor.trim() || null,
        content,
      });
      if (!res.ok) {
        setSectionError(res.error);
        toast.error(res.error);
        return;
      }
      setSectionList((prev) =>
        prev.map((s) => (s.id === res.data.section.id ? res.data.section : s)),
      );
      if (res.data.anchorWarnings.length > 0) {
        const list = res.data.anchorWarnings
          .map((w) => `${w.menu}: ${w.label} (${w.href})`)
          .join(', ');
        toast.info(`Anchor changed — check these links in Settings: ${list}`);
      } else {
        toast.success('Section saved.');
      }
      setEditing(null);
    } finally {
      setSavingSection(false);
    }
  };

  const ActiveForm =
    editing && editing.type in sectionAdminForms
      ? sectionAdminForms[editing.type as SectionType]
      : null;

  const anchorChangedFromOriginal = Boolean(
    editing?.anchor && editAnchor.trim().toLowerCase() !== editing.anchor.toLowerCase(),
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <Link href="/admin/pages" className="text-sm text-neutral-600 hover:text-neutral-900">
            ← Back to Pages
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">{page.title}</h1>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                page.status === 'published'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {page.status}
            </span>
          </div>
          <p className="mt-0.5 font-mono text-xs text-neutral-500">
            {isHome ? '/' : `/${page.slug}`} · Edits to published pages go live immediately
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/preview/${page.id}`}
            className="rounded-md border border-neutral-300 bg-white px-3.5 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-100"
          >
            Preview
          </Link>
          {page.status === 'published' ? (
            <Link
              href={isHome ? '/' : `/${page.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md border border-neutral-300 bg-white px-3.5 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-100"
            >
              View live
            </Link>
          ) : null}
          {page.status === 'draft' ? (
            <button
              type="button"
              disabled={publishing}
              onClick={() => void handlePublish()}
              className="rounded-md bg-emerald-700 px-3.5 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              {publishing ? 'Publishing...' : 'Publish'}
            </button>
          ) : !isHome ? (
            <button
              type="button"
              disabled={publishing}
              onClick={() => void handleUnpublish()}
              className="rounded-md border border-amber-300 bg-amber-50 px-3.5 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-60"
            >
              {publishing ? 'Working...' : 'Unpublish'}
            </button>
          ) : null}
          {activeTab === 'sections' ? (
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
            >
              + Add section
            </button>
          ) : null}
        </div>
      </div>

      {publishProblems.length > 0 ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900"
        >
          <p className="font-semibold">Fix these issues before publishing:</p>
          <ul className="mt-1 list-disc pl-5 text-xs">
            {publishProblems.map((prob, i) => (
              <li key={i}>{prob}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {publishWarnings.length > 0 ? (
        <div
          role="status"
          className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"
        >
          <p className="font-semibold">Published with warnings:</p>
          <ul className="mt-1 list-disc pl-5 text-xs">
            {publishWarnings.map((warn, i) => (
              <li key={i}>{warn}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Tabs */}
      <div role="tablist" className="flex gap-1.5 border-b border-neutral-200 pb-3">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'sections'}
          onClick={() => setActiveTab('sections')}
          className={`rounded-md px-3.5 py-2 text-sm font-medium ${
            activeTab === 'sections'
              ? 'bg-neutral-900 text-white'
              : 'text-neutral-700 hover:bg-neutral-100'
          }`}
        >
          Sections ({sectionList.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'seo'}
          onClick={() => setActiveTab('seo')}
          className={`rounded-md px-3.5 py-2 text-sm font-medium ${
            activeTab === 'seo'
              ? 'bg-neutral-900 text-white'
              : 'text-neutral-700 hover:bg-neutral-100'
          }`}
        >
          Page &amp; SEO
        </button>
      </div>

      {/* Sections tab */}
      {activeTab === 'sections' ? (
        sectionList.length === 0 ? (
          <div className="rounded-lg border border-dashed border-neutral-300 bg-white p-10 text-center">
            <p className="text-sm font-medium text-neutral-900">No sections yet</p>
            <p className="mt-1 text-xs text-neutral-500">
              Add a section to start building this page.
            </p>
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="mt-4 rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
            >
              + Add section
            </button>
          </div>
        ) : (
          <SortableList items={sectionList} onReorder={(next) => void handleReorder(next)}>
            {({ item: sec, handleProps }) => {
              const meta = metaByType.get(sec.type as SectionType);
              return (
                <div
                  className={`flex flex-col gap-3 rounded-lg border bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between ${
                    sec.visible
                      ? 'border-neutral-200'
                      : 'border-dashed border-neutral-300 opacity-70'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <DragHandleButton {...handleProps} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-neutral-900">
                          {meta?.label ?? sec.type}
                        </span>
                        {sec.anchor ? (
                          <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[11px] text-neutral-600">
                            #{sec.anchor}
                          </span>
                        ) : null}
                        {!sec.visible ? (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">
                            Hidden
                          </span>
                        ) : null}
                      </div>
                      <p className="truncate text-xs text-neutral-500">
                        {summarize(sec.type, sec.content)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 self-end sm:self-center">
                    <div className="flex items-center gap-1.5 pr-1">
                      <Switch
                        id={`vis-${sec.id}`}
                        label={`Toggle visibility for ${meta?.label ?? sec.type}`}
                        checked={sec.visible}
                        onChange={(v) => void handleToggleVisible(sec, v)}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => void openEditor(sec)}
                      className="rounded border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDuplicate(sec)}
                      className="rounded border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
                    >
                      Duplicate
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(sec)}
                      className="rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-800 hover:bg-red-100"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            }}
          </SortableList>
        )
      ) : null}

      {/* Page & SEO tab */}
      {activeTab === 'seo' ? (
        <form
          onSubmit={handleSavePage}
          className="max-w-2xl space-y-5 rounded-lg border border-neutral-200 bg-white p-6"
        >
          <Field id="page-title" label="Page title" required>
            <TextInput
              id="page-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </Field>

          <Field
            id="page-slug"
            label="Slug"
            required
            description={
              isHome
                ? 'The home page slug "/" cannot be changed.'
                : 'Lowercase letters, digits, and hyphens.'
            }
          >
            <TextInput
              id="page-slug"
              value={slug}
              readOnly={isHome}
              disabled={isHome}
              onChange={(e) => setSlug(e.target.value.toLowerCase())}
              required
            />
          </Field>

          <div className="space-y-4 border-t border-neutral-200 pt-4">
            <h2 className="text-sm font-semibold text-neutral-900">SEO metadata</h2>
            <Field
              id="seo-title"
              label="SEO title"
              description="Optional override. Falls back to the page title with Settings title template."
            >
              <TextInput
                id="seo-title"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
              />
            </Field>
            <Field
              id="seo-desc"
              label="Meta description"
              description="Optional override. Falls back to Settings > Default SEO description."
            >
              <Textarea
                id="seo-desc"
                value={seoDesc}
                onChange={(e) => setSeoDesc(e.target.value)}
              />
            </Field>

            <div className="space-y-2">
              <span className="block text-sm font-medium text-neutral-800">OG image override</span>
              <div className="flex flex-wrap items-center gap-3">
                <div className="h-16 w-28 overflow-hidden rounded-md border border-neutral-200 bg-neutral-100">
                  {seoOgId && mediaMap[seoOgId] ? (
                    <MediaThumbnail item={mediaMap[seoOgId]!} />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-neutral-400">
                      Default
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setOgPickerOpen(true)}
                  className="rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
                >
                  Choose image
                </button>
                {seoOgId ? (
                  <button
                    type="button"
                    onClick={() => setSeoOgId(undefined)}
                    className="rounded-md px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    Remove
                  </button>
                ) : null}
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Switch
                id="seo-noindex"
                label="Hide page from search engines (noindex)"
                checked={seoNoindex}
                onChange={setSeoNoindex}
              />
              <label htmlFor="seo-noindex" className="text-sm text-neutral-700">
                Noindex (hide from search engines)
              </label>
            </div>
          </div>

          <FormError message={pageError} />

          <SubmitButton isPending={savingPage}>Save Page &amp; SEO</SubmitButton>
        </form>
      ) : null}

      {/* Add section picker modal */}
      {addOpen ? (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-neutral-950/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-section-title"
        >
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-neutral-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="add-section-title" className="text-base font-semibold text-neutral-900">
                Add section
              </h2>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="text-xs text-neutral-500 hover:text-neutral-900"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {registryMeta.map((item) => (
                <button
                  key={item.type}
                  type="button"
                  disabled={addingType !== null}
                  onClick={() => void handleAddSection(item.type)}
                  className="rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-left transition hover:border-neutral-900 hover:bg-white disabled:opacity-60"
                >
                  <p className="text-sm font-semibold text-neutral-900">{item.label}</p>
                  <p className="mt-1 text-xs text-neutral-600">{item.description}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {/* Section edit drawer */}
      {editing ? (
        <div className="fixed inset-0 z-[70] flex justify-end bg-neutral-950/40">
          <button
            type="button"
            aria-label="Close section drawer"
            onClick={() => setEditing(null)}
            className="flex-1"
          />
          <aside className="flex h-full w-full max-w-lg flex-col overflow-y-auto border-l border-neutral-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3.5">
              <h2 className="text-sm font-semibold text-neutral-900">
                Edit {metaByType.get(editing.type as SectionType)?.label ?? editing.type}
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setHistoryOpen(true)}
                  className="rounded border border-neutral-300 bg-white px-2 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
                >
                  History
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded px-2 py-1 text-xs text-neutral-600 hover:bg-neutral-100"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="space-y-5 p-5">
              <Field
                id="section-anchor"
                label="Section anchor ID"
                description="Optional #id for menu links (lowercase letters, digits, hyphens)."
              >
                <TextInput
                  id="section-anchor"
                  placeholder="about"
                  value={editAnchor}
                  onChange={(e) => setEditAnchor(e.target.value.toLowerCase())}
                />
              </Field>

              {anchorChangedFromOriginal && anchorWarnings.length > 0 ? (
                <div
                  role="alert"
                  className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900"
                >
                  <p className="font-semibold">
                    Renaming &ldquo;#{editing.anchor}&rdquo; may break these links in Settings:
                  </p>
                  <ul className="mt-1 list-disc pl-4">
                    {anchorWarnings.map((w, i) => (
                      <li key={`${w.menu}-${w.href}-${i}`}>
                        {w.menu}: {w.label} ({w.href})
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <FormError message={sectionError} />

              <div className="border-t border-neutral-200 pt-4">
                {ActiveForm ? (
                  <ActiveForm
                    key={editing.id}
                    initialContent={editing.content}
                    mediaMap={mediaMap}
                    onMediaResolved={(item) =>
                      setMediaMap((prev) => ({ ...prev, [item.id]: item }))
                    }
                    onSubmit={handleSaveSectionContent}
                    isSaving={savingSection}
                  />
                ) : (
                  <p className="text-xs text-neutral-500">
                    No admin form registered for section type &ldquo;{editing.type}&rdquo;.
                  </p>
                )}
              </div>
            </div>
          </aside>
        </div>
      ) : null}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete section"
        itemName={
          deleteTarget
            ? (metaByType.get(deleteTarget.type as SectionType)?.label ?? deleteTarget.type)
            : undefined
        }
        description="This will remove the section from this page:"
        confirmLabel="Delete section"
        isPending={deleting}
        onConfirm={() => void handleDeleteSection()}
        onCancel={() => setDeleteTarget(null)}
      />

      <MediaPicker
        open={ogPickerOpen}
        onClose={() => setOgPickerOpen(false)}
        imagesOnly
        title="Choose page OG image"
        onSelect={(item) => {
          setMediaMap((prev) => ({ ...prev, [item.id]: item }));
          setSeoOgId(item.id);
        }}
      />

      {editing ? (
        <HistoryDrawer
          open={historyOpen}
          onClose={() => setHistoryOpen(false)}
          entityType="section"
          entityId={editing.id}
          title="Section revision history"
          onRestored={() => window.location.reload()}
        />
      ) : null}
    </div>
  );
}
