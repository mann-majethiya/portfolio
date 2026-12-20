# 03 — Data Model & API

All tables use `id uuid pk default gen_random_uuid()`, `created_at`, `updated_at` unless noted.

## 1. Tables

### site_settings (singleton, one row, `key = 'default'`)
| Column | Type | Notes |
|---|---|---|
| site_name | text | |
| tagline | text | |
| logo_media_id | uuid → media | |
| favicon_media_id | uuid → media | |
| og_image_media_id | uuid → media | default social image |
| seo_defaults | jsonb | `{ titleTemplate, description }` |
| socials | jsonb | `[{ label, url, icon }]` |
| contact_email | text | public contact email |
| resume_media_id | uuid → media | optional (Blob PDF) |
| resume_url_fallback | text null | original Drive URL if PDF upload is unavailable |
| nav_home | jsonb | `[{ label, href, external?, cta? }]` (About, Skills, Contact anchors) |
| nav_subpages | jsonb | `[{ label, href, external?, cta? }]` (About, Work, Contact → `./#about`, `./#disciplines`, `./#contact`) |
| footer | jsonb | `{ copyright, backToTopLabel, backToTopHref, disciplineLabel, disciplineCta }` |
| theme_overrides | jsonb | *Post-v1 / unused in v1* (column retained, no Settings UI) |
| analytics | jsonb | provider ids |

### pages
| Column | Type | Notes |
|---|---|---|
| slug | text unique | `"/"` for home, otherwise `about`, `work`, … |
| title | text | admin label |
| status | enum draft/published | |
| seo | jsonb | `{ title, description, ogMediaId, noindex }` |
| sort_order | int | for nav ordering if auto-built |

### sections
| Column | Type | Notes |
|---|---|---|
| page_id | uuid → pages (cascade) | |
| type | text | key in section registry |
| sort_order | int | |
| visible | boolean | hide without deleting |
| anchor | text | optional `#id` for nav scroll links |
| content | jsonb | validated by that type's zod schema |

### disciplines
`slug` (unique; becomes the URL, e.g. `video-editing`), `number` (01–04), `title`, `tagline`, `card_description` (text null — home-page row description when it differs from the discipline page tagline), `card_media_id`, `intro` (optional), `empty_state` (jsonb null — `{ text, href }`; null for Video Editing), `seo`, `sort_order`, `visible`.

### projects
| Column | Type | Notes |
|---|---|---|
| slug | text unique | internal stable key for idempotent seeding & admin references (no public `/projects/[slug]` route in v1) |
| title | text | e.g. "Hamleys × Spider-Man" |
| subtitle | text null | e.g. "RETAIL EXPERIENCE ZONE" |
| description | text | short copy shown under the title |
| brand_or_client | text null | e.g. Max Protein, The Souled Store |
| role_note | text null | e.g. "Edited and shot on the ground" |
| status_note | text null | e.g. "Completed December 2025", "Proposed concept" |
| specs | jsonb | `[{ label, value }]` (fabrication specs etc.) |
| media_tabs | jsonb | `[{ label, kind: 'image'\|'youtube'\|'video', mediaId?, youtubeUrl?, posterMediaId?, aspect: '16:9'\|'9:16' }]` |
| home_group | text null | `3d-experiential` or `motion-video`; null = not on home |
| home_order | int null | order inside the home group |
| featured | boolean | |
| status | enum draft/published | |
| published_at | timestamptz null | |

*(No `seo` column on `projects` — v1 has no per-project pages.)*

### project_disciplines (join)
`project_id, discipline_id, sort_order` — composite PK; a project can appear on several discipline pages, each with its own order.

### admin_users
`email (unique), password_hash (argon2id), failed_attempts, locked_until, last_login_at`. Only one row is expected. Created by `pnpm admin:create`; reset by `pnpm admin:reset-password`; password changeable in Settings.

### skill_groups
`number` (unique, e.g. `'01'`–`'04'`), `title`, `subtitle` (null), `display` (enum `'bars' | 'chips'`), `sort_order`, `visible`.

### skills
`group_id` (FK → `skill_groups`, cascade), `name`, `icon_media_id` (null), `level` (int null — SQL `CHECK (level IS NULL OR (level >= 0 AND level <= 100))`; Zod/app code enforces bars have a level and chips stay null), `sort_order`, `visible`.

