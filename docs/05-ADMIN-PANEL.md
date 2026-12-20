# 05 — Admin Panel Spec

Route prefix: `/admin`. Built for one owner, non-technical, on desktop and phone.

## 1. Navigation (sidebar)
Dashboard · Pages · Disciplines · Projects · Skills · Media · Settings  (+ Messages, only if the contact form is enabled)

## 2. Screens

### Dashboard
- Counts: published projects, drafts, unread messages.
- Quick actions: New project, Edit home page, Upload media.
- Last 5 edits.
- "View live site" button.

### Pages
- List of pages with status, last edited, "Edit" and "Preview".
- **Page editor:** vertical list of sections with drag handle, type label, visible toggle, duplicate, delete, "Edit" (opens side drawer with that section's form).
- "+ Add section" opens a picker of every registered type with a short description and thumbnail.
- SEO tab per page (title, description, OG image, noindex).
- Save as draft / Publish / Unpublish; "Preview" opens unpublished render.
- "+ New page" with slug validation (unique, URL-safe, not reserved).

### Collections (Disciplines, Projects, Skills)
- Table or card list with search, status filter, drag-to-reorder (where order matters).
- Create/Edit form generated from the entity schema; image fields open the media picker.
- **Projects** additionally: a **media-tab builder** (add tabs, each an image upload, YouTube URL with auto-thumbnail, or video; label each tab, e.g. "Final Render", "Base Model", "Day 1"), a specs list (label/value rows), brand/client, status note, discipline checkboxes with per-discipline ordering, and a home-page group selector.
- **Disciplines** additionally: editable slug (warn that changing it changes the URL), tagline, intro line, and an empty-state message for when no projects are assigned yet.
- Bulk actions: publish, unpublish, delete.

### Media library
- Grid with search, filter by type (`All`, `Images`, `SVG`, `Video`, `PDF`), 24 per page, drag-and-drop multi-file upload with per-file progress and errors.
- **Upload architecture (works on localhost & Vercel):** The browser uploads directly to Vercel Blob via `@vercel/blob/client` `upload()`, using `/api/upload` solely to issue short-lived client tokens (`requireAdmin()`, same-origin check, `uploads/` prefix, `addRandomSuffix: true`, allowed MIME + max sizes: images 15 MB, PDF 20 MB, video 100 MB). Because Vercel's `onUploadCompleted` webhook cannot reach `localhost`, `/api/upload` rejects webhook callbacks and the client calls `createMediaFromBlob` (or `replaceMedia`) right after upload. The Server Action re-fetches the blob, verifies real file type via magic bytes, rejects unsafe SVGs (`<script>`, `<foreignObject>`, embedded active tags, `on*=` handlers, `javascript:`/`vbscript:`/`data:text/html` URLs), extracts `width`/`height`/`blurDataUrl` via `sharp`, deletes any rejected blob immediately, and writes the `media` row.
- Detail drawer: preview, editable display filename, alt text (required for images; `"Missing alt"` badge shown on grid cards), dimensions, size, MIME, copyable Blob URL, `"Used in"` list (human-readable paths across `site_settings`, `disciplines`, `skills`, `projects.media_tabs`, `pages.seo`, and `sections.content`).
- Replace file keeping the same `media.id` and deleting the old blob only after the DB update succeeds; delete blocked when in use with the usage list.
- Reusable `MediaPicker` modal (search, filter, `imagesOnly` option, inline upload) for Settings, Pages, Disciplines, Projects, and Skills editors.

### Messages (optional)
- Inbox list with unread badge; detail view; mark read/archive/delete; export CSV; reply-to via `mailto:`.

### Settings
- Site identity (name, tagline, logo, favicon, OG image)
- Navigation builder (reorderable links, external flag, CTA flag)
- Footer content and links
- Social links
- SEO defaults
- Theme overrides (accent color picker with contrast check)
- Analytics ids
- Account: shows signed-in email, change password, sign out.

## 3. UX requirements
- Every form: inline validation from Zod, disabled submit while saving, success/error toast, unsaved-changes warning.
- Autosave draft of long text fields to localStorage to prevent loss.
- Confirm dialogs on destructive actions, with names of what will be deleted.
- Empty states with a clear primary action.
- Works on a phone: sidebar collapses to a menu, forms single column.
- Admin UI is visually neutral (it does **not** use the public site's theme) so it stays readable.

## 4. Reordering
Use dnd-kit with keyboard support. On drop, optimistically update UI, call `reorder*` action with the full ordered id list, revert on error.

## 5. Publishing & preview
- Pages and projects have `draft | published` status (plus `published_at` on `pages`). **Publishing model (v1):** status is per page; edits made to an already-published page go live immediately on save (versioned drafts are post-v1).
- Public queries filter `status = 'published'` (and `visible = true` for sections/items). Draft pages return 404 and are omitted from `/sitemap.xml`.
- Before publishing a page, `publishPage` validates every section against its registry Zod schema and blocks publish with a readable problem list if any fails; missing image alt text and zero visible sections return non-blocking warnings. The home page `/` cannot be unpublished.
- Preview route `/preview/[pageId]` lives inside `(site)` (real site theme/fonts), is **uncached** and protected by both `src/proxy.ts` and `requireAdminSession()`, supports draft and published pages, adds a fixed `"Preview, not public"` banner with `?hidden=1` toggle, and sends `noindex, nofollow` + `no-store`. Disallowed in `robots.ts`.
- Publishing/unpublishing invalidates `page:<slug>`, `site`, and `sitemap` cache tags.

## 6. Security
- Auth.js v5 Credentials provider: email + password. Passwords hashed with argon2id (never stored or logged in plain text). One admin account in `admin_users`, created by `pnpm admin:create`; lost password recovered with `pnpm admin:reset-password` run locally against the production DB (no email reset flow in v1).
- Login rate limiting and lockout: 5 failed attempts → 15-minute lock; generic error message (do not reveal whether the email exists); constant-time comparison.
- Minimum password length 12; password change requires the current password.
- `src/proxy.ts` (Next.js 16 replacement for `middleware.ts`) protects `/admin/**` (redirect to `/admin/login` and sets `no-store`, `noindex`, `X-Frame-Options: DENY`, `frame-ancestors 'none'`); **every** Server Action and `/api/upload` also calls `requireAdmin()` itself (`src/lib/auth-guard.ts`), and `(panel)/layout.tsx` calls `requireAdminSession()`. Proxy is not the only guard.
- Session cookie: JWT (8-hour `maxAge`), httpOnly, `sameSite=lax`, `secure` in production (`__Secure-authjs.session-token`).
- Timing equalization: when the email does not exist or the account is locked, `authorize()` still runs an argon2id verification against a dummy/stored hash before returning `null`.
- Password reset / creation: local CLI scripts `pnpm admin:create` (reads `ADMIN_EMAIL` or prompts; refuses if an admin already exists) and `pnpm admin:reset-password` (prompts with hidden input; clears lockout).
- CSRF: Server Actions' built-in protection + same-origin checks on route handlers.
- Upload validation: allowed MIME list (jpg, png, webp, avif, gif, svg (sanitized), mp4, webm, pdf), max size per type, filename sanitization.
- Rich text output sanitized on render; SVG uploads sanitized or served as `<img>` only.
- Contact endpoint: zod, honeypot field, rate limit by IP hash, max body length, no HTML in email.
- Security headers via `next.config.ts` (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Strict-Transport-Security: max-age=63072000; includeSubDomains`, `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()`, and CSP in report-only mode by default via `Content-Security-Policy-Report-Only`, switching to enforced `Content-Security-Policy` when `CSP_ENFORCE=true`; `frame-ancestors 'none'` on `/admin` and `/preview`). Nonce-based CSP is a possible later hardening step.
- Per-IP login rate limit: Postgres-backed `rate_limits` table (`INSERT ... ON CONFLICT DO UPDATE`), 10 attempts per 15 minutes per HMAC-SHA256-hashed client IP (checked before password verification), complementing the 5-attempt / 15-min per-account lockout.
- Static guard: `pnpm check:actions` verifies every exported Server Action and Route Handler under `src/actions`, `src/app/api`, and `src/app/admin` is protected by `adminAction`/`requireAdmin` (explicit allow-list for public auth endpoints).
- Backup & audit: `revisions` table records `create|update|delete` snapshots (last 50 per entity) with restore via `/admin/history` and per-entity History drawers; authenticated `/api/admin/backup` and `pnpm content:export` export content JSON excluding `admin_users` and secrets.

## 4b. Acceptance tests (manual checklist)
- [ ] Wrong email/password cannot sign in; 6th rapid failure is locked out.
- [ ] Logged-out request to any admin action returns 401/redirect.
- [ ] Edit hero headline → public home updates within ~10 s without redeploy.
- [ ] Reorder two sections → order persists and reflects on the public page.
- [ ] Hide a section → disappears from public page, remains in admin.
- [ ] Create a draft project → not visible publicly; publish → appears in its discipline page and/or home Selected Projects (there are no per-project URLs in v1).
- [ ] Upload image without alt → admin requires alt before saving where used.
- [ ] Delete a media file that is in use → blocked with a usage list.
- [ ] (Only if contact form enabled) Submit → stored, emailed, appears in Messages; 6th rapid submit is rate-limited.
