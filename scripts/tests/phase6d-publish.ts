import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { config as loadEnv } from 'dotenv';
import { eq } from 'drizzle-orm';
import { getDb } from '../../src/db/client';
import { media, sections } from '../../src/db/schema';
import {
  createPageService,
  deletePageService,
  listPages,
  publishPageService,
  ServiceValidationError,
  unpublishPageService,
} from '../../src/lib/admin/pages-service';
import { addSectionService } from '../../src/lib/admin/sections-service';

loadEnv({ path: '.env.local' });

async function main() {
  const db = getDb();
  const slug = `test-6d-${crypto.randomBytes(4).toString('hex')}`;
  let pageId: string | null = null;
  let tempMediaId: string | null = null;

  try {
    // 1. Home page cannot be unpublished
    const home = (await listPages()).find((p) => p.slug === '/');
    assert.ok(home, 'Home page "/" must exist');
    try {
      await unpublishPageService(home.id);
      assert.fail('Expected error when unpublishing home page');
    } catch (err) {
      assert.ok(err instanceof ServiceValidationError);
    }

    // 2. Create draft page (0 sections) -> publish succeeds with non-blocking warning
    const created = await createPageService({ title: 'Test 6d Publish', slug });
    pageId = created.id;
    assert.equal(created.status, 'draft');

    const emptyPub = await publishPageService(created.id);
    assert.equal(emptyPub.page.status, 'published');
    assert.ok(emptyPub.page.publishedAt instanceof Date);
    assert.ok(
      emptyPub.warnings.some((w) => w.includes('no visible sections')),
      'Expected warning for zero visible sections',
    );

    // 3. Unpublish -> back to draft, publishedAt cleared
    const unpub = await unpublishPageService(created.id);
    assert.equal(unpub.page.status, 'draft');
    assert.equal(unpub.page.publishedAt, null);

    // 4. Invalid section blocks publish with problem list
    const { section: badHero } = await addSectionService({ pageId: created.id, type: 'hero' });
    await db
      .update(sections)
      .set({ content: { invalidField: true } })
      .where(eq(sections.id, badHero.id));

    try {
      await publishPageService(created.id);
      assert.fail('Expected publishPageService to reject invalid section');
    } catch (err) {
      assert.ok(err instanceof ServiceValidationError);
      assert.ok(Array.isArray(err.fieldErrors.publish) && err.fieldErrors.publish.length > 0);
    }

    // 5. Fix section and reference a missing-alt image -> publishes with non-blocking alt warning
    const [tmpMedia] = await db
      .insert(media)
      .values({
        url: `https://example.invalid/test-6d-${crypto.randomBytes(4).toString('hex')}.png`,
        pathname: `uploads/test-6d-${crypto.randomBytes(4).toString('hex')}.png`,
        filename: 'missing-alt-test.png',
        mime: 'image/png',
        size: 123,
        alt: '',
      })
      .returning();
    tempMediaId = tmpMedia!.id;

    await db
      .update(sections)
      .set({
        content: {
          greeting: 'Hi',
          headline: 'Valid Headline',
          tagline: 'Valid tagline',
          primaryCta: { label: 'Go', href: '#contact', external: false },
          scrollDown: { label: 'Scroll', href: '#about' },
          eyebrow: '2026',
          sideIndex: [],
          media: { mediaId: tempMediaId },
        },
      })
      .where(eq(sections.id, badHero.id));

    const validPub = await publishPageService(created.id);
    assert.equal(validPub.page.status, 'published');
    assert.ok(
      validPub.warnings.some((w) => w.includes('missing alt text')),
      'Expected non-blocking missing-alt warning',
    );

    console.log('PHASE 6D SERVICE TESTS PASSED (all 5 checks)');
  } finally {
    if (pageId) {
      await deletePageService(pageId).catch(() => {});
    }
    if (tempMediaId) {
      await db.delete(media).where(eq(media.id, tempMediaId));
    }
  }
}

main().catch((err) => {
  console.error('PHASE 6D SERVICE TESTS FAILED:', err);
  process.exit(1);
});
