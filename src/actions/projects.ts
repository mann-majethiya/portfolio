'use server';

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

function revalidateProjectTags(disciplineSlugs: string[]) {
  const tags = new Set<string>([CACHE_TAGS.projects, CACHE_TAGS.page('/'), CACHE_TAGS.media]);
  for (const slug of disciplineSlugs) {
    tags.add(CACHE_TAGS.discipline(slug));
  }
  invalidateTagsNow(...tags);
}

export const createProjectAction = adminAction(projectInputSchema, async (input) => {
  const res = await createProjectService(input);
  revalidateProjectTags(res.affectedSlugs);
  return { project: res.project, disciplineIds: res.disciplineIds };
});

export const updateProjectAction = adminAction(updateProjectSchema, async (input) => {
  const res = await updateProjectService(input);
  revalidateProjectTags(res.affectedSlugs);
  return { project: res.project, disciplineIds: res.disciplineIds };
});

export const bulkProjectsStatusAction = adminAction(bulkProjectsStatusSchema, async (input) => {
  const res = await bulkProjectsStatusService(input.ids, input.status);
  revalidateProjectTags(res.affectedSlugs);
  return res;
});

export const bulkDeleteProjectsAction = adminAction(bulkDeleteProjectsSchema, async (input) => {
  const res = await bulkDeleteProjectsService(input.ids);
  revalidateProjectTags(res.affectedSlugs);
  return res;
});

export const reorderHomeProjectsAction = adminAction(reorderHomeProjectsSchema, async (input) => {
  const res = await reorderHomeProjectsService(input.homeGroup, input.orderedIds);
  invalidateTagsNow(CACHE_TAGS.projects, CACHE_TAGS.page('/'));
  return res;
});
