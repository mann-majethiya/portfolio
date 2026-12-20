# 04 — Design Spec (Framer hand-off)

This is the template for handing the Framer design to Antigravity. The agent can only match what it can see or measure, so give it **several kinds of evidence**, not one.

## 1. What to provide (priority order)
| # | Item | Why it matters |
|---|---|---|
| 1 | **Published Framer URL** in `design/framer-url.txt` | Browser agent can read real computed CSS, fonts, spacing, and watch animations. Highest value. |
| 2 | **Full-page screenshots** at 1440, 1024, 768, 390 px | Ground truth for visual comparison. |
| 3 | **Per-section screenshots** (one image per section per breakpoint) | Lets the agent build and verify section by section. |
| 4 | **Screen recordings** (5–15 s each) of hover, scroll, page-load, and menu animations | Screenshots cannot show motion. |
| 5 | **Tokens** copied from Framer (colors, type styles, spacing, radii, shadows) | Fills `tokens.css` exactly. |
| 6 | **Original assets**: images, logos, icons, fonts, favicon | Avoids re-compressed copies. |
| 7 | Individual SVG exports (logos, icons, illustrations only) | Good for vector assets. **A whole-page SVG is not useful**: text becomes outlines and layout/responsiveness is lost. |

## 2. Folder layout
```
design/
├─ framer-url.txt
├─ tokens.md                      # filled from §3 below
├─ screenshots/
│  ├─ desktop-1440/
│  │  ├─ 00-full-page.png
│  │  ├─ 01-nav.png
│  │  ├─ 02-hero.png
│  │  └─ …
│  ├─ tablet-768/
│  └─ mobile-390/
├─ recordings/
│  ├─ page-load.mp4
│  ├─ hero-hover.mp4
│  ├─ scroll-reveal.mp4
│  └─ mobile-menu.mp4
└─ assets/
   ├─ images/
   ├─ icons/
   ├─ logos/
   └─ fonts/
```
Name files in page order with a numeric prefix so the agent builds in the right sequence.

## 3. Design tokens (fill in from Framer's design panel)

### Colors
| Token | Value | Usage |
|---|---|---|
| --color-bg | | page background |
| --color-surface | | cards |
| --color-text | | body text |
| --color-text-muted | | secondary |
| --color-accent | | links, CTAs |
| --color-border | | dividers |
| (add all) | | |

### Typography
| Style | Font | Weight | Size (desktop / tablet / mobile) | Line height | Letter spacing |
|---|---|---|---|---|---|
| Display / H1 | | | | | |
| H2 | | | | | |
| H3 | | | | | |
| Body | | | | | |
| Caption / label | | | | | |
| Button | | | | | |
Font source: Google Fonts / custom file (place in `design/assets/fonts/`).

### Layout
- Max content width: `____ px`
- Side padding: desktop `__` / tablet `__` / mobile `__`
- Section vertical spacing: `__` / `__` / `__`
- Grid: columns `__`, gap `__`
- Breakpoints used by Framer: desktop `≥____`, tablet `____–____`, mobile `≤____`

### Shape & effects
- Border radii: `__`, `__`, `__`
- Shadows: (list)
- Blurs / glass effects / gradients: (list with exact stops)

### Motion
| Name | Duration | Easing | Notes |
|---|---|---|---|
| Reveal on scroll | `~0.85s` settle | Critically damped spring (`stiffness: 175, damping: 28, mass: 1`, `bounce: 0`) | `opacity: 0, translateY(48px) → 1, 0`; fires **once** (`viewport={{ once: true }}`); no stagger between `About Top` and `About Main` |
| Hover (buttons) | — | — | Live `Button / Explore` has zero `:hover` visual change (see `docs/BACKLOG.md`) |
| Hover (discipline rows) | `~0.3s` (`291ms` measured) | Underdamped spring (`stiffness: 400, damping: 30, mass: 1`, ~10% undershoot on exit) | Whole row shifts `translateX(16px)`; no color/bg change |
| Hover (nav links) | `~0.2s` (`198ms` measured) | Tween | `opacity: 1 → 0.55`; color unchanged |
| Page load | `0.9s`–`1.2s` (`delay: 0s`–`0.7s`) | Tween `[0.22, 1, 0.36, 1]` | Hero Slab (`y: -60`), Greeting (`y: 24`, `0.05s`), Hero Media (`x: 40`, `0.1s`), H1 (`y: 40`, `0.15s`), Tagline (`y: 24`, `0.35s`), Explore CTA (`y: 24`, `0.45s`), Side Index (fade, `0.7s`) |
| Marquee | off | — | None on live site |
| Smooth scroll | off | — | `scroll-behavior: auto`; no Lenis/Locomotive/GSAP |
| Custom cursor | off | — | `cursor: auto`; none on live site |

