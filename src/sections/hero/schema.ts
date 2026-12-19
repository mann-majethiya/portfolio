import { z } from 'zod';
import { linkSchema, mediaRefSchema } from '@/lib/validators';

export const heroSchema = z.object({
  greeting: z.string().min(1),
  headline: z.string().min(1),
  tagline: z.string().min(1),
  primaryCta: linkSchema,
  scrollDown: z.object({
    label: z.string().min(1),
    href: z.string().min(1),
  }),
  eyebrow: z.string().min(1),
  sideIndex: z.array(z.string().min(1)).default([]),
  media: mediaRefSchema.optional(),
});

export type HeroContent = z.infer<typeof heroSchema>;
