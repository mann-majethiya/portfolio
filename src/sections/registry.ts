import type { ComponentType } from 'react';
import type { z } from 'zod';
import type { MediaRow } from '@/db/queries/media';
import { heroDefaults } from './hero/defaults';
import { heroSchema } from './hero/schema';
import { HeroRenderer } from './hero/Renderer';
import { aboutDefaults } from './about/defaults';
import { aboutSchema } from './about/schema';
import { AboutRenderer } from './about/Renderer';
import { disciplinesDefaults } from './disciplines/defaults';
import { disciplinesSchema } from './disciplines/schema';
import { DisciplinesRenderer } from './disciplines/Renderer';
import { selectedProjectsDefaults } from './selected-projects/defaults';
import { selectedProjectsSchema } from './selected-projects/schema';
import { SelectedProjectsRenderer } from './selected-projects/Renderer';
import { skillsDefaults } from './skills/defaults';
import { skillsSchema } from './skills/schema';
import { SkillsRenderer } from './skills/Renderer';
import { contactDefaults } from './contact/defaults';
import { contactSchema } from './contact/schema';
import { ContactRenderer } from './contact/Renderer';
import { footerDefaults } from './footer/defaults';
import { footerSchema } from './footer/schema';
import { FooterRenderer } from './footer/Renderer';

export interface SectionRendererProps<TContent = unknown> {
  content: TContent;
  anchor?: string | null;
  resolvedMedia: Record<string, MediaRow>;
}

function defineSection<TSchema extends z.ZodType>(entry: {
  label: string;
  description: string;
  schema: TSchema;
  defaults: z.infer<TSchema>;
  Renderer?: ComponentType<SectionRendererProps<z.infer<TSchema>>>;
}) {
  return entry;
}

/**
 * Section registry (Renderers added progressively in Phase 3; AdminForms in Phase 6).
 * Adding a new section type requires creating `src/sections/<type>/` plus one entry here.
 */
export const sectionRegistry = {
  hero: defineSection({
    label: 'Hero',
    description: 'Full-bleed intro with greeting pill, display name, portrait, and CTA.',
    schema: heroSchema,
    defaults: heroDefaults,
    Renderer: HeroRenderer,
  }),
  about: defineSection({
    label: 'About',
    description: 'Portrait Polaroid, Caveat tagline, heading, and bio paragraphs.',
    schema: aboutSchema,
    defaults: aboutDefaults,
    Renderer: AboutRenderer,
  }),
  disciplines: defineSection({
    label: 'Disciplines',
    description: 'Links to discipline pages with chrome artwork.',
    schema: disciplinesSchema,
    defaults: disciplinesDefaults,
    Renderer: DisciplinesRenderer,
  }),
  'selected-projects': defineSection({
    label: 'Selected Projects',
    description: 'Grouped home-page projects with media tabs and previews.',
    schema: selectedProjectsSchema,
    defaults: selectedProjectsDefaults,
    Renderer: SelectedProjectsRenderer,
  }),
  skills: defineSection({
    label: 'Technical Skills',
    description: 'Skill groups rendered as progress bars or AI pill chips.',
    schema: skillsSchema,
    defaults: skillsDefaults,
    Renderer: SkillsRenderer,
  }),
  contact: defineSection({
    label: 'Contact',
    description: 'Closing CTA with tilted sticky note, email button, socials, and CV link.',
    schema: contactSchema,
    defaults: contactDefaults,
    Renderer: ContactRenderer,
  }),
  footer: defineSection({
    label: 'Footer',
    description: 'Copyright line, back-to-top link, and discipline-page footer action.',
    schema: footerSchema,
    defaults: footerDefaults,
    Renderer: FooterRenderer,
  }),
} as const;

export type SectionType = keyof typeof sectionRegistry;

export function isSectionType(value: string): value is SectionType {
  return Object.prototype.hasOwnProperty.call(sectionRegistry, value);
}
