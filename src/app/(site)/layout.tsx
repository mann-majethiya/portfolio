import type { ReactNode } from 'react';
import { Anton, Caveat, IBM_Plex_Mono, Inter } from 'next/font/google';
import { MotionProvider } from '@/components/site/MotionProvider';
import { ScrollProgress } from '@/components/site/ScrollProgress';

const anton = Anton({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-anton',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-ibm-plex-mono',
  display: 'swap',
});

const caveat = Caveat({
  subsets: ['latin'],
  weight: '600',
  variable: '--font-caveat',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['500', '600'],
  variable: '--font-inter',
  display: 'swap',
});

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div
      className={`site-theme min-h-screen ${anton.variable} ${ibmPlexMono.variable} ${caveat.variable} ${inter.variable}`}
    >
      {/* Ensures elements wrapped in Reveal are never permanently hidden when JS is disabled. */}
      <noscript>
        <style>{`[data-reveal]{opacity:1!important;transform:none!important}`}</style>
      </noscript>
      <a href="#main-content" className="skip-link site-focus-ring">
        Skip to content
      </a>
      <MotionProvider>
        <ScrollProgress />
        {children}
      </MotionProvider>
    </div>
  );
}
