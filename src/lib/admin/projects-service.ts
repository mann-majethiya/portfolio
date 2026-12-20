import { and, asc, eq, inArray } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { disciplines, media, projectDisciplines, projects } from '@/db/schema';
import { extractYouTubeId } from '@/lib/youtube';
import { ServiceValidationError } from './pages-service';

export const HOME_GROUPS = ['3d-experiential', 'motion-video'] as const;
export type HomeGroupKey = (typeof HOME_GROUPS)[number];

export const adminMediaTabSchema = z
  .object({
    label: z.string().trim().min(1, 'Tab label is required.').max(60),
    kind: z.enum(['image', 'youtube', 'video']),
    mediaId: z.string().uuid().optional(),
    youtubeUrl: z.string().trim().optional(),
    posterMediaId: z.string().uuid().optional(),
    aspect: z.enum(['16:9', '9:16']).default('16:9'),
  })
  .superRefine((tab, ctx) => {
    if (tab.kind === 'image' && !tab.mediaId) {
      ctx.addIssue({ code: 'custom', path: ['mediaId'], message: 'Image tab requires an image.' });
    }
    if (tab.kind === 'video' && !tab.mediaId) {
      ctx.addIssue({ code: 'custom', path: ['mediaId'], message: 'Video tab requires a video.' });
    }
    if (tab.kind === 'youtube') {
      if (!tab.youtubeUrl || !extractYouTubeId(tab.youtubeUrl)) {
        ctx.addIssue({
          code: 'custom',
          path: ['youtubeUrl'],
          message: 'Enter a valid YouTube URL (watch, youtu.be, embed, or shorts).',
        });
      }
    }
  });

export const specRowSchema = z.object({
  label: z.string().trim().min(1, 'Spec label is required.').max(80),
  value: z.string().trim().min(1, 'Spec value is required.').max(200),
});

export const projectInputSchema = z.object({
  title: z.string().trim().min(1, 'Title is required.').max(140),
  subtitle: z.string().trim().max(160).nullable().optional(),
  description: z.string().trim().min(1, 'Description is required.').max(1200),
  mediaTabs: z.array(adminMediaTabSchema).min(1, 'At least one media tab is required.'),
  specs: z.array(specRowSchema).default([]),
  disciplineIds: z.array(z.string().uuid()).default([]),
  homeGroup: z.enum(['3d-experiential', 'motion-video']).nullable().default(null),
  status: z.enum(['draft', 'published']).default('draft'),
});

export const updateProjectSchema = projectInputSchema.extend({
  id: z.string().uuid(),
});

export const bulkProjectsStatusSchema = z.object({
  ids: z.array(z.string().uuid()).min(1),
  status: z.enum(['draft', 'published']),
});

export const bulkDeleteProjectsSchema = z.object({
  ids: z.array(z.string().uuid()).min(1),
});

export const reorderHomeProjectsSchema = z.object({
  homeGroup: z.enum(['3d-experiential', 'motion-video']),
  orderedIds: z.array(z.string().uuid()),
});

function slugifyTitle(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 72) || 'project'
  );
}

async function generateUniqueProjectSlug(title: string): Promise<string> {
  const db = getDb();
  const base = slugifyTitle(title);
  const existing = await db.select({ slug: projects.slug }).from(projects);
  const taken = new Set(existing.map((r) => r.slug));

  if (!taken.has(base)) return base;
  let counter = 2;
  while (taken.has(`${base}-${counter}`)) counter++;
  return `${base}-${counter}`;
}

async function getDisciplineSlugsByIds(ids: string[]): Promise<string[]> {
  if (ids.length === 0) return [];
  const db = getDb();
  const rows = await db
    .select({ slug: disciplines.slug })
    .from(disciplines)
    .where(inArray(disciplines.id, [...new Set(ids)]));
  return rows.map((r) => r.slug);
}

