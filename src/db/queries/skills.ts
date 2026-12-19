import { and, asc, eq, inArray } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { skillGroups, skills } from '@/db/schema';
import { CACHE_TAGS, applyCacheTags } from '@/lib/cache';
import { getMediaMapByIds, type MediaRow } from './media';

export type SkillGroupRow = typeof skillGroups.$inferSelect;
export type SkillRow = typeof skills.$inferSelect;

export interface SkillGroupWithItems {
  group: SkillGroupRow;
  skills: SkillRow[];
}

/** Visible skill groups with their visible skills in order, plus resolved icon media. */
export async function getVisibleSkillGroups(): Promise<{
  groups: SkillGroupWithItems[];
  resolvedMedia: Record<string, MediaRow>;
}> {
  'use cache';
  applyCacheTags(CACHE_TAGS.skills, CACHE_TAGS.media);

  const db = getDb();
  const groups = await db
    .select()
    .from(skillGroups)
    .where(eq(skillGroups.visible, true))
    .orderBy(asc(skillGroups.sortOrder));

  if (groups.length === 0) {
    return { groups: [], resolvedMedia: {} };
  }

  const groupIds = groups.map((g) => g.id);
  const visibleSkills = await db
    .select()
    .from(skills)
    .where(and(inArray(skills.groupId, groupIds), eq(skills.visible, true)))
    .orderBy(asc(skills.sortOrder));
  const byGroup = new Map<string, SkillRow[]>();
  const iconIds: string[] = [];

  for (const skill of visibleSkills) {
    const list = byGroup.get(skill.groupId) ?? [];
    list.push(skill);
    byGroup.set(skill.groupId, list);
    if (skill.iconMediaId) iconIds.push(skill.iconMediaId);
  }

  const resolvedMedia = await getMediaMapByIds(iconIds);
  return {
    groups: groups.map((group) => ({
      group,
      skills: byGroup.get(group.id) ?? [],
    })),
    resolvedMedia,
  };
}
