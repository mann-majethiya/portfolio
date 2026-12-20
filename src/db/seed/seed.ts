import { config as loadEnv } from 'dotenv';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { put } from '@vercel/blob';
import { neon } from '@neondatabase/serverless';
import { and, eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/neon-http';
import sharp from 'sharp';
import * as schema from '../schema';
import { isSectionType, sectionRegistry } from '../../sections/registry';
import { mediaTabSchema, skillForGroupSchema } from '../../lib/validators';
import type { SeedAsset, SeedContent } from './types';

loadEnv({ path: '.env.local' });

const FORCE = process.argv.includes('--force');

/** Strip Framer resize query params (e.g. `?scale-down-to=1024`) to download original resolution. */
function toOriginalDownloadUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname.includes('framerusercontent.com')) {
      parsed.searchParams.delete('scale-down-to');
      parsed.searchParams.delete('width');
      parsed.searchParams.delete('height');
      return parsed.toString();
    }
    return rawUrl;
  } catch {
    return rawUrl;
  }
}

function getExtFromMimeOrFilename(mime: string, filename: string): string {
  const fromFile = path.extname(filename).replace('.', '').toLowerCase();
  if (fromFile) return fromFile;
  if (mime.includes('png')) return 'png';
  if (mime.includes('webp')) return 'webp';
  if (mime.includes('avif')) return 'avif';
  if (mime.includes('svg')) return 'svg';
  if (mime.includes('pdf')) return 'pdf';
  if (mime.includes('jpeg') || mime.includes('jpg')) return 'jpg';
  if (mime.includes('gif')) return 'gif';
  return 'bin';
}

function replaceAssetTokens(value: unknown, assetIds: Map<string, string>): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => replaceAssetTokens(item, assetIds));
  }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(record)) {
      if (k === 'assetKey' && typeof v === 'string') {
        const id = assetIds.get(v);
        if (id) {
          out.mediaId = id;
        }
        continue;
      }
      if (k === 'ogAssetKey' && typeof v === 'string') {
        const id = assetIds.get(v);
        if (id) {
          out.ogMediaId = id;
        }
        continue;
      }
      const next = replaceAssetTokens(v, assetIds);
      // If a nested mediaRef object lost its assetKey because upload failed, omit it.
      if (
        next &&
        typeof next === 'object' &&
        !Array.isArray(next) &&
        v &&
        typeof v === 'object' &&
        'assetKey' in (v as Record<string, unknown>) &&
        !('mediaId' in (next as Record<string, unknown>)) &&
        !('label' in (next as Record<string, unknown>))
      ) {
        continue;
      }
      out[k] = next;
    }
    return out;
  }
  return value;
}

