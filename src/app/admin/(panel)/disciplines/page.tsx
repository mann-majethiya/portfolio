import type { Metadata } from 'next';
import { AdminPlaceholder } from '@/components/admin/AdminPlaceholder';
import { requireAdminSession } from '@/lib/auth-guard';

export const instant = false;
export const metadata: Metadata = { title: 'Disciplines' };

export default async function AdminDisciplinesPage() {
  await requireAdminSession();
  return (
    <AdminPlaceholder
      title="Disciplines"
      phase="Phase 7"
      description="Edit discipline names, slugs, taglines, ordering, and empty-state links."
    />
  );
}