### media
| Column | Type | Notes |
|---|---|---|
| url | text | Blob public URL |
| pathname | text | Blob path |
| filename | text | |
| mime | text | |
| size | int | bytes |
| width, height | int | images only |
| alt | text | |
| blur_data_url | text | for `next/image` placeholder |

### messages *(deferred — Phase 4/8, not created in Phase 2)*
`name, email, subject, body, status (new/read/archived), ip_hash, user_agent`

### revisions *(deferred — Phase 8, not created in Phase 2)*
`entity_type, entity_id, snapshot jsonb, created_by` — written on each save for undo / history.

## 2. Section content contracts
Each section type exports a Zod schema. Examples (adapt to what the Framer design actually contains):

```ts
// hero
z.object({
  eyebrow: z.string().optional(),
  headline: z.string(),
  subheadline: z.string().optional(),
  primaryCta: linkSchema.optional(),
  secondaryCta: linkSchema.optional(),
  media: mediaRef.optional(),
  badges: z.array(z.object({ label: z.string() })).default([]),
})

// projects-grid
z.object({
  heading: z.string(),
  intro: z.string().optional(),
  source: z.enum(['featured', 'all', 'manual']),
  manualProjectIds: z.array(z.string().uuid()).default([]),
  limit: z.number().int().optional(),
  showFilters: z.boolean().default(false),
  cta: linkSchema.optional(),
})
```
Shared building blocks: `linkSchema { label, href, external }`, `mediaRef { mediaId, alt? }`, `richText` (Tiptap JSON).

Initial section types (from the current Framer site): `hero, about, disciplines, selected-projects, skills, contact, footer`. Add more only when a new design requires it.

**Single source of truth (`site_settings` vs `sections.content`):**
- `site_settings` owns all site-wide data: `site_name`, `tagline`, `favicon_media_id`, `og_image_media_id`, `seo_defaults`, `contact_email`, `socials`, `resume_media_id`, `resume_url_fallback`, `nav_home`, `nav_subpages`, and `footer` (`copyright`, `backToTopLabel`, `backToTopHref`, `disciplineLabel`, `disciplineCta`).
- `contact` section owns presentation copy only: `sectionNumber`, `label`, `scriptTagline`, `heading`, `stickyNote`, and `cv: { label, meta }`. It reads email, socials, and CV file from `site_settings`.
- `footer` section has `{}` content and acts purely as a placement/visibility marker reading all copy and links from `site_settings.footer`.

## 3. Server Actions / API surface
All admin actions: `requireAdmin()` → zod-parse → write → revalidate.

| Area | Actions |
|---|---|
| Settings | `getSettings`, `updateSettings` |
| Pages | `createPage`, `updatePage`, `deletePage`, `publishPage`, `unpublishPage` |
| Sections | `addSection(pageId,type)`, `updateSection`, `reorderSections(pageId, ids[])`, `toggleSection`, `duplicateSection`, `deleteSection` |
| Collections | `create/update/delete/reorder` for disciplines, projects, skills |
| Media | `POST /api/upload` (Blob token, auth), `updateMedia` (alt, name), `deleteMedia` (blocked if in use) |
| Messages | `markRead`, `archive`, `deleteMessage`, `exportCsv` |

Public routes: none required. Optional, only if the contact form is enabled: `POST /api/contact` (zod, honeypot, rate limit 5/hour/IP hash, store + Resend email).

## 4. Seed
`src/db/seed/` contains `content.json` extracted verbatim from the Framer site (copy, links, original image URLs) plus `seed.ts` and `verify.ts`.
- Images are downloaded with Framer resize params stripped (`?scale-down-to=`), uploaded to Vercel Blob with deterministic pathnames (`addRandomSuffix: false`, e.g. `seed/<name>.<ext>`), and stored in `media` with dimensions and `blur_data_url`.
- **Safe by default:** `pnpm db:seed` only **inserts missing rows** (matched by `slug`, `type + sort_order`, `pathname`, or `key`) and never overwrites existing data. Overwriting requires explicit `pnpm db:seed --force` (prints a loud warning).
- **Production rule:** Run the seed **once** on a fresh production DB; **never** run `--force` after the owner has edited content.

## 5. Indexes & constraints
- unique: `pages.slug`, `disciplines.slug` (and a page slug can never equal a discipline slug), `admin_users.email`
- index: `sections(page_id, sort_order)`, `projects(status, sort_order)`, `messages(status, created_at)`
- Deleting media referenced by any row is blocked at the action layer with a "used in" list.
