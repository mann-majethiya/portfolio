import type { z } from 'zod';
import { heroDefaults } from './hero/defaults';
import { heroSchema } from './hero/schema';
import { aboutDefaults } from './about/defaults';
import { aboutSchema } from './about/schema';
import { disciplinesDefaults } from './disciplines/defaults';
import { disciplinesSchema } from './disciplines/schema';
import { selectedProjectsDefaults } from './selected-projects/defaults';
import { selectedProjectsSchema } from './selected-projects/schema';
import { skillsDefaults } from './skills/defaults';
import { skillsSchema } from './skills/schema';
import { contactDefaults } from './contact/defaults';
import { contactSchema } from './contact/schema';
import { footerDefaults } from './footer/defaults';
import { footerSchema } from './footer/schema';

export interface SectionRegistryEntry<TSchema extends z.ZodType = z.ZodType> {
  label: string;
  description: string;
  schema: TSchema;
  defaults: z.infer<TSchema>;
}

/**
 * Section registry (Phase 2: schema + defaults; Renderers added in Phase 3, AdminForms in Phase 6).
 * Adding a new section type requires creating `src/sections/<type>/` plus one entry here.
 */
export const sectionRegistry = {
  hero: {
    label: 'Hero',
    description: 'Full-bleed intro with greeting pill, display name, portrait, and CTA.',
    schema: heroSchema,
    defaults: heroDefaults,
  },
  about: {
    label: 'About',
    description: 'Portrait Polaroid, Caveat tagline, heading, and bio paragraphs.',
    schema: aboutSchema,
    defaults: aboutDefaults,
  },
  disciplines: {
    label: 'Disciplines',
    description: 'Links to discipline pages with chrome artwork.',
    schema: disciplinesSchema,
    defaults: disciplinesDefaults,
  },
  'selected-projects': {
    label: 'Selected Projects',
    description: 'Grouped home-page projects with media tabs and previews.',
    schema: selectedProjectsSchema,
    defaults: selectedProjectsDefaults,
  },
  skills: {
    label: 'Technical Skills',
    description: 'Skill groups rendered as progress bars or AI pill chips.',
    schema: skillsSchema,
    defaults: skillsDefaults,
  },
  contact: {
    label: 'Contact',
    description: 'Closing CTA with tilted sticky note, email button, socials, and CV link.',
    schema: contactSchema,
    defaults: contactDefaults,
  },
  footer: {
    label: 'Footer',
    description: 'Copyright line, back-to-top link, and discipline-page footer action.',
    schema: footerSchema,
    defaults: footerDefaults,
  },
} as const satisfies Record<string, SectionRegistryEntry>;

export type SectionType = keyof typeof sectionRegistry;

export function isSectionType(value: string): value is SectionType {
  return Object.prototype.hasOwnProperty.call(sectionRegistry, value);
}
