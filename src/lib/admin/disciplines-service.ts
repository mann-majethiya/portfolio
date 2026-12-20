import { and, asc, eq, ne } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { disciplines, pages, projectDisciplines, projects } from '@/db/schema';
import { pageSlugSchema, RESERVED_SLUGS, ServiceValidationError } from './pages-service';

export const disciplineInputSchema = z.object({
  slug: pageSlugSchema,
  number: z.string().trim().min(1, 'Number is required.').max(12),
  title: z.string().trim().min(1, 'Title is required.').max(120),
  tagline: z.string().trim().min(1, 'Tagline is required.').max(300),
  cardDescription: z.string().trim().max(400).nullable().optional(),
  intro: z.string().trim().max(1000).nullable().optional(),
  emptyStateText: z.string().trim().max(400).nullable().optional(),
  emptyStateHref: z.string().trim().max(200).nullable().optional(),
  visible: z.boolean().default(true),
});

export const updateDisciplineSchema = disciplineInputSchema.extend({
  id: z.string().uuid(),
});

export const toggleDisciplineSchema = z.object({
  id: z.string().uuid(),
  visible: z.boolean(),
});

export const reorderDisciplinesSchema = z.object({
  orderedIds: z.array(z.string().uuid()).min(1),
});

export const disciplineProjectLinkSchema = z.object({
  disciplineId: z.string().uuid(),
  projectId: z.string().uuid(),
});

export const reorderDisciplineProjectsSchema = z.object({
  disciplineId: z.string().uuid(),
  orderedProjectIds: z.array(z.string().uuid()),
});

async function assertDisciplineSlugAvailable(slug: string, excludeId?: string): Promise<void> {
  const parsed = pageSlugSchema.safeParse(slug);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? 'Invalid slug.';
    throw new ServiceValidationError(msg, { slug: [msg] });
  }
  const normalized = parsed.data;

  if ((RESERVED_SLUGS as readonly string[]).includes(normalized)) {
    throw new ServiceValidationError(`"${normalized}" is a reserved URL and cannot be used.`, {
      slug: [`"${normalized}" is reserved.`],
    });
  }

  const db = getDb();
  const [pageConflict] = await db
    .select({ id: pages.id })
    .from(pages)
    .where(eq(pages.slug, normalized))
    .limit(1);
  if (pageConflict) {
    throw new ServiceValidationError(`Slug "${normalized}" is already used by a page.`, {
      slug: [`Already used by page "/${normalized}".`],
    });
  }

  const discQuery = excludeId
    ? and(eq(disciplines.slug, normalized), ne(disciplines.id, excludeId))
    : eq(disciplines.slug, normalized);
  const [discConflict] = await db
    .select({ id: disciplines.id })
    .from(disciplines)
    .where(discQuery)
    .limit(1);
  if (discConflict) {
    throw new ServiceValidationError(`A discipline with slug "${normalized}" already exists.`, {
      slug: [`Slug "${normalized}" is already taken.`],
    });
  }
}

export async function listDisciplinesAdmin() {
  const db = getDb();
  const [discRows, linkRows, projectRows] = await Promise.all([
    db.select().from(disciplines).orderBy(asc(disciplines.sortOrder), asc(disciplines.number)),
    db.select().from(projectDisciplines).orderBy(asc(projectDisciplines.sortOrder)),
    db
      .select({ id: projects.id, title: projects.title, status: projects.status })
      .from(projects)
      .orderBy(asc(projects.title)),
  ]);

  const projectMap = new Map(projectRows.map((p) => [p.id, p]));
  const linksByDisc = new Map<
    string,
    Array<{
      id: string;
      projectId: string;
      title: string;
      status: 'draft' | 'published';
      sortOrder: number;
    }>
  >();

  for (const link of linkRows) {
    const p = projectMap.get(link.projectId);
    if (!p) continue;
    const list = linksByDisc.get(link.disciplineId) ?? [];
    list.push({
      id: link.projectId,
      projectId: link.projectId,
      title: p.title,
      status: p.status,
      sortOrder: link.sortOrder,
    });
    linksByDisc.set(link.disciplineId, list);
  }

  return {
    disciplines: discRows.map((d) => ({
      discipline: d,
      projects: linksByDisc.get(d.id) ?? [],
    })),
    allProjects: projectRows,
  };
}

export async function createDisciplineService(input: z.output<typeof disciplineInputSchema>) {
  await assertDisciplineSlugAvailable(input.slug);
  const db = getDb();

  const existing = await db.select({ sortOrder: disciplines.sortOrder }).from(disciplines);
  const nextOrder = existing.length > 0 ? Math.max(...existing.map((r) => r.sortOrder)) + 1 : 0;

  const emptyState =
    input.emptyStateText?.trim() && input.emptyStateHref?.trim()
      ? { text: input.emptyStateText.trim(), href: input.emptyStateHref.trim() }
      : null;

  const [created] = await db
    .insert(disciplines)
    .values({
      slug: input.slug.trim(),
      number: input.number,
      title: input.title,
      tagline: input.tagline,
      cardDescription: input.cardDescription?.trim() || null,
      intro: input.intro?.trim() || null,
      emptyState,
      visible: input.visible,
      sortOrder: nextOrder,
      seo: {},
    })
    .returning();

  if (!created) throw new Error('Failed to create discipline.');
  return created;
}

