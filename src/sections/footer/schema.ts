import { z } from 'zod';
import { linkSchema } from '@/lib/validators';

export const footerSchema = z.object({
  copyright: z.string().min(1),
  backToTopLabel: z.string().min(1),
  backToTopHref: z.string().min(1),
  disciplineLabel: z.string().min(1),
  disciplineCta: linkSchema,
});

export type FooterContent = z.infer<typeof footerSchema>;
