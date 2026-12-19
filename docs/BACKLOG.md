# Backlog & Known Deviations

Items tracked for later phases per `AGENTS.md` §6.

- [ ] **Contrast audit — `--color-dim` (`#5a564f` on `#0c0c0c`):** ~2.6:1 contrast ratio on Hero eyebrow (`PORTFOLIO — 2026`). Decide in Phase 9 accessibility audit whether to brighten or keep for exact visual parity.
- [ ] **Mobile contrast — `SCROLL DOWN` over Hero `#ece8e0` bar:** At `<= 809.98px` the live Framer site places muted text over the cream bottom bar. Review in Phase 3 (Hero section) and Phase 9 (a11y).
- [ ] **Primary button hover feedback (`Button / Explore`):** Live Framer site has zero visual style change on `:hover`. Kept flat for exact parity in Phase 1; confirm whether to add subtle hover feedback in Phase 3/9.
- [ ] **Remove or block `/styleguide` in production before launch (Phase 9/10):** Currently marked `robots: { index: false, follow: false }` and unlinked.
- [ ] **Favicon / app icon (`/favicon.ico` 404):** Add final favicon and OG image in Phase 9 (or from `design/assets/` when provided).
- [ ] **Fontsource note:** `Anton` is loaded via `next/font/google` instead of Framer's Fontshare CDN; re-verify glyph proportions during Phase 3 Hero visual comparison.
- [ ] **Confirm `"Curating."` empty-state wording & copy:** Verified as empty-state placeholder on `/graphic-design`, `/3d-art`, and `/motion-design` linking to `/#selected-projects`. Confirm final copy before Phase 2 seed.
