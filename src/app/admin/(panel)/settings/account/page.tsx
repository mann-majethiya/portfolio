import type { Metadata } from 'next';
import Link from 'next/link';
import { ChangePasswordForm } from '@/components/admin/ChangePasswordForm';
import { requireAdminSession } from '@/lib/auth-guard';

export const instant = false;
export const metadata: Metadata = { title: 'Account settings' };

export default async function AdminAccountSettingsPage() {
  const admin = await requireAdminSession();

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <Link href="/admin/settings" className="text-sm text-neutral-600 hover:text-neutral-900">
          ← Back to Settings
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-neutral-900">
          Account settings
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Signed in as <span className="font-medium text-neutral-900">{admin.email}</span>.
        </p>
      </div>

      <section className="rounded-lg border border-neutral-200 bg-white p-6">
        <h2 className="mb-1 text-base font-semibold text-neutral-900">Change password</h2>
        <p className="mb-5 text-sm text-neutral-600">
          Requires your current password. Updating your password also clears any lockout state.
        </p>
        <ChangePasswordForm />
      </section>
    </div>
  );
}
