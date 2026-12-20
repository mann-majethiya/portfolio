import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/admin/LoginForm';
import { auth } from '@/lib/auth';

export const instant = false;

export const metadata: Metadata = {
  title: 'Sign in',
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const session = await auth();
  if (session?.user?.email) {
    redirect('/admin');
  }

  const params = await searchParams;
  const nextPath =
    params.next &&
    (params.next.startsWith('/admin') || params.next.startsWith('/preview')) &&
    !params.next.startsWith('//')
      ? params.next
      : undefined;

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm rounded-lg border border-neutral-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="mb-6">
          <h1 className="text-xl font-semibold tracking-tight text-neutral-900">Admin sign in</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Enter your credentials to manage portfolio content.
          </p>
        </div>

        <LoginForm nextPath={nextPath} />
      </div>
    </main>
  );
}
