# Design Tokens — Mann Majethiya Portfolio

> Source: Live Framer site `https://youthful-table-556828.framer.app/`
> Verified viewports: `1920×1080`, `1440×900`, `1280×800`, `1024×768`, `900×768`, `768×1024`, `390×844`.
> Approved deviations: `1px` CSS borders (measured `0.8px` on 1.25× display scaling), normal wrapping on Hero tagline at `390px`, omit empty `<br>` `H2` in Disciplines, omit Framer badge and editor widget, visible `:focus-visible` rings on all buttons and links.

## Colors (Semantic Names)

| Token | Value | Framer ID Mapping | Role |
|---|---|---|---|
| `--color-ink` | `#0c0c0c` | `--token-rzmrsP1I6` | Dark section background & dark ink on light/orange surfaces |
| `--color-paper` | `#ece8e0` | `--token-zk2zPp_VK` | Light section background, Hero paper scrap, Contact sticky note |
| `--color-cream` | `#e9e4da` | `--token-EjlbNX_ca` | Primary ink on dark surfaces |
| `--color-accent` | `#f04a1e` | `--token-y_qgmQPA8` | Orange accent (Hero slab, CTAs, status dot, Caveat taglines, active tab border/`PLAYING`, sun circle, skill bars, project indices, breadcrumbs) |
| `--color-accent-deep` | `#b8340f` | `--token-sk6kMpdYW` | Deep orange (`01`–`04` indices on light bg: Disciplines & Skills) |
| `--color-muted` | `#8f8a80` | `--token-Un1exoFVl` | Secondary ink on dark (`SCROLL DOWN`, `(04)`/`(06)` eyebrows, `PLAY`, `PREVIEW`, subtitles, footer copyright) |
| `--color-dim` | `#5a564f` | `--token-l4nf3V0Pj` | Dim metadata (`PORTFOLIO — 2026` in Hero; ~2.6:1 contrast on `#0c0c0c` — logged in `docs/BACKLOG.md`) |
| `--color-polaroid` | `#f7f4ee` | *(inline)* | About portrait Polaroid frame |
| `--color-tape` | `rgba(214, 203, 176, 0.85)` | *(inline)* | Polaroid masking tape |
| `--color-nav-surface` | `rgba(12, 12, 12, 0.78)` | *(inline)* | Floating nav `Logo` & `Nav Links` pill bg (paired with `backdrop-filter: blur(14px)`) |

### Alpha Inks, Surfaces, Rules & Borders
- `--ink-70`: `rgba(12, 12, 12, 0.7)` (Discipline descriptions, Skills subtitle)
- `--cream-70`: `rgba(233, 228, 218, 0.7)` (Project card descriptions)
- `--cream-68`: `rgba(233, 228, 218, 0.68)` (`PDF · Curriculum Vitae`)
- `--surface-tab-active`: `rgba(233, 228, 218, 0.1)`
- `--surface-tab-inactive`: `rgba(233, 228, 218, 0.04)`
- `--surface-dot-muted`: `rgba(233, 228, 218, 0.3)`
- `--surface-bar-track`: `rgba(12, 12, 12, 0.12)`
- `--rule-light-about`: `rgba(12, 12, 12, 0.2)`
- `--rule-light`: `rgba(12, 12, 12, 0.22)`
- `--rule-dark`: `rgba(233, 228, 218, 0.18)`
- `--border-greeting`: `1px solid rgba(233, 228, 218, 0.35)` *(measured `0.8px`)*
- `--border-scroll-arrow`: `1px solid rgba(233, 228, 218, 0.5)` *(measured `0.8px`)*
- `--border-preview`: `1px solid rgba(233, 228, 218, 0.18)` *(measured `0.8px`)*
- `--border-tab-active`: `1px solid rgba(240, 74, 30, 0.85)` *(measured `0.8px`)*
- `--border-tab-inactive`: `1px solid rgba(233, 228, 218, 0.18)` *(measured `0.8px`)*
- `--border-chip`: `1px solid rgba(12, 12, 12, 0.35)` *(measured `0.8px`)*
- `--border-outline-pill`: `1px solid #e9e4da` *(measured `0.8px`)*
- `--border-button-accent`: `1px solid #f04a1e` *(measured `0.8px`)*

