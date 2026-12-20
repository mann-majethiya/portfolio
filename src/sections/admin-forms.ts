'use client';

import type { ComponentType } from 'react';
import { AboutAdminForm } from './about/AdminForm';
import { ContactAdminForm } from './contact/AdminForm';
import { DisciplinesAdminForm } from './disciplines/AdminForm';
import { FooterAdminForm } from './footer/AdminForm';
import { HeroAdminForm, type SectionAdminFormProps } from './hero/AdminForm';
import type { SectionType } from './registry';
import { SelectedProjectsAdminForm } from './selected-projects/AdminForm';
import { SkillsAdminForm } from './skills/AdminForm';

export const sectionAdminForms: Record<
  SectionType,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ComponentType<SectionAdminFormProps<any>>
> = {
  hero: HeroAdminForm,
  about: AboutAdminForm,
  disciplines: DisciplinesAdminForm,
  'selected-projects': SelectedProjectsAdminForm,
  skills: SkillsAdminForm,
  contact: ContactAdminForm,
  footer: FooterAdminForm,
};
