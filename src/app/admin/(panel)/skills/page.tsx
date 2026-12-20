import type { Metadata } from 'next';
import { SkillsClient } from '@/components/admin/SkillsClient';
import { listSkillGroupsAdmin } from '@/lib/admin/skills-service';
import { requireAdminSession } from '@/lib/auth-guard';

export const instant = false;
export const metadata: Metadata = { title: 'Skills' };

export default async function AdminSkillsPage() {
  await requireAdminSession();
  const data = await listSkillGroupsAdmin();
  return <SkillsClient initialGroups={data.groups} initialMedia={data.mediaMap} />;
}
