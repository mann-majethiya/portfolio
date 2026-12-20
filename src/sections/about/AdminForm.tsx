'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { Field } from '@/components/admin/Field';
import { MediaRefField } from '@/components/admin/MediaRefField';
import { DragHandleButton, SortableList } from '@/components/admin/SortableList';
import { SubmitButton } from '@/components/admin/SubmitButton';
import { Textarea } from '@/components/admin/Textarea';
import { TextInput } from '@/components/admin/TextInput';
import type { SectionAdminFormProps } from '@/sections/hero/AdminForm';
import { aboutSchema, type AboutContent } from './schema';

export function AboutAdminForm({
  initialContent,
  mediaMap,
  onMediaResolved,
  onSubmit,
  isSaving,
}: SectionAdminFormProps<AboutContent>) {
  const form = useForm<AboutContent>({
    resolver: zodResolver(aboutSchema),
    defaultValues: initialContent,
  });

  const paragraphs = useWatch({ control: form.control, name: 'paragraphs' }) ?? [];
  const portrait = useWatch({ control: form.control, name: 'portrait' });

  return (
    <form onSubmit={form.handleSubmit(async (data) => onSubmit(data))} className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field
          id="about-num"
          label="Section number"
          required
          error={form.formState.errors.sectionNumber?.message}
        >
          <TextInput id="about-num" {...form.register('sectionNumber')} />
        </Field>
        <Field
          id="about-label"
          label="Eyebrow label"
          required
          error={form.formState.errors.label?.message}
        >
          <TextInput id="about-label" {...form.register('label')} />
        </Field>
      </div>
      <Field
        id="about-script"
        label="Script tagline"
        required
        error={form.formState.errors.scriptTagline?.message}
      >
        <TextInput id="about-script" {...form.register('scriptTagline')} />
      </Field>
      <Field
        id="about-heading"
        label="Heading"
        required
        error={form.formState.errors.heading?.message}
      >
        <TextInput id="about-heading" {...form.register('heading')} />
      </Field>

      <MediaRefField
        label="About portrait"
        value={portrait}
        mediaMap={mediaMap}
        onMediaResolved={onMediaResolved}
        onChange={(next) => form.setValue('portrait', next, { shouldDirty: true })}
      />

      <div className="space-y-2 border-t border-neutral-200 pt-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-neutral-800">Paragraphs</span>
          <button
            type="button"
            onClick={() =>
              form.setValue('paragraphs', [...paragraphs, 'New paragraph'], { shouldDirty: true })
            }
            className="rounded border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
          >
            + Add
          </button>
        </div>
        <SortableList
          items={paragraphs.map((text, idx) => ({ id: `para-${idx}`, text }))}
          onReorder={(next) =>
            form.setValue(
              'paragraphs',
              next.map((x) => x.text),
              { shouldDirty: true },
            )
          }
        >
          {({ item, index, handleProps }) => (
            <div className="flex items-start gap-2 rounded border border-neutral-200 bg-neutral-50 p-2">
              <DragHandleButton {...handleProps} />
              <Textarea
                rows={3}
                aria-label={`Paragraph ${index + 1}`}
                value={item.text}
                onChange={(e) => {
                  const next = [...paragraphs];
                  next[index] = e.target.value;
                  form.setValue('paragraphs', next, { shouldDirty: true });
                }}
              />
              {paragraphs.length > 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    form.setValue(
                      'paragraphs',
                      paragraphs.filter((_, i) => i !== index),
                      { shouldDirty: true },
                    )
                  }
                  className="px-2 pt-1 text-xs text-red-700 hover:underline"
                >
                  Remove
                </button>
              ) : null}
            </div>
          )}
        </SortableList>
      </div>

      <div className="pt-2">
        <SubmitButton isPending={isSaving}>Save About</SubmitButton>
      </div>
    </form>
  );
}
