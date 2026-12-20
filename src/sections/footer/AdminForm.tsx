'use client';

import Link from 'next/link';
import { SubmitButton } from '@/components/admin/SubmitButton';
import type { SectionAdminFormProps } from '@/sections/hero/AdminForm';
import type { FooterContent } from './schema';

export function FooterAdminForm({ onSubmit, isSaving }: SectionAdminFormProps<FooterContent>) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void onSubmit({});
      }}
      className="space-y-4"
    >
      <div className="rounded-md border border-neutral-200 bg-neutral-50 p-4 text-sm text-neutral-700">
        Footer has no per-page content fields. Copyright text, the back-to-top link, and the
        sub-page footer button are edited in{' '}
        <Link href="/admin/settings" className="font-medium underline">
          Settings &gt; Footer
        </Link>
        .
      </div>
      <SubmitButton isPending={isSaving}>Save anchor &amp; placement</SubmitButton>
    </form>
  );
}
