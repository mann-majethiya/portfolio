'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useForm, useWatch } from 'react-hook-form';
import { Field } from '@/components/admin/Field';
import { Select } from '@/components/admin/Select';
import { DragHandleButton, SortableList } from '@/components/admin/SortableList';
import { SubmitButton } from '@/components/admin/SubmitButton';
import { Textarea } from '@/components/admin/Textarea';
import { TextInput } from '@/components/admin/TextInput';
import type { SectionAdminFormProps } from '@/sections/hero/AdminForm';
import { selectedProjectsSchema, type SelectedProjectsContent } from './schema';

export function SelectedProjectsAdminForm({
  initialContent,
  onSubmit,
  isSaving,
}: SectionAdminFormProps<SelectedProjectsContent>) {
  const form = useForm<SelectedProjectsContent>({
    resolver: zodResolver(selectedProjectsSchema),
    defaultValues: initialContent,
  });

  const groups = useWatch({ control: form.control, name: 'groups' }) ?? [];

  return (
    <form onSubmit={form.handleSubmit(async (data) => onSubmit(data))} className="space-y-4">
      <div className="rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-700">
        Project cards are read live from the database. Edit individual projects in{' '}
        <Link href="/admin/projects" className="font-medium underline">
          Projects
        </Link>{' '}
        (Phase 7).
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field
          id="sp-num"
          label="Section number"
          required
          error={form.formState.errors.sectionNumber?.message}
        >
          <TextInput id="sp-num" {...form.register('sectionNumber')} />
        </Field>
        <Field
          id="sp-label"
          label="Eyebrow label"
          required
          error={form.formState.errors.label?.message}
        >
          <TextInput id="sp-label" {...form.register('label')} />
        </Field>
      </div>
      <Field
        id="sp-heading"
        label="Heading"
        required
        error={form.formState.errors.heading?.message}
      >
        <TextInput id="sp-heading" {...form.register('heading')} />
      </Field>
      <Field id="sp-subtitle" label="Subtitle" error={form.formState.errors.subtitle?.message}>
        <Textarea id="sp-subtitle" rows={2} {...form.register('subtitle')} />
      </Field>

      <div className="space-y-2 border-t border-neutral-200 pt-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-neutral-800">Project groups</span>
          <button
            type="button"
            onClick={() =>
              form.setValue('groups', [...groups, { key: '3d-experiential', label: 'New group' }], {
                shouldDirty: true,
              })
            }
            className="rounded border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
          >
            + Add
          </button>
        </div>
        <SortableList
          items={groups.map((g, idx) => ({ id: `grp-${idx}-${g.key}`, ...g }))}
          onReorder={(next) =>
            form.setValue(
              'groups',
              next.map(({ key, label }) => ({ key, label })),
              { shouldDirty: true },
            )
          }
        >
          {({ item, index, handleProps }) => (
            <div className="flex flex-col gap-2 rounded border border-neutral-200 bg-neutral-50 p-2 sm:flex-row sm:items-center">
              <DragHandleButton {...handleProps} />
              <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
                <Select
                  aria-label={`Group key ${index + 1}`}
                  value={item.key}
                  onChange={(e) => {
                    const next = [...groups];
                    next[index] = {
                      ...next[index]!,
                      key: e.target.value as '3d-experiential' | 'motion-video',
                    };
                    form.setValue('groups', next, { shouldDirty: true });
                  }}
                >
                  <option value="3d-experiential">3d-experiential</option>
                  <option value="motion-video">motion-video</option>
                </Select>
                <TextInput
                  aria-label={`Group label ${index + 1}`}
                  value={item.label}
                  onChange={(e) => {
                    const next = [...groups];
                    next[index] = { ...next[index]!, label: e.target.value };
                    form.setValue('groups', next, { shouldDirty: true });
                  }}
                />
              </div>
              {groups.length > 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    form.setValue(
                      'groups',
                      groups.filter((_, i) => i !== index),
                      { shouldDirty: true },
                    )
                  }
                  className="self-end px-2 text-xs text-red-700 hover:underline sm:self-center"
                >
                  Remove
                </button>
              ) : null}
            </div>
          )}
        </SortableList>
      </div>

      <div className="pt-2">
        <SubmitButton isPending={isSaving}>Save Selected Projects section</SubmitButton>
      </div>
    </form>
  );
}
