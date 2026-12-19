import { z } from 'zod';
import { socialLinkSchema } from '@/lib/validators';

export const contactSchema = z.object({
  sectionNumber: z.string().min(1),
  label: z.string().min(1),
  scriptTagline: z.string().min(1),
  heading: z.string().min(1),
  stickyNote: z.string().min(1),
  email: z.email(),
  socials: z.array(socialLinkSchema).default([]),
  cv: z.object({
    label: z.string().min(1),
    meta: z.string().min(1),
    mediaId: z.uuid().optional(),
    fallbackUrl: z.url().optional(),
  }),
});

export type ContactContent = z.infer<typeof contactSchema>;
