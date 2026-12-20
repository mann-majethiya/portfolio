import { and, desc, eq, inArray } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db/client';
import {
  disciplines,
  media,
  pages,
  projectDisciplines,
  projects,
  revisions,
  sections,
  siteSettings,
  type EmptyStateJson,
  type FooterJson,
  type MediaTabJson,
  type NavItemJson,
  type SeoDefaultsJson,
  type SeoJson,
  type SocialLinkJson,
  type SpecItemJson,
} from '@/db/schema';
import { CACHE_TAGS } from '@/lib/cache';
import { isSectionType, sectionRegistry } from '@/sections/registry';
import { collectMediaIdsFromJson, ServiceValidationError } from './pages-service';

export const MAX_REVISIONS_PER_ENTITY = 50;

export type RevisionEntityType =
  'site_settings' | 'page' | 'section' | 'discipline' | 'project' | 'skill_group' | 'skill';

export type RevisionActionType = 'create' | 'update' | 'delete';

export interface RecordRevisionInput {
  entityType: RevisionEntityType;
  entityId: string;
  action: RevisionActionType;
  snapshot: Record<string, unknown>;
  createdBy: string;
}

/**
 * Build a Drizzle insert query for `revisions` so callers can include it directly
 * inside an atomic `db.batch([...])` write.
 */
export function buildRevisionInsert(input: RecordRevisionInput) {
  const db = getDb();
  return db.insert(revisions).values({
    entityType: input.entityType,
    entityId: input.entityId,
    action: input.action,
    snapshot: input.snapshot,
    createdBy: input.createdBy,
  });
}

/**
 * Record a revision row and prune older rows beyond the last 50 per entity.
 */
export async function recordRevision(input: RecordRevisionInput): Promise<void> {
  await buildRevisionInsert(input);
  await pruneRevisions(input.entityType, input.entityId);
}

export async function pruneRevisions(entityType: string, entityId: string): Promise<void> {
  const db = getDb();
  const rows = await db
    .select({ id: revisions.id })
    .from(revisions)
    .where(and(eq(revisions.entityType, entityType), eq(revisions.entityId, entityId)))
    .orderBy(desc(revisions.createdAt));

  if (rows.length <= MAX_REVISIONS_PER_ENTITY) return;
  const toDelete = rows.slice(MAX_REVISIONS_PER_ENTITY).map((r) => r.id);
  await db.delete(revisions).where(inArray(revisions.id, toDelete));
}

export async function listEntityRevisions(entityType: RevisionEntityType, entityId: string) {
  const db = getDb();
  return db
    .select()
    .from(revisions)
    .where(and(eq(revisions.entityType, entityType), eq(revisions.entityId, entityId)))
    .orderBy(desc(revisions.createdAt))
    .limit(MAX_REVISIONS_PER_ENTITY);
}

export async function listRecentlyDeletedRevisions(limit = 50) {
  const db = getDb();
  return db
    .select()
    .from(revisions)
    .where(eq(revisions.action, 'delete'))
    .orderBy(desc(revisions.createdAt))
    .limit(limit);
}

export async function listAllRecentRevisions(limit = 50) {
  const db = getDb();
  return db.select().from(revisions).orderBy(desc(revisions.createdAt)).limit(limit);
}

async function assertMediaRefsExist(snapshot: Record<string, unknown>): Promise<void> {
  const ids = new Set<string>();
  collectMediaIdsFromJson(snapshot, ids);

  for (const key of [
    'logoMediaId',
    'faviconMediaId',
    'ogImageMediaId',
    'resumeMediaId',
    'cardMediaId',
    'iconMediaId',
    'posterMediaId',
  ]) {
    const val = snapshot[key];
    if (typeof val === 'string' && val) ids.add(val);
  }

  if (ids.size === 0) return;

  const db = getDb();
  const existing = await db
    .select({ id: media.id })
    .from(media)
    .where(inArray(media.id, [...ids]));
  const existingSet = new Set(existing.map((r) => r.id));
  const missing = [...ids].filter((id) => !existingSet.has(id));

  if (missing.length > 0) {
    throw new ServiceValidationError(
      `Cannot restore: referenced media file no longer exists (${missing.join(', ')}).`,
    );
  }
}

export const restoreRevisionSchema = z.object({
  revisionId: z.string().uuid(),
});

/**
 * Restore a snapshot from `revisions`:
 * - Validates referenced media files still exist
 * - Validates snapshot against the current Zod schema for that entity
 * - Updates existing row OR recreates deleted `project`, `section`, or `discipline` with the SAME `id`
 * - Records a new revision and returns affected cache tags
 */
