import { Container } from '@/components/ui/Container';
import { SiteLink } from '@/components/ui/Link';
import { Rule } from '@/components/ui/Rule';
import { Reveal } from '@/components/site/Reveal';
import type { MediaRow } from '@/db/queries/media';
import { getSiteSettings } from '@/db/queries/site';
import type { FooterContent } from './schema';

export interface FooterRendererProps {
  content: FooterContent;
  anchor?: string | null;
  resolvedMedia: Record<string, MediaRow>;
}

/**
 * Home Footer Renderer (dark `ink` surface, DB-driven, tokens-only).
 * Reads copyright and back-to-top link solely from `site_settings.footer` — never `new Date()`.
 */
export async function FooterRenderer(_props: FooterRendererProps) {
  void _props;
  const settings = await getSiteSettings();
  const footer = settings?.footer;
  if (!footer) return null;

  return (
    <footer className="bg-ink text-cream w-full pb-[var(--space-footer-y)]">
      <Container>
        <Reveal className="flex flex-col gap-8">
          <Rule tone="dark" />
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="type-ui text-muted">{footer.copyright}</span>
            <SiteLink href={footer.backToTopHref} dimOnHover className="type-ui text-cream">
              {footer.backToTopLabel}
            </SiteLink>
          </div>
        </Reveal>
      </Container>
    </footer>
  );
}
