# Backlog & Known Deviations

Items tracked for later phases per `AGENTS.md` §6.

- [x] **Contrast audit — `--color-dim` (`#5a564f` on `#0c0c0c`):** Brightened in Phase 9 to `#7d7972` (`4.52:1` on `#0c0c0c`); mobile Hero eyebrow over `#ece8e0` bar switched to `text-ink-70` (`6.80:1`).
- [x] **Mobile contrast — `SCROLL DOWN` over Hero `#ece8e0` bar:** Verified in Phase 9 — mobile `ScrollDown` uses `text-ink` on `bg-paper` (`16.01:1`).
- [ ] **Primary button hover feedback (`Button / Explore`):** Live Framer site has zero visual style change on `:hover`. Kept flat for exact parity in Phase 1; confirm whether to add subtle hover feedback in Phase 10.
- [x] **Remove or block `/styleguide` in production (Phase 9):** Deleted `/styleguide` route and unused demo components; kept disallowed in `robots.ts` and guarded with `404` + `noindex` in `proxy.ts`.
- [x] **Favicon / app icon (`/favicon.ico` 404):** Added `public/favicon.ico`, `src/app/icon.tsx`, and `src/app/apple-icon.tsx` fallback icons in brand colors (Phase 9).
- [ ] **Fontsource note:** `Anton` is loaded via `next/font/google` instead of Framer's Fontshare CDN; re-verify glyph proportions during Phase 3 Hero visual comparison.
- [ ] **Confirm `"Curating."` empty-state wording & copy:** Verified as empty-state placeholder on `/graphic-design`, `/3d-art`, and `/motion-design` linking to `/#selected-projects`. Seeded verbatim into `disciplines.empty_state`; editable in admin later.
- [x] **OG image missing on live Framer site:** Added generated 1200×630 `/opengraph-image` with Anton/IBM Plex Mono (with graceful fallback), `WebSite` + `Person` JSON-LD, and Twitter summary_large_image tags (Phase 9).
- [x] **Software skill icons:** Confirmed all 7 software marks on Framer are inline vector `<svg>` logos (no HTML letter badges). Extracted exact SVG markup, uploaded all 7 to Vercel Blob as `seed/icon-*.svg` (`image/svg+xml`), and linked `skills.icon_media_id` (no schema migration needed).
- [ ] **YouTube URL format note:** Home Project 08 (`Vroom Drag Meet`) URLs were verified verbatim as `https://youtube.com/shorts/{ID}`; `/video-editing` 01 & 09 embed URLs were confirmed on click; remaining YouTube IDs were extracted from `i.ytimg.com/vi_webp/{ID}/maxresdefault.webp` and stored as `https://www.youtube.com/embed/{ID}`.
- [x] **Project 08 window bar quirk:** Resolved — approved deviation logged in `docs/04-DESIGN-SPEC.md` (render each tab's own label and the real tab count, e.g. `FINAL RENDER / 02`, `DAY 1 / 03`).
- [x] **CV PDF MIME type:** Re-uploaded `seed/cv-pdf.pdf` explicitly as `application/pdf` and updated `media.mime`.
- [ ] **Optional video UX improvement:** Pause/unmount other playing YouTube iframes on the page when a user starts another video (Framer currently allows simultaneous playback across cards).
- [x] **Anchor deep-link / print reveal check (Phase 9):** Added `@media print` (hides fixed nav, forces `[data-reveal]` visible) and `@media (prefers-reduced-motion: reduce)` CSS safeguards alongside `<noscript>` and `MotionConfig reducedMotion="user"`.
- [x] **No per-IP login rate limit yet (Phase 8):** Implemented Postgres-backed `rate_limits` table (10 attempts / 15 min per hashed IP) in Phase 8.
- [x] **First-hit unknown single-segment slug status under `cacheComponents` (Phase 9):** Fixed in `src/proxy.ts` via lightweight Postgres existence check returning real HTTP `404` + `noindex` on first hit, plus canonical `308` redirects for uppercase/trailing-slash paths.
- [ ] **Orphan Vercel Blob cleanup (optional, Phase 8/9):** If a browser completes a direct-to-Blob upload under `uploads/` and the tab closes before `createMediaFromBlob` runs, that unreferenced blob remains in the store. Add an optional admin cleanup/audit script to sweep `uploads/*` blobs not present in the `media` table.
- [ ] **Bulk media actions & drag-in-grid reorder (optional):** `/admin/media` currently supports single-item detail edit, replace, and delete. Add multi-select bulk delete (respecting usage checks) later if needed.
- [ ] **Theme / accent colour overrides (post-v1):** Removed from v1 Settings scope — the design is tuned around the existing accent colour (`#f04a1e` / `#b8340f`). DB column `site_settings.theme_overrides` is retained unused for future work.
- [ ] **Additional section types (post-v1):** Consider adding `rich-text`, `gallery`, and `testimonials` section types once v1 launches.
- [x] **Revision history & undo (Phase 8):** Implemented `revisions` table (50 per entity), History drawers, and `/admin/history` restore.
- [ ] **Nonce-based CSP (post-v1):** Current CSP uses `'unsafe-inline'` in report-only mode (enforced via `CSP_ENFORCE=true`). Move to per-request nonces if stricter script/style isolation is needed later.
- [ ] **Versioned drafts / staged edits on published pages (post-v1):** In v1, publishing is per-page and edits to published pages go live immediately. Add separate draft snapshots/working copies if staged edits on live pages are needed later.
