import type { Metadata } from 'next';
import { eq, inArray } from 'drizzle-orm';
import { SettingsClient } from '@/components/admin/SettingsClient';
import { getDb } from '@/db/client';
import { media, siteSettings } from '@/db/schema';
import { requireAdminSession } from '@/lib/auth-guard';

export const instant = false;
export const metadata: Metadata = { title: 'Settings' };

export default async function AdminSettingsPage() {
  await requireAdminSession();
  const db = getDb();

  const [row] = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.key, 'default'))
    .limit(1);

  if (!row) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        Site settings row (&quot;default&quot;) is missing. Run <code>pnpm db:seed</code> first.
      </div>
    );
  }

  const mediaIds = [
    row.faviconMediaId,
    row.ogImageMediaId,
    row.resumeMediaId,
    row.logoMediaId,
  ].filter((id): id is string => Boolean(id));

  const mediaRows =
    mediaIds.length > 0 ? await db.select().from(media).where(inArray(media.id, mediaIds)) : [];
  const initialMedia = Object.fromEntries(mediaRows.map((m) => [m.id, m]));

  return <SettingsClient settings={row} initialMedia={initialMedia} />;
}
