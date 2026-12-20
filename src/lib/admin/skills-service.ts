import { and, asc, eq, inArray, ne } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { media, skillGroups, skills } from '@/db/schema';
import { skillForGroupSchema } from '@/lib/validators';
import { ServiceValidationError } from './pages-service';

export const skillGroupInputSchema = z.object({
  number: z.string().trim().min(1, 'Number is required.').max(12),
  title: z.string().trim().min(1, 'Title is required.').max(120),
  subtitle: z.string().trim().max(320).nullable().optional(),
  display: z.enum(['bars', 'chips']),
  visible: z.boolean().default(true),
});

export const updateSkillGroupSchema = skillGroupInputSchema.extend({
  id: z.string().uuid(),
});

export const deleteByIdSchema = z.object({
  id: z.string().uuid(),
});

export const reorderSkillGroupsSchema = z.object({
  orderedIds: z.array(z.string().uuid()).min(1),
});

export const createSkillSchema = z.object({
  groupId: z.string().uuid(),
  name: z.string().trim().min(1, 'Name is required.').max(80),
  iconMediaId: z.string().uuid().nullable().optional(),
  level: z.number().int().min(0).max(100).nullable(),
  visible: z.boolean().default(true),
});

export const updateSkillSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1, 'Name is required.').max(80),
  iconMediaId: z.string().uuid().nullable().optional(),
  level: z.number().int().min(0).max(100).nullable(),
  visible: z.boolean().default(true),
});

export const reorderSkillsSchema = z.object({
  groupId: z.string().uuid(),
  orderedIds: z.array(z.string().uuid()).min(1),
});

export async function listSkillGroupsAdmin() {
  const db = getDb();
  const [groups, skillRows] = await Promise.all([
    db.select().from(skillGroups).orderBy(asc(skillGroups.sortOrder), asc(skillGroups.number)),
    db.select().from(skills).orderBy(asc(skills.sortOrder), asc(skills.name)),
  ]);

  const iconIds = skillRows.map((s) => s.iconMediaId).filter((id): id is string => Boolean(id));
  const mediaRows =
    iconIds.length > 0 ? await db.select().from(media).where(inArray(media.id, iconIds)) : [];
  const mediaMap = Object.fromEntries(mediaRows.map((m) => [m.id, m]));

  const byGroup = new Map<string, Array<typeof skills.$inferSelect>>();
  for (const s of skillRows) {
    const list = byGroup.get(s.groupId) ?? [];
    list.push(s);
    byGroup.set(s.groupId, list);
  }

  return {
    groups: groups.map((group) => ({
      group,
      skills: byGroup.get(group.id) ?? [],
    })),
    mediaMap,
  };
}

export async function createSkillGroupService(input: z.output<typeof skillGroupInputSchema>) {
  const db = getDb();
  const [dup] = await db
    .select({ id: skillGroups.id })
    .from(skillGroups)
    .where(eq(skillGroups.number, input.number))
    .limit(1);
  if (dup) {
    throw new ServiceValidationError(`Group number "${input.number}" is already in use.`, {
      number: [`Number "${input.number}" must be unique.`],
    });
  }

  const existing = await db.select({ sortOrder: skillGroups.sortOrder }).from(skillGroups);
  const nextOrder = existing.length > 0 ? Math.max(...existing.map((r) => r.sortOrder)) + 1 : 0;

  const [created] = await db
    .insert(skillGroups)
    .values({
      number: input.number,
      title: input.title,
      subtitle: input.subtitle?.trim() || null,
      display: input.display,
      visible: input.visible,
      sortOrder: nextOrder,
    })
    .returning();

  if (!created) throw new Error('Failed to create skill group.');
  return created;
}

export async function updateSkillGroupService(input: z.output<typeof updateSkillGroupSchema>) {
  const db = getDb();
  const [existing] = await db
    .select()
    .from(skillGroups)
    .where(eq(skillGroups.id, input.id))
    .limit(1);
  if (!existing) throw new Error('Skill group not found.');

  const [dup] = await db
    .select({ id: skillGroups.id })
    .from(skillGroups)
    .where(and(eq(skillGroups.number, input.number), ne(skillGroups.id, input.id)))
    .limit(1);
  if (dup) {
    throw new ServiceValidationError(`Group number "${input.number}" is already in use.`, {
      number: [`Number "${input.number}" must be unique.`],
    });
  }

  // If display mode flips, keep child skills compliant with skillForGroupSchema
  const updates = [
    db
      .update(skillGroups)
      .set({
        number: input.number,
        title: input.title,
        subtitle: input.subtitle?.trim() || null,
        display: input.display,
        visible: input.visible,
      })
      .where(eq(skillGroups.id, input.id))
      .returning(),
  ];

  if (existing.display !== input.display) {
    if (input.display === 'chips') {
      await db.update(skills).set({ level: null }).where(eq(skills.groupId, input.id));
    } else {
      const groupSkills = await db.select().from(skills).where(eq(skills.groupId, input.id));
      for (const sk of groupSkills) {
        if (sk.level === null) {
          await db.update(skills).set({ level: 50 }).where(eq(skills.id, sk.id));
        }
      }
    }
  }

  const [updated] = await updates[0]!;
  if (!updated) throw new Error('Failed to update skill group.');
  return updated;
}

