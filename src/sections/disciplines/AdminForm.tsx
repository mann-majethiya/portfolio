'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useForm, useWatch } from 'react-hook-form';
import { Field } from '@/components/admin/Field';
import { MediaRefField } from '@/components/admin/MediaRefField';
import { SubmitButton } from '@/components/admin/SubmitButton';
import { TextInput } from '@/components/admin/TextInput';
import type { SectionAdminFormProps } from '@/sections/hero/AdminForm';
import { disciplinesSchema, type DisciplinesContent } from './schema';

export function DisciplinesAdminForm({
  initialContent,
  mediaMap,
  onMediaResolved,
  onSubmit,
  isSaving,
}: SectionAdminFormProps<DisciplinesContent>) {
  const form = useForm<DisciplinesContent>({
    resolver: zodResolver(disciplinesSchema),
    defaultValues: initialContent,
  });

  const artwork = useWatch({ control: form.control, name: 'artwork' });

  return (
    <form onSubmit={form.handleSubmit(async (data) => onSubmit(data))} className="space-y-4">
      <div className="rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-700">
        Discipline rows are read live from the database. Edit individual disciplines in{' '}
        <Link href="/admin/disciplines" className="font-medium underline">
          Disciplines
        </Link>{' '}
        (Phase 7).
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field
          id="disc-num"
          label="Section number"
          required
          error={form.formState.errors.sectionNumber?.message}
        >
          <TextInput id="disc-num" {...form.register('sectionNumber')} />
        </Field>
        <Field
          id="disc-label"
          label="Eyebrow label"
          required
          error={form.formState.errors.label?.message}
        >
          <TextInput id="disc-label" {...form.register('label')} />
        </Field>
      </div>
      <Field
        id="disc-heading"
        label="Heading"
        required
        error={form.formState.errors.heading?.message}
      >
        <TextInput id="disc-heading" {...form.register('heading')} />
      </Field>

      <MediaRefField
        label="Chrome artwork"
        value={artwork}
        mediaMap={mediaMap}
        onMediaResolved={onMediaResolved}
        onChange={(next) => form.setValue('artwork', next, { shouldDirty: true })}
      />

      <div className="pt-2">
        <SubmitButton isPending={isSaving}>Save Disciplines section</SubmitButton>
      </div>
    </form>
  );
}
