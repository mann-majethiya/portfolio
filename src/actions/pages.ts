'use server';

import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { pages, sections } from '@/db/schema';
import { adminAction } from '@/lib/auth-guard';
import { CACHE_TAGS, invalidateTagsNow } from '@/lib/cache';
import {
  createPageSchema,
  createPageService,
  deletePageSchema,
  deletePageService,
  publishPageSchema,
  publishPageService,
  ServiceValidationError,
  unpublishPageSchema,
  unpublishPageService,
  updatePageSchema,
  updatePageService,
} from '@/lib/admin/pages-service';
import { recordRevision } from '@/lib/admin/revisions-service';
import {
  addSectionSchema,
  addSectionService,
  deleteSectionSchema,
  deleteSectionService,
  duplicateSectionSchema,
  duplicateSectionService,
  findNavLinksTargetingAnchor,
  reorderSectionsSchema,
  reorderSectionsService,
  toggleSectionSchema,
  toggleSectionVisibilityService,
  updateSectionSchema,
  updateSectionService,
} from '@/lib/admin/sections-service';

export const createPageAction = adminAction(createPageSchema, async (input, admin) => {
  const page = await createPageService(input);
  await recordRevision({
    entityType: 'page',
    entityId: page.id,
    action: 'create',
    snapshot: page as unknown as Record<string, unknown>,
    createdBy: admin.email,
  });
  invalidateTagsNow(CACHE_TAGS.page(page.slug), CACHE_TAGS.site, CACHE_TAGS.sitemap);
  return page;
});

export const updatePageAction = adminAction(updatePageSchema, async (input, admin) => {
  const result = await updatePageService(input);
  await recordRevision({
    entityType: 'page',
    entityId: result.page.id,
    action: 'update',
    snapshot: result.page as unknown as Record<string, unknown>,
    createdBy: admin.email,
  });
  const tags = new Set<string>([
    CACHE_TAGS.page(result.page.slug),
    CACHE_TAGS.site,
    CACHE_TAGS.sitemap,
    CACHE_TAGS.media,
  ]);
  if (result.oldSlug !== result.page.slug) {
    tags.add(CACHE_TAGS.page(result.oldSlug));
  }
  invalidateTagsNow(...tags);
  return result.page;
});

export const deletePageAction = adminAction(deletePageSchema, async (input, admin) => {
  const db = getDb();
  const [snap] = await db.select().from(pages).where(eq(pages.id, input.id)).limit(1);
  const result = await deletePageService(input.id);
  if (snap) {
    await recordRevision({
      entityType: 'page',
      entityId: snap.id,
      action: 'delete',
      snapshot: snap as unknown as Record<string, unknown>,
      createdBy: admin.email,
    });
  }
  invalidateTagsNow(CACHE_TAGS.page(result.slug), CACHE_TAGS.site, CACHE_TAGS.sitemap);
  return result;
});

export const publishPageAction = adminAction(publishPageSchema, async (input, admin) => {
  const result = await publishPageService(input.id);
  await recordRevision({
    entityType: 'page',
    entityId: result.page.id,
    action: 'update',
    snapshot: result.page as unknown as Record<string, unknown>,
    createdBy: admin.email,
  });
  invalidateTagsNow(CACHE_TAGS.page(result.page.slug), CACHE_TAGS.site, CACHE_TAGS.sitemap);
  return result;
});

export const unpublishPageAction = adminAction(unpublishPageSchema, async (input, admin) => {
  const result = await unpublishPageService(input.id);
  await recordRevision({
    entityType: 'page',
    entityId: result.page.id,
    action: 'update',
    snapshot: result.page as unknown as Record<string, unknown>,
    createdBy: admin.email,
  });
  invalidateTagsNow(CACHE_TAGS.page(result.page.slug), CACHE_TAGS.site, CACHE_TAGS.sitemap);
  return result;
});

export const addSectionAction = adminAction(addSectionSchema, async (input, admin) => {
  const result = await addSectionService(input);
  await recordRevision({
    entityType: 'section',
    entityId: result.section.id,
    action: 'create',
    snapshot: result.section as unknown as Record<string, unknown>,
    createdBy: admin.email,
  });
  invalidateTagsNow(CACHE_TAGS.page(result.pageSlug), CACHE_TAGS.sitemap);
  return result.section;
});

export const updateSectionAction = adminAction(updateSectionSchema, async (input, admin) => {
  const result = await updateSectionService(input);
  await recordRevision({
    entityType: 'section',
    entityId: result.section.id,
    action: 'update',
    snapshot: result.section as unknown as Record<string, unknown>,
    createdBy: admin.email,
  });
  invalidateTagsNow(CACHE_TAGS.page(result.pageSlug), CACHE_TAGS.sitemap, CACHE_TAGS.media);
  return { section: result.section, anchorWarnings: result.anchorWarnings };
});

export const toggleSectionAction = adminAction(toggleSectionSchema, async (input, admin) => {
  const result = await toggleSectionVisibilityService(input);
  await recordRevision({
    entityType: 'section',
    entityId: result.section.id,
    action: 'update',
    snapshot: result.section as unknown as Record<string, unknown>,
    createdBy: admin.email,
  });
  invalidateTagsNow(CACHE_TAGS.page(result.pageSlug), CACHE_TAGS.sitemap);
  return result.section;
});

export const duplicateSectionAction = adminAction(duplicateSectionSchema, async (input, admin) => {
  const result = await duplicateSectionService(input);
  await recordRevision({
    entityType: 'section',
    entityId: result.section.id,
    action: 'create',
    snapshot: result.section as unknown as Record<string, unknown>,
    createdBy: admin.email,
  });
  invalidateTagsNow(CACHE_TAGS.page(result.pageSlug), CACHE_TAGS.sitemap);
  return result.section;
});

export const reorderSectionsAction = adminAction(reorderSectionsSchema, async (input) => {
  const result = await reorderSectionsService(input);
  invalidateTagsNow(CACHE_TAGS.page(result.pageSlug), CACHE_TAGS.sitemap);
  return result;
});

export const deleteSectionAction = adminAction(deleteSectionSchema, async (input, admin) => {
  const db = getDb();
  const [snap] = await db.select().from(sections).where(eq(sections.id, input.id)).limit(1);
  const result = await deleteSectionService(input);
  if (snap) {
    await recordRevision({
      entityType: 'section',
      entityId: snap.id,
      action: 'delete',
      snapshot: snap as unknown as Record<string, unknown>,
      createdBy: admin.email,
    });
  }
  invalidateTagsNow(CACHE_TAGS.page(result.pageSlug), CACHE_TAGS.sitemap);
  return result;
});

export const checkAnchorNavWarningsAction = adminAction(
  z.object({ anchor: z.string() }),
  async (input) => {
    return findNavLinksTargetingAnchor(input.anchor);
  },
);

export type { ServiceValidationError };
