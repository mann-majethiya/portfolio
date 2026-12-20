import { and, asc, eq, ne } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { pages, sections, siteSettings } from '@/db/schema';
import { isSectionType, sectionRegistry, type SectionType } from '@/sections/registry';
import { ServiceValidationError } from './pages-service';

export const anchorSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Anchor must use lowercase letters, digits, and hyphens.')
  .max(64);

export const addSectionSchema = z.object({
  pageId: z.string().uuid(),
  type: z.string().min(1),
});

export const updateSectionSchema = z.object({
  id: z.string().uuid(),
  anchor: z.string().trim().nullable().optional(),
  visible: z.boolean().optional(),
  content: z.record(z.string(), z.unknown()),
});

export const toggleSectionSchema = z.object({
  id: z.string().uuid(),
  visible: z.boolean(),
});

export const duplicateSectionSchema = z.object({
  id: z.string().uuid(),
});

export const deleteSectionSchema = z.object({
  id: z.string().uuid(),
});

export const reorderSectionsSchema = z.object({
  pageId: z.string().uuid(),
  orderedIds: z.array(z.string().uuid()).min(1),
});

export interface AnchorNavWarning {
  menu: string;
  label: string;
  href: string;
}

/**
 * Find any Settings navigation or footer links targeting `#<anchor>`.
 */
export async function findNavLinksTargetingAnchor(anchor: string): Promise<AnchorNavWarning[]> {
  const normalized = anchor.trim().replace(/^#/, '').toLowerCase();
  if (!normalized) return [];

  const db = getDb();
  const [settings] = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.key, 'default'))
    .limit(1);
  if (!settings) return [];

  const targets = new Set([`#${normalized}`, `./#${normalized}`, `/#${normalized}`]);
  const warnings: AnchorNavWarning[] = [];

  for (const item of settings.navHome ?? []) {
    if (targets.has(item.href.trim().toLowerCase())) {
      warnings.push({ menu: 'Home menu', label: item.label, href: item.href });
    }
  }
  for (const item of settings.navSubpages ?? []) {
    if (targets.has(item.href.trim().toLowerCase())) {
      warnings.push({ menu: 'Sub-page menu', label: item.label, href: item.href });
    }
  }
  if (
    settings.footer?.backToTopHref &&
    targets.has(settings.footer.backToTopHref.trim().toLowerCase())
  ) {
    warnings.push({
      menu: 'Footer',
      label: settings.footer.backToTopLabel,
      href: settings.footer.backToTopHref,
    });
  }
  if (
    settings.footer?.disciplineCta?.href &&
    targets.has(settings.footer.disciplineCta.href.trim().toLowerCase())
  ) {
    warnings.push({
      menu: 'Sub-page footer',
      label: settings.footer.disciplineCta.label,
      href: settings.footer.disciplineCta.href,
    });
  }

  return warnings;
}

/**
 * Short one-line preview shown on each section row in the page editor.
 */
export function summarizeSectionContent(type: string, content: Record<string, unknown>): string {
  const str = (key: string) =>
    typeof content[key] === 'string' ? (content[key] as string).trim() : '';
  switch (type) {
    case 'hero':
      return str('headline') || str('greeting') || 'Hero intro';
    case 'about':
      return str('heading') || str('label') || 'About section';
    case 'disciplines':
      return str('heading') || 'Live disciplines list';
    case 'selected-projects':
      return str('heading') || 'Live grouped projects';
    case 'skills':
      return str('heading') || 'Live skill groups';
    case 'contact':
      return str('heading') || str('label') || 'Contact CTA';
    case 'footer':
      return 'Reads copyright & links from Settings > Footer';
    default:
      return type;
  }
}

function getSafeDefaultContent(type: SectionType): Record<string, unknown> {
  const base = structuredClone(sectionRegistry[type].defaults) as Record<string, unknown>;
  // Ensure new instances pass strict non-empty validation on creation where defaults are empty strings
  if (type === 'hero') {
    if (!base.headline) base.headline = 'New Hero Headline';
    if (!base.tagline) base.tagline = 'Edit this tagline in the section drawer.';
    if (base.primaryCta && typeof base.primaryCta === 'object') {
      const cta = base.primaryCta as Record<string, unknown>;
      if (!cta.href) cta.href = '#contact';
    }
  } else if (type === 'about') {
    if (!base.heading) base.heading = 'About heading';
    if (!Array.isArray(base.paragraphs) || base.paragraphs.length === 0) {
      base.paragraphs = ['Add your bio paragraph here.'];
    }
  } else if (type === 'disciplines') {
    if (!base.heading) base.heading = 'Disciplines';
  } else if (type === 'selected-projects') {
    if (!base.heading) base.heading = 'Selected Projects';
  } else if (type === 'skills') {
    if (!base.heading) base.heading = 'Technical Skills';
  } else if (type === 'contact') {
    if (!base.heading) base.heading = 'Get in touch';
  }
  return base;
}

