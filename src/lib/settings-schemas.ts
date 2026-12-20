import { z } from 'zod';

/**
 * Validated href rule for navigation and footer links:
 * must start with `/`, `#`, `./#`, or `https://`.
 */
export const safeHrefSchema = z
  .string()
  .trim()
  .min(1, 'Link URL is required.')
  .refine(
    (value) =>
      value.startsWith('/') ||
      value.startsWith('#') ||
      value.startsWith('./#') ||
      value.startsWith('https://'),
    {
      message: 'URL must start with /, #, ./#, or https://',
    },
  );

export const identitySettingsSchema = z.object({
  siteName: z.string().trim().min(1, 'Site name is required.').max(120),
  tagline: z.string().trim().max(240),
  faviconMediaId: z.string().uuid().nullable(),
  ogImageMediaId: z.string().uuid().nullable(),
  seoTitleTemplate: z.string().trim().max(120),
  seoDescription: z.string().trim().max(320),
});

export type IdentitySettingsInput = z.infer<typeof identitySettingsSchema>;

export const socialItemSchema = z.object({
  id: z.string().optional(),
  label: z.string().trim().min(1, 'Label is required.').max(60),
  url: z.string().trim().url('Enter a valid URL (e.g. https://...).'),
  icon: z.string().trim().min(1, 'Icon key is required.').max(40),
});

export const contactSettingsSchema = z.object({
  contactEmail: z.string().trim().email('Enter a valid email address.'),
  socials: z.array(socialItemSchema),
  resumeMediaId: z.string().uuid().nullable(),
  resumeUrlFallback: z
    .string()
    .trim()
    .refine((v) => v === '' || v.startsWith('https://'), {
      message: 'Fallback URL must be empty or start with https://',
    }),
});

export type ContactSettingsInput = z.infer<typeof contactSettingsSchema>;

export const navItemEditSchema = z.object({
  id: z.string().optional(),
  label: z.string().trim().min(1, 'Label is required.').max(60),
  href: safeHrefSchema,
  external: z.boolean(),
});

export const navigationSettingsSchema = z.object({
  navHome: z.array(navItemEditSchema),
  navSubpages: z.array(navItemEditSchema),
});

export type NavigationSettingsInput = z.infer<typeof navigationSettingsSchema>;

export const footerSettingsSchema = z.object({
  copyright: z.string().trim().min(1, 'Copyright text is required.').max(160),
  backToTopLabel: z.string().trim().min(1, 'Back-to-top label is required.').max(60),
  backToTopHref: safeHrefSchema,
  disciplineLabel: z.string().trim().min(1, 'Sub-page footer label is required.').max(160),
  disciplineCtaLabel: z.string().trim().min(1, 'Button label is required.').max(60),
  disciplineCtaHref: safeHrefSchema,
  disciplineCtaExternal: z.boolean(),
});

export type FooterSettingsInput = z.infer<typeof footerSettingsSchema>;
