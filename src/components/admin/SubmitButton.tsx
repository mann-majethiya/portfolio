'use client';

import type { ButtonHTMLAttributes, ReactNode } from 'react';

export interface SubmitButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  isPending?: boolean;
  pendingLabel?: string;
  variant?: 'primary' | 'secondary' | 'danger';
  children: ReactNode;
}

const variantClasses: Record<NonNullable<SubmitButtonProps['variant']>, string> = {
  primary:
    'bg-neutral-900 text-white hover:bg-neutral-800 focus-visible:ring-neutral-900 border border-neutral-900',
  secondary:
    'bg-white text-neutral-800 hover:bg-neutral-100 focus-visible:ring-neutral-900 border border-neutral-300',
  danger: 'bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-600 border border-red-600',
};

export function SubmitButton({
  isPending = false,
  pendingLabel = 'Saving...',
  variant = 'primary',
  disabled,
  className = '',
  children,
  type = 'submit',
  ...props
}: SubmitButtonProps) {
  return (
    <button
      type={type}
      disabled={isPending || disabled}
      className={`inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${variantClasses[variant]} ${className}`.trim()}
      {...props}
    >
      {isPending ? pendingLabel : children}
    </button>
  );
}
