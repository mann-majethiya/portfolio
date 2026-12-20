'use client';

import { useEffect, useState } from 'react';
import { listEntityRevisionsAction, restoreRevisionAction } from '@/actions/revisions';
import type { RevisionEntityType } from '@/lib/admin/revisions-service';
import { useToast } from './Toast';

interface RevisionItem {
  id: string;
  entityType: string;
  entityId: string;
  action: 'create' | 'update' | 'delete';
  createdBy: string;
  createdAt: Date | string;
}

export function HistoryDrawer({
  open,
  onClose,
  entityType,
  entityId,
  title = 'Revision history',
  onRestored,
}: {
  open: boolean;
  onClose: () => void;
  entityType: RevisionEntityType;
  entityId: string;
  title?: string;
  onRestored?: () => void;
}) {
  const toast = useToast();
  const [items, setItems] = useState<RevisionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !entityId) return;
    let active = true;
    void (async () => {
      const res = await listEntityRevisionsAction({ entityType, entityId });
      if (!active) return;
      if (res.ok) setItems(res.data);
      else toast.error(res.error);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [open, entityType, entityId, toast]);

  if (!open) return null;

  const handleRestore = async (revisionId: string) => {
    setRestoringId(revisionId);
    try {
      const res = await restoreRevisionAction({ revisionId });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success('Revision restored.');
      onRestored?.();
      onClose();
    } finally {
      setRestoringId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[85] flex justify-end bg-neutral-950/40">
      <button type="button" aria-label="Close history" onClick={onClose} className="flex-1" />
      <aside className="flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-neutral-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-neutral-900">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded px-2 py-1 text-xs text-neutral-600 hover:bg-neutral-100"
          >
            Close
          </button>
        </div>

        <div className="flex-1 p-5">
          {loading ? (
            <p className="py-8 text-center text-xs text-neutral-500">Loading history...</p>
          ) : items.length === 0 ? (
            <p className="py-8 text-center text-xs text-neutral-500">
              No revisions recorded yet for this item.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {items.map((rev) => (
                <li
                  key={rev.id}
                  className="flex items-center justify-between gap-3 rounded-md border border-neutral-200 bg-neutral-50 p-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 font-medium ${
                          rev.action === 'delete'
                            ? 'bg-red-100 text-red-800'
                            : rev.action === 'create'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-neutral-200 text-neutral-800'
                        }`}
                      >
                        {rev.action}
                      </span>
                      <span className="truncate text-neutral-600">{rev.createdBy}</span>
                    </div>
                    <p className="mt-1 text-neutral-500">
                      {new Date(rev.createdAt).toISOString().slice(0, 19).replace('T', ' ')} UTC
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={restoringId !== null}
                    onClick={() => void handleRestore(rev.id)}
                    className="shrink-0 rounded border border-neutral-300 bg-white px-2.5 py-1 font-medium text-neutral-800 hover:bg-neutral-100 disabled:opacity-50"
                  >
                    {restoringId === rev.id ? 'Restoring...' : 'Restore'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
