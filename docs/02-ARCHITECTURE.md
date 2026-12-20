# 02 — Architecture

## 1. Overview
Single Next.js app on Vercel. Public site and admin panel live in the same codebase; the "backend" is Route Handlers + Server Actions talking to Neon Postgres. Media goes to Vercel Blob.

```
Visitor ──► Vercel Edge/CDN ──► Next.js (RSC, cached pages) ──► Neon Postgres
Owner   ──► /admin (Auth.js) ──► Server Actions ──► Neon + Vercel Blob
                                      └─► revalidateTag() → public pages refresh
Contact form ──► /api/contact ──► Neon + Resend
```

## 2. Why this stack
- **Next.js on Vercel:** same platform as requested, ISR + on-demand revalidation gives static speed with instant admin edits.
- **Postgres + Drizzle:** structured content, typed queries, simple migrations.
- **JSON-typed section content validated by Zod:** flexible enough to match Framer's varied sections without a table per section.
- **Server Actions:** fewer moving parts than a separate API for an owner-only admin.

## 3. Rendering & caching
- **Caching API (Next.js 16.5.3):** Uses **`'use cache'` + `cacheTag()`** enabled via stable top-level `cacheComponents: true` and `partialPrefetching: true` in `next.config.ts`. All tag constants and invalidation helpers live in `src/lib/cache.ts` so the implementation can be swapped cleanly if needed.
- **Tags:** `site`, `media`, `page:<slug>`, `discipline:<slug>`, `projects`, `skills`. Any query resolving `media` rows includes the `media` tag.
- **Invalidation:** Admin Server Actions call `invalidateTagsNow(...)` (`updateTag`, immediate read-your-own-writes). Route Handlers call `invalidateTags(...)` (`revalidateTag(tag, 'max')`). Single-argument `revalidateTag(tag)` is deprecated in Next.js 16.
- **No dynamic clock/randomness** inside Server Components or cached queries (e.g. footer copyright year comes from the DB).
- **Custom pages (`src/app/(site)/[slug]/page.tsx`):** Any published non-home page renders through the section registry using the **sub-page navigation** (`site_settings.nav_subpages`, stacked 2-row on mobile) and, unless the page already includes a `footer` section, the **sub-page footer** (`site_settings.footer.disciplineLabel` + `disciplineCta`). A published page with zero visible sections renders its title cleanly with no errors.
- **Draft preview:** `/admin/preview/[pageId]` renders unpublished content with a banner; never indexed (`noindex`).
- **Admin routes** are dynamic, never cached (`Cache-Control: no-store, max-age=0`, `X-Robots-Tag: noindex, nofollow`), and use `export const instant = false` so session checks block before streaming.
- **Auth & protection (Phase 5):** Three layers — (1) `src/proxy.ts` (Next.js 16 replacement for `middleware.ts`) redirects unauthenticated `/admin/**` requests to `/admin/login` and attaches security/no-store headers; (2) `src/lib/auth-guard.ts` exports `requireAdminSession()` (for `(panel)` layouts/pages), `requireAdmin()` (throws 401 `AdminAuthError` for Server Actions/Route Handlers), and `adminAction()` (auth → Zod → execute → `invalidateTagsNow` → typed result); (3) Auth.js v5 Credentials provider (`src/lib/auth.ts` + proxy-safe `src/lib/auth.config.ts`) using `@node-rs/argon2` (`argon2id`, 8h JWT session, timing equalization, 5-attempt / 15-min lockout).
- **Security headers (`next.config.ts`):** `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin` globally; `X-Frame-Options: DENY`, `Content-Security-Policy: frame-ancestors 'none'`, `X-Robots-Tag: noindex, nofollow`, and `Cache-Control: no-store, max-age=0` on `/admin/:path*`.

## 3b. Database client (`src/db/client.ts`)
- Runtime queries use a lazy **`getDb()`** getter (never a `Proxy`, never validates env at import time) backed by `@neondatabase/serverless` + `drizzle-orm/neon-http` reading `DATABASE_URL` (pooled).
- Migrations (`drizzle.config.ts`) and seed scripts use `DATABASE_URL_UNPOOLED` (direct).
- **Important:** `neon-http` does **NOT** support `db.transaction()`. Use it for reads and single-statement writes. For atomic multi-statement writes, use `db.batch([...])` or add a WebSocket (`neon-serverless`) client.

