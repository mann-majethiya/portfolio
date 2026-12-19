import { and, asc, eq, isNotNull } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { projects } from '@/db/schema';
import { CACHE_TAGS, applyCacheTags } from '@/lib/cache';
import { getMediaMapByIds, type MediaRow } from './media';

export type ProjectRow = typeof projects.$inferSelect;

export interface ProjectsWithMedia {
  projects: ProjectRow[];
  resolvedMedia: Record<string, MediaRow>;
}

function collectProjectMediaIds(rows: ProjectRow[]): string[] {
  const ids: string[] = [];
  for (const row of rows) {
    for (const tab of row.mediaTabs) {
      if (tab.mediaId) ids.push(tab.mediaId);
      if (tab.posterMediaId) ids.push(tab.posterMediaId);
    }
  }
  return ids;
}

/** All published projects ordered for admin/general listing. */
export async function getPublishedProjects(): Promise<ProjectsWithMedia> {
  'use cache';
  applyCacheTags(CACHE_TAGS.projects, CACHE_TAGS.media);

  const db = getDb();
  const rows = await db
    .select()
    .from(projects)
    .where(eq(projects.status, 'published'))
    .orderBy(asc(projects.homeGroup), asc(projects.homeOrder), asc(projects.title));

  const resolvedMedia = await getMediaMapByIds(collectProjectMediaIds(rows));
  return { projects: rows, resolvedMedia };
}

/** Published projects assigned to a home-page group (`3d-experiential`, `motion-video`). */
export async function getHomeProjectsByGroup(): Promise<{
  groups: Record<string, ProjectRow[]>;
  resolvedMedia: Record<string, MediaRow>;
}> {
  'use cache';
  applyCacheTags(CACHE_TAGS.projects, CACHE_TAGS.media);

  const db = getDb();
  const publishedRows = await db
    .select()
    .from(projects)
    .where(and(isNotNull(projects.homeGroup), eq(projects.status, 'published')))
    .orderBy(asc(projects.homeGroup), asc(projects.homeOrder));

  const groups: Record<string, ProjectRow[]> = {};
  for (const row of publishedRows) {
    const key = row.homeGroup;
    if (!key) continue;
    const list = groups[key] ?? [];
    list.push(row);
    groups[key] = list;
  }

  const resolvedMedia = await getMediaMapByIds(collectProjectMediaIds(publishedRows));
  return { groups, resolvedMedia };
}
