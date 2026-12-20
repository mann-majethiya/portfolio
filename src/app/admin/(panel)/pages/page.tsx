import type { Metadata } from 'next';
import { PagesListClient } from '@/components/admin/PagesListClient';
import { listPages } from '@/lib/admin/pages-service';
import { requireAdminSession } from '@/lib/auth-guard';

export const instant = false;
export const metadata: Metadata = { title: 'Pages' };

export default async function AdminPagesPage() {
  await requireAdminSession();
  const pageList = await listPages();
  return <PagesListClient initialPages={pageList} />;
}