export async function deleteSkillGroupService(id: string) {
  const db = getDb();
  const [existing] = await db.select().from(skillGroups).where(eq(skillGroups.id, id)).limit(1);
  if (!existing) throw new Error('Skill group not found.');

  await db.delete(skillGroups).where(eq(skillGroups.id, id));
  return { deletedId: id };
}

export async function reorderSkillGroupsService(orderedIds: string[]) {
  const db = getDb();
  const updates = orderedIds.map((id, idx) =>
    db.update(skillGroups).set({ sortOrder: idx }).where(eq(skillGroups.id, id)),
  );
  await db.batch(updates as unknown as Parameters<typeof db.batch>[0]);
  return { orderedIds };
}

export async function createSkillService(input: z.output<typeof createSkillSchema>) {
  const db = getDb();
  const [group] = await db
    .select()
    .from(skillGroups)
    .where(eq(skillGroups.id, input.groupId))
    .limit(1);
  if (!group) throw new Error('Skill group not found.');

  const checked = skillForGroupSchema.safeParse({
    display: group.display,
    name: input.name,
    level: input.level,
  });
  if (!checked.success) {
    throw new ServiceValidationError(
      checked.error.issues[0]?.message ?? 'Invalid skill for group type.',
      { level: [checked.error.issues[0]?.message ?? 'Invalid level.'] },
    );
  }

  const existing = await db
    .select({ sortOrder: skills.sortOrder })
    .from(skills)
    .where(eq(skills.groupId, input.groupId));
  const nextOrder = existing.length > 0 ? Math.max(...existing.map((r) => r.sortOrder)) + 1 : 0;

  const [created] = await db
    .insert(skills)
    .values({
      groupId: input.groupId,
      name: input.name,
      iconMediaId: input.iconMediaId ?? null,
      level: group.display === 'chips' ? null : input.level,
      visible: input.visible,
      sortOrder: nextOrder,
    })
    .returning();

  if (!created) throw new Error('Failed to create skill.');
  return created;
}

export async function updateSkillService(input: z.output<typeof updateSkillSchema>) {
  const db = getDb();
  const [existing] = await db.select().from(skills).where(eq(skills.id, input.id)).limit(1);
  if (!existing) throw new Error('Skill not found.');

  const [group] = await db
    .select()
    .from(skillGroups)
    .where(eq(skillGroups.id, existing.groupId))
    .limit(1);
  if (!group) throw new Error('Parent skill group not found.');

  const checked = skillForGroupSchema.safeParse({
    display: group.display,
    name: input.name,
    level: input.level,
  });
  if (!checked.success) {
    throw new ServiceValidationError(
      checked.error.issues[0]?.message ?? 'Invalid skill for group type.',
      { level: [checked.error.issues[0]?.message ?? 'Invalid level.'] },
    );
  }

  const [updated] = await db
    .update(skills)
    .set({
      name: input.name,
      iconMediaId: input.iconMediaId ?? null,
      level: group.display === 'chips' ? null : input.level,
      visible: input.visible,
    })
    .where(eq(skills.id, input.id))
    .returning();

  if (!updated) throw new Error('Failed to update skill.');
  return updated;
}

export async function deleteSkillService(id: string) {
  const db = getDb();
  await db.delete(skills).where(eq(skills.id, id));
  return { deletedId: id };
}

export async function reorderSkillsService(groupId: string, orderedIds: string[]) {
  const db = getDb();
  const updates = orderedIds.map((id, idx) =>
    db
      .update(skills)
      .set({ sortOrder: idx })
      .where(and(eq(skills.id, id), eq(skills.groupId, groupId))),
  );
  await db.batch(updates as unknown as Parameters<typeof db.batch>[0]);
  return { groupId, orderedIds };
}
