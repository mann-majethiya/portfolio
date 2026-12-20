import type { Metadata } from 'next';
import Link from 'next/link';
import { AdminPlaceholder } from '@/components/admin/AdminPlaceholder';
import { requireAdminSession } from '@/lib/auth-guard';

export const instant = false;
export const metadata: Metadata = { title: 'Settings' };

export default async function AdminSettingsPage() {
  await requireAdminSession();
  return (
    <div className="space-y-6">
      <AdminPlaceholder
        title="Settings"
        phase="Phase 7"
        description="Manage site identity, navigation links, footer copy, socials, and SEO defaults."
      />
      <div className="rounded-lg border border-neutral-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-neutral-900">Account security</h2>
        <p className="mt-1 text-sm text-neutral-600">
          View your signed-in email and update your admin password.
        </p>
        <Link
          href="/admin/settings/account"
          className="mt-4 inline-flex rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-800"
        >
          Manage account &amp; password
        </Link>
      </div>
    </div>
  );
}
