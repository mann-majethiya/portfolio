'use server';

import { adminAction } from '@/lib/auth-guard';
import { CACHE_TAGS } from '@/lib/cache';
import {
  createSkillGroupService,
  createSkillSchema,
  createSkillService,
  deleteByIdSchema,
  deleteSkillGroupService,
  deleteSkillService,
  reorderSkillGroupsSchema,
  reorderSkillGroupsService,
  reorderSkillsSchema,
  reorderSkillsService,
  skillGroupInputSchema,
  updateSkillGroupSchema,
  updateSkillGroupService,
  updateSkillSchema,
  updateSkillService,
} from '@/lib/admin/skills-service';

const TAGS = [CACHE_TAGS.skills, CACHE_TAGS.media];

export const createSkillGroupAction = adminAction(
  skillGroupInputSchema,
  (input) => createSkillGroupService(input),
  { revalidateTags: TAGS },
);

export const updateSkillGroupAction = adminAction(
  updateSkillGroupSchema,
  (input) => updateSkillGroupService(input),
  { revalidateTags: TAGS },
);

export const deleteSkillGroupAction = adminAction(
  deleteByIdSchema,
  (input) => deleteSkillGroupService(input.id),
  { revalidateTags: TAGS },
);

export const reorderSkillGroupsAction = adminAction(
  reorderSkillGroupsSchema,
  (input) => reorderSkillGroupsService(input.orderedIds),
  { revalidateTags: TAGS },
);

export const createSkillAction = adminAction(
  createSkillSchema,
  (input) => createSkillService(input),
  { revalidateTags: TAGS },
);

export const updateSkillAction = adminAction(
  updateSkillSchema,
  (input) => updateSkillService(input),
  { revalidateTags: TAGS },
);

export const deleteSkillAction = adminAction(
  deleteByIdSchema,
  (input) => deleteSkillService(input.id),
  { revalidateTags: TAGS },
);

export const reorderSkillsAction = adminAction(
  reorderSkillsSchema,
  (input) => reorderSkillsService(input.groupId, input.orderedIds),
  { revalidateTags: TAGS },
);
