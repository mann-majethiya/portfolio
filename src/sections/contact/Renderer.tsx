import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Heading } from '@/components/ui/Heading';
import { SiteLink } from '@/components/ui/Link';
import { Pill } from '@/components/ui/Pill';
import { Section } from '@/components/ui/Section';
import { Reveal } from '@/components/site/Reveal';
import { StickyNote } from '@/components/site/StickyNote';
import type { MediaRow } from '@/db/queries/media';
import { getSiteSettings } from '@/db/queries/site';
import type { ContactContent } from './schema';

export interface ContactRendererProps {
  content: ContactContent;
  anchor?: string | null;
  resolvedMedia: Record<string, MediaRow>;
}

function toDownloadUrl(blobUrl?: string | null, fallbackUrl?: string | null): string | null {
  if (blobUrl) {
    try {
      const parsed = new URL(blobUrl);
      if (parsed.hostname.endsWith('blob.vercel-storage.com')) {
        parsed.searchParams.set('download', '1');
        return parsed.toString();
      }
      return blobUrl;
    } catch {
      return blobUrl;
    }
  }
  return fallbackUrl ?? null;
}

/**
 * Contact home section Renderer (dark `ink` surface, DB-driven, tokens-only).
 * Presentation copy comes from the section; contact email, socials, and CV file
 * come solely from `site_settings` (single source of truth).
 */
export async function ContactRenderer({ content, anchor }: ContactRendererProps) {
  const settings = await getSiteSettings();
  const email = settings?.contactEmail ?? '';
  const socials = settings?.socials ?? [];
  const cvMedia = settings?.resumeMediaId
    ? settings.resolvedMedia[settings.resumeMediaId]
    : undefined;
  const cvHref = toDownloadUrl(cvMedia?.url, settings?.resumeUrlFallback);

  return (
    <Section id={anchor ?? 'contact'} surface="ink" padding="contact">
      <Container>
        <div className="flex flex-col gap-[var(--contact-inner-gap)]">
          {/* Top row: eyebrow left + Caveat script right (always one horizontal row) */}
          <Reveal className="flex items-baseline justify-between gap-4">
            <Pill variant="eyebrow-muted">{content.label}</Pill>
            <p className="type-script text-accent shrink-0">{content.scriptTagline}</p>
          </Reveal>

          {/* Main block: H2 + details row */}
          <Reveal className="flex flex-col gap-[var(--contact-main-gap)]">
            <Heading as="h2" variant="display" className="text-cream">
              {content.heading}
            </Heading>

            <div className="tablet:flex-row tablet:items-start tablet:gap-[var(--contact-details-gap-tablet)] layout-desktop:gap-[var(--contact-details-gap-desktop)] flex flex-col gap-[var(--contact-details-gap-mobile)]">
              <div className="tablet:shrink-0 pt-2">
                <StickyNote>{content.stickyNote}</StickyNote>
              </div>

              <div className="flex w-full max-w-[var(--contact-cta-w)] flex-col items-start">
                {email ? (
                  <Button
                    variant="primary"
                    href={`mailto:${email}`}
                    className="hover:bg-paper hover:border-paper min-h-[var(--contact-cta-h)] w-full transition-colors duration-[var(--dur-nav-hover)]"
                  >
                    {email.toUpperCase()}
                  </Button>
                ) : null}

                {socials.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-[var(--contact-socials-gap)] pt-4">
                    {socials.map((social) => (
                      <SiteLink
                        key={`${social.label}-${social.url}`}
                        href={social.url}
                        external
                        dimOnHover
                        className="type-ui text-cream py-[var(--contact-socials-py)]"
                      >
                        {social.label}
                      </SiteLink>
                    ))}
                  </div>
                ) : null}

                {cvHref ? (
                  <SiteLink
                    href={cvHref}
                    external
                    dimOnHover
                    className="flex w-full flex-col items-start gap-2 pt-[var(--contact-cv-pt)] pb-[var(--contact-cv-pb)]"
                  >
                    <span className="flex w-full items-center justify-between gap-4">
                      <span className="type-cv text-cream">{content.cv.label}</span>
                      <span aria-hidden="true" className="type-cv-arrow text-cream">
                        ↓
                      </span>
                    </span>
                    <span className="type-meta text-cream-68">{content.cv.meta}</span>
                  </SiteLink>
                ) : null}
              </div>
            </div>
          </Reveal>
        </div>
      </Container>
    </Section>
  );
}
