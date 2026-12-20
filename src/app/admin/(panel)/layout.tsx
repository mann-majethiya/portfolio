import type { ReactNode } from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { requireAdminSession } from '@/lib/auth-guard';

/**
 * Auth-protected admin panel layout.
 * Opts out of instant static-shell validation so session checks run before rendering.
 */
export const instant = false;

export default async function AdminPanelLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdminSession();

  return <AdminShell userEmail={admin.email}>{children}</AdminShell>;
}