export async function updateDisciplineService(input: z.output<typeof updateDisciplineSchema>) {
  const db = getDb();
  const [existing] = await db
    .select()
    .from(disciplines)
    .where(eq(disciplines.id, input.id))
    .limit(1);
  if (!existing) throw new Error('Discipline not found.');

  if (input.slug.trim() !== existing.slug) {
    await assertDisciplineSlugAvailable(input.slug, existing.id);
  }

  const emptyState =
    input.emptyStateText?.trim() && input.emptyStateHref?.trim()
      ? { text: input.emptyStateText.trim(), href: input.emptyStateHref.trim() }
      : null;

  const [updated] = await db
    .update(disciplines)
    .set({
      slug: input.slug.trim(),
      number: input.number,
      title: input.title,
      tagline: input.tagline,
      cardDescription: input.cardDescription?.trim() || null,
      intro: input.intro?.trim() || null,
      emptyState,
      visible: input.visible,
    })
    .where(eq(disciplines.id, input.id))
    .returning();

  if (!updated) throw new Error('Failed to update discipline.');
  return { discipline: updated, oldSlug: existing.slug };
}

export async function toggleDisciplineVisibleService(id: string, visible: boolean) {
  const db = getDb();
  const [updated] = await db
    .update(disciplines)
    .set({ visible })
    .where(eq(disciplines.id, id))
    .returning();
  if (!updated) throw new Error('Discipline not found.');
  return updated;
}

export async function reorderDisciplinesService(orderedIds: string[]) {
  const db = getDb();
  const updates = orderedIds.map((id, idx) =>
    db.update(disciplines).set({ sortOrder: idx }).where(eq(disciplines.id, id)),
  );
  await db.batch(updates as unknown as Parameters<typeof db.batch>[0]);
  return { orderedIds };
}

/**
 * Deletes only the discipline and its `project_disciplines` join links (never the projects).
 */
export async function deleteDisciplineService(id: string) {
  const db = getDb();
  const [existing] = await db.select().from(disciplines).where(eq(disciplines.id, id)).limit(1);
  if (!existing) throw new Error('Discipline not found.');

  await db.batch([
    db.delete(projectDisciplines).where(eq(projectDisciplines.disciplineId, id)),
    db.delete(disciplines).where(eq(disciplines.id, id)),
  ] as unknown as Parameters<typeof db.batch>[0]);

  return { deletedId: id, slug: existing.slug };
}

export async function addProjectToDisciplineService(disciplineId: string, projectId: string) {
  const db = getDb();
  const [disc] = await db
    .select({ slug: disciplines.slug })
    .from(disciplines)
    .where(eq(disciplines.id, disciplineId))
    .limit(1);
  if (!disc) throw new Error('Discipline not found.');

  const existing = await db
    .select()
    .from(projectDisciplines)
    .where(eq(projectDisciplines.disciplineId, disciplineId));

  if (existing.some((r) => r.projectId === projectId)) {
    return { slug: disc.slug };
  }

  const nextOrder = existing.length > 0 ? Math.max(...existing.map((r) => r.sortOrder)) + 1 : 0;
  await db.insert(projectDisciplines).values({
    disciplineId,
    projectId,
    sortOrder: nextOrder,
  });

  return { slug: disc.slug };
}

export async function removeProjectFromDisciplineService(disciplineId: string, projectId: string) {
  const db = getDb();
  const [disc] = await db
    .select({ slug: disciplines.slug })
    .from(disciplines)
    .where(eq(disciplines.id, disciplineId))
    .limit(1);
  if (!disc) throw new Error('Discipline not found.');

  await db
    .delete(projectDisciplines)
    .where(
      and(
        eq(projectDisciplines.disciplineId, disciplineId),
        eq(projectDisciplines.projectId, projectId),
      ),
    );

  return { slug: disc.slug };
}

export async function reorderDisciplineProjectsService(
  disciplineId: string,
  orderedProjectIds: string[],
) {
  const db = getDb();
  const [disc] = await db
    .select({ slug: disciplines.slug })
    .from(disciplines)
    .where(eq(disciplines.id, disciplineId))
    .limit(1);
  if (!disc) throw new Error('Discipline not found.');

  if (orderedProjectIds.length > 0) {
    const updates = orderedProjectIds.map((projectId, idx) =>
      db
        .update(projectDisciplines)
        .set({ sortOrder: idx + 1 })
        .where(
          and(
            eq(projectDisciplines.disciplineId, disciplineId),
            eq(projectDisciplines.projectId, projectId),
          ),
        ),
    );
    await db.batch(updates as unknown as Parameters<typeof db.batch>[0]);
  }

  return { slug: disc.slug };
}