> **Approved deviations from live Framer site:**
> - `1px` CSS hairline borders (measured `0.8px` on 1.25× display scaling).
> - Normal wrapping on the Hero tagline at `390px` (fixes live-site `white-space: pre` clipping).
> - Omit empty `<br>` `H2` in Disciplines section (use spacing/margin instead).
> - Omit `"Made in Framer"` badge and Framer editor widget (`Edit Content` pill).
> - Visible `:focus-visible` focus rings on all interactive buttons and links.
> - Preview window bar labels render each tab's own label and the real tab count (e.g. `FINAL RENDER / 02`, `DAY 1 / 03`), rather than Framer's mismatched static labels (`FINAL RENDER / 03` on 2-tab project, `HERO / 03` on `DAY 1`).
- Hero portrait black-and-white treatment (`filter: brightness(0.92) contrast(1.18) grayscale(1)`) and `mix-blend-mode: lighten` are applied in CSS (tokens in `src/styles/tokens.css`), so they automatically apply to any image the owner uploads in `/admin`.
- Disciplines chrome render blend/filter treatment (`mix-blend-mode: multiply`, `filter: brightness(1.12) contrast(1.25)`, `object-fit: cover`) is applied in CSS (tokens in `src/styles/tokens.css`) over the orange sun circle, so it automatically applies to any uploaded artwork. This blends seamlessly onto the `paper` background instead of showing Framer's solid white rectangle behind the chrome render.
- Semantic heading levels: Contact `"HAVE A PROJECT IN MIND?"` uses `<h2>` (one `<h1>` per page), and discipline page titles use `<h1>` with the `120 / 92 / 56px` section visual scale (matching Framer's `H2` appearance).

## 4. Section inventory (one block per section, in page order)
Copy this block for each section.

```
### Section N — <name>  (maps to section type: <hero | about | …>)
- Screenshots: design/screenshots/…/0N-<name>.png (desktop, tablet, mobile)
- Layout: (e.g. 2-column, text left / image right; collapses to stacked on mobile)
- Content fields (what the admin must be able to edit): …
- Lists inside it (editable, reorderable): …
- Interactions: (hover, click, expand, tabs, carousel, filters)
- Animations: (reference recording + description)
- Behavior at tablet / mobile: …
- Special notes: (sticky, parallax, background video, etc.)
```

## 5. Pages & navigation
- List every page/route in the Framer project and its URL.
- Nav items, order, CTA button, mobile menu behavior.
- Footer content and links.
- 404 page design.

## 6. Agent-side verification loop
Antigravity should, after building each section:
1. Open the Framer URL and the local dev URL in the browser agent.
2. Resize to 1440 / 1024 / 768 / 390.
3. Screenshot both and list differences in spacing, font size/weight, color, alignment, radius, shadows, image crop.
4. Inspect computed styles on the Framer page for any value that is unclear (font-size, padding, gap, transition timing).
5. Fix and repeat until differences are negligible.

## 7. Tips for capturing from Framer
- Use the published (live) site for screenshots so everything is final rendered output.
- Browser DevTools → "Capture full size screenshot" gives clean full-page images at a chosen device width.
- Record animations with any screen recorder; keep the cursor visible for hover states.
- In the Framer editor, the right-hand panel shows exact font sizes, spacing, radii, and colors: copy them into §3.
- Export images at original resolution from the Framer assets panel or from the project's source files.

## 8. Pre-filled for this project
- Framer URL (put in `design/framer-url.txt`): `https://youthful-table-556828.framer.app/`
- Section list, copy and routes are already extracted in `docs/08-SITE-CONTENT-INVENTORY.md`. Use that as the §4 section inventory and only add layout, tokens and animation details here.
- **Minimum screenshots to start:** home page full-page at 1440 and 390; each of the four discipline pages at 1440 and 390. Add 1024/768 when convenient.
- **Minimum recordings:** hero load, scroll through home, Final Render / Base Model toggle, a video-tab switch, mobile menu (if any), and a hover over a discipline card.
- Remove the Framer badge and any Framer-branded footer link in the rebuild.
