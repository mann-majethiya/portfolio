'use client';

import { useState } from 'react';
import type { MediaItem } from '@/actions/media';
import {
  createSkillAction,
  createSkillGroupAction,
  deleteSkillAction,
  deleteSkillGroupAction,
  reorderSkillGroupsAction,
  reorderSkillsAction,
  updateSkillAction,
  updateSkillGroupAction,
} from '@/actions/skills';
import type { skillGroups, skills } from '@/db/schema';
import { ConfirmDialog } from './ConfirmDialog';
import { Field } from './Field';
import { FormError } from './FormError';
import { MediaPicker } from './MediaPicker';
import { MediaThumbnail } from './MediaThumbnail';
import { Select } from './Select';
import { DragHandleButton, SortableList } from './SortableList';
import { SubmitButton } from './SubmitButton';
import { Switch } from './Switch';
import { TextInput } from './TextInput';
import { useToast } from './Toast';

type GroupRow = typeof skillGroups.$inferSelect;
type SkillRow = typeof skills.$inferSelect;

interface GroupBundle {
  id: string;
  group: GroupRow;
  skills: SkillRow[];
}

export function SkillsClient({
  initialGroups,
  initialMedia,
}: {
  initialGroups: Array<{ group: GroupRow; skills: SkillRow[] }>;
  initialMedia: Record<string, MediaItem>;
}) {
  const toast = useToast();
  const [groups, setGroups] = useState<GroupBundle[]>(() =>
    initialGroups.map((g) => ({ id: g.group.id, ...g })),
  );
  const [mediaMap, setMediaMap] = useState<Record<string, MediaItem>>(initialMedia);

  // Group modal
  const [groupModal, setGroupModal] = useState<{
    mode: 'create' | 'edit';
    group?: GroupRow;
  } | null>(null);
  const [gNum, setGNum] = useState('');
  const [gTitle, setGTitle] = useState('');
  const [gSub, setGSub] = useState('');
  const [gDisplay, setGDisplay] = useState<'bars' | 'chips'>('bars');
  const [gVisible, setGVisible] = useState(true);
  const [gSaving, setGSaving] = useState(false);
  const [gError, setGError] = useState<string | null>(null);

  // Skill modal
  const [skillModal, setSkillModal] = useState<{
    mode: 'create' | 'edit';
    group: GroupRow;
    skill?: SkillRow;
  } | null>(null);
  const [sName, setSName] = useState('');
  const [sLevel, setSLevel] = useState(80);
  const [sIconId, setSIconId] = useState<string | null>(null);
  const [sVisible, setSVisible] = useState(true);
  const [sSaving, setSSaving] = useState(false);
  const [sError, setSError] = useState<string | null>(null);
  const [iconPickerOpen, setIconPickerOpen] = useState(false);

  // Delete dialogs
  const [deleteGroup, setDeleteGroup] = useState<GroupBundle | null>(null);
  const [deleteSkill, setDeleteSkill] = useState<{ groupId: string; skill: SkillRow } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openCreateGroup = () => {
    setGNum(String(groups.length + 1).padStart(2, '0'));
    setGTitle('');
    setGSub('');
    setGDisplay('bars');
    setGVisible(true);
    setGError(null);
    setGroupModal({ mode: 'create' });
  };

  const openEditGroup = (group: GroupRow) => {
    setGNum(group.number);
    setGTitle(group.title);
    setGSub(group.subtitle ?? '');
    setGDisplay(group.display);
    setGVisible(group.visible);
    setGError(null);
    setGroupModal({ mode: 'edit', group });
  };

  const saveGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupModal) return;
    setGSaving(true);
    setGError(null);
    try {
      const payload = {
        number: gNum,
        title: gTitle,
        subtitle: gSub || null,
        display: gDisplay,
        visible: gVisible,
      };
      const res =
        groupModal.mode === 'create'
          ? await createSkillGroupAction(payload)
          : await updateSkillGroupAction({ id: groupModal.group!.id, ...payload });
      if (!res.ok) {
        setGError(res.error);
        return;
      }
      if (groupModal.mode === 'create') {
        setGroups((prev) => [...prev, { id: res.data.id, group: res.data, skills: [] }]);
        toast.success(`Created group "${res.data.title}".`);
      } else {
        setGroups((prev) =>
          prev.map((b) =>
            b.id === res.data.id
              ? {
                  ...b,
                  group: res.data,
                  skills:
                    res.data.display === 'chips'
                      ? b.skills.map((s) => ({ ...s, level: null }))
                      : b.skills.map((s) => ({ ...s, level: s.level ?? 50 })),
                }
              : b,
          ),
        );
        toast.success(`Updated group "${res.data.title}".`);
      }
      setGroupModal(null);
    } finally {
      setGSaving(false);
    }
  };

  const openCreateSkill = (group: GroupRow) => {
    setSName('');
    setSLevel(80);
    setSIconId(null);
    setSVisible(true);
    setSError(null);
    setSkillModal({ mode: 'create', group });
  };

  const openEditSkill = (group: GroupRow, skill: SkillRow) => {
    setSName(skill.name);
    setSLevel(skill.level ?? 50);
    setSIconId(skill.iconMediaId);
    setSVisible(skill.visible);
    setSError(null);
    setSkillModal({ mode: 'edit', group, skill });
  };

  const saveSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!skillModal) return;
    setSSaving(true);
    setSError(null);
    try {
      const level = skillModal.group.display === 'chips' ? null : sLevel;
      const res =
        skillModal.mode === 'create'
          ? await createSkillAction({
              groupId: skillModal.group.id,
              name: sName,
              iconMediaId: sIconId,
              level,
              visible: sVisible,
            })
          : await updateSkillAction({
              id: skillModal.skill!.id,
              name: sName,
              iconMediaId: sIconId,
              level,
              visible: sVisible,
            });
      if (!res.ok) {
        setSError(res.error);
        return;
      }
      setGroups((prev) =>
        prev.map((b) => {
          if (b.id !== skillModal.group.id) return b;
          const nextSkills =
            skillModal.mode === 'create'
              ? [...b.skills, res.data]
              : b.skills.map((s) => (s.id === res.data.id ? res.data : s));
          return { ...b, skills: nextSkills };
        }),
      );
      toast.success(
        skillModal.mode === 'create'
          ? `Added skill "${res.data.name}".`
          : `Updated skill "${res.data.name}".`,
      );
      setSkillModal(null);
    } finally {
      setSSaving(false);
    }
  };

  const handleReorderGroups = async (next: GroupBundle[]) => {
    const prev = groups;
    setGroups(next);
    const res = await reorderSkillGroupsAction({ orderedIds: next.map((g) => g.id) });
    if (!res.ok) {
      setGroups(prev);
      toast.error(res.error);
      return;
    }
    toast.success('Group order saved.');
  };

  const handleReorderSkills = async (groupId: string, next: SkillRow[]) => {
    const prev = groups;
    setGroups((cur) => cur.map((b) => (b.id === groupId ? { ...b, skills: next } : b)));
    const res = await reorderSkillsAction({ groupId, orderedIds: next.map((s) => s.id) });
    if (!res.ok) {
      setGroups(prev);
      toast.error(res.error);
      return;
    }
    toast.success('Skill order saved.');
  };

  const confirmDeleteGroup = async () => {
    if (!deleteGroup) return;
    setDeleting(true);
    try {
      const res = await deleteSkillGroupAction({ id: deleteGroup.id });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setGroups((prev) => prev.filter((b) => b.id !== deleteGroup.id));
      toast.success(`Deleted group "${deleteGroup.group.title}".`);
      setDeleteGroup(null);
    } finally {
      setDeleting(false);
    }
  };

  const confirmDeleteSkill = async () => {
    if (!deleteSkill) return;
    setDeleting(true);
    try {
      const res = await deleteSkillAction({ id: deleteSkill.skill.id });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setGroups((prev) =>
        prev.map((b) =>
          b.id === deleteSkill.groupId
            ? { ...b, skills: b.skills.filter((s) => s.id !== deleteSkill.skill.id) }
            : b,
        ),
      );
      toast.success(`Deleted skill "${deleteSkill.skill.name}".`);
      setDeleteSkill(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">Skills</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Reorder skill groups, manage progress bars and AI chips, and assign SVG/image icons.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateGroup}
          className="w-fit rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
        >
          + New group
        </button>
      </div>

      <SortableList
        items={groups}
        onReorder={(next) => void handleReorderGroups(next)}
        className="space-y-4"
      >
        {({ item: bundle, handleProps }) => (
          <div className="rounded-lg border border-neutral-200 bg-white">
            <div className="flex flex-col justify-between gap-3 border-b border-neutral-200 bg-neutral-50 px-4 py-3 sm:flex-row sm:items-center">
              <div className="flex min-w-0 items-center gap-3">
                <DragHandleButton {...handleProps} />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-medium text-neutral-500">
                      {bundle.group.number}
                    </span>
                    <h2 className="text-sm font-semibold text-neutral-900">{bundle.group.title}</h2>
                    <span className="rounded bg-neutral-200 px-1.5 py-0.5 text-[11px] font-medium text-neutral-700">
                      {bundle.group.display}
                    </span>
                    {!bundle.group.visible ? (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">
                        Hidden
                      </span>
                    ) : null}
                  </div>
                  {bundle.group.subtitle ? (
                    <p className="truncate text-xs text-neutral-500">{bundle.group.subtitle}</p>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openCreateSkill(bundle.group)}
                  className="rounded border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
                >
                  + Add skill
                </button>
                <button
                  type="button"
                  onClick={() => openEditGroup(bundle.group)}
                  className="rounded border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteGroup(bundle)}
                  className="rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-800 hover:bg-red-100"
                >
                  Delete
                </button>
              </div>
            </div>

            <div className="p-4">
              {bundle.skills.length === 0 ? (
                <p className="py-2 text-center text-xs text-neutral-500">
                  No skills in this group.
                </p>
              ) : (
                <SortableList
                  items={bundle.skills}
                  onReorder={(next) => void handleReorderSkills(bundle.id, next)}
                >
                  {({ item: sk, handleProps: skHandle }) => (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2">
                      <div className="flex min-w-0 items-center gap-3">
                        <DragHandleButton {...skHandle} />
                        {sk.iconMediaId && mediaMap[sk.iconMediaId] ? (
                          <div className="size-8 shrink-0 overflow-hidden rounded border border-neutral-200 bg-white">
                            <MediaThumbnail item={mediaMap[sk.iconMediaId]!} />
                          </div>
                        ) : null}
                        <span className="truncate text-sm font-medium text-neutral-900">
                          {sk.name}
                        </span>
                        {bundle.group.display === 'bars' ? (
                          <span className="font-mono text-xs text-neutral-600">
                            {sk.level ?? 0}%
                          </span>
                        ) : null}
                        {!sk.visible ? (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">
                            Hidden
                          </span>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditSkill(bundle.group, sk)}
                          className="rounded border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteSkill({ groupId: bundle.id, skill: sk })}
                          className="rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-800 hover:bg-red-100"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  )}
                </SortableList>
              )}
            </div>
          </div>
        )}
      </SortableList>

      {/* Group modal */}
      {groupModal ? (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-neutral-950/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={saveGroup}
            className="w-full max-w-md space-y-4 rounded-lg border border-neutral-200 bg-white p-6 shadow-xl"
          >
            <h2 className="text-base font-semibold text-neutral-900">
              {groupModal.mode === 'create' ? 'New skill group' : 'Edit skill group'}
            </h2>
            <div className="grid grid-cols-3 gap-3">
              <Field id="sg-num" label="Number" required>
                <TextInput
                  id="sg-num"
                  value={gNum}
                  onChange={(e) => setGNum(e.target.value)}
                  required
                />
              </Field>
              <div className="col-span-2">
                <Field id="sg-title" label="Title" required>
                  <TextInput
                    id="sg-title"
                    value={gTitle}
                    onChange={(e) => setGTitle(e.target.value)}
                    required
                  />
                </Field>
              </div>
            </div>
            <Field id="sg-sub" label="Subtitle">
              <TextInput id="sg-sub" value={gSub} onChange={(e) => setGSub(e.target.value)} />
            </Field>
            <Field id="sg-display" label="Display mode">
              <Select
                id="sg-display"
                value={gDisplay}
                onChange={(e) => setGDisplay(e.target.value as 'bars' | 'chips')}
              >
                <option value="bars">Bars (0–100% slider)</option>
                <option value="chips">Chips (no levels)</option>
              </Select>
            </Field>
            <div className="flex items-center gap-2">
              <Switch id="sg-vis" label="Group visible" checked={gVisible} onChange={setGVisible} />
              <label htmlFor="sg-vis" className="text-sm text-neutral-700">
                Visible on public site
              </label>
            </div>
            <FormError message={gError} />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setGroupModal(null)}
                className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm text-neutral-700 hover:bg-neutral-100"
              >
                Cancel
              </button>
              <SubmitButton isPending={gSaving}>Save group</SubmitButton>
            </div>
          </form>
        </div>
      ) : null}

      {/* Skill modal */}
      {skillModal ? (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-neutral-950/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={saveSkill}
            className="w-full max-w-md space-y-4 rounded-lg border border-neutral-200 bg-white p-6 shadow-xl"
          >
            <h2 className="text-base font-semibold text-neutral-900">
              {skillModal.mode === 'create'
                ? `Add skill to ${skillModal.group.title}`
                : `Edit skill in ${skillModal.group.title}`}
            </h2>
            <Field id="sk-name" label="Name" required>
              <TextInput
                id="sk-name"
                value={sName}
                onChange={(e) => setSName(e.target.value)}
                required
              />
            </Field>

            {skillModal.group.display === 'bars' ? (
              <Field id="sk-level" label={`Proficiency level (${sLevel}%)`} required>
                <input
                  id="sk-level"
                  type="range"
                  min={0}
                  max={100}
                  value={sLevel}
                  onChange={(e) => setSLevel(Number(e.target.value))}
                  className="w-full accent-neutral-900"
                />
              </Field>
            ) : (
              <p className="rounded border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-600">
                Chip groups do not use proficiency levels.
              </p>
            )}

            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-neutral-800">Icon (optional)</span>
              <div className="flex items-center gap-3">
                <div className="size-11 overflow-hidden rounded border border-neutral-200 bg-neutral-100">
                  {sIconId && mediaMap[sIconId] ? (
                    <MediaThumbnail item={mediaMap[sIconId]!} />
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => setIconPickerOpen(true)}
                  className="rounded border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
                >
                  Choose image
                </button>
                {sIconId ? (
                  <button
                    type="button"
                    onClick={() => setSIconId(null)}
                    className="text-xs text-red-700 hover:underline"
                  >
                    Remove
                  </button>
                ) : null}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Switch id="sk-vis" label="Skill visible" checked={sVisible} onChange={setSVisible} />
              <label htmlFor="sk-vis" className="text-sm text-neutral-700">
                Visible on public site
              </label>
            </div>

            <FormError message={sError} />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSkillModal(null)}
                className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm text-neutral-700 hover:bg-neutral-100"
              >
                Cancel
              </button>
              <SubmitButton isPending={sSaving}>Save skill</SubmitButton>
            </div>
          </form>
        </div>
      ) : null}

      <MediaPicker
        open={iconPickerOpen}
        onClose={() => setIconPickerOpen(false)}
        imagesOnly
        title="Choose skill icon"
        onSelect={(item) => {
          setMediaMap((prev) => ({ ...prev, [item.id]: item }));
          setSIconId(item.id);
        }}
      />

      <ConfirmDialog
        open={deleteGroup !== null}
        title="Delete skill group"
        itemName={deleteGroup?.group.title}
        description="This will permanently delete this group and all skills inside it:"
        confirmLabel="Delete group"
        isPending={deleting}
        onConfirm={() => void confirmDeleteGroup()}
        onCancel={() => setDeleteGroup(null)}
      >
        {deleteGroup && deleteGroup.skills.length > 0 ? (
          <ul className="max-h-36 list-disc space-y-0.5 overflow-y-auto rounded border border-amber-200 bg-amber-50 p-2.5 pl-6 text-xs text-amber-900">
            {deleteGroup.skills.map((sk) => (
              <li key={sk.id}>{sk.name}</li>
            ))}
          </ul>
        ) : null}
      </ConfirmDialog>

      <ConfirmDialog
        open={deleteSkill !== null}
        title="Delete skill"
        itemName={deleteSkill?.skill.name}
        description="This will permanently delete"
        confirmLabel="Delete skill"
        isPending={deleting}
        onConfirm={() => void confirmDeleteSkill()}
        onCancel={() => setDeleteSkill(null)}
      />
    </div>
  );
}
