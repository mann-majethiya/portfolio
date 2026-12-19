import { SiteLink } from '@/components/ui/Link';
import { StatusDot } from '@/components/ui/StatusDot';

export interface NavItem {
  label: string;
  href: string;
}

export interface NavPillProps {
  logoText?: string;
  logoHref?: string;
  items: NavItem[];
  className?: string;
}

/**
 * Floating pill navigation bar matching the live Framer site:
 * circular logo pill (`M.`) on left, glass pill with uppercase mono links + orange status dot on right.
 * Intentionally stays horizontal at 390px (no hamburger menu on the live site).
 */
export function NavPill({
  logoText = 'M.',
  logoHref = '#top',
  items,
  className = '',
}: NavPillProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className={`flex w-full items-center justify-between ${className}`.trim()}
    >
      <SiteLink
        href={logoHref}
        dimOnHover
        className="bg-nav-surface type-logo text-cream flex size-[var(--size-nav-logo)] shrink-0 items-center justify-center rounded-[var(--radius-pill)] backdrop-blur-[var(--blur-nav)]"
      >
        {logoText}
      </SiteLink>

      <div className="bg-nav-surface tablet:gap-8 tablet:px-7 tablet:py-[14px] flex min-w-0 items-center gap-[18px] rounded-[var(--radius-pill)] px-5 py-3 backdrop-blur-[var(--blur-nav)]">
        {items.map((item) => (
          <SiteLink
            key={`${item.label}-${item.href}`}
            href={item.href}
            dimOnHover
            className="type-ui text-cream whitespace-nowrap"
          >
            {item.label}
          </SiteLink>
        ))}
        <StatusDot />
      </div>
    </nav>
  );
}
