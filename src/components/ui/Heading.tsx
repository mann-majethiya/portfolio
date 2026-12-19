import type { ReactNode } from 'react';

export type HeadingTag = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p' | 'span';
export type HeadingVariant =
  'display' | 'section' | 'group' | 'card' | 'video-card' | 'logo' | 'script';

const variantClass: Record<HeadingVariant, string> = {
  display: 'type-display',
  section: 'type-section',
  group: 'type-group',
  card: 'type-card',
  'video-card': 'type-video-card',
  logo: 'type-logo',
  script: 'type-script',
};

export interface HeadingProps {
  as?: HeadingTag;
  variant?: HeadingVariant;
  children: ReactNode;
  className?: string;
}

export function Heading({
  as: Tag = 'h2',
  variant = 'section',
  children,
  className = '',
}: HeadingProps) {
  return (
    <Tag className={`break-words ${variantClass[variant]} ${className}`.trim()}>{children}</Tag>
  );
}
