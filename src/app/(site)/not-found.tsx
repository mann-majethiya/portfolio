import type { Metadata } from 'next';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Heading } from '@/components/ui/Heading';
import { Pill } from '@/components/ui/Pill';
import { Section } from '@/components/ui/Section';

export const metadata: Metadata = {
  title: 'Page Not Found',
  robots: { index: false, follow: false },
};

export default function SiteNotFound() {
  return (
    <main className="bg-ink text-cream flex min-h-screen items-center">
      <Section surface="ink">
        <Container className="flex flex-col items-start gap-6">
          <Pill variant="eyebrow-accent">404 — NOT FOUND</Pill>
          <Heading as="h1" variant="section" className="text-cream">
            PAGE NOT FOUND
          </Heading>
          <p className="type-body text-muted max-w-[var(--discipline-empty-max)]">
            This page doesn’t exist or has moved.
          </p>
          <Button variant="primary" href="/">
            BACK TO HOME →
          </Button>
        </Container>
      </Section>
    </main>
  );
}
