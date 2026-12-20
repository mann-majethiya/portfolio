import type { Metadata } from 'next';
import { AdminPlaceholder } from '@/components/admin/AdminPlaceholder';
import { requireAdminSession } from '@/lib/auth-guard';

export const instant = false;
export const metadata: Metadata = { title: 'Pages' };

export default async function AdminPagesPage() {
  await requireAdminSession();
  return (
    <AdminPlaceholder
      title="Pages"
      phase="Phase 6"
      description="Manage site pages, section ordering, visibility, drafts, and SEO metadata."
    />
  );
}