export async function listProjectsAdmin() {
  const db = getDb();
  const [projectRows, discRows, linkRows] = await Promise.all([
    db
      .select()
      .from(projects)
      .orderBy(asc(projects.homeGroup), asc(projects.homeOrder), asc(projects.title)),
    db
      .select({ id: disciplines.id, title: disciplines.title, slug: disciplines.slug })
      .from(disciplines)
      .orderBy(asc(disciplines.sortOrder)),
    db.select().from(projectDisciplines).orderBy(asc(projectDisciplines.sortOrder)),
  ]);

  const mediaIds = new Set<string>();
  for (const p of projectRows) {
    for (const tab of p.mediaTabs) {
      if (tab.mediaId) mediaIds.add(tab.mediaId);
      if (tab.posterMediaId) mediaIds.add(tab.posterMediaId);
    }
  }
  const mediaRows =
    mediaIds.size > 0
      ? await db
          .select()
          .from(media)
          .where(inArray(media.id, [...mediaIds]))
      : [];
  const mediaMap = Object.fromEntries(mediaRows.map((m) => [m.id, m]));

  const discIdsByProject = new Map<string, string[]>();
  for (const link of linkRows) {
    const list = discIdsByProject.get(link.projectId) ?? [];
    list.push(link.disciplineId);
    discIdsByProject.set(link.projectId, list);
  }

  return {
    projects: projectRows.map((p) => ({
      project: p,
      disciplineIds: discIdsByProject.get(p.id) ?? [],
    })),
    disciplines: discRows,
    mediaMap,
  };
}

export async function createProjectService(input: z.output<typeof projectInputSchema>) {
  const db = getDb();
  const slug = await generateUniqueProjectSlug(input.title);

  let homeOrder: number | null = null;
  if (input.homeGroup) {
    const sameGroup = await db
      .select({ homeOrder: projects.homeOrder })
      .from(projects)
      .where(eq(projects.homeGroup, input.homeGroup));
    const orders = sameGroup.map((r) => r.homeOrder ?? 0);
    homeOrder = orders.length > 0 ? Math.max(...orders) + 1 : 0;
  }

  const [created] = await db
    .insert(projects)
    .values({
      slug,
      title: input.title,
      subtitle: input.subtitle?.trim() || null,
      description: input.description,
      mediaTabs: input.mediaTabs,
      specs: input.specs,
      homeGroup: input.homeGroup,
      homeOrder,
      status: input.status,
      publishedAt: input.status === 'published' ? new Date() : null,
    })
    .returning();

  if (!created) throw new Error('Failed to create project.');

  const uniqueDiscIds = [...new Set(input.disciplineIds)];
  if (uniqueDiscIds.length > 0) {
    const existingLinks = await db
      .select()
      .from(projectDisciplines)
      .where(inArray(projectDisciplines.disciplineId, uniqueDiscIds));

    const maxByDisc = new Map<string, number>();
    for (const row of existingLinks) {
      maxByDisc.set(
        row.disciplineId,
        Math.max(maxByDisc.get(row.disciplineId) ?? 0, row.sortOrder),
      );
    }

    await db.insert(projectDisciplines).values(
      uniqueDiscIds.map((disciplineId) => ({
        projectId: created.id,
        disciplineId,
        sortOrder: (maxByDisc.get(disciplineId) ?? 0) + 1,
      })),
    );
  }

  const affectedSlugs = await getDisciplineSlugsByIds(uniqueDiscIds);
  return { project: created, disciplineIds: uniqueDiscIds, affectedSlugs };
}

