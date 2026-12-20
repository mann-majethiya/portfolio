# Selected Projects (`#selected-projects`) — Live Behaviour Spec

> Source: Live Framer site `https://youthful-table-556828.framer.app/#selected-projects` (verified 2026-12-20).
> Approved deviation (from `docs/04-DESIGN-SPEC.md`): Preview window bars render each tab's **own label and real tab count** (`<LABEL> / <NN>`, zero-padded; single-tab `PREVIEW` cards show `PREVIEW`), rather than Framer's mismatched static labels (`FINAL RENDER / 03` on 2-tab project `04`, `HERO / 03` on `DAY 1` of project `08`).

## Global Card Structure & Behaviour
- **Surface:** Dark `ink` (`#0c0c0c`).
- **Groups (vertical gap `72px`):**
  1. `3D & EXPERIENTIAL DESIGN` (`01`–`04`)
  2. `MOTION GRAPHICS & VIDEO PRODUCTION` (`05`–`08`)
- **Project grid:** `pt: 48px`, `gap: 48px`, 2 equal columns (`630px` at `1440px`) at `>= 1378px`, 1 column below `1378px`.
- **Visible fields per card:** Index number (`accent` `#f04a1e`), `H3` title (`Anton`, `52 / 42 / 34px`), uppercase mono subtitle (`muted` `#8f8a80`), `PreviewWindow` (`16:9` media frame), tab buttons (when `tabs.length > 1`), description (`cream-70`).
- **Specs / role / status lists:** None are rendered visually on any card `01`–`08` on Framer (only show them if populated in DB).
- **Tab button styling:**
  - **Active:** `bg: rgba(233, 228, 218, 0.1)`, `border: 1px solid rgba(240, 74, 30, 0.85)`, cream label, orange `PLAYING`.
  - **Inactive:** `bg: rgba(233, 228, 218, 0.04)`, `border: 1px solid rgba(233, 228, 218, 0.18)`, cream/muted label, muted `PLAY`.
- **Single-tab video cards (`05`, `06`):** No tab strip rendered below `PreviewWindow`; window bar shows `PREVIEW` with centered play facade.
- **Lazy YouTube:** Thumbnails load initially; clicking `Play` mounts the `youtube-nocookie.com` iframe. Switching tabs inside a card unmounts the previous iframe.
- **Simultaneous playback across cards:** Tested `05` → `06` on Framer; starting video `06` does **not** unmount/stop `05` (both iframes remain mounted independently per card).

## Per-Project Behaviour (`01`–`08`)

| # | Title | Subtitle | Tabs (count & DB labels) | Default Active | Framer Window Bar on Click | Rebuilt Window Bar (Approved) | Media Kinds |
|---|---|---|---|---|---|---|---|
| `01` | `HAMLEYS × SPIDER-MAN` | `RETAIL EXPERIENCE ZONE` | **3:** `FINAL RENDER`, `BASE MODEL`, `VIDEO` | `FINAL RENDER` | `FINAL RENDER / 03` · `BASE MODEL / 03` · `VIDEO / 03` | `FINAL RENDER / 03` · `BASE MODEL / 03` · `VIDEO / 03` | image, image, youtube (`16:9`) |
| `02` | `PANNA FOOTBALL ACTIVATION` | `MAX PROTEIN × ROYAL ENFIELD GRRR` | **3:** `FINAL RENDER`, `BASE MODEL`, `VIDEO` | `FINAL RENDER` | `FINAL RENDER / 03` · `BASE MODEL / 03` · `VIDEO / 03` | `FINAL RENDER / 03` · `BASE MODEL / 03` · `VIDEO / 03` | image, image, youtube (`16:9`) |
| `03` | `DIRT BIKE EVENT STALL` | `MAX PROTEIN — GUJARAT` | **3:** `FINAL RENDER`, `BASE MODEL`, `REAL STALL` | `FINAL RENDER` | `FINAL RENDER / 03` · `BASE MODEL / 03` · `REAL STALL / 03` | `FINAL RENDER / 03` · `BASE MODEL / 03` · `REAL STALL / 03` | image (`16:9`), image (`16:9`), image (`9:16`) |
| `04` | `RETAIL EXPERIENCE CONCEPT` | `THE SOULED STORE` | **2:** `FINAL RENDER`, `BASE MODEL` | `FINAL RENDER` | `FINAL RENDER / 03` · `BASE MODEL / 03` *(hardcoded `/ 03`)* | `FINAL RENDER / 02` · `BASE MODEL / 02` | image, image |
| `05` | `SABALI — SAB KA KATEGA` | `MUSIC-VIDEO REIMAGINING` | **1 (no tab bar):** `PREVIEW` | — | `PREVIEW` | `PREVIEW` | youtube (`9:16` over blur) |
| `06` | `SABALI — FLAWS` | `EXPERIMENTAL MOTION GRAPHICS VIDEO` | **1 (no tab bar):** `PREVIEW` | — | `PREVIEW` | `PREVIEW` | youtube (`9:16` over blur) |
| `07` | `NUTRITIONIST VIDEO CAMPAIGN` | `MAX PROTEIN` | **6:** `VIDEO 01`–`VIDEO 06` | `VIDEO 01` | `VIDEO 01 / 06` … `VIDEO 06 / 06` | `VIDEO 01 / 06` … `VIDEO 06 / 06` | 6× youtube (`9:16` over blur) |
| `08` | `VROOM DRAG MEET` | `13TH EDITION` | **3:** `DAY 1`, `DAY 2`, `AFTER MOVIE` *(Framer mobile shows `HERO`, `DAY 2`, `AFTER`)* | `DAY 1` | `HERO / 03` · `DAY 2 / 03` · `AFTER MOVIE / 03` | `DAY 1 / 03` · `DAY 2 / 03` · `AFTER MOVIE / 03` | 3× youtube (`9:16` over blur) |

## Exact Copy Notes
All 8 descriptions are seeded verbatim in `src/db/seed/content.json` and stored in Neon Postgres (`projects.description`). Components never inline them.
