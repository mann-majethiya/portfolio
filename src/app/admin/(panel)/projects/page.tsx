import type { Metadata } from 'next';
import { ProjectsClient } from '@/components/admin/ProjectsClient';
import { listProjectsAdmin } from '@/lib/admin/projects-service';
import { requireAdminSession } from '@/lib/auth-guard';

export const instant = false;
export const metadata: Metadata = { title: 'Projects' };

export default async function AdminProjectsPage() {
  await requireAdminSession();
  const data = await listProjectsAdmin();
  return (
    <ProjectsClient
      initialProjects={data.projects}
      disciplines={data.disciplines}
      initialMedia={data.mediaMap}
    />
  );
}
