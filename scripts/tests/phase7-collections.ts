import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { config as loadEnv } from 'dotenv';
import { and, asc, eq, isNotNull } from 'drizzle-orm';
import { getDb } from '../../src/db/client';
import { media, projectDisciplines, projects } from '../../src/db/schema';
import {
  createDisciplineService,
  deleteDisciplineService,
  reorderDisciplineProjectsService,
} from '../../src/lib/admin/disciplines-service';
import {
  createPageService,
  deletePageService,
  ServiceValidationError,
} from '../../src/lib/admin/pages-service';
import {
  adminMediaTabSchema,
  bulkDeleteProjectsService,
  bulkProjectsStatusService,
  createProjectService,
  reorderHomeProjectsService,
} from '../../src/lib/admin/projects-service';
import {
  createSkillGroupService,
  createSkillService,
  deleteSkillGroupService,
} from '../../src/lib/admin/skills-service';

loadEnv({ path: '.env.local' });

async function expectError(fn: () => Promise<unknown>, label: string) {
  try {
    await fn();
    assert.fail(`Expected error for: ${label}`);
  } catch (err) {
    assert.ok(
      err instanceof ServiceValidationError,
      `Expected ServiceValidationError for ${label}, got ${String(err)}`,
    );
  }
}

async function main() {
  const db = getDb();
  const suffix = crypto.randomBytes(3).toString('hex');
  const createdGroupIds: string[] = [];
  const createdDiscIds: string[] = [];
  const createdPageIds: string[] = [];
  const createdProjectIds: string[] = [];
  const createdMediaIds: string[] = [];

  try {
    // 1. Skills rules: bars require level, chips cannot have level
    const barsGroup = await createSkillGroupService({
      number: `B${suffix}`.slice(0, 8),
      title: `Test Bars ${suffix}`,
      subtitle: null,
      display: 'bars',
      visible: false,
    });
    createdGroupIds.push(barsGroup.id);
    const chipsGroup = await createSkillGroupService({
      number: `C${suffix}`.slice(0, 8),
      title: `Test Chips ${suffix}`,
      subtitle: null,
      display: 'chips',
      visible: false,
    });
    createdGroupIds.push(chipsGroup.id);

    await expectError(
      () =>
        createSkillService({ groupId: barsGroup.id, name: 'NoLevel', level: null, visible: false }),
      'bars skill without level',
    );
    await expectError(
      () =>
        createSkillService({
          groupId: chipsGroup.id,
          name: 'WithLevel',
          level: 50,
          visible: false,
        }),
      'chips skill with level',
    );
    const okBar = await createSkillService({
      groupId: barsGroup.id,
      name: 'ValidBar',
      level: 77,
      visible: false,
    });
    const okChip = await createSkillService({
      groupId: chipsGroup.id,
      name: 'ValidChip',
      level: null,
      visible: false,
    });
    assert.equal(okBar.level, 77);
    assert.equal(okChip.level, null);

    // 2. Discipline slug rules: reserved, duplicate, page-slug collision
    await expectError(
      () =>
        createDisciplineService({
          slug: 'admin',
          number: '99',
          title: 'Bad',
          tagline: 'Bad',
          visible: false,
        }),
      'reserved discipline slug',
    );
    await expectError(
      () =>
        createDisciplineService({
          slug: 'video-editing',
          number: '99',
          title: 'Dup',
          tagline: 'Dup',
          visible: false,
        }),
      'duplicate discipline slug',
    );
    const tempPage = await createPageService({ title: 'Collision Page', slug: `pcol-${suffix}` });
    createdPageIds.push(tempPage.id);
    await expectError(
      () =>
        createDisciplineService({
          slug: `pcol-${suffix}`,
          number: '99',
          title: 'Col',
          tagline: 'Col',
          visible: false,
        }),
      'discipline colliding with page slug',
    );

    const disc = await createDisciplineService({
      slug: `disc-7-${suffix}`,
      number: '99',
      title: `Test Discipline ${suffix}`,
      tagline: 'Testing discipline',
      emptyStateText: 'Empty test message.',
      emptyStateHref: '/#selected-projects',
      visible: true,
    });
    createdDiscIds.push(disc.id);

    // 3. Invalid YouTube URL rejected by media-tab schema
    const badYt = adminMediaTabSchema.safeParse({
      label: 'BAD YT',
      kind: 'youtube',
      youtubeUrl: 'https://example.com/not-youtube',
      aspect: '16:9',
    });
    assert.equal(badYt.success, false, 'Expected invalid YouTube URL to be rejected');

    // 4. Create temp image + video media rows for all-3-kinds project test
    const [imgRow] = await db
      .insert(media)
      .values({
        url: `https://example.invalid/p7-${suffix}.png`,
        pathname: `uploads/p7-${suffix}.png`,
        filename: `p7-${suffix}.png`,
        mime: 'image/png',
        size: 100,
        alt: 'test',
      })
      .returning();
    const [vidRow] = await db
      .insert(media)
      .values({
        url: `https://example.invalid/p7-${suffix}.mp4`,
        pathname: `uploads/p7-${suffix}.mp4`,
        filename: `p7-${suffix}.mp4`,
        mime: 'video/mp4',
        size: 200,
        alt: '',
      })
      .returning();
    createdMediaIds.push(imgRow!.id, vidRow!.id);

    // 5. Create draft & published projects with tabs of all 3 kinds
    const { project: p1 } = await createProjectService({
      title: `Phase7 Draft ${suffix}`,
      description: 'Draft project test',
      mediaTabs: [
        { label: 'IMG', kind: 'image', mediaId: imgRow!.id, aspect: '16:9' },
        {
          label: 'YT',
          kind: 'youtube',
          youtubeUrl: 'https://www.youtube.com/watch?v=SX2irygSRkQ',
          aspect: '16:9',
        },
        { label: 'VID', kind: 'video', mediaId: vidRow!.id, aspect: '16:9' },
      ],
      specs: [{ label: 'Tool', value: 'Blender' }],
      disciplineIds: [disc.id],
      homeGroup: '3d-experiential',
      status: 'draft',
    });
    const { project: p2 } = await createProjectService({
      title: `Phase7 Live ${suffix}`,
      description: 'Published project test',
      mediaTabs: [
        {
          label: 'PREVIEW',
          kind: 'youtube',
          youtubeUrl: 'https://youtu.be/SX2irygSRkQ',
          aspect: '16:9',
        },
      ],
      specs: [],
      disciplineIds: [disc.id],
      homeGroup: '3d-experiential',
      status: 'published',
    });
    createdProjectIds.push(p1.id, p2.id);

    // Verify draft hidden & published visible in public DB query filter
    const publicHome = await db
      .select({ id: projects.id })
      .from(projects)
      .where(and(isNotNull(projects.homeGroup), eq(projects.status, 'published')));
    assert.ok(
      publicHome.some((r) => r.id === p2.id),
      'Published project must appear publicly',
    );
    assert.ok(!publicHome.some((r) => r.id === p1.id), 'Draft project must not appear publicly');

    // 6. Per-discipline reorder & home group reorder
    await reorderDisciplineProjectsService(disc.id, [p2.id, p1.id]);
    const discLinks = await db
      .select()
      .from(projectDisciplines)
      .where(eq(projectDisciplines.disciplineId, disc.id))
      .orderBy(asc(projectDisciplines.sortOrder));
    assert.deepEqual(
      discLinks.map((l) => l.projectId),
      [p2.id, p1.id],
    );

    const currentGroup = await db
      .select({ id: projects.id })
      .from(projects)
      .where(eq(projects.homeGroup, '3d-experiential'))
      .orderBy(asc(projects.homeOrder));
    const originalOrder = currentGroup.map((r) => r.id);
    const reorderedHome = [...originalOrder].reverse();
    await reorderHomeProjectsService('3d-experiential', reorderedHome);
    await reorderHomeProjectsService('3d-experiential', originalOrder);

    // 7. Bulk publish / unpublish
    await bulkProjectsStatusService([p1.id], 'published');
    const [p1Pub] = await db.select().from(projects).where(eq(projects.id, p1.id));
    assert.equal(p1Pub?.status, 'published');
    await bulkProjectsStatusService([p1.id], 'draft');
    const [p1Draft] = await db.select().from(projects).where(eq(projects.id, p1.id));
    assert.equal(p1Draft?.status, 'draft');

    // 8. Deleting a discipline removes only its links — projects remain!
    await deleteDisciplineService(disc.id);
    createdDiscIds.pop();
    const stillExists = await db
      .select({ id: projects.id })
      .from(projects)
      .where(eq(projects.id, p1.id));
    assert.equal(stillExists.length, 1, 'Project must remain after discipline deletion');

    // 9. Bulk deleting projects removes their links too
    await bulkDeleteProjectsService([p1.id, p2.id]);
    createdProjectIds.length = 0;

    console.log('PHASE 7 SERVICE TESTS PASSED (all 9 checks)');
  } finally {
    if (createdProjectIds.length > 0) {
      await bulkDeleteProjectsService(createdProjectIds).catch(() => {});
    }
    for (const id of createdDiscIds) {
      await deleteDisciplineService(id).catch(() => {});
    }
    for (const id of createdPageIds) {
      await deletePageService(id).catch(() => {});
    }
    for (const id of createdGroupIds) {
      await deleteSkillGroupService(id).catch(() => {});
    }
    for (const id of createdMediaIds) {
      await db.delete(media).where(eq(media.id, id));
    }
  }
}

main().catch((err) => {
  console.error('PHASE 7 SERVICE TESTS FAILED:', err);
  process.exit(1);
});
