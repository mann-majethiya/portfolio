'use server';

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
import { z } from 'zod';

function handleValidationError<T>(fn: () => Promise<T>): Promise<T> {
  return fn();
}

export const createPageAction = adminAction(createPageSchema, async (input) => {
  const page = await createPageService(input);
  invalidateTagsNow(CACHE_TAGS.page(page.slug), CACHE_TAGS.site, CACHE_TAGS.sitemap);
  return page;
});

export const updatePageAction = adminAction(updatePageSchema, async (input) => {
  const result = await updatePageService(input);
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

export const deletePageAction = adminAction(deletePageSchema, async (input) => {
  const result = await deletePageService(input.id);
  invalidateTagsNow(CACHE_TAGS.page(result.slug), CACHE_TAGS.site, CACHE_TAGS.sitemap);
  return result;
});

export const publishPageAction = adminAction(publishPageSchema, async (input) => {
  const result = await publishPageService(input.id);
  invalidateTagsNow(CACHE_TAGS.page(result.page.slug), CACHE_TAGS.site, CACHE_TAGS.sitemap);
  return result;
});

export const unpublishPageAction = adminAction(unpublishPageSchema, async (input) => {
  const result = await unpublishPageService(input.id);
  invalidateTagsNow(CACHE_TAGS.page(result.page.slug), CACHE_TAGS.site, CACHE_TAGS.sitemap);
  return result;
});

export const addSectionAction = adminAction(addSectionSchema, async (input) => {
  const result = await addSectionService(input);
  invalidateTagsNow(CACHE_TAGS.page(result.pageSlug), CACHE_TAGS.sitemap);
  return result.section;
});

export const updateSectionAction = adminAction(updateSectionSchema, async (input) => {
  const result = await handleValidationError(() => updateSectionService(input));
  invalidateTagsNow(CACHE_TAGS.page(result.pageSlug), CACHE_TAGS.sitemap, CACHE_TAGS.media);
  return { section: result.section, anchorWarnings: result.anchorWarnings };
});

export const toggleSectionAction = adminAction(toggleSectionSchema, async (input) => {
  const result = await toggleSectionVisibilityService(input);
  invalidateTagsNow(CACHE_TAGS.page(result.pageSlug), CACHE_TAGS.sitemap);
  return result.section;
});

export const duplicateSectionAction = adminAction(duplicateSectionSchema, async (input) => {
  const result = await duplicateSectionService(input);
  invalidateTagsNow(CACHE_TAGS.page(result.pageSlug), CACHE_TAGS.sitemap);
  return result.section;
});

export const reorderSectionsAction = adminAction(reorderSectionsSchema, async (input) => {
  const result = await reorderSectionsService(input);
  invalidateTagsNow(CACHE_TAGS.page(result.pageSlug), CACHE_TAGS.sitemap);
  return result;
});

export const deleteSectionAction = adminAction(deleteSectionSchema, async (input) => {
  const result = await deleteSectionService(input);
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
