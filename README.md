# Portfolio Rebuild — Framer → Next.js + Admin CMS

Planning docs for building the full project with Google Antigravity.
Site being rebuilt: https://youthful-table-556828.framer.app/ (Mann Majethiya, multimedia designer).

## Contents
| File | Purpose |
|---|---|
| `AGENTS.md` | Standing rules for the agent. Goes in the repo root. |
| `docs/01-PRD.md` | What the product must do, scope, acceptance criteria |
| `docs/02-ARCHITECTURE.md` | Stack, folder structure, rendering and caching |
| `docs/03-DATA-MODEL.md` | Database schema, section registry, API surface |
| `docs/04-DESIGN-SPEC.md` | Framer design hand-off template (fill in) |
| `docs/05-ADMIN-PANEL.md` | Admin screens, behavior, security |
| `docs/06-BUILD-PLAN.md` | Phased plan with copy-paste prompts for Antigravity |
| `docs/07-DEPLOYMENT.md` | Vercel, Neon, Blob, env vars, launch checklist |
| `docs/08-SITE-CONTENT-INVENTORY.md` | What the current Framer site contains (pages, sections, copy, projects) |

## How to use
1. Create an empty repo folder and open it in Antigravity.
2. Copy `AGENTS.md` to the root and the `docs/` folder as-is.
3. Create the `design/` folder described in `docs/04-DESIGN-SPEC.md` and fill it (URL, screenshots, recordings, assets).
4. Run the phases in `docs/06-BUILD-PLAN.md` in order, pasting each prompt into the agent and approving each implementation plan.

## Decisions already made
- Admin login: **email + password** (single admin account, hashed passwords, lockout on repeated failures)
- Domain: **default `*.vercel.app`** for now (a custom domain can be added later)
- **No blog**
- Contact: same as Framer (email, Instagram, LinkedIn, CV link); a contact form is optional and off by default
- Site type: **design portfolio**, four disciplines (Video Editing, Graphic Design, 3D Art, Motion Design)

## Still to confirm
- [ ] Admin email address for the first account
- [ ] Is the Graphic Design / 3D Art / Motion Design pages' current "Curating." text meant as a placeholder until work is added? (see inventory)
- [ ] Analytics: Vercel Analytics, Google Analytics, or none?

## Local setup

### Prerequisites
- Node.js `>= 20` (pinned to `22` in `.nvmrc`)
- `pnpm` `10.33.0` (`packageManager` in `package.json`)

### Steps
1. Install dependencies:
   ```bash
   pnpm install
   ```
2. Copy the environment template when you are ready for Phase 2+:
   ```bash
   cp .env.example .env.local
   ```
   (Phase 0 does not require `.env.local` to lint, typecheck, build, or run `pnpm dev`.)
3. Start the local dev server:
   ```bash
   pnpm dev
   ```
   Open http://localhost:3000.

### Available scripts
```bash
pnpm dev                   # start local dev server
pnpm build                 # production build
pnpm start                 # serve production build
pnpm lint                  # run ESLint
pnpm typecheck             # run TypeScript type checks
pnpm format                # format files with Prettier
pnpm format:check          # check formatting with Prettier
pnpm db:generate           # generate Drizzle migrations
pnpm db:migrate            # apply Drizzle migrations
pnpm db:seed               # seed database
pnpm db:verify             # verify seeded database counts and assets
pnpm db:studio             # open Drizzle Studio
pnpm admin:create          # create the single admin account (interactive hidden password)
pnpm admin:reset-password  # reset admin password and clear lockout
```

### Admin setup
1. Ensure `AUTH_SECRET`, `DATABASE_URL`, and `DATABASE_URL_UNPOOLED` are set in `.env.local` (and optionally `ADMIN_EMAIL`).
2. Create the single admin account locally:
   ```bash
   pnpm admin:create
   ```
   The script reads `ADMIN_EMAIL` (or prompts for it), prompts twice for a password with hidden input (minimum 12 characters), hashes it with argon2id, and refuses to run if an admin account already exists.
3. Visit `/admin/login` to sign in. If locked out or if the password is lost, run `pnpm admin:reset-password` locally against the database.
