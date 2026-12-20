'use client';

import { useState } from 'react';
import {
  addProjectToDisciplineAction,
  createDisciplineAction,
  deleteDisciplineAction,
  removeProjectFromDisciplineAction,
  reorderDisciplineProjectsAction,
  reorderDisciplinesAction,
  toggleDisciplineVisibleAction,
  updateDisciplineAction,
} from '@/actions/disciplines';
import type { disciplines } from '@/db/schema';
import { ConfirmDialog } from './ConfirmDialog';
import { Field } from './Field';
import { FormError } from './FormError';
import { HistoryDrawer } from './HistoryDrawer';
import { Select } from './Select';
import { DragHandleButton, SortableList } from './SortableList';
import { SubmitButton } from './SubmitButton';
import { Switch } from './Switch';
import { Textarea } from './Textarea';
import { TextInput } from './TextInput';
import { useToast } from './Toast';

type DisciplineRow = typeof disciplines.$inferSelect;

interface LinkedProject {
  id: string;
  projectId: string;
  title: string;
  status: 'draft' | 'published';
  sortOrder: number;
}

interface DisciplineBundle {
  id: string;
  discipline: DisciplineRow;
  projects: LinkedProject[];
}

interface ProjectOption {
  id: string;
  title: string;
  status: 'draft' | 'published';
}

