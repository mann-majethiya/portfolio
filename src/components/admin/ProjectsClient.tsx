'use client';

import { useMemo, useState } from 'react';
import type { MediaItem } from '@/actions/media';
import {
  bulkDeleteProjectsAction,
  bulkProjectsStatusAction,
  createProjectAction,
  reorderHomeProjectsAction,
  updateProjectAction,
} from '@/actions/projects';
import type { MediaTabJson, projects, SpecItemJson } from '@/db/schema';
import type { HomeGroupKey } from '@/lib/admin/projects-service';
import { getYouTubeThumbnailUrls } from '@/lib/youtube';
import { ConfirmDialog } from './ConfirmDialog';
import { Field } from './Field';
import { FormError } from './FormError';
import { HistoryDrawer } from './HistoryDrawer';
import { MediaPicker } from './MediaPicker';
import { MediaThumbnail } from './MediaThumbnail';
import { Select } from './Select';
import { DragHandleButton, SortableList } from './SortableList';
import { SubmitButton } from './SubmitButton';
import { Textarea } from './Textarea';
import { TextInput } from './TextInput';
import { useToast } from './Toast';

type ProjectRow = typeof projects.$inferSelect;

interface ProjectBundle {
  project: ProjectRow;
  disciplineIds: string[];
}

interface DisciplineOption {
  id: string;
  title: string;
  slug: string;
}

interface EditableTab extends MediaTabJson {
  id: string;
}

