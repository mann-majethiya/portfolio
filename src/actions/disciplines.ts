'use server';

import { z } from 'zod';
import { adminAction } from '@/lib/auth-guard';
import { CACHE_TAGS, invalidateTagsNow } from '@/lib/cache';
import {
  addProjectToDisciplineService,
  createDisciplineService,
  deleteDisciplineService,
  disciplineInputSchema,
  disciplineProjectLinkSchema,
  removeProjectFromDisciplineService,
  reorderDisciplineProjectsSchema,
  reorderDisciplineProjectsService,
  reorderDisciplinesSchema,
  reorderDisciplinesService,
  toggleDisciplineSchema,
  toggleDisciplineVisibleService,
  updateDisciplineSchema,
  updateDisciplineService,
} from '@/lib/admin/disciplines-service';

const BASE_TAGS = [CACHE_TAGS.projects, CACHE_TAGS.site, CACHE_TAGS.sitemap, CACHE_TAGS.page('/')];

export const createDisciplineAction = adminAction(disciplineInputSchema, async (input) => {
  const created = await createDisciplineService(input);
  invalidateTagsNow(CACHE_TAGS.discipline(created.slug), ...BASE_TAGS);
  return created;
});

export const updateDisciplineAction = adminAction(updateDisciplineSchema, async (input) => {
  const { discipline, oldSlug } = await updateDisciplineService(input);
  const tags = [CACHE_TAGS.discipline(discipline.slug), ...BASE_TAGS];
  if (oldSlug !== discipline.slug) tags.push(CACHE_TAGS.discipline(oldSlug));
  invalidateTagsNow(...tags);
  return discipline;
});

export const toggleDisciplineVisibleAction = adminAction(toggleDisciplineSchema, async (input) => {
  const updated = await toggleDisciplineVisibleService(input.id, input.visible);
  invalidateTagsNow(CACHE_TAGS.discipline(updated.slug), ...BASE_TAGS);
  return updated;
});

export const reorderDisciplinesAction = adminAction(
  reorderDisciplinesSchema,
  (input) => reorderDisciplinesService(input.orderedIds),
  { revalidateTags: BASE_TAGS },
);

export const deleteDisciplineAction = adminAction(
  z.object({ id: z.string().uuid() }),
  async (input) => {
    const res = await deleteDisciplineService(input.id);
    invalidateTagsNow(CACHE_TAGS.discipline(res.slug), ...BASE_TAGS);
    return res;
  },
);

export const addProjectToDisciplineAction = adminAction(
  disciplineProjectLinkSchema,
  async (input) => {
    const res = await addProjectToDisciplineService(input.disciplineId, input.projectId);
    invalidateTagsNow(CACHE_TAGS.discipline(res.slug), CACHE_TAGS.projects);
    return res;
  },
);

export const removeProjectFromDisciplineAction = adminAction(
  disciplineProjectLinkSchema,
  async (input) => {
    const res = await removeProjectFromDisciplineService(input.disciplineId, input.projectId);
    invalidateTagsNow(CACHE_TAGS.discipline(res.slug), CACHE_TAGS.projects);
    return res;
  },
);

export const reorderDisciplineProjectsAction = adminAction(
  reorderDisciplineProjectsSchema,
  async (input) => {
    const res = await reorderDisciplineProjectsService(input.disciplineId, input.orderedProjectIds);
    invalidateTagsNow(CACHE_TAGS.discipline(res.slug), CACHE_TAGS.projects);
    return res;
  },
);
