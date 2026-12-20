# AGENTS.md — Project rules for Antigravity

> Place this file at the repository root. It is the standing rulebook for every agent session on this project.
> Read `README.md` first, then the relevant file in `docs/` before starting any phase.

## 1. What we are building
A pixel-faithful rebuild of an existing Framer portfolio site (a multimedia designer's portfolio: video editing, graphic design, 3D art, motion design) as a real codebase, deployed on Vercel, with:
- a public site that looks and behaves **the same as the Framer version**
- a backend + database
- a secure `/admin` panel so the owner can edit **all** content and add new items later without touching code

## 2. Source of truth (in priority order)
1. `design/` folder — Framer screenshots, recordings, tokens, assets (see `docs/04-DESIGN-SPEC.md`)
2. The live Framer URL listed in `design/framer-url.txt` (open it with the browser agent to inspect computed styles and animations)
3. `docs/*.md` — requirements, architecture, data model; `docs/08-SITE-CONTENT-INVENTORY.md` lists what the current Framer site contains
If these conflict, the design folder wins for visuals; the docs win for behavior and architecture. If something is ambiguous, **stop and ask** instead of guessing.

## 3. Fixed stack (do not swap without asking)
- Next.js (latest stable, App Router) + TypeScript (strict)
- Tailwind CSS v4 + CSS variables for design tokens
- `motion` (Framer Motion) for animation, to match Framer behavior
- Postgres on Neon + Drizzle ORM + drizzle-kit migrations
- Auth.js (NextAuth v5) Credentials provider: email + password (argon2id-hashed), single admin account
- Vercel Blob for media uploads
- Zod for all validation (shared by API, forms, and section schemas)
- React Hook Form + Zod resolver for admin forms
- Tiptap for rich text, dnd-kit for drag-and-drop reordering
- Resend for contact-form email
- pnpm as package manager

## 4. Hard rules
1. **No hardcoded content.** Every piece of text, image, link, and list shown on the public site comes from the database. Seed data may contain the current Framer content, but components must never inline it.
2. **One folder per section type** under `src/sections/<type>/` containing `schema.ts` (zod), `Renderer.tsx` (public), `AdminForm.tsx` (admin), `defaults.ts`. Adding a new section type must require touching only that folder plus one line in the registry.
3. **Design tokens only.** Colors, fonts, spacing, radii, shadows, and easing come from `src/styles/tokens.css`. No magic numbers or raw hex in components.
4. **Server-first.** Use Server Components and Server Actions/Route Handlers. Client components only where interactivity or animation requires it.
5. **Every admin mutation** is: authenticated → validated with zod → written to DB → triggers `revalidateTag`/`revalidatePath`. No unauthenticated writes, ever.
6. **Responsive parity.** Every section must be checked at 1440, 1024, 768, and 390 px against the matching screenshots.
7. **Accessibility baseline.** Semantic HTML, alt text from DB, keyboard-navigable admin, focus rings, `prefers-reduced-motion` respected.
8. **Performance.** `next/image` for all images, font preloading via `next/font`, no layout shift, Lighthouse ≥ 90 on all four categories for the home page.
9. **Secrets** live in `.env.local` / Vercel env vars only. Never commit them. Keep `.env.example` current.
10. **Small, reviewable commits** — one per task, conventional-commit messages.

## 5. Working method
For each phase in `docs/06-BUILD-PLAN.md`:
1. Produce an **Implementation Plan** artifact and wait for approval before large changes.
2. Build.
3. Run `pnpm lint && pnpm typecheck && pnpm build`. Fix everything.
4. Do NOT use the browser agent, screenshots, or visual comparison to verify UI work — the owner verifies the UI directly. Verify via `pnpm lint`, `pnpm typecheck`, `pnpm build`, `pnpm format:check`, `pnpm db:verify`, plus non-browser tests (`scripts/tests/` exercising the service/DB layer and HTTP-level `fetch` checks against a production build where useful).
5. At the end of each phase, write `docs/MANUAL-TEST-<phase>.md`: a short numbered checklist of exactly what the owner should click and what they should see. Keep reports short (30 lines or fewer): what was built, test results, anything unresolved, what is needed from the owner.

## 6. Definition of done (per phase)
- Acceptance criteria in the build plan are all met
- Lint, typecheck, and build pass
- No TODO/FIXME left without a ticket line in `docs/BACKLOG.md`
- Service/DB layer tests and HTTP checks (where applicable) pass and clean up after themselves
- `docs/MANUAL-TEST-<phase>.md` written for the owner's UI check

## 7. Commands
```bash
pnpm dev            # local dev
pnpm build          # production build
pnpm lint
pnpm typecheck
pnpm db:generate    # drizzle-kit generate
pnpm db:migrate     # apply migrations
pnpm db:seed        # seed from src/db/seed/
pnpm db:studio
```

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