async function getPageSlugOrThrow(pageId: string): Promise<string> {
  const db = getDb();
  const [pg] = await db
    .select({ slug: pages.slug })
    .from(pages)
    .where(eq(pages.id, pageId))
    .limit(1);
  if (!pg) throw new Error('Page not found.');
  return pg.slug;
}

export async function addSectionService(input: z.output<typeof addSectionSchema>) {
  if (!isSectionType(input.type)) {
    throw new ServiceValidationError(`Unknown section type: "${input.type}".`);
  }

  const pageSlug = await getPageSlugOrThrow(input.pageId);
  const db = getDb();
  const existing = await db
    .select({ sortOrder: sections.sortOrder })
    .from(sections)
    .where(eq(sections.pageId, input.pageId))
    .orderBy(asc(sections.sortOrder));

  const nextOrder = existing.length > 0 ? Math.max(...existing.map((r) => r.sortOrder)) + 1 : 0;
  const content = getSafeDefaultContent(input.type);

  const [created] = await db
    .insert(sections)
    .values({
      pageId: input.pageId,
      type: input.type,
      sortOrder: nextOrder,
      visible: true,
      anchor: null,
      content,
    })
    .returning();

  if (!created) throw new Error('Failed to add section.');
  return { section: created, pageSlug };
}

export async function updateSectionService(input: z.output<typeof updateSectionSchema>) {
  const db = getDb();
  const [existing] = await db.select().from(sections).where(eq(sections.id, input.id)).limit(1);
  if (!existing) throw new Error('Section not found.');

  if (!isSectionType(existing.type)) {
    throw new ServiceValidationError(`Unknown section type: "${existing.type}".`);
  }

  // Re-validate content with the registry Zod schema for this section type
  const parsedContent = sectionRegistry[existing.type].schema.safeParse(input.content);
  if (!parsedContent.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsedContent.error.issues) {
      const key = issue.path.join('.') || '_form';
      if (!fieldErrors[key]) fieldErrors[key] = [];
      fieldErrors[key].push(issue.message);
    }
    throw new ServiceValidationError(
      parsedContent.error.issues[0]?.message ?? 'Invalid section content.',
      fieldErrors,
    );
  }

  // Validate anchor format and uniqueness per page
  const rawAnchor = input.anchor === undefined ? existing.anchor : input.anchor;
  let nextAnchor: string | null = null;
  if (rawAnchor && rawAnchor.trim() !== '') {
    const parsedAnchor = anchorSchema.safeParse(rawAnchor);
    if (!parsedAnchor.success) {
      throw new ServiceValidationError(parsedAnchor.error.issues[0]?.message ?? 'Invalid anchor.', {
        anchor: [parsedAnchor.error.issues[0]?.message ?? 'Invalid anchor.'],
      });
    }
    nextAnchor = parsedAnchor.data;

    const [conflict] = await db
      .select({ id: sections.id })
      .from(sections)
      .where(
        and(
          eq(sections.pageId, existing.pageId),
          eq(sections.anchor, nextAnchor),
          ne(sections.id, existing.id),
        ),
      )
      .limit(1);

    if (conflict) {
      throw new ServiceValidationError(
        `Anchor "#${nextAnchor}" is already used by another section on this page.`,
        { anchor: [`Anchor "#${nextAnchor}" must be unique on this page.`] },
      );
    }
  }

  // Check if renaming/removing the old anchor affects any nav links in Settings
  const anchorChanged = Boolean(existing.anchor && existing.anchor !== nextAnchor);
  const anchorWarnings = anchorChanged ? await findNavLinksTargetingAnchor(existing.anchor!) : [];

  const [updated] = await db
    .update(sections)
    .set({
      anchor: nextAnchor,
      visible: input.visible ?? existing.visible,
      content: parsedContent.data as Record<string, unknown>,
    })
    .where(eq(sections.id, existing.id))
    .returning();

  if (!updated) throw new Error('Failed to update section.');
  const pageSlug = await getPageSlugOrThrow(existing.pageId);

  return { section: updated, pageSlug, anchorWarnings };
}

export async function toggleSectionVisibilityService(input: z.output<typeof toggleSectionSchema>) {
  const db = getDb();
  const [existing] = await db.select().from(sections).where(eq(sections.id, input.id)).limit(1);
  if (!existing) throw new Error('Section not found.');

  const [updated] = await db
    .update(sections)
    .set({ visible: input.visible })
    .where(eq(sections.id, existing.id))
    .returning();

  if (!updated) throw new Error('Failed to update section visibility.');
  const pageSlug = await getPageSlugOrThrow(existing.pageId);
  return { section: updated, pageSlug };
}

