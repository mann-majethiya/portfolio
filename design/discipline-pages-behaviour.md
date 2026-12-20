# Discipline Pages & 404 — Live Behaviour Spec

> Source: Live Framer site `https://youthful-table-556828.framer.app/` (`/video-editing`, `/graphic-design`, `/3d-art`, `/motion-design`, `/does-not-exist`), verified 2026-12-20.

## 1. Navigation Bar (All 4 Discipline Pages)
- Links from `site_settings.nav_subpages`: `M.` (`/#top`), `ABOUT` (`/#about`), `WORK` (`/#disciplines`), `CONTACT` (`/#contact`), plus decorative orange status dot.
- `1440px` / `1024px` (`>= 810px`): Single horizontal row (`M.` left, links pill right; `94px` desktop / `86px` tablet).
- `768px` / `390px` (`<= 809.98px`): **Stacks into 2 centered rows** (`M.` centered above links pill, ~`114px` tall).

## 2. Header
- Breadcrumb `PORTFOLIO / 01–04` in uppercase `accent` mono.
- Title in `Anton` (`120 / 92 / 56px`, cream). Semantic `<h1>` in rebuild (approved deviation; Framer uses `<h2>`).
- Tagline in muted mono (`16px / 27.2px`).

## 3. Project Grid (`/video-editing`)
- `>= 810px`: 2 columns, `gap: 72px 32px` (9th card alone in row 5 left column).
- `<= 809.98px`: 1 column stacked.
- Card element order (top to bottom):
  1. `PreviewWindow` (`PREVIEW` bar, 3 dots, lazy YouTube facade via `ProjectMedia` — no tab bar on single-tab cards).
  2. Orange index `01`–`09` **below the frame, directly above the title**.
  3. Title Case `<h3>` (`type-video-card`, `40 / 32 / 30px` Anton, cream).
  4. Muted mono description (`16px / 27.2px`).
- Hover: Play button transitions smoothly; YouTube iframe loads only after click.

## 4. Empty State (`/graphic-design`, `/3d-art`, `/motion-design`)
- Left-aligned directly under tagline (no card/box/grid).
- Entire sentence is a single cream mono `<Link>` (`16px / 27.2px`, `max-width: 648px`) pointing to `empty_state.href` (`/#selected-projects`).

## 5. Footer
- Stacked vertically, left-aligned:
  1. `MANN MAJETHIYA — PORTFOLIO` (uppercase cream mono).
  2. `ALL DISCIPLINES` outlined pill (`192×42`, `999px` radius) linking to `/#disciplines`.
- Padding: `48px 56px` (desktop), `40px` (tablet), `32px 20px` (mobile).
- Note: Rebuild includes a subtle `1px` `rule-dark` divider above the footer per Phase 3e spec (live Framer omits this rule).

## 6. Live 404 (`/does-not-exist`)
- Live Framer serves its **default generic Framer 404** (`Page Not Found | Framer`, white Framer logo mark, sans heading, dark-grey button).
- Rebuild replaces it with an on-brand `src/app/(site)/not-found.tsx` (`ink` background, orange `404` eyebrow, Anton heading, muted description, primary `Button` back to `/`).