### Effects, Radii & Shadows
- **Gradients:** None
- **Backdrop blur (site UI):** `blur(14px)` (floating nav pills only; editor `blur(10px)` omitted)
- **Shadow:** `0 2px 4px rgba(0, 0, 0, 0.1), 0 1px 0 rgba(0, 0, 0, 0.05), 0 0 0 1px rgba(255, 255, 255, 0.15)`
- **Radii:** `--radius-btn: 2px`, `--radius-frame: 4px`, `--radius-pill: 999px` (also `8px`, `15px` observed on overlay widgets)

## Fonts (`next/font/google` — DM Sans omitted, unused in DOM)
- **Display:** `Anton` (`400`) — Headings & `M.` logo *(loaded from Google Fonts; no Fontshare hotlink)*
- **Body / Mono:** `IBM Plex Mono` (`400`, `500`) — Body copy, labels, nav, buttons, tabs, indices, chips, footer
- **Handwritten:** `Caveat` (`600`) — `Hi, I’m`, About tagline, `Say hello`, Sticky Note
- **CV Link only:** `Inter` (`500`, `600`) — `Download my CV` (`600`) & `↓` (`500`)

## Typography Scale
| Role | Family / Wt | Desktop (`≥1200px` type; `≥1378px` layout) | Tablet (`810–1199.98px`) | Mobile (`≤809.98px`) | Tracking / Case |
|---|---|---|---|---|---|
| Hero & Contact `H1` | Anton `400` | `190px` / `167.2px` (`0.88`) | `150px` / `132px` | `76px` / `66.88px` | `-0.005em` (`-0.95/-0.75/-0.38px`) |
| Section `H2` (Home & Discipline) | Anton `400` | `120px` / `110.4px` (`0.92`) | `92px` / `84.64px` | `56px` / `51.52px` | `0` |
| About / Disc / Skills `H3` | Anton `400` | `76px` / `76px` (`1.0`) | `56px` / `56px` | `36px` / `36px` | `0` |
| Project Card `H3` (Home) | Anton `400` | `52px` / `52px` (`1.0`) | `42px` / `42px` | `34px` / `34px` | `0` |
| Video Card `H3` (`/video-editing`) | Anton `400` | `40px` / `42px` (`1.05`) | `32px` / `33.6px` | `30px` / `31.5px` | `0` |
| Logo `M.` | Anton `400` | `22px` / `22px` | `22px` / `22px` | `22px` / `22px` | `0` |
| Hero Tagline | IBM Plex Mono `400` | `20px` / `30px` (`1.5`) | `18px` / `27px` | `17px` / `25.5px` | `-0.01em` (`-0.2/-0.18/-0.17px`) |
| Handwritten accents | Caveat `600` | `34px` / `34px` (`1.0`) | `34px` / `34px` | `34px` / `34px` | `0` |
| Body copy | IBM Plex Mono `400` | `16px` / `27.2px` (`1.7`) | `16px` / `27.2px` | `16px` / `27.2px` | `0` |
| Mono UI / Nav / Buttons / Eyebrows / Tabs / Chips / Footer | IBM Plex Mono `500` | `13px` / `18.2px` (`1.4`) | `13px` / `18.2px` | `13px` / `18.2px` | `1.82px` (`0.14em`), `uppercase` |
| Discipline arrow `↗` | IBM Plex Mono `400` | `20px` / `30px` | — | — | `-0.2px` |
| `Download my CV` | Inter `600` | `22px` / `26.4px` | — | — | `-0.44px` |
| CV arrow `↓` | Inter `500` | `26px` / `26px` | — | — | `3.64px` |
| `PDF · Curriculum Vitae` | IBM Plex Mono `400` | `12px` / `16.8px` | — | — | `0.24px` |

## Breakpoints & Containers
- **Home layout:** Desktop `>= 1378px` · Tablet `810px–1377.98px` · Mobile `<= 809.98px`
- **Home component typography:** Desktop `>= 1200px` · Tablet `810px–1199.98px` · Mobile `<= 809.98px`
- **Discipline pages:** Desktop `>= 1200px` · Tablet `810px–1199.98px` · Mobile `<= 809.98px`
- **Inner container max-width (Home):** `1328px` centered on `About Inner`, `Disciplines Inner`, `Selected Projects Inner`, `Technical Skills Inner`, `Contact Inner`. `nav` and `Hero` (`#top`) are full-bleed.

