import { and, asc, eq } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { disciplines, projectDisciplines, projects } from '@/db/schema';
import { CACHE_TAGS, applyCacheTags } from '@/lib/cache';
import { getMediaMapByIds, type MediaRow } from './media';
import type { ProjectRow } from './projects';

export type DisciplineRow = typeof disciplines.$inferSelect;

/** All visible disciplines in display order (for Home Disciplines section & sitemap). */
export async function getVisibleDisciplines(): Promise<{
  disciplines: DisciplineRow[];
  resolvedMedia: Record<string, MediaRow>;
}> {
  'use cache';
  applyCacheTags(CACHE_TAGS.projects, CACHE_TAGS.media);

  const db = getDb();
  const rows = await db
    .select()
    .from(disciplines)
    .where(eq(disciplines.visible, true))
    .orderBy(asc(disciplines.sortOrder));

  const mediaIds = rows.map((r) => r.cardMediaId).filter((id): id is string => Boolean(id));
  const resolvedMedia = await getMediaMapByIds(mediaIds);

  return { disciplines: rows, resolvedMedia };
}

/** Single visible discipline page with its ordered published projects. */
export async function getDisciplineBySlug(slug: string): Promise<{
  discipline: DisciplineRow;
  projects: Array<{ project: ProjectRow; sortOrder: number }>;
  resolvedMedia: Record<string, MediaRow>;
} | null> {
  'use cache';
  applyCacheTags(CACHE_TAGS.discipline(slug), CACHE_TAGS.projects, CACHE_TAGS.media);

  const db = getDb();
  const [discipline] = await db
    .select()
    .from(disciplines)
    .where(and(eq(disciplines.slug, slug), eq(disciplines.visible, true)))
    .limit(1);

  if (!discipline) return null;

  const joined = await db
    .select({
      project: projects,
      sortOrder: projectDisciplines.sortOrder,
    })
    .from(projectDisciplines)
    .innerJoin(projects, eq(projectDisciplines.projectId, projects.id))
    .where(
      and(eq(projectDisciplines.disciplineId, discipline.id), eq(projects.status, 'published')),
    )
    .orderBy(asc(projectDisciplines.sortOrder));

  const mediaIds: string[] = [];
  if (discipline.cardMediaId) mediaIds.push(discipline.cardMediaId);
  for (const item of joined) {
    for (const tab of item.project.mediaTabs) {
      if (tab.mediaId) mediaIds.push(tab.mediaId);
      if (tab.posterMediaId) mediaIds.push(tab.posterMediaId);
    }
  }

  const resolvedMedia = await getMediaMapByIds(mediaIds);
  return { discipline, projects: joined, resolvedMedia };
}
