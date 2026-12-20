import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ToastProvider } from '@/components/admin/Toast';

export const metadata: Metadata = {
  title: {
    default: 'Admin',
    template: '%s | Admin',
  },
  icons: {
    icon: '/admin-icon.svg',
  },
  robots: {
    index: false,
    follow: false,
  },
};

/**
 * Neutral admin shell root — intentionally does NOT load public site fonts,
 * tokens, `.site-theme`, or MotionProvider.
 */
export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-neutral-50 font-sans text-neutral-900 antialiased">
      <ToastProvider>{children}</ToastProvider>
    </div>
  );
}
