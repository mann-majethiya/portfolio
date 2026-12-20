'use client';

import { useActionState, useEffect, useRef } from 'react';
import { changePasswordAction, type ChangePasswordState } from '@/actions/auth';

const initialState: ChangePasswordState = {
  ok: false,
  error: null,
  message: null,
};

export function ChangePasswordForm() {
  const [state, formAction, isPending] = useActionState(changePasswordAction, initialState);
  const formRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      <div>
        <label
          htmlFor="currentPassword"
          className="mb-1.5 block text-sm font-medium text-neutral-800"
        >
          Current password
        </label>
        <input
          id="currentPassword"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
          className="block w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 shadow-xs focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/15 focus:outline-none"
        />
        {state.fieldErrors?.currentPassword?.[0] ? (
          <p className="mt-1 text-xs text-red-700">{state.fieldErrors.currentPassword[0]}</p>
        ) : null}
      </div>

      <div>
        <label htmlFor="newPassword" className="mb-1.5 block text-sm font-medium text-neutral-800">
          New password
        </label>
        <input
          id="newPassword"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          minLength={12}
          required
          className="block w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 shadow-xs focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/15 focus:outline-none"
        />
        <p className="mt-1 text-xs text-neutral-500">Minimum 12 characters.</p>
        {state.fieldErrors?.newPassword?.[0] ? (
          <p className="mt-1 text-xs text-red-700">{state.fieldErrors.newPassword[0]}</p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor="confirmPassword"
          className="mb-1.5 block text-sm font-medium text-neutral-800"
        >
          Confirm new password
        </label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          minLength={12}
          required
          className="block w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 shadow-xs focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/15 focus:outline-none"
        />
        {state.fieldErrors?.confirmPassword?.[0] ? (
          <p className="mt-1 text-xs text-red-700">{state.fieldErrors.confirmPassword[0]}</p>
        ) : null}
      </div>

      {state.error ? (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
        >
          {state.error}
        </div>
      ) : null}

      {state.message ? (
        <div
          role="status"
          className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
        >
          {state.message}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-800 focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? 'Updating...' : 'Update password'}
      </button>
    </form>
  );
}
