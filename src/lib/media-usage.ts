import { getDb } from '@/db/client';
import {
  disciplines,
  pages,
  projectDisciplines,
  projects,
  sections,
  siteSettings,
  skills,
} from '@/db/schema';
import { CACHE_TAGS } from '@/lib/cache';

export interface MediaUsageItem {
  entity: 'site_settings' | 'discipline' | 'skill' | 'project' | 'section';
  label: string;
  href: string;
  location: string;
  cacheTags: string[];
}

function findMediaIdPaths(value: unknown, targetId: string, path: string[], out: string[][]): void {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      findMediaIdPaths(item, targetId, [...path, `[${index}]`], out);
    });
    return;
  }
  const record = value as Record<string, unknown>;
  if (record.mediaId === targetId) {
    out.push(path);
  }
  for (const [key, nested] of Object.entries(record)) {
    if (key === 'mediaId') continue;
    findMediaIdPaths(nested, targetId, [...path, key], out);
  }
}

function collectAllMediaIds(value: unknown, out: Set<string>): void {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    for (const item of value) collectAllMediaIds(item, out);
    return;
  }
  const record = value as Record<string, unknown>;
  if (typeof record.mediaId === 'string' && record.mediaId) {
    out.add(record.mediaId);
  }
  for (const nested of Object.values(record)) {
    collectAllMediaIds(nested, out);
  }
}

function formatSectionType(type: string): string {
  return type
    .split('-')
    .map((part) => (part ? part[0]!.toUpperCase() + part.slice(1) : ''))
    .join(' ');
}

/**
 * Find every database reference to a given `media.id` with human-readable locations
 * and the cache tags that should be invalidated when this media row changes.
 */
export async function getMediaUsage(mediaId: string): Promise<MediaUsageItem[]> {
  const db = getDb();
  const [
    settingsRows,
    disciplineRows,
    skillRows,
    projectRows,
    projectDiscRows,
    pageRows,
    sectionRows,
  ] = await Promise.all([
    db.select().from(siteSettings),
    db.select().from(disciplines),
    db.select().from(skills),
    db.select().from(projects),
    db.select().from(projectDisciplines),
    db.select().from(pages),
    db.select().from(sections),
  ]);

  const usage: MediaUsageItem[] = [];
  const discById = new Map(disciplineRows.map((d) => [d.id, d]));
  const pageById = new Map(pageRows.map((p) => [p.id, p]));

  // 1. site_settings
  for (const s of settingsRows) {
    if (s.logoMediaId === mediaId) {
      usage.push({
        entity: 'site_settings',
        label: 'Logo',
        href: '/admin/settings',
        location: 'Site Settings > Logo',
        cacheTags: [CACHE_TAGS.site],
      });
    }
    if (s.faviconMediaId === mediaId) {
      usage.push({
        entity: 'site_settings',
        label: 'Favicon',
        href: '/admin/settings',
        location: 'Site Settings > Favicon',
        cacheTags: [CACHE_TAGS.site],
      });
    }
    if (s.ogImageMediaId === mediaId) {
      usage.push({
        entity: 'site_settings',
        label: 'OG image',
        href: '/admin/settings',
        location: 'Site Settings > OG image',
        cacheTags: [CACHE_TAGS.site],
      });
    }
    if (s.resumeMediaId === mediaId) {
      usage.push({
        entity: 'site_settings',
        label: 'Resume PDF',
        href: '/admin/settings',
        location: 'Site Settings > Resume',
        cacheTags: [CACHE_TAGS.site],
      });
    }
  }

  // 2. disciplines
  for (const d of disciplineRows) {
    if (d.cardMediaId === mediaId) {
      usage.push({
        entity: 'discipline',
        label: d.title,
        href: '/admin/disciplines',
        location: `Discipline: ${d.title} > Card image`,
        cacheTags: [CACHE_TAGS.discipline(d.slug), CACHE_TAGS.site],
      });
    }
    if (d.seo?.ogMediaId === mediaId) {
      usage.push({
        entity: 'discipline',
        label: d.title,
        href: '/admin/disciplines',
        location: `Discipline: ${d.title} > SEO OG image`,
        cacheTags: [CACHE_TAGS.discipline(d.slug)],
      });
    }
  }

  // 3. skills
  for (const sk of skillRows) {
    if (sk.iconMediaId === mediaId) {
      usage.push({
        entity: 'skill',
        label: sk.name,
        href: '/admin/skills',
        location: `Skill: ${sk.name} > Icon`,
        cacheTags: [CACHE_TAGS.skills],
      });
    }
  }

  // 4. projects (mediaTabs)
  for (const p of projectRows) {
    const linkedDiscTags = projectDiscRows
      .filter((pd) => pd.projectId === p.id)
      .map((pd) => discById.get(pd.disciplineId))
      .filter((d): d is NonNullable<typeof d> => Boolean(d))
      .map((d) => CACHE_TAGS.discipline(d.slug));

    const tags = [
      CACHE_TAGS.projects,
      ...linkedDiscTags,
      ...(p.homeGroup ? [CACHE_TAGS.page('/')] : []),
    ];

    for (const tab of p.mediaTabs ?? []) {
      if (tab.mediaId === mediaId) {
        usage.push({
          entity: 'project',
          label: p.title,
          href: '/admin/projects',
          location: `Project: ${p.title} > ${tab.label} tab`,
          cacheTags: tags,
        });
      }
      if (tab.posterMediaId === mediaId) {
        usage.push({
          entity: 'project',
          label: p.title,
          href: '/admin/projects',
          location: `Project: ${p.title} > ${tab.label} tab poster`,
          cacheTags: tags,
        });
      }
    }
  }

  // 5. page SEO OG images
  for (const pg of pageRows) {
    if (pg.seo?.ogMediaId === mediaId) {
      usage.push({
        entity: 'section',
        label: pg.title,
        href: '/admin/pages',
        location: `${pg.title} > SEO > OG image`,
        cacheTags: [CACHE_TAGS.page(pg.slug)],
      });
    }
  }

  // 6. sections.content JSON
  for (const sec of sectionRows) {
    const paths: string[][] = [];
    findMediaIdPaths(sec.content, mediaId, [], paths);
    if (paths.length === 0) continue;
    const pg = pageById.get(sec.pageId);
    const pageLabel = pg?.title ?? 'Page';
    const pageSlug = pg?.slug ?? '/';
    const sectionLabel = `${formatSectionType(sec.type)} section`;

    for (const path of paths) {
      const fieldPath = path.length > 0 ? path.join(' > ') : 'media';
      usage.push({
        entity: 'section',
        label: `${pageLabel} — ${sectionLabel}`,
        href: '/admin/pages',
        location: `${pageLabel} > ${sectionLabel} > ${fieldPath}`,
        cacheTags: [CACHE_TAGS.page(pageSlug)],
      });
    }
  }

  return usage;
}

