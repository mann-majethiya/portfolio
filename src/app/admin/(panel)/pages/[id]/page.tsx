import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageEditorClient } from '@/components/admin/PageEditorClient';
import { getPageEditorData } from '@/lib/admin/pages-service';
import { requireAdminSession } from '@/lib/auth-guard';
import { getSectionRegistryMeta } from '@/sections/registry';

export const instant = false;
export const metadata: Metadata = { title: 'Edit page' };

export default async function AdminPageEditorPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminSession();
  const { id } = await params;

  const data = await getPageEditorData(id);
  if (!data) {
    notFound();
  }

  return (
    <PageEditorClient
      initialPage={data.page}
      initialSections={data.sections}
      initialMedia={data.mediaMap}
      registryMeta={getSectionRegistryMeta()}
    />
  );
}
