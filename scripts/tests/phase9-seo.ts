/**
 * Phase 9 SEO, 404, Redirect, Heading & Accessibility HTTP verification script.
 * Runs against a local production build (`pnpm start -- -p 3099`).
 *
 * Usage: npx tsx scripts/tests/phase9-seo.ts [http://127.0.0.1:3099]
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const BASE = (process.argv[2] ?? 'http://127.0.0.1:3099').replace(/\/+$/, '');
const EXPECTED_ORIGIN = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'http://localhost:3000'
).replace(/\/+$/, '');

const PUBLISHED_PATHS = ['/', '/video-editing', '/graphic-design', '/3d-art', '/motion-design'];

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

function getMetaContent(html: string, attr: 'name' | 'property', key: string): string | null {
  const re1 = new RegExp(
    `<meta[^>]*${attr}=["']${key}["'][^>]*content=["']([^"']*)["'][^>]*>`,
    'i',
  );
  const re2 = new RegExp(
    `<meta[^>]*content=["']([^"']*)["'][^>]*${attr}=["']${key}["'][^>]*>`,
    'i',
  );
  return re1.exec(html)?.[1] ?? re2.exec(html)?.[1] ?? null;
}

function getCanonical(html: string): string | null {
  const re1 = /<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']*)["'][^>]*>/i;
  const re2 = /<link[^>]*href=["']([^"']*)["'][^>]*rel=["']canonical["'][^>]*>/i;
  return re1.exec(html)?.[1] ?? re2.exec(html)?.[1] ?? null;
}

function checkHeadings(html: string, pagePath: string) {
  const cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '');
  const headings = [...cleaned.matchAll(/<h([1-6])\b[^>]*>/gi)].map((m) => Number(m[1]));
  const h1Count = headings.filter((l) => l === 1).length;
  assert(
    h1Count === 1,
    `${pagePath}: expected exactly 1 <h1>, got ${h1Count} (${headings.join(',')})`,
  );
  for (let i = 1; i < headings.length; i++) {
    const prev = headings[i - 1]!;
    const curr = headings[i]!;
    assert(
      curr <= prev + 1,
      `${pagePath}: skipped heading level h${prev} -> h${curr} (sequence: ${headings.join(',')})`,
    );
  }
}

function checkImages(html: string, pagePath: string) {
  const cleaned = html.replace(/<script[\s\S]*?<\/script>/gi, '');
  const imgs = [...cleaned.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  for (const tag of imgs) {
    assert(/\balt=/i.test(tag), `${pagePath}: <img> missing alt attribute: ${tag.slice(0, 120)}`);
  }
  return imgs.length;
}

async function main() {
  console.log(`Phase 9 SEO/a11y HTTP check against ${BASE}`);

  // 1. Strict first-hit 404 on 5 fresh random slugs + /styleguide
  const randomSlugs = Array.from(
    { length: 5 },
    () => `nonexistent-${crypto.randomBytes(6).toString('hex')}`,
  );
  for (const slug of [...randomSlugs, 'styleguide']) {
    const res = await fetch(`${BASE}/${slug}`, { redirect: 'manual' });
    assert(res.status === 404, `/${slug}: expected HTTP 404 on first hit, got ${res.status}`);
    const body = await res.text();
    const robotsHeader = res.headers.get('x-robots-tag') ?? '';
    assert(
      robotsHeader.includes('noindex') || /noindex/i.test(body),
      `/${slug}: expected noindex on 404 response`,
    );
  }
  console.log('✓ Strict first-hit 404 verified for 5 fresh random slugs + /styleguide');

  // 2. Canonical 308 redirects (uppercase & trailing slash)
  for (const [input, expected] of [
    ['/VIDEO-EDITING', '/video-editing'],
    ['/video-editing/', '/video-editing'],
  ] as const) {
    const res = await fetch(`${BASE}${input}`, { redirect: 'manual' });
    assert(res.status === 308, `${input}: expected 308 redirect, got ${res.status}`);
    const loc = res.headers.get('location') ?? '';
    assert(loc.endsWith(expected), `${input}: expected redirect to ${expected}, got ${loc}`);
  }
  // Mixed uppercase + trailing slash: Next.js strips trailing slash with 308 first,
  // then proxy lowercases with 308. Verify the 308 chain ends at /graphic-design.
  {
    let url = `${BASE}/Graphic-Design/`;
    for (let hop = 0; hop < 3; hop++) {
      const res = await fetch(url, { redirect: 'manual' });
      if (res.status === 308) {
        const loc = res.headers.get('location') ?? '';
        url = loc.startsWith('http') ? loc : `${BASE}${loc}`;
        continue;
      }
      assert(res.status === 200, `/Graphic-Design/: chain ended at HTTP ${res.status} (${url})`);
      assert(url.endsWith('/graphic-design'), `/Graphic-Design/: ended at ${url}`);
      break;
    }
    assert(url.endsWith('/graphic-design'), `/Graphic-Design/: did not resolve to /graphic-design`);
  }
  console.log('✓ Canonical 308 redirects verified (uppercase & trailing slash)');

  // 3. Icons & OG image endpoints
  for (const [assetPath, expectedType] of [
    ['/favicon.ico', 'image/'],
    ['/icon', 'image/png'],
    ['/apple-icon', 'image/png'],
    ['/opengraph-image', 'image/png'],
  ] as const) {
    const res = await fetch(`${BASE}${assetPath}`);
    assert(res.status === 200, `${assetPath}: expected 200, got ${res.status}`);
    const ct = res.headers.get('content-type') ?? '';
    assert(ct.startsWith(expectedType), `${assetPath}: expected ${expectedType}, got ${ct}`);
  }
  console.log('✓ /favicon.ico, /icon, /apple-icon, /opengraph-image return 200 with image MIME');

  // 4. Published pages: SEO tags, JSON-LD, headings, alt text, skip link, chunk isolation
  const seenPublicChunks = new Set<string>();
  for (const pagePath of PUBLISHED_PATHS) {
    const res = await fetch(`${BASE}${pagePath}`);
    assert(res.status === 200, `${pagePath}: expected 200, got ${res.status}`);
    const html = await res.text();

    assert(/<title>[^<]+<\/title>/i.test(html), `${pagePath}: missing <title>`);
    assert(
      Boolean(getMetaContent(html, 'name', 'description')),
      `${pagePath}: missing description`,
    );

    const canonical = getCanonical(html);
    assert(Boolean(canonical), `${pagePath}: missing canonical link`);
    assert(
      canonical!.startsWith(EXPECTED_ORIGIN),
      `${pagePath}: canonical ${canonical} does not start with ${EXPECTED_ORIGIN}`,
    );

    assert(Boolean(getMetaContent(html, 'property', 'og:title')), `${pagePath}: missing og:title`);
    assert(
      Boolean(getMetaContent(html, 'property', 'og:description')),
      `${pagePath}: missing og:description`,
    );
    const ogImage = getMetaContent(html, 'property', 'og:image');
    assert(Boolean(ogImage), `${pagePath}: missing og:image`);
    assert(
      getMetaContent(html, 'name', 'twitter:card') === 'summary_large_image',
      `${pagePath}: twitter:card must be summary_large_image`,
    );
    assert(html.includes('href="#main-content"'), `${pagePath}: missing skip-to-content link`);

    if (pagePath === '/') {
      assert(html.includes('"@type":"Person"'), 'Home page missing Person JSON-LD');
      assert(html.includes('"sameAs"'), 'Home page Person JSON-LD missing sameAs');
      assert(html.includes('"@type":"WebSite"'), 'Home page missing WebSite JSON-LD');
    }

    checkHeadings(html, pagePath);
    const imgCount = checkImages(html, pagePath);
    for (const m of html.matchAll(/src="(\/_next\/static\/chunks\/[^"]+\.js)"/g)) {
      seenPublicChunks.add(m[1]!);
    }
    console.log(`✓ ${pagePath}: 200, SEO/OG/Twitter OK, headings OK, ${imgCount} imgs with alt`);
  }

  // Check public JS chunks don't contain admin-only libs
  const banned = ['dnd-kit', 'react-hook-form', 'MediaPicker'];
  for (const chunkUrl of seenPublicChunks) {
    const localPath = path.join(process.cwd(), '.next', chunkUrl.replace(/^\/_next\//, ''));
    if (!fs.existsSync(localPath)) continue;
    const js = fs.readFileSync(localPath, 'utf8');
    for (const token of banned) {
      assert(!js.includes(token), `Public chunk ${chunkUrl} contains admin-only "${token}"`);
    }
  }
  console.log(`✓ Checked ${seenPublicChunks.size} public JS chunks — no admin-only code shipped`);

  // 5. Sitemap & robots
  const sitemapRes = await fetch(`${BASE}/sitemap.xml`);
  assert(sitemapRes.status === 200, `/sitemap.xml: expected 200, got ${sitemapRes.status}`);
  const sitemapXml = await sitemapRes.text();
  for (const p of PUBLISHED_PATHS) {
    const full = p === '/' ? `${EXPECTED_ORIGIN}/` : `${EXPECTED_ORIGIN}${p}`;
    assert(sitemapXml.includes(`<loc>${full}</loc>`), `sitemap missing ${full}`);
  }
  assert(sitemapXml.includes('<lastmod>'), 'sitemap missing <lastmod>');
  for (const blocked of ['/admin', '/preview', '/styleguide']) {
    assert(!sitemapXml.includes(blocked), `sitemap must not contain ${blocked}`);
  }
  console.log('✓ /sitemap.xml verified (published routes + lastmod, no blocked paths)');

  const robotsRes = await fetch(`${BASE}/robots.txt`);
  assert(robotsRes.status === 200, `/robots.txt: expected 200, got ${robotsRes.status}`);
  const robotsTxt = await robotsRes.text();
  for (const disallowed of ['/admin', '/preview', '/styleguide']) {
    assert(
      robotsTxt.includes(`Disallow: ${disallowed}`),
      `robots.txt missing Disallow: ${disallowed}`,
    );
  }
  assert(
    robotsTxt.includes(`Sitemap: ${EXPECTED_ORIGIN}/sitemap.xml`),
    `robots.txt missing Sitemap pointing to ${EXPECTED_ORIGIN}/sitemap.xml`,
  );
  console.log('✓ /robots.txt verified');

  console.log('\nALL PHASE 9 CHECKS PASSED');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