## 4. Folder structure
```
.
├─ AGENTS.md
├─ design/                       # Framer hand-off (see 04-DESIGN-SPEC.md)
├─ docs/
├─ drizzle/                      # generated migrations
├─ public/
├─ src/
│  ├─ app/
│  │  ├─ (site)/                 # public routes
│  │  │  ├─ layout.tsx           # nav, footer, smooth scroll, cursor
│  │  │  ├─ page.tsx             # home (slug "/")
│  │  │  ├─ [slug]/page.tsx      # resolves a discipline first (/video-editing …), then custom pages
│  │  │  ├─ not-found.tsx
│  │  │  ├─ sitemap.ts
│  │  │  └─ robots.ts
│  │  ├─ admin/
│  │  │  ├─ (auth)/login/page.tsx
│  │  │  ├─ (panel)/layout.tsx   # sidebar + guards
│  │  │  ├─ (panel)/page.tsx     # dashboard
│  │  │  ├─ (panel)/pages/…
│  │  │  ├─ (panel)/disciplines/…
│  │  │  ├─ (panel)/projects/…
│  │  │  ├─ (panel)/collections/[name]/…
│  │  │  ├─ (panel)/media/…
│  │  │  ├─ (panel)/messages/…
│  │  │  └─ (panel)/settings/…
│  │  └─ api/
│  │     ├─ auth/[...nextauth]/route.ts
│  │     ├─ contact/route.ts
│  │     └─ upload/route.ts      # Blob client-upload token endpoint (auth required)
│  ├─ sections/
│  │  ├─ registry.ts             # type → { schema, Renderer, AdminForm, defaults, label, icon }
│  │  ├─ hero/ about/ disciplines/ selected-projects/
│  │  ├─ skills/ contact/ footer/ …
│  │  └─ (each: schema.ts, Renderer.tsx, AdminForm.tsx, defaults.ts)
│  ├─ components/
│  │  ├─ ui/                     # buttons, inputs, etc. (site + admin variants)
│  │  ├─ site/                   # nav, footer, cursor, reveal wrappers
│  │  └─ admin/                  # tables, dnd lists, media picker, rich text editor
│  ├─ db/
│  │  ├─ schema.ts
│  │  ├─ client.ts
│  │  ├─ queries/                # typed read functions (cached)
│  │  └─ seed/                   # seed.ts + content JSON from Framer
│  ├─ lib/
│  │  ├─ auth.ts  validators.ts  revalidate.ts  rate-limit.ts  media.ts  seo.ts
│  ├─ actions/                   # server actions, one file per entity
│  └─ styles/
│     ├─ tokens.css              # design tokens (from Framer)
│     └─ globals.css
├─ .env.example
├─ drizzle.config.ts
└─ package.json
```

## 5. Section registry (core extensibility mechanism)
```ts
// src/sections/registry.ts
export const sectionRegistry = {
  hero:        { label: 'Hero',        schema: heroSchema,        Renderer: HeroRenderer,        AdminForm: HeroForm,        defaults: heroDefaults },
  about:       { … },
  // …
} as const;
export type SectionType = keyof typeof sectionRegistry;
```
- Public page renderer loops `page.sections`, looks up `type` in the registry, parses `content` with the schema (fail-soft: skip + log if invalid), renders.
- Admin page editor lists sections, opens `AdminForm` for the chosen one, and "Add section" offers every registry entry.
- Adding a new section type = new folder + one registry line.

## 6. Animation approach
- `motion` library for reveals, parallax, hover, layout transitions.
- Shared wrappers in `components/site/`: `<Reveal>`, `<Stagger>`, `<Marquee>`, `<MagneticButton>`, `<SmoothScroll>` (Lenis, only if Framer site uses smooth scrolling).
- Timing/easing values live in tokens (`--ease-*`, `--dur-*`) and a TS mirror `src/lib/motion.ts`.
- All motion disabled/reduced under `prefers-reduced-motion`.

## 7. Environment variables
```
DATABASE_URL=
AUTH_SECRET=
# admin account is created with `pnpm admin:create` (reads ADMIN_EMAIL, prompts for password)
ADMIN_EMAIL=
BLOB_READ_WRITE_TOKEN=
RESEND_API_KEY=
CONTACT_TO_EMAIL=
NEXT_PUBLIC_SITE_URL=
```

## 8. Key decisions & trade-offs
| Decision | Why | Revisit when |
|---|---|---|
| JSON content per section | Matches Framer's varied sections, fast to add types | Need cross-section querying |
| Structured forms, not a drag-anywhere builder | Far cheaper, safer, keeps design consistent | Owner needs pixel-level layout control |
| Single owner, email + password | Simplest secure model | A second editor is needed |
| Same app for admin + site | One deploy, shared types | Admin load affects site (unlikely) |