function makeUniqueAnchor(base: string | null, taken: Set<string>): string | null {
  if (!base) return null;
  let candidate = `${base}-copy`;
  let counter = 2;
  while (taken.has(candidate)) {
    candidate = `${base}-copy-${counter}`;
    counter++;
  }
  return candidate;
}

/**
 * Duplicate a section atomically via `db.batch()`, shifting later sections down
 * and suffixing `anchor` so anchors stay unique per page.
 */
export async function duplicateSectionService(input: z.output<typeof duplicateSectionSchema>) {
  const db = getDb();
  const [source] = await db.select().from(sections).where(eq(sections.id, input.id)).limit(1);
  if (!source) throw new Error('Section not found.');

  const allOnPage = await db
    .select()
    .from(sections)
    .where(eq(sections.pageId, source.pageId))
    .orderBy(asc(sections.sortOrder));

  const takenAnchors = new Set(
    allOnPage.map((s) => s.anchor).filter((a): a is string => Boolean(a)),
  );
  const newAnchor = makeUniqueAnchor(source.anchor, takenAnchors);
  const sourceIndex = allOnPage.findIndex((s) => s.id === source.id);
  const newOrder = sourceIndex + 1;

  // Use negative temporary sort orders in `db.batch()` to avoid `sections_page_type_order_idx` collisions
  const afterSource = allOnPage.slice(sourceIndex + 1);
  const tempMoves = afterSource.map((row, idx) =>
    db
      .update(sections)
      .set({ sortOrder: -(1000 + idx) })
      .where(eq(sections.id, row.id)),
  );
  const finalMoves = afterSource.map((row, idx) =>
    db
      .update(sections)
      .set({ sortOrder: newOrder + 1 + idx })
      .where(eq(sections.id, row.id)),
  );
  const insertCopy = db
    .insert(sections)
    .values({
      pageId: source.pageId,
      type: source.type,
      sortOrder: newOrder,
      visible: source.visible,
      anchor: newAnchor,
      content: structuredClone(source.content),
    })
    .returning();

  const batchResults = await db.batch([
    ...tempMoves,
    ...finalMoves,
    insertCopy,
  ] as unknown as Parameters<typeof db.batch>[0]);

  const inserted = batchResults[batchResults.length - 1] as Array<typeof sections.$inferSelect>;
  const created = inserted[0];
  if (!created) throw new Error('Failed to duplicate section.');

  const pageSlug = await getPageSlugOrThrow(source.pageId);
  return { section: created, pageSlug };
}

/**
 * Reorder all sections on a page atomically in one `db.batch()`.
 * Uses temporary negative offsets so `sections_page_type_order_idx` never collides mid-swap.
 */
export async function reorderSectionsService(input: z.output<typeof reorderSectionsSchema>) {
  const db = getDb();
  const pageSlug = await getPageSlugOrThrow(input.pageId);

  const existing = await db
    .select({ id: sections.id })
    .from(sections)
    .where(eq(sections.pageId, input.pageId));

  const existingIds = new Set(existing.map((r) => r.id));
  if (
    input.orderedIds.length !== existingIds.size ||
    !input.orderedIds.every((id) => existingIds.has(id))
  ) {
    throw new ServiceValidationError('Reorder list does not match the sections on this page.');
  }

  const tempUpdates = input.orderedIds.map((id, idx) =>
    db
      .update(sections)
      .set({ sortOrder: -(1000 + idx) })
      .where(and(eq(sections.id, id), eq(sections.pageId, input.pageId))),
  );
  const finalUpdates = input.orderedIds.map((id, idx) =>
    db
      .update(sections)
      .set({ sortOrder: idx })
      .where(and(eq(sections.id, id), eq(sections.pageId, input.pageId))),
  );

  await db.batch([...tempUpdates, ...finalUpdates] as unknown as Parameters<typeof db.batch>[0]);
  return { orderedIds: input.orderedIds, pageSlug };
}

export async function deleteSectionService(input: z.output<typeof deleteSectionSchema>) {
  const db = getDb();
  const [existing] = await db.select().from(sections).where(eq(sections.id, input.id)).limit(1);
  if (!existing) throw new Error('Section not found.');

  await db.delete(sections).where(eq(sections.id, existing.id));
  const pageSlug = await getPageSlugOrThrow(existing.pageId);
  return { deletedId: existing.id, pageSlug };
}
