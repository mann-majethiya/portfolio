'use server';

import { inArray } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { projectDisciplines, projects } from '@/db/schema';
import { adminAction } from '@/lib/auth-guard';
import { CACHE_TAGS, invalidateTagsNow } from '@/lib/cache';
import {
  bulkDeleteProjectsSchema,
  bulkDeleteProjectsService,
  bulkProjectsStatusSchema,
  bulkProjectsStatusService,
  createProjectService,
  projectInputSchema,
  reorderHomeProjectsSchema,
  reorderHomeProjectsService,
  updateProjectSchema,
  updateProjectService,
} from '@/lib/admin/projects-service';
import { recordRevision } from '@/lib/admin/revisions-service';

function revalidateProjectTags(disciplineSlugs: string[]) {
  const tags = new Set<string>([CACHE_TAGS.projects, CACHE_TAGS.page('/'), CACHE_TAGS.media]);
  for (const slug of disciplineSlugs) {
    tags.add(CACHE_TAGS.discipline(slug));
  }
  invalidateTagsNow(...tags);
}

export const createProjectAction = adminAction(projectInputSchema, async (input, admin) => {
  const res = await createProjectService(input);
  const disciplineLinks = res.disciplineIds.map((disciplineId, i) => ({
    disciplineId,
    sortOrder: i + 1,
  }));
  await recordRevision({
    entityType: 'project',
    entityId: res.project.id,
    action: 'create',
    snapshot: { ...(res.project as unknown as Record<string, unknown>), disciplineLinks },
    createdBy: admin.email,
  });
  revalidateProjectTags(res.affectedSlugs);
  return { project: res.project, disciplineIds: res.disciplineIds };
});

export const updateProjectAction = adminAction(updateProjectSchema, async (input, admin) => {
  const res = await updateProjectService(input);
  const disciplineLinks = res.disciplineIds.map((disciplineId, i) => ({
    disciplineId,
    sortOrder: i + 1,
  }));
  await recordRevision({
    entityType: 'project',
    entityId: res.project.id,
    action: 'update',
    snapshot: { ...(res.project as unknown as Record<string, unknown>), disciplineLinks },
    createdBy: admin.email,
  });
  revalidateProjectTags(res.affectedSlugs);
  return { project: res.project, disciplineIds: res.disciplineIds };
});

export const bulkProjectsStatusAction = adminAction(
  bulkProjectsStatusSchema,
  async (input, admin) => {
    const res = await bulkProjectsStatusService(input.ids, input.status);
    const db = getDb();
    const rows = await db.select().from(projects).where(inArray(projects.id, input.ids));
    for (const row of rows) {
      await recordRevision({
        entityType: 'project',
        entityId: row.id,
        action: 'update',
        snapshot: row as unknown as Record<string, unknown>,
        createdBy: admin.email,
      });
    }
    revalidateProjectTags(res.affectedSlugs);
    return res;
  },
);

export const bulkDeleteProjectsAction = adminAction(
  bulkDeleteProjectsSchema,
  async (input, admin) => {
    const db = getDb();
    const [snaps, links] = await Promise.all([
      db.select().from(projects).where(inArray(projects.id, input.ids)),
      db.select().from(projectDisciplines).where(inArray(projectDisciplines.projectId, input.ids)),
    ]);
    const res = await bulkDeleteProjectsService(input.ids);
    for (const snap of snaps) {
      const disciplineLinks = links
        .filter((l) => l.projectId === snap.id)
        .map((l) => ({ disciplineId: l.disciplineId, sortOrder: l.sortOrder }));
      await recordRevision({
        entityType: 'project',
        entityId: snap.id,
        action: 'delete',
        snapshot: { ...(snap as unknown as Record<string, unknown>), disciplineLinks },
        createdBy: admin.email,
      });
    }
    revalidateProjectTags(res.affectedSlugs);
    return res;
  },
);

export const reorderHomeProjectsAction = adminAction(reorderHomeProjectsSchema, async (input) => {
  const res = await reorderHomeProjectsService(input.homeGroup, input.orderedIds);
  invalidateTagsNow(CACHE_TAGS.projects, CACHE_TAGS.page('/'));
  return res;
});
