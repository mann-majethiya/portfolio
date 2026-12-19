# 06 — Build Plan (run in order)

Each phase has: goal, a **prompt to paste into Antigravity**, and acceptance criteria. Approve the agent's Implementation Plan before it writes code. Commit after each phase.

Always begin a session with:
> "Read `AGENTS.md`, `README.md`, and the docs referenced in this phase. Follow the working method in AGENTS.md section 5."

---

## Phase 0 — Scaffold
**Goal:** working empty project, tooling, CI-ready.

**Prompt**
> Create the project scaffold per `docs/02-ARCHITECTURE.md`: Next.js (latest stable, App Router, TypeScript strict), Tailwind v4, pnpm, ESLint, Prettier, Drizzle + Neon driver, Auth.js, Zod, motion, and the folder structure from section 4. Add `.env.example` with every variable from section 7, npm scripts listed in AGENTS.md, a minimal home page, and a README section on local setup. Do not build features yet.

**Accept:** `pnpm dev`, `lint`, `typecheck`, `build` all pass; folder structure matches doc.

---

## Phase 1 — Design system
**Goal:** tokens, fonts, base components that match Framer.

**Prompt**
> Read `docs/04-DESIGN-SPEC.md` and everything in `design/`. Open the Framer URL in the browser agent and extract computed styles for typography, colors, spacing, radii, shadows. Fill `src/styles/tokens.css` and `src/lib/motion.ts`. Load fonts with `next/font` (or local files). Build base components (Button, Link, Container, Section wrapper, Heading, Tag) and the animation wrappers (`Reveal`, `Stagger`, `Marquee`, and `SmoothScroll`/cursor only if the Framer site uses them). Create a temporary `/styleguide` route showing every token and component at all breakpoints. Compare with Framer and fix differences.

**Accept:** styleguide matches Framer tokens; reduced-motion respected.

---

## Phase 2 — Database & content layer
**Goal:** schema, migrations, seed, typed cached queries.

**Prompt**
> Implement `docs/03-DATA-MODEL.md`: Drizzle schema, migrations, client, typed query functions with tagged caching, and the section registry skeleton with shared zod blocks (`linkSchema`, `mediaRef`). Then extract all text, links and images from the Framer site into `src/db/seed/content.json` (download images, upload to Blob during seed, create `media` rows with dimensions and blur placeholders). Write an idempotent `seed.ts`. Document any content you could not extract.

**Accept:** fresh DB + `pnpm db:migrate && pnpm db:seed` reproduces all content; queries return typed data.

---

## Phase 3 — Public site, section by section
**Goal:** every section built as `schema.ts + Renderer.tsx + defaults.ts` and rendered from the DB.

Run this phase **once per section**, top of the page to bottom.

**Prompt (per section)**
> Build the `<section-name>` section per its block in `docs/04-DESIGN-SPEC.md` and the screenshots in `design/screenshots/`. Create `src/sections/<type>/` with schema, Renderer and defaults, register it, and make the home page render it from seeded DB content. Implement hover/scroll animations per the recordings. Then run the visual comparison loop (AGENTS.md §5.4) at 1440/1024/768/390 and report remaining differences.

**Accept per section:** no visible differences at the four breakpoints; animations equivalent; no hardcoded copy.

After all sections: nav, footer, mobile menu, the four discipline pages (`/video-editing`, `/graphic-design`, `/3d-art`, `/motion-design`, same URLs as Framer), the media-tab project viewer (image toggles, YouTube embeds, video tabs), 404, sitemap, robots, metadata/OG.

---

## Phase 4 — Contact (optional form)
**Prompt**
> The Framer contact section uses plain email/Instagram/LinkedIn/CV links, which are built in Phase 3. Only if the owner now wants a form: implement `POST /api/contact` per `docs/03-DATA-MODEL.md` and `docs/05-ADMIN-PANEL.md` §6: zod validation, honeypot, IP-hash rate limit (5/hour), store in `messages`, send via Resend. Build the contact section UI to match Framer including success and error states.

**Accept:** submission stored and emailed; spam/rate-limit paths verified.

---

## Phase 5 — Auth & admin shell
**Prompt**
> Implement Auth.js v5 Credentials login (email + password, argon2id), an `admin_users` table, `pnpm admin:create` and `pnpm admin:reset-password` scripts, login rate limiting/lockout, a `requireAdmin()` helper, middleware protecting `/admin/**`, the login page, change-password in Settings, and the admin layout (responsive sidebar, header, dashboard). Follow `docs/05-ADMIN-PANEL.md` §1, §6.

**Accept:** unauthenticated users blocked at middleware **and** action level; lockout works; checklist items 1–2 in §4b pass.

---

## Phase 6 — Admin: settings, media, pages & sections
**Prompt**
> Build in this order: (1) Media library with Blob client uploads, alt text, usage tracking; (2) Settings screens; (3) Pages list and page editor with sortable sections (dnd-kit), visibility toggle, add/duplicate/delete, per-section drawer rendering each type's `AdminForm`; (4) draft/publish and preview route. Every mutation: `requireAdmin` → zod → DB → `revalidateTag`. Use React Hook Form + Zod resolver, toasts, unsaved-changes guard.

**Accept:** hero edit, image swap, reorder, hide section, publish/unpublish all reflect on the public site without redeploy.

---

## Phase 7 — Admin: collections
**Prompt**
> Build CRUD + drag reorder for Disciplines, Projects (media-tab builder with image/YouTube/video tabs, specs list, discipline assignment with per-discipline order, home-group assignment) and Skills groups. Slug uniqueness checks. Bulk publish/unpublish/delete. Empty states and search/filter.

**Accept:** a new project created in admin appears in the chosen discipline page and/or home Selected Projects; drafts stay hidden; a discipline with no projects shows its empty-state message.

---

## Phase 8 — Messages, revisions, hardening
**Prompt**
> (Only if the contact form is enabled: build the Messages inbox with CSV export.) Add `revisions` snapshots on content saves with a simple restore view. Add security headers, upload validation, rich-text sanitization. Run through the full checklist in `docs/05-ADMIN-PANEL.md` §4b and fix failures.

**Accept:** all checklist boxes pass.

---

## Phase 9 — SEO, performance, accessibility
**Prompt**
> Add per-page metadata, OG images, JSON-LD, sitemap including published pages and disciplines. Audit with Lighthouse (mobile) on home and a discipline page; fix until ≥ 90 on all categories. Run an accessibility pass (landmarks, headings, focus, contrast, alt text, reduced motion). Verify no CLS from fonts/images.

**Accept:** Lighthouse and a11y targets met.

---

## Phase 10 — Deploy & launch
**Prompt**
> Follow `docs/07-DEPLOYMENT.md`: prepare production configuration, run migrations and seed against the production Neon database, deploy to Vercel, connect the domain, and complete the launch checklist. Report any manual steps I must do in dashboards.

**Accept:** production site live, admin works in production, launch checklist complete.

---

## Phase 11 — Final parity QA
**Prompt**
> Do a full side-by-side comparison of the production site and the Framer site on all pages at 1440/1024/768/390, plus every animation recording. Produce a report listing every remaining difference with severity, then fix all medium and high items.

**Accept:** only negligible differences remain; owner signs off.

---

## Backlog (post-launch ideas)
Multi-user roles, scheduled publishing, image focal-point cropping, custom collections, i18n, analytics dashboard in admin, two-factor login, password-reset by email.
