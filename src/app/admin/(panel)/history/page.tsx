import type { Metadata } from 'next';
import { HistoryClient } from '@/components/admin/HistoryClient';
import {
  listAllRecentRevisions,
  listRecentlyDeletedRevisions,
} from '@/lib/admin/revisions-service';
import { requireAdminSession } from '@/lib/auth-guard';

export const instant = false;
export const metadata: Metadata = { title: 'History' };

export default async function AdminHistoryPage() {
  await requireAdminSession();
  const [deletedRevisions, recentRevisions] = await Promise.all([
    listRecentlyDeletedRevisions(50),
    listAllRecentRevisions(50),
  ]);

  return <HistoryClient deletedRevisions={deletedRevisions} recentRevisions={recentRevisions} />;
}
