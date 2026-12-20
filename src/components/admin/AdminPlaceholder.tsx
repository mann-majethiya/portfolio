import Link from 'next/link';

export function AdminPlaceholder({
  title,
  phase,
  description,
}: {
  title: string;
  phase: string;
  description: string;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">{title}</h1>
        <p className="mt-1 text-sm text-neutral-600">{description}</p>
      </div>

      <div className="rounded-lg border border-dashed border-neutral-300 bg-white p-8 text-center">
        <p className="text-sm font-medium text-neutral-900">Planned for {phase}</p>
        <p className="mt-1 text-sm text-neutral-600">
          This section is protected and wired into the admin shell. Editing controls will be added
          in {phase}.
        </p>
        <div className="mt-5">
          <Link
            href="/admin"
            className="inline-flex rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
