# 03 — Data Model & API

All tables use `id uuid pk default gen_random_uuid()`, `created_at`, `updated_at` unless noted.

## 1. Tables

### site_settings (singleton, one row)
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
| resume_media_id | uuid → media | optional |
| nav | jsonb | `[{ label, href, external?, cta? }]` |
| footer | jsonb | text, links, copyright |
| theme_overrides | jsonb | accent color etc., maps onto CSS variables |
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
`slug` (unique; becomes the URL, e.g. `video-editing`), `number` (01–04), `title`, `tagline`, `card_media_id`, `intro` (the "Curating…" line), `empty_message` (shown when it has no projects), `seo`, `sort_order`, `visible`.

### projects
| Column | Type | Notes |
|---|---|---|
| title | text | e.g. "Hamleys × Spider-Man" |
| description | text/rich | short copy shown under the title |
| brand_or_client | text | e.g. Max Protein, The Souled Store |
| role_note | text | e.g. "Edited and shot on the ground" |
| status_note | text | e.g. "Completed December 2025", "Proposed concept" |
| specs | jsonb | `[{ label, value }]` (fabrication specs etc.) |
| media_tabs | jsonb | `[{ label, kind: 'image'\|'youtube'\|'video', mediaId?, youtubeUrl?, posterMediaId? }]` — covers "Final Render / Base Model / Real Stall" toggles and the per-video tabs (Day 1 / Day 2 / Aftermovie) |
| home_group | text null | `3d-experiential` or `motion-video`; null = not on home |
| home_order | int null | order inside the home group |
| featured | boolean | |
| status | enum draft/published | |
| published_at | timestamptz | |
| seo | jsonb | |

### project_disciplines (join)
`project_id, discipline_id, sort_order` — a project can appear on several discipline pages, each with its own order (the Video Editing page lists 9 projects numbered 1–9 in this order).

### admin_users
`email (unique), password_hash (argon2id), failed_attempts, locked_until, last_login_at`. Only one row is expected. Created by `pnpm admin:create`; reset by `pnpm admin:reset-password`; password changeable in Settings.

### skills
`group, name, icon_media_id, level (optional), sort_order, visible`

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

### messages (optional, only if the contact form is enabled)
`name, email, subject, body, status (new/read/archived), ip_hash, user_agent`

### revisions (nice-to-have)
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
`src/db/seed/` contains `content.json` extracted from the Framer site (copy, links, image references) plus `seed.ts`. Images are downloaded from Framer once, uploaded to Blob, and linked in `media`. Seed must be idempotent (upsert by slug/type+order).

## 5. Indexes & constraints
- unique: `pages.slug`, `disciplines.slug` (and a page slug can never equal a discipline slug), `admin_users.email`
- index: `sections(page_id, sort_order)`, `projects(status, sort_order)`, `messages(status, created_at)`
- Deleting media referenced by any row is blocked at the action layer with a "used in" list.
