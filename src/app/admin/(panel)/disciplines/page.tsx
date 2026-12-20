import type { Metadata } from 'next';
import { DisciplinesClient } from '@/components/admin/DisciplinesClient';
import { listDisciplinesAdmin } from '@/lib/admin/disciplines-service';
import { requireAdminSession } from '@/lib/auth-guard';

export const instant = false;
export const metadata: Metadata = { title: 'Disciplines' };

export default async function AdminDisciplinesPage() {
  await requireAdminSession();
  const data = await listDisciplinesAdmin();
  return <DisciplinesClient initialDisciplines={data.disciplines} allProjects={data.allProjects} />;
}
