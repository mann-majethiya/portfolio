'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import type { z } from 'zod';
import type { MediaItem } from '@/actions/media';
import { Field } from '@/components/admin/Field';
import { MediaRefField } from '@/components/admin/MediaRefField';
import { DragHandleButton, SortableList } from '@/components/admin/SortableList';
import { SubmitButton } from '@/components/admin/SubmitButton';
import { Switch } from '@/components/admin/Switch';
import { Textarea } from '@/components/admin/Textarea';
import { TextInput } from '@/components/admin/TextInput';
import { heroSchema, type HeroContent } from './schema';

type HeroFormInput = z.input<typeof heroSchema>;

export interface SectionAdminFormProps<TContent> {
  initialContent: TContent;
  mediaMap: Record<string, MediaItem>;
  onMediaResolved: (item: MediaItem) => void;
  onSubmit: (content: TContent) => Promise<void>;
  isSaving: boolean;
}

export function HeroAdminForm({
  initialContent,
  mediaMap,
  onMediaResolved,
  onSubmit,
  isSaving,
}: SectionAdminFormProps<HeroContent>) {
  const form = useForm<HeroFormInput, unknown, HeroContent>({
    resolver: zodResolver(heroSchema),
    defaultValues: initialContent,
  });

  const sideIndex = useWatch({ control: form.control, name: 'sideIndex' }) ?? [];
  const media = useWatch({ control: form.control, name: 'media' });
  const ctaExternal = useWatch({ control: form.control, name: 'primaryCta.external' });

  return (
    <form onSubmit={form.handleSubmit(async (data) => onSubmit(data))} className="space-y-4">
      <Field
        id="hero-greeting"
        label="Greeting pill"
        required
        error={form.formState.errors.greeting?.message}
      >
        <TextInput id="hero-greeting" {...form.register('greeting')} />
      </Field>
      <Field
        id="hero-headline"
        label="Headline"
        required
        error={form.formState.errors.headline?.message}
      >
        <TextInput id="hero-headline" {...form.register('headline')} />
      </Field>
      <Field
        id="hero-tagline"
        label="Tagline"
        required
        error={form.formState.errors.tagline?.message}
      >
        <Textarea id="hero-tagline" rows={2} {...form.register('tagline')} />
      </Field>
      <Field
        id="hero-eyebrow"
        label="Bottom eyebrow label"
        required
        error={form.formState.errors.eyebrow?.message}
      >
        <TextInput id="hero-eyebrow" {...form.register('eyebrow')} />
      </Field>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field
          id="hero-cta-label"
          label="Primary CTA label"
          required
          error={form.formState.errors.primaryCta?.label?.message}
        >
          <TextInput id="hero-cta-label" {...form.register('primaryCta.label')} />
        </Field>
        <Field
          id="hero-cta-href"
          label="Primary CTA link"
          required
          error={form.formState.errors.primaryCta?.href?.message}
        >
          <TextInput id="hero-cta-href" {...form.register('primaryCta.href')} />
        </Field>
      </div>
      <div className="flex items-center gap-2.5">
        <Switch
          id="hero-cta-ext"
          label="Open primary CTA in new tab"
          checked={Boolean(ctaExternal)}
          onChange={(v) => form.setValue('primaryCta.external', v, { shouldDirty: true })}
        />
        <label htmlFor="hero-cta-ext" className="text-xs text-neutral-700">
          Open CTA in a new tab
        </label>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field
          id="hero-sd-label"
          label="Scroll-down label"
          required
          error={form.formState.errors.scrollDown?.label?.message}
        >
          <TextInput id="hero-sd-label" {...form.register('scrollDown.label')} />
        </Field>
        <Field
          id="hero-sd-href"
          label="Scroll-down anchor"
          required
          error={form.formState.errors.scrollDown?.href?.message}
        >
          <TextInput id="hero-sd-href" {...form.register('scrollDown.href')} />
        </Field>
      </div>

      <MediaRefField
        label="Hero portrait"
        value={media}
        mediaMap={mediaMap}
        onMediaResolved={onMediaResolved}
        onChange={(next) => form.setValue('media', next, { shouldDirty: true })}
      />

      <div className="space-y-2 border-t border-neutral-200 pt-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-neutral-800">Side-index items</span>
          <button
            type="button"
            onClick={() =>
              form.setValue('sideIndex', [...sideIndex, 'New Item'], { shouldDirty: true })
            }
            className="rounded border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
          >
            + Add
          </button>
        </div>
        <SortableList
          items={sideIndex.map((text, idx) => ({ id: `side-${idx}`, text }))}
          onReorder={(next) =>
            form.setValue(
              'sideIndex',
              next.map((x) => x.text),
              { shouldDirty: true },
            )
          }
        >
          {({ item, index, handleProps }) => (
            <div className="flex items-center gap-2 rounded border border-neutral-200 bg-neutral-50 p-2">
              <DragHandleButton {...handleProps} />
              <TextInput
                aria-label={`Side index item ${index + 1}`}
                value={item.text}
                onChange={(e) => {
                  const next = [...sideIndex];
                  next[index] = e.target.value;
                  form.setValue('sideIndex', next, { shouldDirty: true });
                }}
              />
              <button
                type="button"
                onClick={() =>
                  form.setValue(
                    'sideIndex',
                    sideIndex.filter((_, i) => i !== index),
                    { shouldDirty: true },
                  )
                }
                className="px-2 text-xs text-red-700 hover:underline"
              >
                Remove
              </button>
            </div>
          )}
        </SortableList>
      </div>

      <div className="pt-2">
        <SubmitButton isPending={isSaving}>Save Hero</SubmitButton>
      </div>
    </form>
  );
}
