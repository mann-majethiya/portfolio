# Backlog & Known Deviations

Items tracked for later phases per `AGENTS.md` §6.

- [ ] **Contrast audit — `--color-dim` (`#5a564f` on `#0c0c0c`):** ~2.6:1 contrast ratio on Hero eyebrow (`PORTFOLIO — 2026`). Decide in Phase 9 accessibility audit whether to brighten or keep for exact visual parity.
- [ ] **Mobile contrast — `SCROLL DOWN` over Hero `#ece8e0` bar:** At `<= 809.98px` the live Framer site places muted text over the cream bottom bar. Review in Phase 3 (Hero section) and Phase 9 (a11y).
- [ ] **Primary button hover feedback (`Button / Explore`):** Live Framer site has zero visual style change on `:hover`. Kept flat for exact parity in Phase 1; confirm whether to add subtle hover feedback in Phase 3/9.
- [ ] **Remove or block `/styleguide` in production before launch (Phase 9/10):** Currently marked `robots: { index: false, follow: false }` and unlinked.
- [ ] **Favicon / app icon (`/favicon.ico` 404):** Add final favicon and OG image in Phase 9 (or from `design/assets/` when provided).
- [ ] **Fontsource note:** `Anton` is loaded via `next/font/google` instead of Framer's Fontshare CDN; re-verify glyph proportions during Phase 3 Hero visual comparison.
- [ ] **Confirm `"Curating."` empty-state wording & copy:** Verified as empty-state placeholder on `/graphic-design`, `/3d-art`, and `/motion-design` linking to `/#selected-projects`. Seeded verbatim into `disciplines.empty_state`; editable in admin later.
- [ ] **OG image missing on live Framer site:** None of the 5 published Framer pages declare `og:image` or `twitter:image`. Create/upload a custom OG image in Phase 9 (or via `/admin` Settings).
- [ ] **Software skill icons are inline/styled marks (no image URLs on Framer):** Seeded with `icon_media_id = null`. Render clean inline Adobe/Blender marks in Phase 3 (or upload SVGs in `/admin`).
- [ ] **YouTube URL format note:** Home Project 08 (`Vroom Drag Meet`) URLs were verified verbatim as `https://youtube.com/shorts/{ID}`; `/video-editing` 01 & 09 embed URLs were confirmed on click; remaining YouTube IDs were extracted from `i.ytimg.com/vi_webp/{ID}/maxresdefault.webp` and stored as `https://www.youtube.com/embed/{ID}`.
- [ ] **Project 08 window bar quirk:** Live Framer site shows `HERO / 03` on the first tab (`DAY 1`) of Vroom Drag Meet and `FINAL RENDER / 03` on The Souled Store (which has 2 tabs). Verify display label convention in Phase 3.
- [ ] **CV PDF MIME type:** Google Drive served `cv-pdf.pdf` as `application/octet-stream` (623,445 bytes, uploaded cleanly to Vercel Blob). Re-upload as `application/pdf` if inline browser preview is desired.
