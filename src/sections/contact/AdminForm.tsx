'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { Field } from '@/components/admin/Field';
import { SubmitButton } from '@/components/admin/SubmitButton';
import { Textarea } from '@/components/admin/Textarea';
import { TextInput } from '@/components/admin/TextInput';
import type { SectionAdminFormProps } from '@/sections/hero/AdminForm';
import { contactSchema, type ContactContent } from './schema';

export function ContactAdminForm({
  initialContent,
  onSubmit,
  isSaving,
}: SectionAdminFormProps<ContactContent>) {
  const form = useForm<ContactContent>({
    resolver: zodResolver(contactSchema),
    defaultValues: initialContent,
  });

  return (
    <form onSubmit={form.handleSubmit(async (data) => onSubmit(data))} className="space-y-4">
      <div className="rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-700">
        Contact email, social links, and the CV file are edited in{' '}
        <Link href="/admin/settings" className="font-medium underline">
          Settings &gt; Contact &amp; Social
        </Link>
        .
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field
          id="contact-num"
          label="Section number"
          required
          error={form.formState.errors.sectionNumber?.message}
        >
          <TextInput id="contact-num" {...form.register('sectionNumber')} />
        </Field>
        <Field
          id="contact-label"
          label="Eyebrow label"
          required
          error={form.formState.errors.label?.message}
        >
          <TextInput id="contact-label" {...form.register('label')} />
        </Field>
      </div>
      <Field
        id="contact-script"
        label="Script tagline"
        required
        error={form.formState.errors.scriptTagline?.message}
      >
        <TextInput id="contact-script" {...form.register('scriptTagline')} />
      </Field>
      <Field
        id="contact-heading"
        label="Heading"
        required
        error={form.formState.errors.heading?.message}
      >
        <TextInput id="contact-heading" {...form.register('heading')} />
      </Field>
      <Field
        id="contact-sticky"
        label="Sticky note text"
        required
        error={form.formState.errors.stickyNote?.message}
      >
        <Textarea id="contact-sticky" rows={3} {...form.register('stickyNote')} />
      </Field>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field
          id="contact-cv-label"
          label="CV link label"
          required
          error={form.formState.errors.cv?.label?.message}
        >
          <TextInput id="contact-cv-label" {...form.register('cv.label')} />
        </Field>
        <Field
          id="contact-cv-meta"
          label="CV meta line"
          required
          error={form.formState.errors.cv?.meta?.message}
        >
          <TextInput id="contact-cv-meta" {...form.register('cv.meta')} />
        </Field>
      </div>

      <div className="pt-2">
        <SubmitButton isPending={isSaving}>Save Contact section</SubmitButton>
      </div>
    </form>
  );
}
