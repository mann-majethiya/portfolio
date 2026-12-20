# Technical Skills, Contact & Footer — Live Behaviour Spec

> Source: Live Framer site `https://youthful-table-556828.framer.app/` (verified 2026-12-20).

## 1. Technical Skills (`#technical-skills`)
- **Surface:** Light `paper` (`#ece8e0`).
- **Header:**
  - `1440px+`: Eyebrow `(05) — TECHNICAL SKILLS` top-left; `H2` `TECHNICAL SKILLS` (1 line, left) paired with 2-line muted mono subtitle (right, lower-aligned).
  - `1024px` / `768px`: Stacked vertically (eyebrow → 1-line `H2` → subtitle).
  - `390px`: Stacked vertically (eyebrow → 2-line `H2` → subtitle).
- **Rules:** `1px` `light` (`rgba(12,12,12,0.22)`) **above group `01`**, **between every group**, and **below group `04`**.
- **Group Rows (`01`–`04`):**
  - `1440px+` (`>= 1378px`): 3-column row (`[number]` | `[H3]` | `[skills]`).
    - `01`–`03` (`bars`): 2-column grid (`01`: 2×2, `02`: 2×1, `03`: 1×1 aligned to column 1).
    - `04` (`chips`): wrapping pill chips (`flex-wrap gap-[10px]`, max `520px`, `8px 16px` pad, `999px` radius, `1px` `rgba(12,12,12,0.35)` border) with subtitle **below** the chips.
  - `1024px` (`810–1377px`): stacked row (`number` → `H3` → `2-col bars` / wrapped chips + subtitle below).
  - `768px` & `390px` (`<= 809px`): stacked row (`number` → `H3` → `1-col full-width bars` / wrapped chips + subtitle below).
- **Icons:** 44×44 seeded SVG logos rendered via `next/image` (never inlined).
- **Bar animation:** None observed on scroll — bars render directly at `level%`.

## 2. Contact (`#contact`)
- **Surface:** Dark `ink` (`#0c0c0c`).
- **Top row:** Eyebrow `(06) — CONTACT` left + Caveat `Say hello` right on the **same horizontal row** at all breakpoints.
- **`H1`:** `HAVE A PROJECT IN MIND?` (`190 / 150 / 76px`).
- **Details row (no rule above it):**
  - `1440px` & `1024px`: 2 columns — left: tilted cream `StickyNote` (`+4deg`, `max-w: 330px`); right: email CTA → socials → CV download.
  - `768px` & `390px`: 1 column stacked — `StickyNote` above CTA/socials/CV.
- **Links order & hover behaviour:**
  1. **Email CTA (`mailto:`):** solid `accent` (`#f04a1e`), `317×50`, dark mono ink → **hover fills `paper` (`#ece8e0`)** with dark ink.
  2. **`INSTAGRAM`** (`target="_blank" rel="noopener noreferrer"`, `py-[14px]`): hover dims opacity (`0.55`).
  3. **`LINKEDIN`** (`target="_blank" rel="noopener noreferrer"`, `py-[14px]`): hover dims opacity (`0.55`, `gap: 24px` from Instagram).
  4. **`Download my CV ↓`** (`Inter 600 22px`, `PDF · Curriculum Vitae` meta line, appends `?download=1` for Blob URLs or uses fallback URL): hover dims opacity (`0.55`).

## 3. Footer
- **Surface:** Dark `ink` (`#0c0c0c`). **No Framer badge.**
- **Rule:** `1px` `rule-dark` (`rgba(233,228,218,0.18)`) above Footer; no rule below.
- **Content:** Stored DB text `© 2026 MANN MAJETHIYA` (never `new Date()`) left; `BACK TO TOP ↑` (`#top`) right.
- **Hover:** Opacity dim (`0.55`) via shared `SiteLink`.