async function main() {
  if (FORCE) {
    console.warn(
      '⚠️  WARNING: Running seed with --force! Existing rows matched by seed keys WILL BE OVERWRITTEN. Never run --force in production after owner edits.',
    );
  }

  const dbUrl = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!dbUrl) {
    throw new Error('Missing DATABASE_URL_UNPOOLED (or DATABASE_URL) in .env.local.');
  }
  const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
  if (!blobToken) {
    throw new Error('Missing BLOB_READ_WRITE_TOKEN in .env.local.');
  }

  const contentPath = path.join(process.cwd(), 'src', 'db', 'seed', 'content.json');
  const raw = await readFile(contentPath, 'utf8');
  const content = JSON.parse(raw) as SeedContent;

  const db = drizzle({ client: neon(dbUrl), schema });

  // ---------------------------------------------------------------------------
  // 1. Assets -> Vercel Blob -> media table
  // ---------------------------------------------------------------------------
  const assetIds = new Map<string, string>();
  const failedAssets: Array<{ key: string; url: string; reason: string }> = [];

  for (const asset of content.assets as SeedAsset[]) {
    const ext = getExtFromMimeOrFilename('', asset.filename);
    const pathname = `seed/${asset.key}.${ext}`;

    const [existing] = await db
      .select()
      .from(schema.media)
      .where(eq(schema.media.pathname, pathname))
      .limit(1);

    if (existing && !FORCE) {
      assetIds.set(asset.key, existing.id);
      continue;
    }

    const downloadUrl = toOriginalDownloadUrl(asset.sourceUrl);
    try {
      let buffer: Buffer;
      let contentType: string;

      if (asset.localPath) {
        const absPath = path.join(process.cwd(), asset.localPath);
        buffer = await readFile(absPath);
        contentType = asset.filename.endsWith('.svg')
          ? 'image/svg+xml'
          : asset.kind === 'pdf'
            ? 'application/pdf'
            : 'application/octet-stream';
      } else {
        const response = await fetch(downloadUrl, {
          headers: { 'User-Agent': 'mann-portfolio-seed/1.0' },
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status} ${response.statusText}`);
        }
        const rawContentType = response.headers.get('content-type') ?? 'application/octet-stream';
        contentType = asset.kind === 'pdf' ? 'application/pdf' : rawContentType;
        buffer = Buffer.from(await response.arrayBuffer());
      }

      const finalExt = getExtFromMimeOrFilename(contentType, asset.filename);
      const finalPathname = `seed/${asset.key}.${finalExt}`;

      let width: number | null = asset.width ?? null;
      let height: number | null = asset.height ?? null;
      let blurDataUrl: string | null = null;

      if (asset.kind !== 'pdf' && !contentType.includes('svg')) {
        try {
          const image = sharp(buffer);
          const meta = await image.metadata();
          width = meta.width ?? null;
          height = meta.height ?? null;

          const blurBuf = await sharp(buffer)
            .resize(16, 16, { fit: 'inside' })
            .webp({ quality: 45 })
            .toBuffer();
          blurDataUrl = `data:image/webp;base64,${blurBuf.toString('base64')}`;
        } catch (err) {
          console.warn(
            `[media] Could not extract dimensions/blur for "${asset.key}": ${err instanceof Error ? err.message : String(err)}`,
          );
        }
      }

      const blob = await put(finalPathname, buffer, {
        access: 'public',
        addRandomSuffix: false,
        allowOverwrite: FORCE,
        contentType,
        token: blobToken,
      });

      const [existingByFinal] = await db
        .select()
        .from(schema.media)
        .where(eq(schema.media.pathname, blob.pathname))
        .limit(1);

      if (existingByFinal) {
        if (FORCE) {
          const [updated] = await db
            .update(schema.media)
            .set({
              url: blob.url,
              filename: asset.filename,
              mime: contentType,
              size: buffer.byteLength,
              width,
              height,
              alt: asset.alt,
              blurDataUrl,
            })
            .where(eq(schema.media.id, existingByFinal.id))
            .returning();
          if (updated) assetIds.set(asset.key, updated.id);
        } else {
          assetIds.set(asset.key, existingByFinal.id);
        }
      } else {
        const [inserted] = await db
          .insert(schema.media)
          .values({
            url: blob.url,
            pathname: blob.pathname,
            filename: asset.filename,
            mime: contentType,
            size: buffer.byteLength,
            width,
            height,
            alt: asset.alt,
            blurDataUrl,
          })
          .returning();
        if (inserted) assetIds.set(asset.key, inserted.id);
      }

      console.log(`[media] Uploaded ${finalPathname} (${buffer.byteLength} bytes)`);
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      failedAssets.push({ key: asset.key, url: downloadUrl, reason });
      console.warn(`[media] FAILED "${asset.key}" (${downloadUrl}): ${reason}`);
    }
  }

  // ---------------------------------------------------------------------------
  // 2. Site settings (singleton key = 'default')
  // ---------------------------------------------------------------------------
  const s = content.siteSettings;
  const settingsValues = {
    key: 'default',
    siteName: s.siteName,
    tagline: s.tagline,
    logoMediaId: s.logoAssetKey ? (assetIds.get(s.logoAssetKey) ?? null) : null,
    faviconMediaId: s.faviconAssetKey ? (assetIds.get(s.faviconAssetKey) ?? null) : null,
    ogImageMediaId: s.ogImageAssetKey ? (assetIds.get(s.ogImageAssetKey) ?? null) : null,
    seoDefaults: s.seoDefaults,
    socials: s.socials,
    contactEmail: s.contactEmail,
    resumeMediaId: s.resumeAssetKey ? (assetIds.get(s.resumeAssetKey) ?? null) : null,
    resumeUrlFallback: s.resumeUrlFallback ?? null,
    navHome: s.navHome,
    navSubpages: s.navSubpages,
    footer: s.footer,
  };

  const [existingSettings] = await db
    .select()
    .from(schema.siteSettings)
    .where(eq(schema.siteSettings.key, 'default'))
    .limit(1);

  if (!existingSettings) {
    await db.insert(schema.siteSettings).values(settingsValues);
    console.log('[site_settings] Inserted default settings.');
  } else if (FORCE) {
    await db
      .update(schema.siteSettings)
      .set(settingsValues)
      .where(eq(schema.siteSettings.id, existingSettings.id));
    console.log('[site_settings] Overwrote default settings (--force).');
  }

  // ---------------------------------------------------------------------------
  // 3. Pages & sections
  // ---------------------------------------------------------------------------
  for (const pageSeed of content.pages) {
    let [page] = await db
      .select()
      .from(schema.pages)
      .where(eq(schema.pages.slug, pageSeed.slug))
      .limit(1);

    const seo = {
      title: pageSeed.seo.title,
      description: pageSeed.seo.description,
      ogMediaId: pageSeed.seo.ogAssetKey ? assetIds.get(pageSeed.seo.ogAssetKey) : undefined,
      noindex: pageSeed.seo.noindex,
    };

    if (!page) {
      [page] = await db
        .insert(schema.pages)
        .values({
          slug: pageSeed.slug,
          title: pageSeed.title,
          status: pageSeed.status,
          seo,
          sortOrder: pageSeed.sortOrder,
        })
        .returning();
      console.log(`[pages] Inserted "${pageSeed.slug}".`);
    } else if (FORCE) {
      [page] = await db
        .update(schema.pages)
        .set({
          title: pageSeed.title,
          status: pageSeed.status,
          seo,
          sortOrder: pageSeed.sortOrder,
        })
        .where(eq(schema.pages.id, page.id))
        .returning();
      console.log(`[pages] Overwrote "${pageSeed.slug}" (--force).`);
    }

    if (!page) continue;

    for (const sec of pageSeed.sections) {
      if (!isSectionType(sec.type)) {
        throw new Error(`Unknown section type in content.json: ${sec.type}`);
      }
      const resolvedContent = replaceAssetTokens(sec.content, assetIds) as Record<string, unknown>;
      const validated = sectionRegistry[sec.type].schema.parse(resolvedContent) as Record<
        string,
        unknown
      >;

      const [existingSec] = await db
        .select()
        .from(schema.sections)
        .where(
          and(
            eq(schema.sections.pageId, page.id),
            eq(schema.sections.type, sec.type),
            eq(schema.sections.sortOrder, sec.sortOrder),
          ),
        )
        .limit(1);

      if (!existingSec) {
        await db.insert(schema.sections).values({
          pageId: page.id,
          type: sec.type,
          sortOrder: sec.sortOrder,
          visible: sec.visible,
          anchor: sec.anchor,
          content: validated,
        });
        console.log(`[sections] Inserted ${pageSeed.slug} -> ${sec.type} (#${sec.sortOrder}).`);
      } else if (FORCE) {
        await db
          .update(schema.sections)
          .set({
            visible: sec.visible,
            anchor: sec.anchor,
            content: validated,
          })
          .where(eq(schema.sections.id, existingSec.id));
        console.log(
          `[sections] Overwrote ${pageSeed.slug} -> ${sec.type} (#${sec.sortOrder}) (--force).`,
        );
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 4. Disciplines
  // ---------------------------------------------------------------------------
  const disciplineIds = new Map<string, string>();
  for (const d of content.disciplines) {
    const [existing] = await db
      .select()
      .from(schema.disciplines)
      .where(eq(schema.disciplines.slug, d.slug))
      .limit(1);

    const values = {
      slug: d.slug,
      number: d.number,
      title: d.title,
      tagline: d.tagline,
      cardDescription: d.cardDescription ?? null,
      cardMediaId: d.cardAssetKey ? (assetIds.get(d.cardAssetKey) ?? null) : null,
      intro: d.intro ?? null,
      emptyState: d.emptyState,
      seo: d.seo,
      sortOrder: d.sortOrder,
      visible: d.visible,
    };

    if (!existing) {
      const [inserted] = await db.insert(schema.disciplines).values(values).returning();
      if (inserted) disciplineIds.set(d.slug, inserted.id);
      console.log(`[disciplines] Inserted "${d.slug}".`);
    } else if (FORCE) {
      const [updated] = await db
        .update(schema.disciplines)
        .set(values)
        .where(eq(schema.disciplines.id, existing.id))
        .returning();
      if (updated) disciplineIds.set(d.slug, updated.id);
      console.log(`[disciplines] Overwrote "${d.slug}" (--force).`);
    } else {
      disciplineIds.set(d.slug, existing.id);
    }
  }

  // ---------------------------------------------------------------------------
  // 5. Projects + project_disciplines join
  // ---------------------------------------------------------------------------
  for (const p of content.projects) {
    const mediaTabs = p.mediaTabs.map((tab) =>
      mediaTabSchema.parse({
        label: tab.label,
        kind: tab.kind,
        mediaId: tab.assetKey ? assetIds.get(tab.assetKey) : undefined,
        youtubeUrl: tab.youtubeUrl,
        posterMediaId: tab.posterAssetKey ? assetIds.get(tab.posterAssetKey) : undefined,
        aspect: tab.aspect,
      }),
    );

    const values = {
      slug: p.slug,
      title: p.title,
      subtitle: p.subtitle ?? null,
      description: p.description,
      brandOrClient: p.brandOrClient ?? null,
      roleNote: p.roleNote ?? null,
      statusNote: p.statusNote ?? null,
      specs: p.specs,
      mediaTabs,
      homeGroup: p.homeGroup ?? null,
      homeOrder: p.homeOrder ?? null,
      featured: p.featured,
      status: 'published' as const,
      publishedAt: new Date(content.extractedAt),
    };

    let [project] = await db
      .select()
      .from(schema.projects)
      .where(eq(schema.projects.slug, p.slug))
      .limit(1);

    if (!project) {
      [project] = await db.insert(schema.projects).values(values).returning();
      console.log(`[projects] Inserted "${p.slug}".`);
    } else if (FORCE) {
      [project] = await db
        .update(schema.projects)
        .set(values)
        .where(eq(schema.projects.id, project.id))
        .returning();
      console.log(`[projects] Overwrote "${p.slug}" (--force).`);
    }

    if (!project) continue;

    for (const rel of p.disciplineSlugs) {
      const disciplineId = disciplineIds.get(rel.slug);
      if (!disciplineId) continue;

      const [existingRel] = await db
        .select()
        .from(schema.projectDisciplines)
        .where(
          and(
            eq(schema.projectDisciplines.projectId, project.id),
            eq(schema.projectDisciplines.disciplineId, disciplineId),
          ),
        )
        .limit(1);

      if (!existingRel) {
        await db.insert(schema.projectDisciplines).values({
          projectId: project.id,
          disciplineId,
          sortOrder: rel.sortOrder,
        });
      } else if (FORCE) {
        await db
          .update(schema.projectDisciplines)
          .set({ sortOrder: rel.sortOrder })
          .where(
            and(
              eq(schema.projectDisciplines.projectId, project.id),
              eq(schema.projectDisciplines.disciplineId, disciplineId),
            ),
          );
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 6. Skill groups & skills
  // ---------------------------------------------------------------------------
  for (const groupSeed of content.skillGroups) {
    let [group] = await db
      .select()
      .from(schema.skillGroups)
      .where(eq(schema.skillGroups.number, groupSeed.number))
      .limit(1);

    const groupValues = {
      number: groupSeed.number,
      title: groupSeed.title,
      subtitle: groupSeed.subtitle ?? null,
      display: groupSeed.display,
      sortOrder: groupSeed.sortOrder,
      visible: groupSeed.visible,
    };

    if (!group) {
      [group] = await db.insert(schema.skillGroups).values(groupValues).returning();
      console.log(`[skill_groups] Inserted "${groupSeed.number}".`);
    } else if (FORCE) {
      [group] = await db
        .update(schema.skillGroups)
        .set(groupValues)
        .where(eq(schema.skillGroups.id, group.id))
        .returning();
      console.log(`[skill_groups] Overwrote "${groupSeed.number}" (--force).`);
    }

    if (!group) continue;

    for (const sk of groupSeed.skills) {
      skillForGroupSchema.parse({
        display: groupSeed.display,
        name: sk.name,
        level: sk.level,
      });

      const skillValues = {
        groupId: group.id,
        name: sk.name,
        iconMediaId: sk.iconAssetKey ? (assetIds.get(sk.iconAssetKey) ?? null) : null,
        level: sk.level,
        sortOrder: sk.sortOrder,
        visible: sk.visible,
      };

      const [existingSkill] = await db
        .select()
        .from(schema.skills)
        .where(and(eq(schema.skills.groupId, group.id), eq(schema.skills.name, sk.name)))
        .limit(1);

      if (!existingSkill) {
        await db.insert(schema.skills).values(skillValues);
      } else if (FORCE) {
        await db
          .update(schema.skills)
          .set(skillValues)
          .where(eq(schema.skills.id, existingSkill.id));
      }
    }
  }

  console.log('\nSeed complete.');
  if (failedAssets.length > 0) {
    console.warn(`\n⚠️  ${failedAssets.length} asset(s) failed to download/upload:`);
    for (const f of failedAssets) {
      console.warn(`  - ${f.key}: ${f.reason} (${f.url})`);
    }
  }
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
