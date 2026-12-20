import { z } from 'zod';

/**
 * Contact section owns presentation copy only.
 * Site-wide contact data (`contactEmail`, `socials`, `resumeMediaId`, `resumeUrlFallback`)
 * lives solely in `site_settings`.
 */
export const contactSchema = z.object({
  sectionNumber: z.string().min(1),
  label: z.string().min(1),
  scriptTagline: z.string().min(1),
  heading: z.string().min(1),
  stickyNote: z.string().min(1),
  cv: z.object({
    label: z.string().min(1),
    meta: z.string().min(1),
  }),
});

export type ContactContent = z.infer<typeof contactSchema>;