/**
 * Fast set of all media UUIDs currently referenced anywhere in the database (for grid badges).
 */
export async function getAllUsedMediaIds(): Promise<Set<string>> {
  const db = getDb();
  const [settingsRows, disciplineRows, skillRows, projectRows, pageRows, sectionRows] =
    await Promise.all([
      db.select().from(siteSettings),
      db.select().from(disciplines),
      db.select().from(skills),
      db.select().from(projects),
      db.select().from(pages),
      db.select().from(sections),
    ]);

  const used = new Set<string>();

  for (const s of settingsRows) {
    if (s.logoMediaId) used.add(s.logoMediaId);
    if (s.faviconMediaId) used.add(s.faviconMediaId);
    if (s.ogImageMediaId) used.add(s.ogImageMediaId);
    if (s.resumeMediaId) used.add(s.resumeMediaId);
  }
  for (const d of disciplineRows) {
    if (d.cardMediaId) used.add(d.cardMediaId);
    if (d.seo?.ogMediaId) used.add(d.seo.ogMediaId);
  }
  for (const sk of skillRows) {
    if (sk.iconMediaId) used.add(sk.iconMediaId);
  }
  for (const p of projectRows) {
    for (const tab of p.mediaTabs ?? []) {
      if (tab.mediaId) used.add(tab.mediaId);
      if (tab.posterMediaId) used.add(tab.posterMediaId);
    }
  }
  for (const pg of pageRows) {
    if (pg.seo?.ogMediaId) used.add(pg.seo.ogMediaId);
  }
  for (const sec of sectionRows) {
    collectAllMediaIds(sec.content, used);
  }

  return used;
}

export function collectUniqueCacheTags(usage: MediaUsageItem[]): string[] {
  const tags = new Set<string>([CACHE_TAGS.media]);
  for (const item of usage) {
    for (const t of item.cacheTags) {
      tags.add(t);
    }
  }
  return [...tags];
}
