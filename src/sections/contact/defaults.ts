import type { ContactContent } from './schema';

export const contactDefaults: ContactContent = {
  sectionNumber: '(06)',
  label: 'Contact',
  scriptTagline: 'Say hello',
  heading: '',
  stickyNote: 'Get in touch about roles, collaborations or project enquiries.',
  cv: {
    label: 'Download my CV',
    meta: 'PDF · Curriculum Vitae',
  },
};
