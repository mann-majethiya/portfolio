import type { ReactNode } from 'react';
import NextLink from 'next/link';

export interface SiteLinkProps {
  href: string;
  children: ReactNode;
  external?: boolean;
  dimOnHover?: boolean;
  className?: string;
  ariaLabel?: string;
  onClick?: () => void;
}

export function SiteLink({
  href,
  children,
  external = false,
  dimOnHover = false,
  className = '',
  ariaLabel,
  onClick,
}: SiteLinkProps) {
  const classes =
    `site-focus-ring inline-flex items-center ${dimOnHover ? 'site-nav-hover' : ''} ${className}`.trim();

  if (external || href.startsWith('http://') || href.startsWith('https://')) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={ariaLabel}
        onClick={onClick}
        className={classes}
      >
        {children}
      </a>
    );
  }

  if (href.startsWith('#') || href.startsWith('mailto:')) {
    return (
      <a href={href} aria-label={ariaLabel} onClick={onClick} className={classes}>
        {children}
      </a>
    );
  }

  return (
    <NextLink href={href} aria-label={ariaLabel} onClick={onClick} className={classes}>
      {children}
    </NextLink>
  );
}
