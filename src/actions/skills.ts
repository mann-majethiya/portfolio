'use server';

import { eq } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { skillGroups, skills } from '@/db/schema';
import { adminAction } from '@/lib/auth-guard';
import { CACHE_TAGS } from '@/lib/cache';
import { recordRevision } from '@/lib/admin/revisions-service';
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
  async (input, admin) => {
    const created = await createSkillGroupService(input);
    await recordRevision({
      entityType: 'skill_group',
      entityId: created.id,
      action: 'create',
      snapshot: created as unknown as Record<string, unknown>,
      createdBy: admin.email,
    });
    return created;
  },
  { revalidateTags: TAGS },
);

export const updateSkillGroupAction = adminAction(
  updateSkillGroupSchema,
  async (input, admin) => {
    const updated = await updateSkillGroupService(input);
    await recordRevision({
      entityType: 'skill_group',
      entityId: updated.id,
      action: 'update',
      snapshot: updated as unknown as Record<string, unknown>,
      createdBy: admin.email,
    });
    return updated;
  },
  { revalidateTags: TAGS },
);

export const deleteSkillGroupAction = adminAction(
  deleteByIdSchema,
  async (input, admin) => {
    const db = getDb();
    const [snap] = await db.select().from(skillGroups).where(eq(skillGroups.id, input.id)).limit(1);
    const res = await deleteSkillGroupService(input.id);
    if (snap) {
      await recordRevision({
        entityType: 'skill_group',
        entityId: snap.id,
        action: 'delete',
        snapshot: snap as unknown as Record<string, unknown>,
        createdBy: admin.email,
      });
    }
    return res;
  },
  { revalidateTags: TAGS },
);

export const reorderSkillGroupsAction = adminAction(
  reorderSkillGroupsSchema,
  (input) => reorderSkillGroupsService(input.orderedIds),
  { revalidateTags: TAGS },
);

export const createSkillAction = adminAction(
  createSkillSchema,
  async (input, admin) => {
    const created = await createSkillService(input);
    await recordRevision({
      entityType: 'skill',
      entityId: created.id,
      action: 'create',
      snapshot: created as unknown as Record<string, unknown>,
      createdBy: admin.email,
    });
    return created;
  },
  { revalidateTags: TAGS },
);

export const updateSkillAction = adminAction(
  updateSkillSchema,
  async (input, admin) => {
    const updated = await updateSkillService(input);
    await recordRevision({
      entityType: 'skill',
      entityId: updated.id,
      action: 'update',
      snapshot: updated as unknown as Record<string, unknown>,
      createdBy: admin.email,
    });
    return updated;
  },
  { revalidateTags: TAGS },
);

export const deleteSkillAction = adminAction(
  deleteByIdSchema,
  async (input, admin) => {
    const db = getDb();
    const [snap] = await db.select().from(skills).where(eq(skills.id, input.id)).limit(1);
    const res = await deleteSkillService(input.id);
    if (snap) {
      await recordRevision({
        entityType: 'skill',
        entityId: snap.id,
        action: 'delete',
        snapshot: snap as unknown as Record<string, unknown>,
        createdBy: admin.email,
      });
    }
    return res;
  },
  { revalidateTags: TAGS },
);

export const reorderSkillsAction = adminAction(
  reorderSkillsSchema,
  (input) => reorderSkillsService(input.groupId, input.orderedIds),
  { revalidateTags: TAGS },
);
