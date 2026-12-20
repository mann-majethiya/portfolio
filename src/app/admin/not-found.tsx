import Link from 'next/link';

export default function AdminNotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-50 px-4 py-12 font-sans text-neutral-900">
      <div className="w-full max-w-md space-y-4 rounded-lg border border-neutral-200 bg-white p-6 text-center shadow-xs">
        <p className="text-xs font-semibold tracking-wide text-neutral-500 uppercase">404</p>
        <h1 className="text-lg font-semibold text-neutral-900">Admin page not found</h1>
        <p className="text-sm text-neutral-600">
          The requested admin screen does not exist or has been moved.
        </p>
        <div className="pt-2">
          <Link
            href="/admin"
            className="inline-flex rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
