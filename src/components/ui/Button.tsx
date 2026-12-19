import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { SiteLink } from './Link';

export type ButtonVariant = 'primary' | 'outline-pill' | 'ghost';
export type ButtonSize = 'default' | 'lg';

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-accent text-ink border border-[var(--color-border-button-accent)] rounded-[var(--radius-btn)] type-ui',
  'outline-pill':
    'bg-transparent text-cream border border-[var(--color-border-outline-pill)] rounded-[var(--radius-pill)] type-ui site-nav-hover',
  ghost: 'bg-transparent text-cream type-ui site-nav-hover p-0',
};

const sizeClasses: Record<ButtonVariant, Record<ButtonSize, string>> = {
  primary: {
    default: 'px-6 py-[14px] gap-3',
    lg: 'px-6 py-4 gap-3',
  },
  'outline-pill': {
    default: 'px-6 py-3 gap-3',
    lg: 'px-6 py-[14px] gap-3',
  },
  ghost: {
    default: 'gap-3',
    lg: 'gap-3',
  },
};

interface SharedProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
  className?: string;
}

export type ButtonProps = SharedProps &
  (
    | { href: string; external?: boolean; ariaLabel?: string }
    | ({ href?: undefined } & ButtonHTMLAttributes<HTMLButtonElement>)
  );

export function Button(props: ButtonProps) {
  const { variant = 'primary', size = 'default', children, className = '' } = props;
  const classes =
    `site-focus-ring inline-flex items-center justify-center whitespace-nowrap ${variantClasses[variant]} ${sizeClasses[variant][size]} ${className}`.trim();

  if (props.href !== undefined) {
    return (
      <SiteLink
        href={props.href}
        external={props.external}
        ariaLabel={props.ariaLabel}
        className={classes}
      >
        {children}
      </SiteLink>
    );
  }

  const {
    type = 'button',
    variant: _v,
    size: _s,
    href: _h,
    className: _c,
    children: _ch,
    ...rest
  } = props;
  void _v;
  void _s;
  void _h;
  void _c;
  void _ch;

  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  );
}
