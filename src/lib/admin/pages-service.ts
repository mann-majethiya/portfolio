import { and, asc, count, eq, inArray, ne } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { disciplines, media, pages, sections, type SeoJson } from '@/db/schema';
import { seoSchema } from '@/lib/validators';
import { isSectionType, sectionRegistry } from '@/sections/registry';

export const RESERVED_SLUGS = [
  'admin',
  'api',
  'styleguide',
  '_next',
  'sitemap.xml',
  'robots.txt',
  'opengraph-image',
  'favicon.ico',
] as const;

export const pageSlugSchema = z
  .string()
  .trim()
  .min(1, 'Slug is required.')
  .max(100, 'Slug must be 100 characters or fewer.')
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    'Slug may contain only lowercase letters, numbers, and single hyphens.',
  );

export const createPageSchema = z.object({
  title: z.string().trim().min(1, 'Title is required.').max(120),
  slug: pageSlugSchema,
});

export const updatePageSchema = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1, 'Title is required.').max(120),
  slug: z.string().trim().min(1, 'Slug is required.').max(100),
  seo: seoSchema.default({}),
});

export const deletePageSchema = z.object({
  id: z.string().uuid(),
});

export const publishPageSchema = z.object({
  id: z.string().uuid(),
});

export const unpublishPageSchema = z.object({
  id: z.string().uuid(),
});

export class ServiceValidationError extends Error {
  readonly fieldErrors: Record<string, string[]>;

  constructor(message: string, fieldErrors: Record<string, string[]> = {}) {
    super(message);
    this.name = 'ServiceValidationError';
    this.fieldErrors = fieldErrors;
  }
}

export interface PageListItem {
  id: string;
  slug: string;
  title: string;
  status: 'draft' | 'published';
  sectionCount: number;
  updatedAt: Date;
}

export function collectMediaIdsFromJson(value: unknown, out: Set<string>): void {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    for (const item of value) collectMediaIdsFromJson(item, out);
    return;
  }
  const record = value as Record<string, unknown>;
  if (typeof record.mediaId === 'string' && record.mediaId) {
    out.add(record.mediaId);
  }
  for (const nested of Object.values(record)) {
    collectMediaIdsFromJson(nested, out);
  }
}

async function assertSlugAvailable(slug: string, excludePageId?: string): Promise<void> {
  if (slug === '/') return;

  const parsed = pageSlugSchema.safeParse(slug);
  if (!parsed.success) {
    throw new ServiceValidationError(parsed.error.issues[0]?.message ?? 'Invalid slug.', {
      slug: [parsed.error.issues[0]?.message ?? 'Invalid slug.'],
    });
  }

  const normalized = parsed.data;
  if ((RESERVED_SLUGS as readonly string[]).includes(normalized)) {
    throw new ServiceValidationError(`"${normalized}" is a reserved URL and cannot be used.`, {
      slug: [`"${normalized}" is reserved.`],
    });
  }

  const db = getDb();
  const [discConflict] = await db
    .select({ id: disciplines.id })
    .from(disciplines)
    .where(eq(disciplines.slug, normalized))
    .limit(1);

  if (discConflict) {
    throw new ServiceValidationError(`Slug "${normalized}" is already used by a discipline page.`, {
      slug: [`Already used by discipline "/${normalized}".`],
    });
  }

  const pageQuery = excludePageId
    ? and(eq(pages.slug, normalized), ne(pages.id, excludePageId))
    : eq(pages.slug, normalized);
  const [pageConflict] = await db.select({ id: pages.id }).from(pages).where(pageQuery).limit(1);

  if (pageConflict) {
    throw new ServiceValidationError(`A page with slug "${normalized}" already exists.`, {
      slug: [`Slug "${normalized}" is already taken.`],
    });
  }
}

export async function listPages(): Promise<PageListItem[]> {
  const db = getDb();
  const [pageRows, sectionCounts] = await Promise.all([
    db.select().from(pages).orderBy(asc(pages.sortOrder), asc(pages.slug)),
    db.select({ pageId: sections.pageId, total: count() }).from(sections).groupBy(sections.pageId),
  ]);

  const countMap = new Map<string, number>();
  for (const row of sectionCounts) {
    countMap.set(row.pageId, row.total);
  }

  return pageRows.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    status: p.status,
    sectionCount: countMap.get(p.id) ?? 0,
    updatedAt: p.updatedAt,
  }));
}

export async function getPageEditorData(id: string) {
  const db = getDb();
  const [page] = await db.select().from(pages).where(eq(pages.id, id)).limit(1);
  if (!page) return null;

  const sectionRows = await db
    .select()
    .from(sections)
    .where(eq(sections.pageId, page.id))
    .orderBy(asc(sections.sortOrder));

  const mediaIds = new Set<string>();
  if (page.seo?.ogMediaId) mediaIds.add(page.seo.ogMediaId);
  for (const sec of sectionRows) {
    collectMediaIdsFromJson(sec.content, mediaIds);
  }

  const mediaRows =
    mediaIds.size > 0
      ? await db
          .select()
          .from(media)
          .where(inArray(media.id, [...mediaIds]))
      : [];
  const mediaMap = Object.fromEntries(mediaRows.map((m) => [m.id, m]));

  return { page, sections: sectionRows, mediaMap };
}