export async function updateProjectService(input: z.output<typeof updateProjectSchema>) {
  const db = getDb();
  const [existing] = await db.select().from(projects).where(eq(projects.id, input.id)).limit(1);
  if (!existing) throw new Error('Project not found.');

  let homeOrder = existing.homeOrder;
  if (!input.homeGroup) {
    homeOrder = null;
  } else if (input.homeGroup !== existing.homeGroup) {
    const sameGroup = await db
      .select({ homeOrder: projects.homeOrder })
      .from(projects)
      .where(eq(projects.homeGroup, input.homeGroup));
    const orders = sameGroup.map((r) => r.homeOrder ?? 0);
    homeOrder = orders.length > 0 ? Math.max(...orders) + 1 : 0;
  }

  const [updated] = await db
    .update(projects)
    .set({
      title: input.title,
      subtitle: input.subtitle?.trim() || null,
      description: input.description,
      mediaTabs: input.mediaTabs,
      specs: input.specs,
      homeGroup: input.homeGroup,
      homeOrder,
      status: input.status,
      publishedAt: input.status === 'published' ? (existing.publishedAt ?? new Date()) : null,
    })
    .where(eq(projects.id, input.id))
    .returning();

  if (!updated) throw new Error('Failed to update project.');

  const prevLinks = await db
    .select()
    .from(projectDisciplines)
    .where(eq(projectDisciplines.projectId, input.id));
  const prevDiscIds = prevLinks.map((l) => l.disciplineId);
  const nextDiscIds = [...new Set(input.disciplineIds)];

  const toRemove = prevDiscIds.filter((id) => !nextDiscIds.includes(id));
  const toAdd = nextDiscIds.filter((id) => !prevDiscIds.includes(id));

  if (toRemove.length > 0) {
    await db
      .delete(projectDisciplines)
      .where(
        and(
          eq(projectDisciplines.projectId, input.id),
          inArray(projectDisciplines.disciplineId, toRemove),
        ),
      );
  }
  if (toAdd.length > 0) {
    const existingLinks = await db
      .select()
      .from(projectDisciplines)
      .where(inArray(projectDisciplines.disciplineId, toAdd));
    const maxByDisc = new Map<string, number>();
    for (const row of existingLinks) {
      maxByDisc.set(
        row.disciplineId,
        Math.max(maxByDisc.get(row.disciplineId) ?? 0, row.sortOrder),
      );
    }
    await db.insert(projectDisciplines).values(
      toAdd.map((disciplineId) => ({
        projectId: input.id,
        disciplineId,
        sortOrder: (maxByDisc.get(disciplineId) ?? 0) + 1,
      })),
    );
  }

  const affectedSlugs = await getDisciplineSlugsByIds([...prevDiscIds, ...nextDiscIds]);
  return { project: updated, disciplineIds: nextDiscIds, affectedSlugs };
}

export async function bulkProjectsStatusService(ids: string[], status: 'draft' | 'published') {
  const db = getDb();
  const links = await db
    .select({ disciplineId: projectDisciplines.disciplineId })
    .from(projectDisciplines)
    .where(inArray(projectDisciplines.projectId, ids));

  await db
    .update(projects)
    .set({
      status,
      publishedAt: status === 'published' ? new Date() : null,
    })
    .where(inArray(projects.id, ids));

  const affectedSlugs = await getDisciplineSlugsByIds(links.map((l) => l.disciplineId));
  return { ids, status, affectedSlugs };
}

export async function bulkDeleteProjectsService(ids: string[]) {
  const db = getDb();
  const links = await db
    .select({ disciplineId: projectDisciplines.disciplineId })
    .from(projectDisciplines)
    .where(inArray(projectDisciplines.projectId, ids));

  await db.batch([
    db.delete(projectDisciplines).where(inArray(projectDisciplines.projectId, ids)),
    db.delete(projects).where(inArray(projects.id, ids)),
  ] as unknown as Parameters<typeof db.batch>[0]);

  const affectedSlugs = await getDisciplineSlugsByIds(links.map((l) => l.disciplineId));
  return { deletedIds: ids, affectedSlugs };
}

export async function reorderHomeProjectsService(homeGroup: HomeGroupKey, orderedIds: string[]) {
  const db = getDb();
  if (orderedIds.length === 0) return { homeGroup, orderedIds };

  const existing = await db
    .select({ id: projects.id })
    .from(projects)
    .where(eq(projects.homeGroup, homeGroup));
  const valid = new Set(existing.map((r) => r.id));
  if (!orderedIds.every((id) => valid.has(id))) {
    throw new ServiceValidationError('Project list does not match the selected home group.');
  }

  const updates = orderedIds.map((id, idx) =>
    db
      .update(projects)
      .set({ homeOrder: idx + 1 })
      .where(and(eq(projects.id, id), eq(projects.homeGroup, homeGroup))),
  );
  await db.batch(updates as unknown as Parameters<typeof db.batch>[0]);
  return { homeGroup, orderedIds };
}
