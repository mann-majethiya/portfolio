import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { config as loadEnv } from 'dotenv';
import { and, eq } from 'drizzle-orm';
import { getDb } from '../../src/db/client';
import {
  pages,
  projectDisciplines,
  projects,
  rateLimits,
  revisions,
  sections,
} from '../../src/db/schema';
import {
  createPageService,
  deletePageService,
  ServiceValidationError,
} from '../../src/lib/admin/pages-service';
import {
  bulkDeleteProjectsService,
  createProjectService,
} from '../../src/lib/admin/projects-service';
import {
  MAX_REVISIONS_PER_ENTITY,
  recordRevision,
  restoreRevisionService,
} from '../../src/lib/admin/revisions-service';
import { addSectionService, deleteSectionService } from '../../src/lib/admin/sections-service';
import { buildContentBackup } from '../../src/lib/backup';
import { checkAndIncrementRateLimit, hashClientIp } from '../../src/lib/rate-limit';

loadEnv({ path: '.env.local' });

async function main() {
  const db = getDb();
  const suffix = crypto.randomBytes(4).toString('hex');
  const ipKeyA = hashClientIp(
    `198.51.100.${Math.floor(Math.random() * 200) + 1}`,
    `test-${suffix}`,
  );
  const ipKeyB = hashClientIp(`203.0.113.${Math.floor(Math.random() * 200) + 1}`, `test-${suffix}`);
  let pageId: string | null = null;
  let projId: string | null = null;
  const pruneEntityId = crypto.randomUUID();

  try {
    // 1. Per-IP rate limit blocks 11th attempt; does not block other IPs
    for (let i = 1; i <= 10; i++) {
      const r = await checkAndIncrementRateLimit(ipKeyA);
      assert.equal(r.allowed, true, `Attempt ${i} should be allowed`);
    }
    const eleventh = await checkAndIncrementRateLimit(ipKeyA);
    assert.equal(eleventh.allowed, false, '11th attempt must be blocked');
    const otherIp = await checkAndIncrementRateLimit(ipKeyB);
    assert.equal(otherIp.allowed, true, 'Other IP must not be blocked');

    // 2. Revision create + update restore + deleted section restore
    const pg = await createPageService({ title: `Rev8 ${suffix}`, slug: `rev8-${suffix}` });
    pageId = pg.id;
    const { section: sec } = await addSectionService({ pageId: pg.id, type: 'hero' });
    await recordRevision({
      entityType: 'section',
      entityId: sec.id,
      action: 'update',
      snapshot: { ...sec, content: { ...sec.content, headline: 'Original Headline' } },
      createdBy: 'test@example.invalid',
    });
    const [origSecRev] = await db
      .select()
      .from(revisions)
      .where(and(eq(revisions.entityType, 'section'), eq(revisions.entityId, sec.id)));
    assert.ok(origSecRev, 'Section revision must exist');

    await deleteSectionService({ id: sec.id });
    const afterDel = await db.select().from(sections).where(eq(sections.id, sec.id));
    assert.equal(afterDel.length, 0);

    await restoreRevisionService(origSecRev.id, 'test@example.invalid');
    const [restoredSec] = await db.select().from(sections).where(eq(sections.id, sec.id));
    assert.ok(restoredSec, 'Deleted section must be recreated with same id');
    assert.equal((restoredSec.content as Record<string, unknown>).headline, 'Original Headline');

    // 3. Deleted project restore (with same id)
    const { project: proj } = await createProjectService({
      title: `Rev8 Proj ${suffix}`,
      description: 'Before delete',
      mediaTabs: [
        {
          label: 'PREVIEW',
          kind: 'youtube',
          youtubeUrl: 'https://youtu.be/SX2irygSRkQ',
          aspect: '16:9',
        },
      ],
      specs: [],
      disciplineIds: [],
      homeGroup: null,
      status: 'draft',
    });
    projId = proj.id;
    await recordRevision({
      entityType: 'project',
      entityId: proj.id,
      action: 'delete',
      snapshot: { ...proj, disciplineLinks: [] },
      createdBy: 'test@example.invalid',
    });
    const [projDelRev] = await db
      .select()
      .from(revisions)
      .where(and(eq(revisions.entityType, 'project'), eq(revisions.entityId, proj.id)));
    await bulkDeleteProjectsService([proj.id]);
    assert.equal((await db.select().from(projects).where(eq(projects.id, proj.id))).length, 0);
    await restoreRevisionService(projDelRev!.id, 'test@example.invalid');
    const [restoredProj] = await db.select().from(projects).where(eq(projects.id, proj.id));
    assert.ok(restoredProj, 'Deleted project must be recreated with same id');

    // 4. Restore refuses when referenced media file no longer exists
    const missingMediaId = crypto.randomUUID();
    await recordRevision({
      entityType: 'section',
      entityId: sec.id,
      action: 'update',
      snapshot: {
        ...sec,
        content: { ...sec.content, media: { mediaId: missingMediaId } },
      },
      createdBy: 'test@example.invalid',
    });
    const allSecRevs = await db
      .select()
      .from(revisions)
      .where(and(eq(revisions.entityType, 'section'), eq(revisions.entityId, sec.id)));
    const badRev = allSecRevs.find((r) => JSON.stringify(r.snapshot).includes(missingMediaId))!;
    try {
      await restoreRevisionService(badRev.id, 'test@example.invalid');
      assert.fail('Expected restore to refuse missing media');
    } catch (err) {
      assert.ok(err instanceof ServiceValidationError);
      assert.ok(err.message.includes('no longer exists'));
    }

    // 5. Pruning keeps at most 50 revisions per entity
    for (let i = 0; i < MAX_REVISIONS_PER_ENTITY + 5; i++) {
      await recordRevision({
        entityType: 'project',
        entityId: pruneEntityId,
        action: 'update',
        snapshot: { step: i },
        createdBy: 'test@example.invalid',
      });
    }
    const kept = await db
      .select({ id: revisions.id })
      .from(revisions)
      .where(and(eq(revisions.entityType, 'project'), eq(revisions.entityId, pruneEntityId)));
    assert.equal(kept.length, MAX_REVISIONS_PER_ENTITY, 'Pruning must keep exactly 50 revisions');

    // 6. Backup contains content tables and NO admin_users or password hashes
    const backup = await buildContentBackup();
    const json = JSON.stringify(backup);
    assert.ok(backup.tables.site_settings.length >= 1);
    assert.ok(backup.tables.pages.length >= 1);
    assert.ok(!('admin_users' in backup.tables), 'Backup must not include admin_users');
    assert.ok(
      !json.includes('passwordHash') && !json.includes('$argon2'),
      'Backup must not contain hashes',
    );

    console.log('PHASE 8 SERVICE TESTS PASSED (all 6 checks)');
  } finally {
    await db.delete(rateLimits).where(eq(rateLimits.key, ipKeyA));
    await db.delete(rateLimits).where(eq(rateLimits.key, ipKeyB));
    await db.delete(revisions).where(eq(revisions.entityId, pruneEntityId));
    if (projId) {
      await db.delete(projectDisciplines).where(eq(projectDisciplines.projectId, projId));
      await db.delete(projects).where(eq(projects.id, projId));
      await db.delete(revisions).where(eq(revisions.entityId, projId));
    }
    if (pageId) {
      const secs = await db
        .select({ id: sections.id })
        .from(sections)
        .where(eq(sections.pageId, pageId));
      for (const s of secs) {
        await db.delete(revisions).where(eq(revisions.entityId, s.id));
      }
      await deletePageService(pageId).catch(() => {});
      await db.delete(revisions).where(eq(revisions.entityId, pageId));
    }
    await db.delete(pages).where(eq(pages.slug, `rev8-${suffix}`));
  }
}

main().catch((err) => {
  console.error('PHASE 8 SERVICE TESTS FAILED:', err);
  process.exit(1);
});
