import type { Metadata } from 'next';
import { count, desc } from 'drizzle-orm';
import { MediaLibraryClient } from '@/components/admin/MediaLibraryClient';
import { getDb } from '@/db/client';
import { media } from '@/db/schema';
import { requireAdminSession } from '@/lib/auth-guard';
import { getAllUsedMediaIds } from '@/lib/media-usage';

export const instant = false;
export const metadata: Metadata = { title: 'Media' };

const PAGE_SIZE = 24;

export default async function AdminMediaPage() {
  await requireAdminSession();
  const db = getDb();

  const [[totalRow], items, usedSet] = await Promise.all([
    db.select({ value: count() }).from(media),
    db.select().from(media).orderBy(desc(media.createdAt)).limit(PAGE_SIZE),
    getAllUsedMediaIds(),
  ]);

  return (
    <MediaLibraryClient
      initialData={{
        items,
        total: totalRow?.value ?? 0,
        page: 1,
        pageSize: PAGE_SIZE,
        usedIds: [...usedSet],
      }}
    />
  );
}
