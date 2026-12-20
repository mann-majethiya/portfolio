import { cacheTag, revalidateTag, updateTag } from 'next/cache';

/**
 * Central cache abstraction for Next.js 16 `'use cache'` + `cacheTag()`.
 * Keeping all tag names and invalidation helpers here lets us swap caching
 * implementations (e.g. back to `unstable_cache`) without touching queries or actions.
 */
export const CACHE_TAGS = {
  site: 'site',
  sitemap: 'sitemap',
  media: 'media',
  projects: 'projects',
  skills: 'skills',
  page: (slug: string) => `page:${slug}`,
  discipline: (slug: string) => `discipline:${slug}`,
} as const;

/** Tag the currently executing `'use cache'` scope. */
export function applyCacheTags(...tags: string[]): void {
  cacheTag(...tags);
}

/**
 * Immediate invalidation for Server Actions (read-your-own-writes).
 * Falls back to `revalidateTag(tag, 'max')` if called outside a Server Action context.
 */
export function invalidateTagsNow(...tags: string[]): void {
  for (const tag of tags) {
    updateTag(tag);
  }
}

/** Background stale-while-revalidate invalidation for Route Handlers / scripts. */
export function invalidateTags(...tags: string[]): void {
  for (const tag of tags) {
    revalidateTag(tag, 'max');
  }
}
