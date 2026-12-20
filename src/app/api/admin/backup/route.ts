import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth-guard';
import { buildContentBackup } from '@/lib/backup';

export async function GET(): Promise<NextResponse> {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const backup = await buildContentBackup();
  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `portfolio-backup-${stamp}.json`;

  return new NextResponse(JSON.stringify(backup, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store, max-age=0',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}