export function ProjectsClient({
  initialProjects,
  disciplines,
  initialMedia,
}: {
  initialProjects: ProjectBundle[];
  disciplines: DisciplineOption[];
  initialMedia: Record<string, MediaItem>;
}) {
  const toast = useToast();
  const [bundles, setBundles] = useState<ProjectBundle[]>(initialProjects);
  const [mediaMap, setMediaMap] = useState<Record<string, MediaItem>>(initialMedia);
  const [activeTab, setActiveTab] = useState<'list' | 'home-order'>('list');

  // Filters & bulk selection
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [groupFilter, setGroupFilter] = useState<'all' | 'none' | HomeGroupKey>('all');
  const [discFilter, setDiscFilter] = useState<string>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulking, setBulking] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  // Drawer form state (strictly public-rendered fields only!)
  const [drawer, setDrawer] = useState<{ mode: 'create' | 'edit'; bundle?: ProjectBundle } | null>(
    null,
  );
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [homeGroup, setHomeGroup] = useState<'' | HomeGroupKey>('');
  const [status, setStatus] = useState<'draft' | 'published'>('draft');
  const [discIds, setDiscIds] = useState<string[]>([]);
  const [tabs, setTabs] = useState<EditableTab[]>([]);
  const [specs, setSpecs] = useState<SpecItemJson[]>([]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // MediaPicker target for media-tab builder
  const [picker, setPicker] = useState<{
    tabId: string;
    field: 'mediaId' | 'posterMediaId';
    mode: 'image' | 'video';
  } | null>(null);

  const discById = useMemo(() => new Map(disciplines.map((d) => [d.id, d])), [disciplines]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bundles.filter(({ project, disciplineIds }) => {
      if (
        q &&
        !project.title.toLowerCase().includes(q) &&
        !project.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (statusFilter !== 'all' && project.status !== statusFilter) return false;
      if (groupFilter === 'none' && project.homeGroup !== null) return false;
      if (groupFilter !== 'all' && groupFilter !== 'none' && project.homeGroup !== groupFilter) {
        return false;
      }
      if (discFilter !== 'all' && !disciplineIds.includes(discFilter)) return false;
      return true;
    });
  }, [bundles, search, statusFilter, groupFilter, discFilter]);

  const openCreate = () => {
    setTitle('');
    setSubtitle('');
    setDescription('');
    setHomeGroup('');
    setStatus('draft');
    setDiscIds([]);
    setTabs([
      {
        id: `tab-${Date.now()}`,
        label: 'PREVIEW',
        kind: 'youtube',
        youtubeUrl: '',
        aspect: '16:9',
      },
    ]);
    setSpecs([]);
    setFormError(null);
    setDrawer({ mode: 'create' });
  };

  const openEdit = (bundle: ProjectBundle) => {
    const p = bundle.project;
    setTitle(p.title);
    setSubtitle(p.subtitle ?? '');
    setDescription(p.description);
    setHomeGroup((p.homeGroup as '' | HomeGroupKey) ?? '');
    setStatus(p.status);
    setDiscIds([...bundle.disciplineIds]);
    setTabs(
      p.mediaTabs.map((t, idx) => ({
        ...t,
        id: `tab-${p.id}-${idx}`,
      })),
    );
    setSpecs(p.specs ? p.specs.map((s) => ({ ...s })) : []);
    setFormError(null);
    setDrawer({ mode: 'edit', bundle });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!drawer) return;
    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        title,
        subtitle: subtitle || null,
        description,
        homeGroup: homeGroup || null,
        status,
        disciplineIds: discIds,
        mediaTabs: tabs.map(({ id: _omit, ...rest }) => {
          void _omit;
          return {
            label: rest.label,
            kind: rest.kind,
            mediaId: rest.kind === 'youtube' ? undefined : rest.mediaId,
            youtubeUrl: rest.kind === 'youtube' ? rest.youtubeUrl : undefined,
            posterMediaId: rest.posterMediaId,
            aspect: rest.aspect,
          };
        }),
        specs: specs.filter((s) => s.label.trim() && s.value.trim()),
      };
      const res =
        drawer.mode === 'create'
          ? await createProjectAction(payload)
          : await updateProjectAction({ id: drawer.bundle!.project.id, ...payload });
      if (!res.ok) {
        setFormError(res.error);
        return;
      }
      if (drawer.mode === 'create') {
        setBundles((prev) => [...prev, res.data]);
        toast.success(`Created project "${res.data.project.title}".`);
      } else {
        setBundles((prev) =>
          prev.map((b) => (b.project.id === res.data.project.id ? res.data : b)),
        );
        toast.success(`Updated project "${res.data.project.title}".`);
      }
      setDrawer(null);
    } finally {
      setSaving(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkStatus = async (nextStatus: 'draft' | 'published') => {
    const ids = [...selectedIds];
    if (ids.length === 0) return;
    setBulking(true);
    try {
      const res = await bulkProjectsStatusAction({ ids, status: nextStatus });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setBundles((prev) =>
        prev.map((b) =>
          ids.includes(b.project.id) ? { ...b, project: { ...b.project, status: nextStatus } } : b,
        ),
      );
      setSelectedIds(new Set());
      toast.success(
        `Updated ${ids.length} project${ids.length === 1 ? '' : 's'} to ${nextStatus}.`,
      );
    } finally {
      setBulking(false);
    }
  };

  const handleBulkDelete = async () => {
    const ids = [...selectedIds];
    if (ids.length === 0) return;
    setBulking(true);
    try {
      const res = await bulkDeleteProjectsAction({ ids });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setBundles((prev) => prev.filter((b) => !ids.includes(b.project.id)));
      setSelectedIds(new Set());
      setBulkDeleteOpen(false);
      toast.success(`Deleted ${ids.length} project${ids.length === 1 ? '' : 's'}.`);
    } finally {
      setBulking(false);
    }
  };

  const handleReorderHomeGroup = async (group: HomeGroupKey, nextProjects: ProjectRow[]) => {
    const orderedIds = nextProjects.map((p) => p.id);
    const orderMap = new Map(orderedIds.map((id, i) => [id, i + 1]));
    const prev = bundles;

    setBundles((cur) =>
      cur.map((b) =>
        orderMap.has(b.project.id)
          ? { ...b, project: { ...b.project, homeOrder: orderMap.get(b.project.id)! } }
          : b,
      ),
    );

    const res = await reorderHomeProjectsAction({ homeGroup: group, orderedIds });
    if (!res.ok) {
      setBundles(prev);
      toast.error(res.error);
      return;
    }
    toast.success(`Saved home order for ${group}.`);
  };

  const homeGroupItems = (group: HomeGroupKey) =>
    bundles
      .filter((b) => b.project.homeGroup === group)
      .map((b) => b.project)
      .sort((a, b) => (a.homeOrder ?? 999) - (b.homeOrder ?? 999));

  const selectedArray = [...selectedIds];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">Projects</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Manage project cards, media tabs, discipline assignments, and home page group order.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="w-fit rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
        >
          + New project
        </button>
      </div>

      {/* Tabs */}
      <div role="tablist" className="flex gap-1.5 border-b border-neutral-200 pb-3">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'list'}
          onClick={() => setActiveTab('list')}
          className={`rounded-md px-3.5 py-2 text-sm font-medium ${
            activeTab === 'list'
              ? 'bg-neutral-900 text-white'
              : 'text-neutral-700 hover:bg-neutral-100'
          }`}
        >
          All projects ({bundles.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'home-order'}
          onClick={() => setActiveTab('home-order')}
          className={`rounded-md px-3.5 py-2 text-sm font-medium ${
            activeTab === 'home-order'
              ? 'bg-neutral-900 text-white'
              : 'text-neutral-700 hover:bg-neutral-100'
          }`}
        >
          Home page order
        </button>
      </div>

      {activeTab === 'list' ? (
        <>
          {/* Filters */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <TextInput
              type="search"
              placeholder="Search title or description..."
              aria-label="Search projects"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'published' | 'draft')}
            >
              <option value="all">All statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </Select>
            <Select
              aria-label="Filter by home group"
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value as 'all' | 'none' | HomeGroupKey)}
            >
              <option value="all">All home groups</option>
              <option value="3d-experiential">3D &amp; Experiential</option>
              <option value="motion-video">Motion &amp; Video</option>
              <option value="none">Not on home</option>
            </Select>
            <Select
              aria-label="Filter by discipline"
              value={discFilter}
              onChange={(e) => setDiscFilter(e.target.value)}
            >
              <option value="all">All disciplines</option>
              {disciplines.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title}
                </option>
              ))}
            </Select>
          </div>

          {/* Bulk action bar */}
          {selectedArray.length > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-neutral-300 bg-neutral-100 px-4 py-2.5 text-sm">
              <span className="font-medium text-neutral-900">{selectedArray.length} selected</span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={bulking}
                  onClick={() => void handleBulkStatus('published')}
                  className="rounded border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-900 hover:bg-emerald-100"
                >
                  Publish
                </button>
                <button
                  type="button"
                  disabled={bulking}
                  onClick={() => void handleBulkStatus('draft')}
                  className="rounded border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100"
                >
                  Unpublish
                </button>
                <button
                  type="button"
                  disabled={bulking}
                  onClick={() => setBulkDeleteOpen(true)}
                  className="rounded border border-red-200 bg-red-50 px-3 py-1 text-xs font-medium text-red-800 hover:bg-red-100"
                >
                  Delete
                </button>
              </div>
            </div>
          ) : null}

          {/* Table */}
          <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
            <table className="w-full min-w-[700px] divide-y divide-neutral-200 text-left text-sm">
              <thead className="bg-neutral-50 text-xs font-medium tracking-wide text-neutral-600 uppercase">
                <tr>
                  <th className="w-10 px-4 py-3">
                    <span className="sr-only">Select</span>
                  </th>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Home group</th>
                  <th className="px-4 py-3">Disciplines</th>
                  <th className="px-4 py-3">Tabs</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-sm text-neutral-500">
                      No matching projects.
                    </td>
                  </tr>
                ) : (
                  filtered.map((bundle) => {
                    const p = bundle.project;
                    return (
                      <tr key={p.id} className="hover:bg-neutral-50">
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            aria-label={`Select ${p.title}`}
                            checked={selectedIds.has(p.id)}
                            onChange={() => toggleSelect(p.id)}
                            className="size-4 accent-neutral-900"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-neutral-900">{p.title}</p>
                          {p.subtitle ? (
                            <p className="text-xs text-neutral-500">{p.subtitle}</p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                              p.status === 'published'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-neutral-600">{p.homeGroup ?? '—'}</td>
                        <td className="px-4 py-3 text-xs text-neutral-600">
                          {bundle.disciplineIds
                            .map((id) => discById.get(id)?.title)
                            .filter(Boolean)
                            .join(', ') || '—'}
                        </td>
                        <td className="px-4 py-3 text-xs text-neutral-600">{p.mediaTabs.length}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openEdit(bundle)}
                            className="rounded border border-neutral-300 bg-white px-3 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {(
            [
              { key: '3d-experiential', label: '3D & Experiential Design' },
              { key: 'motion-video', label: 'Motion Graphics & Video Production' },
            ] as const
          ).map(({ key, label }) => {
            const list = homeGroupItems(key);
            return (
              <div
                key={key}
                className="space-y-3 rounded-lg border border-neutral-200 bg-white p-5"
              >
                <h2 className="text-sm font-semibold text-neutral-900">
                  {label} ({list.length})
                </h2>
                {list.length === 0 ? (
                  <p className="py-4 text-xs text-neutral-500">No projects in this home group.</p>
                ) : (
                  <SortableList
                    items={list}
                    onReorder={(next) => void handleReorderHomeGroup(key, next)}
                  >
                    {({ item: p, index, handleProps }) => (
                      <div className="flex items-center justify-between gap-2 rounded border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <DragHandleButton {...handleProps} />
                          <span className="font-mono text-xs text-neutral-500">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <span className="truncate font-medium text-neutral-900">{p.title}</span>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            p.status === 'published'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {p.status}
                        </span>
                      </div>
                    )}
                  </SortableList>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit drawer */}
      {drawer ? (
        <div className="fixed inset-0 z-[70] flex justify-end bg-neutral-950/40">
          <button
            type="button"
            aria-label="Close drawer"
            onClick={() => setDrawer(null)}
            className="flex-1"
          />
          <aside className="flex h-full w-full max-w-2xl flex-col overflow-y-auto border-l border-neutral-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3.5">
              <h2 className="text-sm font-semibold text-neutral-900">
                {drawer.mode === 'create' ? 'New project' : `Edit ${drawer.bundle?.project.title}`}
              </h2>
              <div className="flex items-center gap-2">
                {drawer.mode === 'edit' && drawer.bundle ? (
                  <button
                    type="button"
                    onClick={() => setHistoryOpen(true)}
                    className="rounded border border-neutral-300 bg-white px-2 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
                  >
                    History
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setDrawer(null)}
                  className="rounded px-2 py-1 text-xs text-neutral-600 hover:bg-neutral-100"
                >
                  Close
                </button>
              </div>
            </div>

            <form onSubmit={handleSave} className="space-y-5 p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field id="p-title" label="Title" required>
                  <TextInput
                    id="p-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </Field>
                <Field id="p-subtitle" label="Subtitle">
                  <TextInput
                    id="p-subtitle"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                  />
                </Field>
              </div>

              <Field id="p-desc" label="Description (plain text)" required>
                <Textarea
                  id="p-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                />
              </Field>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field id="p-home" label="Home page group">
                  <Select
                    id="p-home"
                    value={homeGroup}
                    onChange={(e) => setHomeGroup(e.target.value as '' | HomeGroupKey)}
                  >
                    <option value="">Not shown on home page</option>
                    <option value="3d-experiential">3D &amp; Experiential Design</option>
                    <option value="motion-video">Motion Graphics &amp; Video Production</option>
                  </Select>
                </Field>
                <Field id="p-status" label="Status">
                  <Select
                    id="p-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'draft' | 'published')}
                  >
                    <option value="draft">Draft (hidden publicly)</option>
                    <option value="published">Published (live)</option>
                  </Select>
                </Field>
              </div>

              {/* Discipline assignment */}
              <div className="space-y-2 border-t border-neutral-200 pt-4">
                <span className="block text-sm font-medium text-neutral-800">Disciplines</span>
                <div className="flex flex-wrap gap-3">
                  {disciplines.map((d) => {
                    const checked = discIds.includes(d.id);
                    return (
                      <label
                        key={d.id}
                        className="inline-flex items-center gap-2 text-sm text-neutral-700"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setDiscIds((prev) =>
                              checked ? prev.filter((id) => id !== d.id) : [...prev, d.id],
                            )
                          }
                          className="size-4 accent-neutral-900"
                        />
                        {d.title}
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Media-tab builder */}
              <div className="space-y-3 border-t border-neutral-200 pt-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="block text-sm font-medium text-neutral-800">
                      Media tabs ({tabs.length})
                    </span>
                    <p className="text-xs text-neutral-500">
                      The preview window-bar label and tab count (e.g. FINAL RENDER / 02) are
                      derived automatically on the site.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setTabs((prev) => [
                        ...prev,
                        {
                          id: `tab-${Date.now()}`,
                          label: `TAB ${String(prev.length + 1).padStart(2, '0')}`,
                          kind: 'image',
                          aspect: '16:9',
                        },
                      ])
                    }
                    className="rounded border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
                  >
                    + Add tab
                  </button>
                </div>

                <SortableList items={tabs} onReorder={setTabs} className="space-y-3">
                  {({ item: tab, index, handleProps }) => {
                    const ytThumb =
                      tab.kind === 'youtube' && tab.youtubeUrl
                        ? getYouTubeThumbnailUrls(tab.youtubeUrl)
                        : null;
                    return (
                      <div className="space-y-3 rounded-md border border-neutral-200 bg-neutral-50 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <DragHandleButton {...handleProps} />
                            <span className="font-mono text-xs text-neutral-500">
                              Tab {index + 1}
                            </span>
                          </div>
                          {tabs.length > 1 ? (
                            <button
                              type="button"
                              onClick={() => setTabs((prev) => prev.filter((t) => t.id !== tab.id))}
                              className="text-xs text-red-700 hover:underline"
                            >
                              Remove
                            </button>
                          ) : null}
                        </div>

                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                          <TextInput
                            aria-label={`Tab ${index + 1} label`}
                            placeholder="Label (e.g. FINAL RENDER)"
                            value={tab.label}
                            onChange={(e) =>
                              setTabs((prev) =>
                                prev.map((t) =>
                                  t.id === tab.id ? { ...t, label: e.target.value } : t,
                                ),
                              )
                            }
                          />
                          <Select
                            aria-label={`Tab ${index + 1} kind`}
                            value={tab.kind}
                            onChange={(e) => {
                              const nextKind = e.target.value as 'image' | 'youtube' | 'video';
                              setTabs((prev) =>
                                prev.map((t) =>
                                  t.id === tab.id
                                    ? {
                                        id: t.id,
                                        label: t.label,
                                        kind: nextKind,
                                        aspect: t.aspect,
                                        youtubeUrl: nextKind === 'youtube' ? '' : undefined,
                                        mediaId: undefined,
                                        posterMediaId: t.posterMediaId,
                                      }
                                    : t,
                                ),
                              );
                            }}
                          >
                            <option value="image">Image</option>
                            <option value="youtube">YouTube URL</option>
                            <option value="video">Uploaded Video</option>
                          </Select>
                          <Select
                            aria-label={`Tab ${index + 1} aspect`}
                            value={tab.aspect}
                            onChange={(e) =>
                              setTabs((prev) =>
                                prev.map((t) =>
                                  t.id === tab.id
                                    ? { ...t, aspect: e.target.value as '16:9' | '9:16' }
                                    : t,
                                ),
                              )
                            }
                          >
                            <option value="16:9">16:9 landscape</option>
                            <option value="9:16">9:16 vertical</option>
                          </Select>
                        </div>

                        {tab.kind === 'youtube' ? (
                          <div className="space-y-2">
                            <TextInput
                              aria-label={`Tab ${index + 1} YouTube URL`}
                              placeholder="https://www.youtube.com/watch?v=..."
                              value={tab.youtubeUrl ?? ''}
                              onChange={(e) =>
                                setTabs((prev) =>
                                  prev.map((t) =>
                                    t.id === tab.id ? { ...t, youtubeUrl: e.target.value } : t,
                                  ),
                                )
                              }
                            />
                            {ytThumb ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={ytThumb.fallback}
                                alt="YouTube thumbnail preview"
                                className="h-20 rounded border border-neutral-200 object-cover"
                              />
                            ) : tab.youtubeUrl ? (
                              <p className="text-xs text-red-700">Invalid YouTube URL.</p>
                            ) : null}
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-3">
                            <div className="size-14 overflow-hidden rounded border border-neutral-200 bg-white">
                              {tab.mediaId && mediaMap[tab.mediaId] ? (
                                <MediaThumbnail item={mediaMap[tab.mediaId]!} />
                              ) : null}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setPicker({
                                  tabId: tab.id,
                                  field: 'mediaId',
                                  mode: tab.kind === 'video' ? 'video' : 'image',
                                })
                              }
                              className="rounded border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
                            >
                              {tab.kind === 'video' ? 'Choose video' : 'Choose image'}
                            </button>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-600">
                          <span>Optional poster:</span>
                          {tab.posterMediaId && mediaMap[tab.posterMediaId] ? (
                            <span className="rounded bg-neutral-200 px-1.5 py-0.5">
                              {mediaMap[tab.posterMediaId]!.filename}
                            </span>
                          ) : null}
                          <button
                            type="button"
                            onClick={() =>
                              setPicker({ tabId: tab.id, field: 'posterMediaId', mode: 'image' })
                            }
                            className="underline hover:text-neutral-900"
                          >
                            {tab.posterMediaId ? 'Change poster' : 'Set poster'}
                          </button>
                          {tab.posterMediaId ? (
                            <button
                              type="button"
                              onClick={() =>
                                setTabs((prev) =>
                                  prev.map((t) =>
                                    t.id === tab.id ? { ...t, posterMediaId: undefined } : t,
                                  ),
                                )
                              }
                              className="text-red-700 hover:underline"
                            >
                              Clear
                            </button>
                          ) : null}
                        </div>
                      </div>
                    );
                  }}
                </SortableList>
              </div>

              {/* Collapsed Advanced: specs */}
              <details className="rounded-md border border-neutral-200 bg-neutral-50 p-3">
                <summary className="cursor-pointer text-sm font-medium text-neutral-800">
                  Advanced: specs ({specs.length})
                </summary>
                <div className="mt-3 space-y-2">
                  {specs.map((spec, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <TextInput
                        aria-label={`Spec label ${idx + 1}`}
                        placeholder="Label"
                        value={spec.label}
                        onChange={(e) => {
                          const next = [...specs];
                          next[idx] = { ...next[idx]!, label: e.target.value };
                          setSpecs(next);
                        }}
                      />
                      <TextInput
                        aria-label={`Spec value ${idx + 1}`}
                        placeholder="Value"
                        value={spec.value}
                        onChange={(e) => {
                          const next = [...specs];
                          next[idx] = { ...next[idx]!, value: e.target.value };
                          setSpecs(next);
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setSpecs(specs.filter((_, i) => i !== idx))}
                        className="text-xs text-red-700 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setSpecs([...specs, { label: '', value: '' }])}
                    className="rounded border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
                  >
                    + Add spec row
                  </button>
                </div>
              </details>

              <FormError message={formError} />
              <SubmitButton isPending={saving}>Save project</SubmitButton>
            </form>
          </aside>
        </div>
      ) : null}

      <MediaPicker
        open={picker !== null}
        onClose={() => setPicker(null)}
        imagesOnly={picker?.mode === 'image'}
        videoOnly={picker?.mode === 'video'}
        title={picker?.mode === 'video' ? 'Choose video' : 'Choose image'}
        onSelect={(item) => {
          if (!picker) return;
          setMediaMap((prev) => ({ ...prev, [item.id]: item }));
          setTabs((prev) =>
            prev.map((t) => (t.id === picker.tabId ? { ...t, [picker.field]: item.id } : t)),
          );
        }}
      />

      <ConfirmDialog
        open={bulkDeleteOpen}
        title="Delete selected projects"
        description={`This will permanently delete ${selectedArray.length} selected project(s) and their discipline links.`}
        confirmLabel="Delete selected"
        isPending={bulking}
        onConfirm={() => void handleBulkDelete()}
        onCancel={() => setBulkDeleteOpen(false)}
      />

      {drawer?.bundle ? (
        <HistoryDrawer
          open={historyOpen}
          onClose={() => setHistoryOpen(false)}
          entityType="project"
          entityId={drawer.bundle.project.id}
          title="Project revision history"
          onRestored={() => window.location.reload()}
        />
      ) : null}
    </div>
  );
}