export async function restoreRevisionService(
  revisionId: string,
  createdBy: string,
): Promise<{ entityType: string; entityId: string; cacheTags: string[] }> {
  const db = getDb();
  const [rev] = await db.select().from(revisions).where(eq(revisions.id, revisionId)).limit(1);
  if (!rev) {
    throw new ServiceValidationError('Revision not found.');
  }

  const snap = rev.snapshot;
  await assertMediaRefsExist(snap);

  switch (rev.entityType) {
    case 'section': {
      const type = String(snap.type ?? '');
      if (!isSectionType(type)) {
        throw new ServiceValidationError(`Cannot restore unknown section type "${type}".`);
      }
      const parsed = sectionRegistry[type].schema.safeParse(snap.content);
      if (!parsed.success) {
        throw new ServiceValidationError(
          `Snapshot failed validation: ${parsed.error.issues[0]?.message ?? 'invalid content'}`,
        );
      }
      const pageId = String(snap.pageId ?? '');
      const [page] = await db.select().from(pages).where(eq(pages.id, pageId)).limit(1);
      if (!page) {
        throw new ServiceValidationError(
          'Cannot restore section: its parent page no longer exists.',
        );
      }

      const values = {
        id: rev.entityId,
        pageId,
        type,
        sortOrder: typeof snap.sortOrder === 'number' ? snap.sortOrder : 0,
        visible: typeof snap.visible === 'boolean' ? snap.visible : true,
        anchor: typeof snap.anchor === 'string' ? snap.anchor : null,
        content: parsed.data as Record<string, unknown>,
      };

      const [existing] = await db
        .select({ id: sections.id })
        .from(sections)
        .where(eq(sections.id, rev.entityId))
        .limit(1);

      if (existing) {
        await db.batch([
          db
            .update(sections)
            .set({
              sortOrder: values.sortOrder,
              visible: values.visible,
              anchor: values.anchor,
              content: values.content,
            })
            .where(eq(sections.id, rev.entityId)),
          buildRevisionInsert({
            entityType: 'section',
            entityId: rev.entityId,
            action: 'update',
            snapshot: values,
            createdBy,
          }),
        ] as unknown as Parameters<typeof db.batch>[0]);
      } else {
        await db.batch([
          db.insert(sections).values(values),
          buildRevisionInsert({
            entityType: 'section',
            entityId: rev.entityId,
            action: 'create',
            snapshot: values,
            createdBy,
          }),
        ] as unknown as Parameters<typeof db.batch>[0]);
      }
      await pruneRevisions('section', rev.entityId);
      return {
        entityType: 'section',
        entityId: rev.entityId,
        cacheTags: [CACHE_TAGS.page(page.slug), CACHE_TAGS.sitemap, CACHE_TAGS.media],
      };
    }

    case 'project': {
      const slug = String(snap.slug ?? '');
      const title = String(snap.title ?? '');
      const description = String(snap.description ?? '');
      if (!slug || !title || !description) {
        throw new ServiceValidationError('Project snapshot is missing required fields.');
      }

      const links = Array.isArray(snap.disciplineLinks)
        ? (snap.disciplineLinks as Array<{ disciplineId: string; sortOrder: number }>)
        : [];

      const values = {
        id: rev.entityId,
        slug,
        title,
        subtitle: typeof snap.subtitle === 'string' ? snap.subtitle : null,
        description,
        brandOrClient: typeof snap.brandOrClient === 'string' ? snap.brandOrClient : null,
        roleNote: typeof snap.roleNote === 'string' ? snap.roleNote : null,
        statusNote: typeof snap.statusNote === 'string' ? snap.statusNote : null,
        specs: (Array.isArray(snap.specs) ? snap.specs : []) as SpecItemJson[],
        mediaTabs: (Array.isArray(snap.mediaTabs) ? snap.mediaTabs : []) as MediaTabJson[],
        homeGroup: typeof snap.homeGroup === 'string' ? snap.homeGroup : null,
        homeOrder: typeof snap.homeOrder === 'number' ? snap.homeOrder : null,
        featured: Boolean(snap.featured),
        status: (snap.status === 'published' ? 'published' : 'draft') as 'draft' | 'published',
        publishedAt: snap.publishedAt ? new Date(String(snap.publishedAt)) : null,
      };

      const [existing] = await db
        .select({ id: projects.id })
        .from(projects)
        .where(eq(projects.id, rev.entityId))
        .limit(1);

      const batchQueries: unknown[] = [];
      if (existing) {
        const { id: _id, ...updateValues } = values;
        void _id;
        batchQueries.push(
          db.update(projects).set(updateValues).where(eq(projects.id, rev.entityId)),
        );
        batchQueries.push(
          db.delete(projectDisciplines).where(eq(projectDisciplines.projectId, rev.entityId)),
        );
      } else {
        batchQueries.push(db.insert(projects).values(values));
      }

      // Restore links only for disciplines that still exist
      if (links.length > 0) {
        const discRows = await db
          .select({ id: disciplines.id })
          .from(disciplines)
          .where(
            inArray(
              disciplines.id,
              links.map((l) => l.disciplineId),
            ),
          );
        const validDiscs = new Set(discRows.map((d) => d.id));
        const validLinks = links.filter((l) => validDiscs.has(l.disciplineId));
        if (validLinks.length > 0) {
          batchQueries.push(
            db.insert(projectDisciplines).values(
              validLinks.map((l) => ({
                projectId: rev.entityId,
                disciplineId: l.disciplineId,
                sortOrder: l.sortOrder ?? 0,
              })),
            ),
          );
        }
      }

      batchQueries.push(
        buildRevisionInsert({
          entityType: 'project',
          entityId: rev.entityId,
          action: existing ? 'update' : 'create',
          snapshot: { ...values, disciplineLinks: links },
          createdBy,
        }),
      );

      await db.batch(batchQueries as unknown as Parameters<typeof db.batch>[0]);
      await pruneRevisions('project', rev.entityId);

      const discSlugs = links.length
        ? (
            await db
              .select({ slug: disciplines.slug })
              .from(disciplines)
              .where(
                inArray(
                  disciplines.id,
                  links.map((l) => l.disciplineId),
                ),
              )
          ).map((r) => CACHE_TAGS.discipline(r.slug))
        : [];

      return {
        entityType: 'project',
        entityId: rev.entityId,
        cacheTags: [CACHE_TAGS.projects, CACHE_TAGS.page('/'), CACHE_TAGS.media, ...discSlugs],
      };
    }

    case 'discipline': {
      const slug = String(snap.slug ?? '');
      const title = String(snap.title ?? '');
      const number = String(snap.number ?? '');
      const tagline = String(snap.tagline ?? '');
      if (!slug || !title || !number || !tagline) {
        throw new ServiceValidationError('Discipline snapshot is missing required fields.');
      }

      const values = {
        id: rev.entityId,
        slug,
        number,
        title,
        tagline,
        cardDescription: typeof snap.cardDescription === 'string' ? snap.cardDescription : null,
        cardMediaId: typeof snap.cardMediaId === 'string' ? snap.cardMediaId : null,
        intro: typeof snap.intro === 'string' ? snap.intro : null,
        emptyState: (snap.emptyState ?? null) as EmptyStateJson | null,
        seo: (snap.seo ?? {}) as SeoJson,
        sortOrder: typeof snap.sortOrder === 'number' ? snap.sortOrder : 0,
        visible: typeof snap.visible === 'boolean' ? snap.visible : true,
      };

      const [existing] = await db
        .select({ id: disciplines.id })
        .from(disciplines)
        .where(eq(disciplines.id, rev.entityId))
        .limit(1);

      if (existing) {
        const { id: _id, ...updateValues } = values;
        void _id;
        await db.batch([
          db.update(disciplines).set(updateValues).where(eq(disciplines.id, rev.entityId)),
          buildRevisionInsert({
            entityType: 'discipline',
            entityId: rev.entityId,
            action: 'update',
            snapshot: values,
            createdBy,
          }),
        ] as unknown as Parameters<typeof db.batch>[0]);
      } else {
        await db.batch([
          db.insert(disciplines).values(values),
          buildRevisionInsert({
            entityType: 'discipline',
            entityId: rev.entityId,
            action: 'create',
            snapshot: values,
            createdBy,
          }),
        ] as unknown as Parameters<typeof db.batch>[0]);
      }
      await pruneRevisions('discipline', rev.entityId);
      return {
        entityType: 'discipline',
        entityId: rev.entityId,
        cacheTags: [
          CACHE_TAGS.discipline(slug),
          CACHE_TAGS.projects,
          CACHE_TAGS.site,
          CACHE_TAGS.sitemap,
          CACHE_TAGS.page('/'),
        ],
      };
    }

    case 'site_settings': {
      await db.batch([
        db
          .update(siteSettings)
          .set({
            siteName: String(snap.siteName ?? ''),
            tagline: String(snap.tagline ?? ''),
            faviconMediaId: typeof snap.faviconMediaId === 'string' ? snap.faviconMediaId : null,
            ogImageMediaId: typeof snap.ogImageMediaId === 'string' ? snap.ogImageMediaId : null,
            resumeMediaId: typeof snap.resumeMediaId === 'string' ? snap.resumeMediaId : null,
            resumeUrlFallback:
              typeof snap.resumeUrlFallback === 'string' ? snap.resumeUrlFallback : null,
            contactEmail: String(snap.contactEmail ?? ''),
            socials: (Array.isArray(snap.socials) ? snap.socials : []) as SocialLinkJson[],
            navHome: (Array.isArray(snap.navHome) ? snap.navHome : []) as NavItemJson[],
            navSubpages: (Array.isArray(snap.navSubpages) ? snap.navSubpages : []) as NavItemJson[],
            seoDefaults: (snap.seoDefaults ?? {}) as SeoDefaultsJson,
            footer: snap.footer as FooterJson,
          })
          .where(eq(siteSettings.id, rev.entityId)),
        buildRevisionInsert({
          entityType: 'site_settings',
          entityId: rev.entityId,
          action: 'update',
          snapshot: snap,
          createdBy,
        }),
      ] as unknown as Parameters<typeof db.batch>[0]);
      await pruneRevisions('site_settings', rev.entityId);
      return {
        entityType: 'site_settings',
        entityId: rev.entityId,
        cacheTags: [CACHE_TAGS.site, CACHE_TAGS.media, CACHE_TAGS.page('/')],
      };
    }

    default:
      throw new ServiceValidationError(
        `Restore not supported for entity type "${rev.entityType}".`,
      );
  }
}
