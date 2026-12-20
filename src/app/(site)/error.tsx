'use client';

import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Heading } from '@/components/ui/Heading';
import { Pill } from '@/components/ui/Pill';
import { Section } from '@/components/ui/Section';

export default function SiteError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="bg-ink text-cream flex min-h-screen items-center">
      <meta name="robots" content="noindex, nofollow" />
      <title>Something Went Wrong</title>
      <Section surface="ink">
        <Container className="flex flex-col items-start gap-6">
          <Pill variant="eyebrow-accent">ERROR</Pill>
          <Heading as="h1" variant="section" className="text-cream">
            SOMETHING WENT WRONG
          </Heading>
          <p className="type-body text-muted max-w-[var(--discipline-empty-max)]">
            An unexpected error occurred while loading this page.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button variant="primary" onClick={reset}>
              TRY AGAIN
            </Button>
            <Button variant="outline-pill" href="/">
              BACK TO HOME
            </Button>
          </div>
        </Container>
      </Section>
    </main>
  );
}
