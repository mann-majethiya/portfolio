import { z } from 'zod';
import { mediaRefSchema } from '@/lib/validators';

export const aboutSchema = z.object({
  sectionNumber: z.string().min(1),
  label: z.string().min(1),
  scriptTagline: z.string().min(1),
  heading: z.string().min(1),
  paragraphs: z.array(z.string().min(1)).min(1),
  portrait: mediaRefSchema.optional(),
});

export type AboutContent = z.infer<typeof aboutSchema>;
