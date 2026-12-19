import { z } from 'zod';
import { mediaRefSchema } from '@/lib/validators';

export const disciplinesSchema = z.object({
  sectionNumber: z.string().min(1),
  label: z.string().min(1),
  heading: z.string().min(1),
  artwork: mediaRefSchema.optional(),
});

export type DisciplinesContent = z.infer<typeof disciplinesSchema>;