export function DisciplinesClient({
  initialDisciplines,
  allProjects,
}: {
  initialDisciplines: Array<{ discipline: DisciplineRow; projects: LinkedProject[] }>;
  allProjects: ProjectOption[];
}) {
  const toast = useToast();
  const [items, setItems] = useState<DisciplineBundle[]>(() =>
    initialDisciplines.map((d) => ({ id: d.discipline.id, ...d })),
  );

  // Create / Edit drawer
  const [drawer, setDrawer] = useState<{
    mode: 'create' | 'edit';
    bundle?: DisciplineBundle;
  } | null>(null);
  const [slug, setSlug] = useState('');
  const [number, setNumber] = useState('');
  const [title, setTitle] = useState('');
  const [tagline, setTagline] = useState('');
  const [cardDesc, setCardDesc] = useState('');
  const [intro, setIntro] = useState('');
  const [emptyText, setEmptyText] = useState('');
  const [emptyHref, setEmptyHref] = useState('');
  const [visible, setVisible] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [addProjId, setAddProjId] = useState('');

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<DisciplineBundle | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const openCreate = () => {
    setSlug('');
    setNumber(String(items.length + 1).padStart(2, '0'));
    setTitle('');
    setTagline('');
    setCardDesc('');
    setIntro('');
    setEmptyText('');
    setEmptyHref('/#selected-projects');
    setVisible(true);
    setFormError(null);
    setDrawer({ mode: 'create' });
  };

  const openEdit = (bundle: DisciplineBundle) => {
    const d = bundle.discipline;
    setSlug(d.slug);
    setNumber(d.number);
    setTitle(d.title);
    setTagline(d.tagline);
    setCardDesc(d.cardDescription ?? '');
    setIntro(d.intro ?? '');
    setEmptyText(d.emptyState?.text ?? '');
    setEmptyHref(d.emptyState?.href ?? '');
    setVisible(d.visible);
    setAddProjId('');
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
        slug,
        number,
        title,
        tagline,
        cardDescription: cardDesc || null,
        intro: intro || null,
        emptyStateText: emptyText || null,
        emptyStateHref: emptyHref || null,
        visible,
      };
      const res =
        drawer.mode === 'create'
          ? await createDisciplineAction(payload)
          : await updateDisciplineAction({ id: drawer.bundle!.id, ...payload });
      if (!res.ok) {
        setFormError(res.error);
        return;
      }
      if (drawer.mode === 'create') {
        setItems((prev) => [...prev, { id: res.data.id, discipline: res.data, projects: [] }]);
        toast.success(`Created discipline "${res.data.title}".`);
      } else {
        setItems((prev) =>
          prev.map((b) => (b.id === res.data.id ? { ...b, discipline: res.data } : b)),
        );
        toast.success(`Updated discipline "${res.data.title}".`);
      }
      setDrawer(null);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisible = async (bundle: DisciplineBundle, nextVis: boolean) => {
    setItems((prev) =>
      prev.map((b) =>
        b.id === bundle.id ? { ...b, discipline: { ...b.discipline, visible: nextVis } } : b,
      ),
    );
    const res = await toggleDisciplineVisibleAction({ id: bundle.id, visible: nextVis });
    if (!res.ok) {
      setItems((prev) =>
        prev.map((b) => (b.id === bundle.id ? { ...b, discipline: bundle.discipline } : b)),
      );
      toast.error(res.error);
      return;
    }
    toast.info(nextVis ? 'Discipline shown.' : 'Discipline hidden.');
  };

  const handleReorder = async (next: DisciplineBundle[]) => {
    const prev = items;
    setItems(next);
    const res = await reorderDisciplinesAction({ orderedIds: next.map((b) => b.id) });
    if (!res.ok) {
      setItems(prev);
      toast.error(res.error);
      return;
    }
    toast.success('Discipline order saved.');
  };

  const handleAddProject = async () => {
    if (!drawer?.bundle || !addProjId) return;
    const discId = drawer.bundle.id;
    const proj = allProjects.find((p) => p.id === addProjId);
    if (!proj) return;

    const res = await addProjectToDisciplineAction({ disciplineId: discId, projectId: addProjId });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    const nextLinked: LinkedProject = {
      id: proj.id,
      projectId: proj.id,
      title: proj.title,
      status: proj.status,
      sortOrder: drawer.bundle.projects.length + 1,
    };
    const updateBundle = (b: DisciplineBundle) =>
      b.id === discId && !b.projects.some((p) => p.projectId === proj.id)
        ? { ...b, projects: [...b.projects, nextLinked] }
        : b;

    setItems((prev) => prev.map(updateBundle));
    setDrawer((cur) => (cur?.bundle ? { ...cur, bundle: updateBundle(cur.bundle) } : cur));
    setAddProjId('');
    toast.success(`Added "${proj.title}".`);
  };

  const handleRemoveProject = async (projectId: string) => {
    if (!drawer?.bundle) return;
    const discId = drawer.bundle.id;
    const res = await removeProjectFromDisciplineAction({ disciplineId: discId, projectId });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    const updateBundle = (b: DisciplineBundle) =>
      b.id === discId ? { ...b, projects: b.projects.filter((p) => p.projectId !== projectId) } : b;

    setItems((prev) => prev.map(updateBundle));
    setDrawer((cur) => (cur?.bundle ? { ...cur, bundle: updateBundle(cur.bundle) } : cur));
    toast.info('Removed project from discipline.');
  };

  const handleReorderProjects = async (next: LinkedProject[]) => {
    if (!drawer?.bundle) return;
    const discId = drawer.bundle.id;
    const updateBundle = (b: DisciplineBundle) => (b.id === discId ? { ...b, projects: next } : b);
    setItems((prev) => prev.map(updateBundle));
    setDrawer((cur) => (cur?.bundle ? { ...cur, bundle: updateBundle(cur.bundle) } : cur));

    const res = await reorderDisciplineProjectsAction({
      disciplineId: discId,
      orderedProjectIds: next.map((p) => p.projectId),
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success('Project order saved.');
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await deleteDisciplineAction({ id: deleteTarget.id });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setItems((prev) => prev.filter((b) => b.id !== deleteTarget.id));
      toast.success(`Deleted discipline "${deleteTarget.discipline.title}".`);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const availableToAdd = drawer?.bundle
    ? allProjects.filter((p) => !drawer.bundle!.projects.some((lp) => lp.projectId === p.id))
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">Disciplines</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Manage discipline pages, ordering, empty states, and per-discipline project order.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="w-fit rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
        >
          + New discipline
        </button>
      </div>

      <SortableList items={items} onReorder={(next) => void handleReorder(next)}>
        {({ item: bundle, handleProps }) => {
          const d = bundle.discipline;
          const needsEmptyState = bundle.projects.length === 0 && !d.emptyState?.text;
          return (
            <div className="flex flex-col justify-between gap-3 rounded-lg border border-neutral-200 bg-white p-4 sm:flex-row sm:items-center">
              <div className="flex min-w-0 items-center gap-3">
                <DragHandleButton {...handleProps} />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-neutral-500">{d.number}</span>
                    <span className="text-sm font-semibold text-neutral-900">{d.title}</span>
                    <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[11px] text-neutral-600">
                      /{d.slug}
                    </span>
                    <span className="text-xs text-neutral-500">
                      {bundle.projects.length}{' '}
                      {bundle.projects.length === 1 ? 'project' : 'projects'}
                    </span>
                    {!d.visible ? (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">
                        Hidden
                      </span>
                    ) : null}
                    {needsEmptyState ? (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">
                        No empty state
                      </span>
                    ) : null}
                  </div>
                  <p className="truncate text-xs text-neutral-500">{d.tagline}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center">
                <Switch
                  id={`dvis-${d.id}`}
                  label={`Toggle visibility for ${d.title}`}
                  checked={d.visible}
                  onChange={(v) => void handleToggleVisible(bundle, v)}
                />
                <button
                  type="button"
                  onClick={() => openEdit(bundle)}
                  className="rounded border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(bundle)}
                  className="rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-800 hover:bg-red-100"
                >
                  Delete
                </button>
              </div>
            </div>
          );
        }}
      </SortableList>

      {/* Edit/Create Drawer */}
      {drawer ? (
        <div className="fixed inset-0 z-[70] flex justify-end bg-neutral-950/40">
          <button
            type="button"
            aria-label="Close drawer"
            onClick={() => setDrawer(null)}
            className="flex-1"
          />
          <aside className="flex h-full w-full max-w-lg flex-col overflow-y-auto border-l border-neutral-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3.5">
              <h2 className="text-sm font-semibold text-neutral-900">
                {drawer.mode === 'create'
                  ? 'New discipline'
                  : `Edit ${drawer.bundle?.discipline.title}`}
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

            <div className="space-y-6 p-5">
              <form onSubmit={handleSave} className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <Field id="d-num" label="Number" required>
                    <TextInput
                      id="d-num"
                      value={number}
                      onChange={(e) => setNumber(e.target.value)}
                      required
                    />
                  </Field>
                  <div className="col-span-2">
                    <Field id="d-title" label="Title" required>
                      <TextInput
                        id="d-title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        required
                      />
                    </Field>
                  </div>
                </div>

                <Field
                  id="d-slug"
                  label="Slug"
                  required
                  description="Changing the slug changes the public URL (/<slug>) and the home page link."
                >
                  <TextInput
                    id="d-slug"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value.toLowerCase())}
                    required
                  />
                </Field>

                <Field id="d-tagline" label="Tagline (discipline page)" required>
                  <TextInput
                    id="d-tagline"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    required
                  />
                </Field>
                <Field id="d-card" label="Card description (home page row)">
                  <Textarea
                    id="d-card"
                    rows={2}
                    value={cardDesc}
                    onChange={(e) => setCardDesc(e.target.value)}
                  />
                </Field>
                <Field id="d-intro" label="Intro (optional)">
                  <Textarea
                    id="d-intro"
                    rows={2}
                    value={intro}
                    onChange={(e) => setIntro(e.target.value)}
                  />
                </Field>

                <div className="space-y-3 border-t border-neutral-200 pt-3">
                  <span className="block text-sm font-medium text-neutral-800">Empty state</span>
                  {drawer.bundle && drawer.bundle.projects.length === 0 && !emptyText.trim() ? (
                    <p className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                      This discipline has no projects and no empty-state message yet.
                    </p>
                  ) : null}
                  <Field id="d-empty-text" label="Empty state text">
                    <Textarea
                      id="d-empty-text"
                      rows={2}
                      value={emptyText}
                      onChange={(e) => setEmptyText(e.target.value)}
                    />
                  </Field>
                  <Field id="d-empty-href" label="Empty state link">
                    <TextInput
                      id="d-empty-href"
                      value={emptyHref}
                      onChange={(e) => setEmptyHref(e.target.value)}
                      placeholder="/#selected-projects"
                    />
                  </Field>
                </div>

                <div className="flex items-center gap-2">
                  <Switch
                    id="d-vis"
                    label="Discipline visible"
                    checked={visible}
                    onChange={setVisible}
                  />
                  <label htmlFor="d-vis" className="text-sm text-neutral-700">
                    Visible on public site
                  </label>
                </div>

                <FormError message={formError} />
                <SubmitButton isPending={saving}>Save discipline</SubmitButton>
              </form>

              {/* Projects in this discipline */}
              {drawer.mode === 'edit' && drawer.bundle ? (
                <div className="space-y-3 border-t border-neutral-200 pt-5">
                  <h3 className="text-sm font-semibold text-neutral-900">
                    Projects in this discipline ({drawer.bundle.projects.length})
                  </h3>

                  <div className="flex gap-2">
                    <Select
                      aria-label="Add project to discipline"
                      value={addProjId}
                      onChange={(e) => setAddProjId(e.target.value)}
                    >
                      <option value="">Select a project to add...</option>
                      {availableToAdd.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title} ({p.status})
                        </option>
                      ))}
                    </Select>
                    <button
                      type="button"
                      disabled={!addProjId}
                      onClick={() => void handleAddProject()}
                      className="shrink-0 rounded-md bg-neutral-900 px-3 py-2 text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
                    >
                      Add
                    </button>
                  </div>

                  {drawer.bundle.projects.length === 0 ? (
                    <p className="py-2 text-xs text-neutral-500">No projects assigned yet.</p>
                  ) : (
                    <SortableList
                      items={drawer.bundle.projects}
                      onReorder={(next) => void handleReorderProjects(next)}
                    >
                      {({ item: lp, index, handleProps }) => (
                        <div className="flex items-center justify-between gap-2 rounded border border-neutral-200 bg-neutral-50 px-2.5 py-2 text-xs">
                          <div className="flex min-w-0 items-center gap-2">
                            <DragHandleButton {...handleProps} />
                            <span className="font-mono text-neutral-500">
                              {String(index + 1).padStart(2, '0')}
                            </span>
                            <span className="truncate font-medium text-neutral-900">
                              {lp.title}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleRemoveProject(lp.projectId)}
                            className="shrink-0 text-red-700 hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </SortableList>
                  )}
                </div>
              ) : null}
            </div>
          </aside>
        </div>
      ) : null}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete discipline"
        itemName={deleteTarget?.discipline.title}
        description="This deletes the discipline and removes its project links (the projects themselves are kept):"
        confirmLabel="Delete discipline"
        isPending={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      >
        {deleteTarget && deleteTarget.projects.length > 0 ? (
          <ul className="max-h-36 list-disc space-y-0.5 overflow-y-auto rounded border border-amber-200 bg-amber-50 p-2.5 pl-6 text-xs text-amber-900">
            {deleteTarget.projects.map((p) => (
              <li key={p.projectId}>{p.title} (link removed)</li>
            ))}
          </ul>
        ) : null}
      </ConfirmDialog>

      {drawer?.bundle ? (
        <HistoryDrawer
          open={historyOpen}
          onClose={() => setHistoryOpen(false)}
          entityType="discipline"
          entityId={drawer.bundle.id}
          title="Discipline revision history"
          onRestored={() => window.location.reload()}
        />
      ) : null}
    </div>
  );
}
