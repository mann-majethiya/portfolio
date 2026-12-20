import { Container } from '@/components/ui/Container';
import { SiteLink } from '@/components/ui/Link';
import { Rule } from '@/components/ui/Rule';
import { Reveal } from '@/components/site/Reveal';
import type { MediaRow } from '@/db/queries/media';
import type { FooterContent } from './schema';

export interface FooterRendererProps {
  content: FooterContent;
  anchor?: string | null;
  resolvedMedia: Record<string, MediaRow>;
}

/**
 * Home Footer Renderer (dark `ink` surface, DB-driven, tokens-only).
 * Uses stored `content.copyright` verbatim — never `new Date()`. No Framer badge.
 */
export function FooterRenderer({ content }: FooterRendererProps) {
  return (
    <footer className="bg-ink text-cream w-full pb-[var(--space-footer-y)]">
      <Container>
        <Reveal className="flex flex-col gap-8">
          <Rule tone="dark" />
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="type-ui text-muted">{content.copyright}</span>
            <SiteLink href={content.backToTopHref} dimOnHover className="type-ui text-cream">
              {content.backToTopLabel}
            </SiteLink>
          </div>
        </Reveal>
      </Container>
    </footer>
  );
}