## Section Padding (`T R B L`)
- **Home Nav:** `24px 56px` (≥1378) · `20px 28px` (810–1377) · `14px 20px` (≤809)
- **Home Hero:** `120px 56px 44px` (`h: 900px`) · `110px 40px 40px` (`h: 780px`) · `96px 20px 32px` (`h: 880px`)
- **Home About:** `140px 56px 0` · `96px 28px 0` · `72px 20px 0`
- **Home Disciplines:** `96px 56px 140px` · `96px 40px` · `72px 20px`
- **Home Selected Projects:** `140px 56px` · `96px 40px` · `72px 20px`
- **Home Technical Skills:** `140px 56px` · `96px 40px` · `72px 20px`
- **Home Contact:** `140px 56px 48px` · `96px 40px 40px` · `72px 20px 32px`
- **Discipline Nav:** `24px 56px` (≥1200) · `20px 40px` (810–1199) · `14px 20px` (≤809)
- **Discipline Gallery:** `72px 56px` · `96px 40px` · `72px 20px` (`gap: 72px`; video grid `gap: 72px 32px`)
- **Discipline Footer:** `48px 56px` · `40px 40px` · `32px 20px` (`gap: 32px`)

## Skill Bar Fill Percentages (`190×6px` track, `999px` radius)
- Adobe Photoshop: `88%` (`167.2px`)
- Adobe Illustrator: `83%` (`157.7px`)
- Adobe Lightroom: `79%` (`150.1px`)
- Adobe InDesign: `69%` (`131.1px`)
- Adobe Premiere Pro: `88%` (`167px`)
- Adobe After Effects: `79%` (`150px`)
- Blender 3D: `75%` (`143px`)

## Motion (rAF-Sampled Live Measurements)
- **Scroll library / Custom cursor / Marquee:** None (`scroll-behavior: auto`, `cursor: auto`, no marquee or site `@keyframes`).
- **Hero appear (`type: "tween"`, `ease: [0.22, 1, 0.36, 1]`):**
  - `Hero Slab`: `y: -60 -> 0`, `opacity: 0.001 -> 1`, `delay: 0s`, `duration: 1.0s`
  - `Greeting`: `y: 24 -> 0`, `opacity: 0.001 -> 1`, `delay: 0.05s`, `duration: 0.9s`
  - `Hero Media`: `x: 40 -> 0`, `opacity: 0.001 -> 1`, `delay: 0.1s`, `duration: 1.2s`
  - `Hero H1`: `y: 40 -> 0`, `opacity: 0.001 -> 1`, `delay: 0.15s`, `duration: 0.9s`
  - `Hero Tagline`: `y: 24 -> 0`, `opacity: 0.001 -> 1`, `delay: 0.35s`, `duration: 0.9s`
  - `Button / Explore`: `y: 24 -> 0`, `opacity: 0.001 -> 1`, `delay: 0.45s`, `duration: 0.9s`
  - `Hero Side Index`: `opacity: 0.001 -> 1`, `delay: 0.7s`, `duration: 1.0s` (preserve `translateY(-50%)`)
- **Below-fold `Reveal` (rAF measured, fires ONCE):** `opacity: 0, y: 48 -> 1, y: 0`, critically damped spring (`bounce: 0`, settles `~0.85s`, approx. `stiffness: 175, damping: 28, mass: 1`), `viewport={{ once: true }}`, no stagger between `About Top` & `About Main`.
- **Discipline row hover (rAF measured):** `translateX(16px)` over `291ms` (~`0.3s`), underdamped spring (~10% undershoot on exit: `-1.58px` at `138ms`; approx. `stiffness: 400, damping: 30, mass: 1`), no color/bg change.
- **Nav link hover (rAF measured):** `opacity: 1 -> 0.55` over `198ms` (~`0.2s`), color unchanged.
- **Primary button hover:** Verified zero style change on live site.
