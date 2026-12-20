'use client';

import { useState } from 'react';
import { restoreRevisionAction } from '@/actions/revisions';
import { useToast } from './Toast';

interface RevRow {
  id: string;
  entityType: string;
  entityId: string;
  action: 'create' | 'update' | 'delete';
  snapshot: Record<string, unknown>;
  createdBy: string;
  createdAt: Date;
}

function describeSnapshot(rev: RevRow): string {
  const s = rev.snapshot;
  const label =
    (typeof s.title === 'string' && s.title) ||
    (typeof s.name === 'string' && s.name) ||
    (typeof s.siteName === 'string' && s.siteName) ||
    (typeof s.type === 'string' && `Section (${s.type})`) ||
    rev.entityId.slice(0, 8);
  return label;
}

export function HistoryClient({
  deletedRevisions,
  recentRevisions,
}: {
  deletedRevisions: RevRow[];
  recentRevisions: RevRow[];
}) {
  const toast = useToast();
  const [restoringId, setRestoringId] = useState<string | null>(null);

  const handleRestore = async (revisionId: string) => {
    setRestoringId(revisionId);
    try {
      const res = await restoreRevisionAction({ revisionId });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success('Revision restored. Refreshing...');
      window.location.reload();
    } finally {
      setRestoringId(null);
    }
  };

  const renderList = (rows: RevRow[], emptyText: string) =>
    rows.length === 0 ? (
      <p className="rounded-lg border border-dashed border-neutral-300 bg-white p-6 text-center text-sm text-neutral-500">
        {emptyText}
      </p>
    ) : (
      <ul className="divide-y divide-neutral-200 overflow-hidden rounded-lg border border-neutral-200 bg-white">
        {rows.map((rev) => {
          const canRestore = ['section', 'project', 'discipline', 'site_settings'].includes(
            rev.entityType,
          );
          return (
            <li
              key={rev.id}
              className="flex flex-col justify-between gap-2 px-4 py-3 text-sm sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded px-1.5 py-0.5 text-xs font-medium ${
                      rev.action === 'delete'
                        ? 'bg-red-100 text-red-800'
                        : rev.action === 'create'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-neutral-200 text-neutral-800'
                    }`}
                  >
                    {rev.action}
                  </span>
                  <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[11px] text-neutral-700">
                    {rev.entityType}
                  </span>
                  <span className="truncate font-medium text-neutral-900">
                    {describeSnapshot(rev)}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-neutral-500">
                  {rev.createdBy} ·{' '}
                  {new Date(rev.createdAt).toISOString().slice(0, 19).replace('T', ' ')} UTC
                </p>
              </div>
              {canRestore ? (
                <button
                  type="button"
                  disabled={restoringId !== null}
                  onClick={() => void handleRestore(rev.id)}
                  className="shrink-0 self-end rounded border border-neutral-300 bg-white px-3 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-100 disabled:opacity-50 sm:self-center"
                >
                  {restoringId === rev.id ? 'Restoring...' : 'Restore'}
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
    );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">History</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Inspect recent edits and restore deleted projects, sections, or disciplines.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-neutral-900">Recently deleted</h2>
        {renderList(deletedRevisions, 'No deleted items recorded yet.')}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-neutral-900">Recent revisions</h2>
        {renderList(recentRevisions, 'No revisions recorded yet.')}
      </section>
    </div>
  );
}
