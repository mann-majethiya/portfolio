import { config as loadEnv } from 'dotenv';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { neon } from '@neondatabase/serverless';
import { count, eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from '../schema';
import type { SeedContent } from './types';

loadEnv({ path: '.env.local' });

async function main() {
  const dbUrl = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!dbUrl) {
    throw new Error('Missing DATABASE_URL_UNPOOLED (or DATABASE_URL) in .env.local.');
  }

  const contentPath = path.join(process.cwd(), 'src', 'db', 'seed', 'content.json');
  const content = JSON.parse(await readFile(contentPath, 'utf8')) as SeedContent;

  const db = drizzle({ client: neon(dbUrl), schema });

  const [
    [mediaCount],
    [settingsCount],
    [pagesCount],
    [sectionsCount],
    [disciplinesCount],
    [projectsCount],
    [projectDiscCount],
    [skillGroupsCount],
    [skillsCount],
    [adminCount],
  ] = await Promise.all([
    db.select({ n: count() }).from(schema.media),
    db.select({ n: count() }).from(schema.siteSettings),
    db.select({ n: count() }).from(schema.pages),
    db.select({ n: count() }).from(schema.sections),
    db.select({ n: count() }).from(schema.disciplines),
    db.select({ n: count() }).from(schema.projects),
    db.select({ n: count() }).from(schema.projectDisciplines),
    db.select({ n: count() }).from(schema.skillGroups),
    db.select({ n: count() }).from(schema.skills),
    db.select({ n: count() }).from(schema.adminUsers),
  ]);

  const expectedSections = content.pages.reduce((sum, p) => sum + p.sections.length, 0);
  const expectedSkills = content.skillGroups.reduce((sum, g) => sum + g.skills.length, 0);
  const expectedJoins = content.projects.reduce((sum, p) => sum + p.disciplineSlugs.length, 0);

  console.log('=== Database Verification (counts vs content.json) ===');
  const rows: Array<[string, number, number | string]> = [
    ['media', mediaCount?.n ?? 0, content.assets.length],
    ['site_settings', settingsCount?.n ?? 0, 1],
    ['pages', pagesCount?.n ?? 0, content.pages.length],
    ['sections', sectionsCount?.n ?? 0, expectedSections],
    ['disciplines', disciplinesCount?.n ?? 0, content.disciplines.length],
    ['projects', projectsCount?.n ?? 0, content.projects.length],
    ['project_disciplines', projectDiscCount?.n ?? 0, expectedJoins],
    ['skill_groups', skillGroupsCount?.n ?? 0, content.skillGroups.length],
    ['skills', skillsCount?.n ?? 0, expectedSkills],
    ['admin_users', adminCount?.n ?? 0, '0+ (Phase 5)'],
  ];

  const failures: string[] = [];
  for (const [table, actual, expected] of rows) {
    const ok = typeof expected === 'string' || actual === expected;
    console.log(
      `  ${ok ? 'OK' : 'MISMATCH'}  ${table.padEnd(22)} actual=${actual} expected=${expected}`,
    );
    if (!ok) {
      failures.push(`${table}: expected ${expected}, got ${actual}`);
    }
  }

  // Check media integrity & missing fields
  const [settings] = await db
    .select()
    .from(schema.siteSettings)
    .where(eq(schema.siteSettings.key, 'default'))
    .limit(1);

  if (settings) {
    if (!settings.faviconMediaId) console.warn('  WARN  site_settings.faviconMediaId is null');
    if (!settings.ogImageMediaId) console.warn('  WARN  site_settings.ogImageMediaId is null');
    if (!settings.resumeMediaId) console.warn('  WARN  site_settings.resumeMediaId is null');
  } else {
    failures.push('site_settings singleton row is missing.');
  }

  // Check per-discipline counts & empty_state
  const allDisciplines = await db.select().from(schema.disciplines);
  const allJoins = await db.select().from(schema.projectDisciplines);
  for (const d of allDisciplines) {
    const expectedForDisc = content.projects.filter((p) =>
      p.disciplineSlugs.some((r) => r.slug === d.slug),
    ).length;
    const actualForDisc = allJoins.filter((j) => j.disciplineId === d.id).length;
    if (actualForDisc !== expectedForDisc) {
      failures.push(
        `discipline "${d.slug}": expected ${expectedForDisc} projects, got ${actualForDisc}`,
      );
    }
    console.log(
      `  INFO  discipline ${d.slug.padEnd(16)} projects=${actualForDisc} emptyState=${d.emptyState ? 'set' : 'null'}`,
    );
  }

  // Check skill bar/chip invariant
  const allGroups = await db.select().from(schema.skillGroups);
  const allSkills = await db.select().from(schema.skills);
  for (const g of allGroups) {
    const items = allSkills.filter((s) => s.groupId === g.id);
    for (const item of items) {
      if (g.display === 'bars' && item.level === null) {
        failures.push(`skill "${item.name}" in bar group "${g.number}" is missing level`);
      }
      if (g.display === 'chips' && item.level !== null) {
        failures.push(`skill "${item.name}" in chip group "${g.number}" should have null level`);
      }
    }
  }

  // Check all project mediaTabs have valid mediaId / youtubeUrl
  const allMedia = await db.select({ id: schema.media.id }).from(schema.media);
  const mediaSet = new Set(allMedia.map((m) => m.id));
  const allProjects = await db.select().from(schema.projects);
  for (const p of allProjects) {
    if (p.mediaTabs.length === 0) {
      console.warn(`  WARN  project "${p.slug}" has 0 mediaTabs`);
    }
    for (const tab of p.mediaTabs) {
      if (tab.kind === 'image' && (!tab.mediaId || !mediaSet.has(tab.mediaId))) {
        console.warn(`  WARN  project "${p.slug}" tab "${tab.label}" missing valid image mediaId`);
      }
      if (tab.kind === 'youtube' && !tab.youtubeUrl) {
        console.warn(`  WARN  project "${p.slug}" tab "${tab.label}" missing youtubeUrl`);
      }
    }
  }

  if (failures.length > 0) {
    console.error('\nVerification FAILED:');
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
  }

  console.log('\nVerification PASSED.');
}

main().catch((err) => {
  console.error('db:verify failed:', err);
  process.exit(1);
});
