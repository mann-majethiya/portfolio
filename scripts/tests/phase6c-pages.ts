import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { config as loadEnv } from 'dotenv';
import { eq } from 'drizzle-orm';
import { getDb } from '../../src/db/client';
import { pages, sections } from '../../src/db/schema';
import {
  createPageService,
  deletePageService,
  listPages,
  RESERVED_SLUGS,
  ServiceValidationError,
  updatePageService,
} from '../../src/lib/admin/pages-service';
import {
  addSectionService,
  deleteSectionService,
  duplicateSectionService,
  findNavLinksTargetingAnchor,
  reorderSectionsService,
  toggleSectionVisibilityService,
  updateSectionService,
} from '../../src/lib/admin/sections-service';
import { getSectionRegistryMeta } from '../../src/sections/registry';

loadEnv({ path: '.env.local' });

async function expectValidationError(fn: () => Promise<unknown>, label: string) {
  try {
    await fn();
    assert.fail(`Expected ServiceValidationError for: ${label}`);
  } catch (err) {
    assert.ok(
      err instanceof ServiceValidationError,
      `Expected ServiceValidationError for "${label}", got: ${String(err)}`,
    );
  }
}

async function main() {
  const db = getDb();
  const suffix = crypto.randomBytes(4).toString('hex');
  const testSlug = `test-6c-${suffix}`;
  let createdPageId: string | null = null;

  try {
    // 1. Slug validation: reserved, discipline slug, invalid characters
    for (const reserved of [RESERVED_SLUGS[0], 'api', 'sitemap.xml', 'video-editing']) {
      await expectValidationError(
        () => createPageService({ title: 'Bad', slug: reserved }),
        `reserved/discipline slug "${reserved}"`,
      );
    }
    for (const bad of ['Bad Slug', 'UPPER', 'foo/bar', 'foo_bar', '-leading']) {
      await expectValidationError(
        () => createPageService({ title: 'Bad', slug: bad }),
        `invalid slug "${bad}"`,
      );
    }

    // 2. Home page protection
    const allPages = await listPages();
    const home = allPages.find((p) => p.slug === '/');
    assert.ok(home, 'Home page "/" must exist');
    await expectValidationError(() => deletePageService(home.id), 'delete home page');
    await expectValidationError(
      () => updatePageService({ id: home.id, title: home.title, slug: 'not-home', seo: {} }),
      'rename home slug',
    );

    // 3. Create custom page + duplicate slug rejected
    const created = await createPageService({ title: 'Test 6c Page', slug: testSlug });
    createdPageId = created.id;
    assert.equal(created.status, 'draft');
    await expectValidationError(
      () => createPageService({ title: 'Dup', slug: testSlug }),
      'duplicate slug',
    );

    // 4. Add every registered section type
    const meta = getSectionRegistryMeta();
    const addedIds: string[] = [];
    for (const item of meta) {
      const { section } = await addSectionService({ pageId: created.id, type: item.type });
      addedIds.push(section.id);
    }
    assert.equal(addedIds.length, 7);

    // 5. Reorder atomically in reverse order
    const reversed = [...addedIds].reverse();
    await reorderSectionsService({ pageId: created.id, orderedIds: reversed });
    const afterReorder = await db.select().from(sections).where(eq(sections.pageId, created.id));
    afterReorder.sort((a, b) => a.sortOrder - b.sortOrder);
    assert.deepEqual(
      afterReorder.map((s) => s.id),
      reversed,
    );

    // 6. Toggle visibility (hide)
    const firstSecId = reversed[0]!;
    const { section: hidden } = await toggleSectionVisibilityService({
      id: firstSecId,
      visible: false,
    });
    assert.equal(hidden.visible, false);

    // 7. Update section with valid content + anchor, test duplicate anchor rejection, test invalid content rejection
    const heroRow = afterReorder.find((s) => s.type === 'hero')!;
    const aboutRow = afterReorder.find((s) => s.type === 'about')!;
    const { section: updatedHero } = await updateSectionService({
      id: heroRow.id,
      anchor: 'test-hero',
      content: { ...heroRow.content, headline: 'Updated Hero 6c' },
    });
    assert.equal(updatedHero.anchor, 'test-hero');

    await expectValidationError(
      () =>
        updateSectionService({ id: aboutRow.id, anchor: 'test-hero', content: aboutRow.content }),
      'duplicate anchor on same page',
    );
    await expectValidationError(
      () => updateSectionService({ id: heroRow.id, anchor: 'test-hero', content: { bad: true } }),
      'invalid section content',
    );

    // 8. Duplicate section verifies anchor uniqueness suffixing
    const { section: dupHero } = await duplicateSectionService({ id: heroRow.id });
    assert.equal(dupHero.anchor, 'test-hero-copy');
    const { section: dupHero2 } = await duplicateSectionService({ id: heroRow.id });
    assert.equal(dupHero2.anchor, 'test-hero-copy-2');

    // 9. Nav-link anchor warning (seeded home nav links to #about)
    const warnings = await findNavLinksTargetingAnchor('about');
    assert.ok(warnings.length > 0, 'Expected nav link warnings for anchor "about"');

    // 10. Delete one section
    await deleteSectionService({ id: dupHero2.id });
    await deleteSectionService({ id: dupHero.id });

    // 11. Delete page (cascades remaining sections)
    await deletePageService(created.id);
    createdPageId = null;

    const leftover = await db.select().from(pages).where(eq(pages.slug, testSlug));
    assert.equal(leftover.length, 0);

    console.log('PHASE 6C SERVICE TESTS PASSED (all 11 checks)');
  } finally {
    if (createdPageId) {
      await db.delete(pages).where(eq(pages.id, createdPageId));
    }
  }
}

main().catch((err) => {
  console.error('PHASE 6C SERVICE TESTS FAILED:', err);
  process.exit(1);
});
