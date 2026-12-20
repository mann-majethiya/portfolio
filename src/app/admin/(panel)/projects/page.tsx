import type { Metadata } from 'next';
import { AdminPlaceholder } from '@/components/admin/AdminPlaceholder';
import { requireAdminSession } from '@/lib/auth-guard';

export const instant = false;
export const metadata: Metadata = { title: 'Projects' };

export default async function AdminProjectsPage() {
  await requireAdminSession();
  return (
    <AdminPlaceholder
      title="Projects"
      phase="Phase 7"
      description="Create, edit, publish, reorder projects, and configure media tabs."
    />
  );
}
