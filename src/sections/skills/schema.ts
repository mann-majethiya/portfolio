import { z } from 'zod';

export const skillsSchema = z.object({
  sectionNumber: z.string().min(1),
  label: z.string().min(1),
  heading: z.string().min(1),
  subtitle: z.string().optional(),
});

export type SkillsContent = z.infer<typeof skillsSchema>;
