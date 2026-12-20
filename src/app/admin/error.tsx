'use client';

import Link from 'next/link';

export default function AdminError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-50 px-4 py-12 font-sans text-neutral-900">
      <div className="w-full max-w-md space-y-4 rounded-lg border border-neutral-200 bg-white p-6 text-center shadow-xs">
        <h1 className="text-lg font-semibold text-neutral-900">Something went wrong</h1>
        <p className="text-sm text-neutral-600">
          An unexpected error occurred in the admin panel. You can retry or return to the dashboard.
        </p>
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            type="button"
            onClick={reset}
            className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
          >
            Try again
          </button>
          <Link
            href="/admin"
            className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-100"
          >
            Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
