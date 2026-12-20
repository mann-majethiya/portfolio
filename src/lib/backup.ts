import { asc } from 'drizzle-orm';
import { getDb } from '@/db/client';
import {
  disciplines,
  media,
  pages,
  projectDisciplines,
  projects,
  sections,
  siteSettings,
  skillGroups,
  skills,
} from '@/db/schema';

/**
 * Exports all content tables as a single portable JSON object.
 * Intentionally NEVER includes `admin_users`, password hashes, `rate_limits`, or secrets.
 */
export async function buildContentBackup() {
  const db = getDb();
  const [
    siteSettingsRows,
    pageRows,
    sectionRows,
    disciplineRows,
    projectRows,
    projectDisciplineRows,
    skillGroupRows,
    skillRows,
    mediaRows,
  ] = await Promise.all([
    db.select().from(siteSettings),
    db.select().from(pages).orderBy(asc(pages.sortOrder), asc(pages.slug)),
    db.select().from(sections).orderBy(asc(sections.pageId), asc(sections.sortOrder)),
    db.select().from(disciplines).orderBy(asc(disciplines.sortOrder)),
    db.select().from(projects).orderBy(asc(projects.slug)),
    db.select().from(projectDisciplines),
    db.select().from(skillGroups).orderBy(asc(skillGroups.sortOrder)),
    db.select().from(skills).orderBy(asc(skills.groupId), asc(skills.sortOrder)),
    db.select().from(media).orderBy(asc(media.pathname)),
  ]);

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    tables: {
      site_settings: siteSettingsRows,
      pages: pageRows,
      sections: sectionRows,
      disciplines: disciplineRows,
      projects: projectRows,
      project_disciplines: projectDisciplineRows,
      skill_groups: skillGroupRows,
      skills: skillRows,
      media: mediaRows,
    },
  };
}
