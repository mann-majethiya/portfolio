import type { SelectedProjectsContent } from './schema';

export const selectedProjectsDefaults: SelectedProjectsContent = {
  sectionNumber: '(04)',
  label: 'Selected Projects',
  heading: '',
  groups: [
    { key: '3d-experiential', label: '3D & Experiential Design' },
    { key: 'motion-video', label: 'Motion Graphics & Video Production' },
  ],
};
