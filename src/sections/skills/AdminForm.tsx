'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { Field } from '@/components/admin/Field';
import { SubmitButton } from '@/components/admin/SubmitButton';
import { Textarea } from '@/components/admin/Textarea';
import { TextInput } from '@/components/admin/TextInput';
import type { SectionAdminFormProps } from '@/sections/hero/AdminForm';
import { skillsSchema, type SkillsContent } from './schema';

export function SkillsAdminForm({
  initialContent,
  onSubmit,
  isSaving,
}: SectionAdminFormProps<SkillsContent>) {
  const form = useForm<SkillsContent>({
    resolver: zodResolver(skillsSchema),
    defaultValues: initialContent,
  });

  return (
    <form onSubmit={form.handleSubmit(async (data) => onSubmit(data))} className="space-y-4">
      <div className="rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-700">
        Skill groups, progress bars, and AI chips are read live from the database. Edit them in{' '}
        <Link href="/admin/skills" className="font-medium underline">
          Skills
        </Link>{' '}
        (Phase 7).
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field
          id="skills-num"
          label="Section number"
          required
          error={form.formState.errors.sectionNumber?.message}
        >
          <TextInput id="skills-num" {...form.register('sectionNumber')} />
        </Field>
        <Field
          id="skills-label"
          label="Eyebrow label"
          required
          error={form.formState.errors.label?.message}
        >
          <TextInput id="skills-label" {...form.register('label')} />
        </Field>
      </div>
      <Field
        id="skills-heading"
        label="Heading"
        required
        error={form.formState.errors.heading?.message}
      >
        <TextInput id="skills-heading" {...form.register('heading')} />
      </Field>
      <Field id="skills-subtitle" label="Subtitle" error={form.formState.errors.subtitle?.message}>
        <Textarea id="skills-subtitle" rows={2} {...form.register('subtitle')} />
      </Field>

      <div className="pt-2">
        <SubmitButton isPending={isSaving}>Save Skills section</SubmitButton>
      </div>
    </form>
  );
}
