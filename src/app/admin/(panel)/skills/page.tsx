import type { Metadata } from 'next';
import { AdminPlaceholder } from '@/components/admin/AdminPlaceholder';
import { requireAdminSession } from '@/lib/auth-guard';

export const instant = false;
export const metadata: Metadata = { title: 'Skills' };

export default async function AdminSkillsPage() {
  await requireAdminSession();
  return (
    <AdminPlaceholder
      title="Skills"
      phase="Phase 7"
      description="Manage skill groups, software bars, AI chips, and icons."
    />
  );
}
