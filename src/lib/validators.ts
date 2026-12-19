import { z } from 'zod';

/**
 * Shared Zod 4 building blocks used across section schemas, DB validation,
 * Server Actions, and admin forms.
 */

export const linkSchema = z.object({
  label: z.string().min(1),
  href: z.string().min(1),
  external: z.boolean().default(false),
  cta: z.boolean().optional(),
});

export type LinkInput = z.infer<typeof linkSchema>;

export const mediaRefSchema = z.object({
  mediaId: z.uuid(),
  alt: z.string().optional(),
});

export type MediaRef = z.infer<typeof mediaRefSchema>;

export const socialLinkSchema = z.object({
  label: z.string().min(1),
  url: z.url(),
  icon: z.string().min(1),
});

export const emptyStateSchema = z.object({
  text: z.string().min(1),
  href: z.string().min(1),
});

export const seoSchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  ogMediaId: z.uuid().optional(),
  noindex: z.boolean().optional(),
});

export const specItemSchema = z.object({
  label: z.string().min(1),
  value: z.string().min(1),
});

export const mediaTabSchema = z
  .object({
    label: z.string().min(1),
    kind: z.enum(['image', 'youtube', 'video']),
    mediaId: z.uuid().optional(),
    youtubeUrl: z.url().optional(),
    posterMediaId: z.uuid().optional(),
    aspect: z.enum(['16:9', '9:16']).default('16:9'),
  })
  .superRefine((tab, ctx) => {
    if (tab.kind === 'image' && !tab.mediaId) {
      ctx.addIssue({
        code: 'custom',
        path: ['mediaId'],
        message: 'Image tabs require a mediaId.',
      });
    }
    if (tab.kind === 'youtube' && !tab.youtubeUrl) {
      ctx.addIssue({
        code: 'custom',
        path: ['youtubeUrl'],
        message: 'YouTube tabs require a youtubeUrl.',
      });
    }
    if (tab.kind === 'video' && !tab.mediaId) {
      ctx.addIssue({
        code: 'custom',
        path: ['mediaId'],
        message: 'Video tabs require a mediaId.',
      });
    }
  });

export type MediaTabInput = z.infer<typeof mediaTabSchema>;

/** Application-level check enforcing bars have a level (0–100) and chips stay null. */
export const skillForGroupSchema = z
  .object({
    display: z.enum(['bars', 'chips']),
    name: z.string().min(1),
    level: z.number().int().min(0).max(100).nullable(),
  })
  .superRefine((data, ctx) => {
    if (data.display === 'bars' && data.level === null) {
      ctx.addIssue({
        code: 'custom',
        path: ['level'],
        message: 'Bar skills require a level between 0 and 100.',
      });
    }
    if (data.display === 'chips' && data.level !== null) {
      ctx.addIssue({
        code: 'custom',
        path: ['level'],
        message: 'Chip skills must not have a level.',
      });
    }
  });
