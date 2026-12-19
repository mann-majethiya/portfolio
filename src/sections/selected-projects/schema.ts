import { z } from 'zod';

export const selectedProjectsGroupSchema = z.object({
  key: z.enum(['3d-experiential', 'motion-video']),
  label: z.string().min(1),
});

export const selectedProjectsSchema = z.object({
  sectionNumber: z.string().min(1),
  label: z.string().min(1),
  heading: z.string().min(1),
  subtitle: z.string().optional(),
  groups: z.array(selectedProjectsGroupSchema).min(1),
});

export type SelectedProjectsContent = z.infer<typeof selectedProjectsSchema>;
