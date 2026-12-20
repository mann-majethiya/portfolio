import type { Metadata } from 'next';
import { AdminPlaceholder } from '@/components/admin/AdminPlaceholder';
import { requireAdminSession } from '@/lib/auth-guard';

export const instant = false;
export const metadata: Metadata = { title: 'Media' };

export default async function AdminMediaPage() {
  await requireAdminSession();
  return (
    <AdminPlaceholder
      title="Media"
      phase="Phase 6"
      description="Upload assets to Vercel Blob, manage alt text, and inspect usage."
    />
  );
}
