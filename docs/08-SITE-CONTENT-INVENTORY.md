# 08 — Site Content Inventory (from the live Framer site)

Source: https://youthful-table-556828.framer.app/ — read on 2026-12-19 from the published pages' text.
**Limits of this inventory:** it captures copy, structure, links and routes only. It does **not** capture fonts, exact colors, spacing, images, or animations. The agent must get those from the browser agent (computed styles) and from `design/`. Anything marked ⚠ needs verification against screenshots.

## 1. Site map
| URL | Content |
|---|---|
| `/` | Hero, About, Disciplines, Selected Projects, Technical Skills, Contact, Footer |
| `/video-editing` | Discipline page 01, 9 projects |
| `/graphic-design` | Discipline page 02, ⚠ no projects visible in page text |
| `/3d-art` | Discipline page 03, ⚠ no projects visible in page text |
| `/motion-design` | Discipline page 04, ⚠ no projects visible in page text |

Same-page anchors: `#top`, `#about`, `#disciplines`, `#technical-skills`, `#contact`, `#selected-projects`.
Discipline URLs must stay identical to these.

## 2. Global
- **Header:** "M." logo (links to `#top`). Home links: About (`#about`), Skills (`#technical-skills`), Contact (`#contact`). Discipline pages link: About, Work (`#disciplines`), Contact. ⚠ confirm whether the discipline-page nav links point back to the home page sections.
- **Footer (home):** "© 2026 Mann Majethiya", "Back to top" (`#top`), Framer badge (**drop the Framer badge** in the rebuild).
- **Footer (discipline pages):** "Mann Majethiya — Portfolio", "All disciplines" link (`#disciplines`).
- **Palette impression:** black, white, orange (⚠ exact values from computed styles).
- **Contact email** shown on the site: mannmajethiyaworks@gmail.com

## 3. Home page sections (in order)

### Hero  → section type `hero`
- Black-and-white portrait of Mann holding a laptop.
- Four category tags: Video · Graphic Design · 3D · Motion.
- Heading: "Mann Majethiya"; tagline: "Multimedia Designer & Visual Storyteller."
- Buttons: "Explore Work →" (`#disciplines`), "Scroll down" (`#about`).
- Label: "Portfolio — 2026".

### (01) About  → `about`
- Portrait of Mann holding a camera gimbal, cut out against an orange circle.
- Heading about developing visual ideas from concept to final frame.
- Bio paragraph 1: 4+ years across creative direction, motion graphics, commercial film, video production, 3D visualisation, experiential design; handles projects concept → delivery and coordinates production.
- Bio paragraph 2: covers camera, edit, design and 3D while keeping the original idea intact.
- ⚠ exact copy to be taken from the live page / seed extraction.

### (03) Disciplines  → `disciplines`
- Heading: "One craft. Four lenses." Black chrome 3D render on an orange circle.
- Four linked cards: 01 Video Editing → `/video-editing`, 02 Graphic Design → `/graphic-design`, 03 3D Art → `/3d-art`, 04 Motion Design → `/motion-design`.
- Note: section numbering on the page jumps (01, 03, 04, 05, 06). Keep the numbers editable, don't auto-generate.

### (04) Selected Projects  → `selected-projects`
Two groups, each project with number, title, description, media.

**Group A — "3D & Experiential Design"** (images with toggles; Play/Video control)
1. Hamleys × Spider-Man — retail experience zone built in Blender, with fabrication specs. Toggle: Final Render / Base Model.
2. Panna Football Activation — Max Protein × Royal Enfield, with fabrication coordination and an aftermovie.
3. Dirt Bike Event Stall — Max Protein, Gujarat; "Real Stall" photo toggle; completed December 2025.
4. Retail Experience Concept — The Souled Store, proposed concept.

**Group B — "Motion Graphics & Video Production"** (YouTube embeds)
5. Sabali — "Sab Ka Kat…" music-video reimagining ⚠ (the page text was garbled; copy the exact title verbatim from the live page)
6. Sabali — Flaws, an experimental motion video.
7. Nutritionist Video Campaign — Max Protein; six video tabs, about ten social videos.
8. Vroom Drag Meet, 13th Edition — event footage; tabs Day 1 / Day 2 / Aftermovie.

Data mapping: each is a `projects` row with `home_group` + `home_order`, and `media_tabs` for the toggles/tabs (see `03-DATA-MODEL.md`).

### (05) Technical Skills  → `skills`
- Design & image editing: Photoshop, Illustrator, Lightroom, InDesign
- Motion & video: Premiere Pro, After Effects
- 3D: Blender
- Generative AI & creative workflow: AI image/video tools list, plus Claude for research and ideation ⚠ (exact tool names from the live page)

### (06) Contact  → `contact`
- Heading: "Have a project in mind?" with a line about roles, collaborations and project enquiries.
- Links: email, Instagram, LinkedIn, "Download my CV" (PDF on Google Drive).
- ⚠ Instagram/LinkedIn/CV URLs to be copied from the live page. Move the CV into Blob so it does not depend on Drive.

## 4. Discipline pages
Common layout: breadcrumb "Portfolio / 0N", H2 title (uppercase), tagline, project list, "All disciplines" link, footer.

| Page | Tagline | Content found |
|---|---|---|
| Video Editing (01) | "Rhythm, pacing and story shaped frame by frame." | 9 projects, each with "PREVIEW" label, YouTube thumbnail that loads an embedded player, number, title, description |
| Graphic Design (02) | "Identity, typography and layout with a point of view." | Only a line: "Curating. Explore Selected Projects or email …" |
| 3D Art (03) | "Form, material and light built from nothing." | Same "Curating." line |
| Motion Design (04) | "Type and image set in motion with intent." | Same "Curating." line |

⚠ The "Curating." line looks like an **empty-state message** (work to be added). Confirm with screenshots. The admin must therefore support disciplines with zero projects and an editable empty-state message, and the owner can add work later.

### Video Editing projects (seed these, in order)
1. Vikram Montrose Aftermovie — two-person crew; editing and camera operation.
2. Mithoon Concert Aftermovie — two-person crew plus a separate drone operator; edited and shot on the ground.
3. Studio Music Video — led shot design and lighting, then edited.
4. Sabali — FC Road — morning shoot on Pune's FC Road, planning through final edit.
5. Creative Work Profile — film showcasing selected projects across disciplines.
6. NAVAM — Event Hype Reel — promo ad for an event; most ticket bookings came through its "Book Now" button.
7. Max Protein — Yoga Day — promo film planned, directed and edited.
8. Father's Day Film — concept through final cut; planned, directed, shot, edited.
9. Nutralite — Kids Expo Event Highlight — event recap shot and edited.
All are YouTube embeds (get each video URL from the live page; the agent should read the iframe `src`).

## 5. Interactions to reproduce
- Project media toggles (Final Render / Base Model / Real Stall) and video tabs with PLAY / PLAYING states.
- Lazy YouTube: thumbnail with "PREVIEW" label that loads the embedded player on click.
- Scroll-down prompt and anchor scrolling.
- Other motion effects are **unknown from text**: capture them with screen recordings (see `04-DESIGN-SPEC.md`).

## 6. Seed-extraction checklist for the agent
- [ ] Copy all text verbatim from each page (do not paraphrase)
- [ ] Download every image (hero portrait, about portrait, discipline renders, project renders) at original resolution
- [ ] Read each YouTube iframe `src` / thumbnail and store the URL
- [ ] Capture Instagram, LinkedIn and CV URLs
- [ ] Capture page `<title>`, meta description, OG image, favicon
- [ ] Record anything that could not be extracted in `docs/BACKLOG.md`