export async function createPageService(
  input: z.output<typeof createPageSchema>,
  options?: { status?: 'draft' | 'published' },
) {
  const normalizedSlug = input.slug.trim();
  await assertSlugAvailable(normalizedSlug);

  const db = getDb();
  const [maxRow] = await db.select({ total: count() }).from(pages);

  const [created] = await db
    .insert(pages)
    .values({
      title: input.title,
      slug: normalizedSlug,
      status: options?.status ?? 'draft',
      seo: {},
      sortOrder: maxRow?.total ?? 0,
    })
    .returning();

  if (!created) {
    throw new Error('Failed to create page.');
  }
  return created;
}

export async function updatePageService(input: z.output<typeof updatePageSchema>) {
  const db = getDb();
  const [existing] = await db.select().from(pages).where(eq(pages.id, input.id)).limit(1);
  if (!existing) {
    throw new Error('Page not found.');
  }

  const isHome = existing.slug === '/';
  const nextSlug = isHome ? '/' : input.slug.trim().toLowerCase();

  if (isHome && input.slug.trim() !== '/') {
    throw new ServiceValidationError('The home page slug "/" cannot be changed.', {
      slug: ['The home page slug cannot be changed.'],
    });
  }

  if (!isHome && nextSlug !== existing.slug) {
    await assertSlugAvailable(nextSlug, existing.id);
  }

  const cleanSeo: SeoJson = {
    ...(input.seo.title?.trim() ? { title: input.seo.title.trim() } : {}),
    ...(input.seo.description?.trim() ? { description: input.seo.description.trim() } : {}),
    ...(input.seo.ogMediaId ? { ogMediaId: input.seo.ogMediaId } : {}),
    ...(input.seo.noindex ? { noindex: true } : {}),
  };

  const [updated] = await db
    .update(pages)
    .set({
      title: input.title,
      slug: nextSlug,
      seo: cleanSeo,
    })
    .where(eq(pages.id, existing.id))
    .returning();

  if (!updated) {
    throw new Error('Failed to update page.');
  }

  return { page: updated, oldSlug: existing.slug };
}

export async function deletePageService(id: string) {
  const db = getDb();
  const [existing] = await db.select().from(pages).where(eq(pages.id, id)).limit(1);
  if (!existing) {
    throw new Error('Page not found.');
  }
  if (existing.slug === '/') {
    throw new ServiceValidationError('The home page "/" cannot be deleted.');
  }

  await db.delete(pages).where(eq(pages.id, id));
  return { deletedId: id, slug: existing.slug };
}

/**
 * Validate every section on the page against its registry schema before publishing.
 * Returns non-blocking warnings for missing image alt text and zero visible sections.
 */
export async function publishPageService(id: string) {
  const db = getDb();
  const [existing] = await db.select().from(pages).where(eq(pages.id, id)).limit(1);
  if (!existing) {
    throw new Error('Page not found.');
  }

  const pageSections = await db
    .select()
    .from(sections)
    .where(eq(sections.pageId, id))
    .orderBy(asc(sections.sortOrder));

  const problems: string[] = [];
  const mediaIds = new Set<string>();

  for (let i = 0; i < pageSections.length; i++) {
    const sec = pageSections[i]!;
    if (!isSectionType(sec.type)) {
      problems.push(`Section #${i + 1}: unknown type "${sec.type}".`);
      continue;
    }
    const entry = sectionRegistry[sec.type];
    const parsed = entry.schema.safeParse(sec.content);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const path = issue.path.join('.') || 'content';
        problems.push(`${entry.label} (#${i + 1}) > ${path}: ${issue.message}`);
      }
    }
    collectMediaIdsFromJson(sec.content, mediaIds);
  }

  if (problems.length > 0) {
    throw new ServiceValidationError(
      `Cannot publish — fix ${problems.length} section problem${problems.length === 1 ? '' : 's'}: ${problems.join(' | ')}`,
      { publish: problems },
    );
  }

  const warnings: string[] = [];
  const visibleCount = pageSections.filter((s) => s.visible).length;
  if (visibleCount === 0) {
    warnings.push('This page has no visible sections.');
  }

  if (mediaIds.size > 0) {
    const mediaRows = await db
      .select()
      .from(media)
      .where(inArray(media.id, [...mediaIds]));
    for (const m of mediaRows) {
      if (m.mime.startsWith('image/') && !m.alt.trim()) {
        warnings.push(`Image "${m.filename}" is missing alt text.`);
      }
    }
  }

  const [updated] = await db
    .update(pages)
    .set({
      status: 'published',
      publishedAt: new Date(),
    })
    .where(eq(pages.id, id))
    .returning();

  if (!updated) {
    throw new Error('Failed to publish page.');
  }

  return { page: updated, warnings };
}

export async function unpublishPageService(id: string) {
  const db = getDb();
  const [existing] = await db.select().from(pages).where(eq(pages.id, id)).limit(1);
  if (!existing) {
    throw new Error('Page not found.');
  }
  if (existing.slug === '/') {
    throw new ServiceValidationError('The home page "/" cannot be unpublished.');
  }

  const [updated] = await db
    .update(pages)
    .set({
      status: 'draft',
      publishedAt: null,
    })
    .where(eq(pages.id, id))
    .returning();

  if (!updated) {
    throw new Error('Failed to unpublish page.');
  }

  return { page: updated };
}
