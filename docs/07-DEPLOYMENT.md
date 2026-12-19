# 07 — Deployment

## 1. Services to create
| Service | Purpose | Notes |
|---|---|---|
| GitHub repo | source, Vercel auto-deploys | private repo is fine |
| Vercel project | hosting | connect the GitHub repo; site lives at `https://<project>.vercel.app` |
| Neon | Postgres | create via Vercel Marketplace or neon.tech; use the pooled connection string |
| Vercel Blob | media storage | create a Blob store on the Vercel project |
| Resend | contact email | only if the contact form is enabled |

No custom domain for now. If one is added later: Vercel → Domains, then update `NEXT_PUBLIC_SITE_URL`.

## 2. Environment variables (Vercel → Settings → Environment Variables)
Set for **Production** and **Preview** (use a separate Neon branch/DB for Preview):
```
DATABASE_URL
AUTH_SECRET            # openssl rand -base64 32
AUTH_TRUST_HOST=true   # if required by the installed Auth.js version on Vercel
BLOB_READ_WRITE_TOKEN
NEXT_PUBLIC_SITE_URL   # https://<project>.vercel.app
# only if the contact form is enabled:
RESEND_API_KEY
CONTACT_TO_EMAIL
```
`ADMIN_EMAIL` is only read locally by `pnpm admin:create`; it does not need to be set on Vercel.

## 3. First deploy sequence
1. Push to GitHub, import into Vercel, add env vars.
2. Run migrations against the production DB: `pnpm db:migrate` (locally with the production `DATABASE_URL`).
3. Run the seed once: `pnpm db:seed` (creates all current Framer content and uploads images to Blob).
4. Create the admin account: `pnpm admin:create` (prompts for a password of 12+ characters; use a password manager).
5. Deploy; open `/admin` and sign in.
6. Confirm `NEXT_PUBLIC_SITE_URL` matches the real URL (used for sitemap, canonical URLs, OG tags).

## 4. Ongoing workflow
- `main` → production. Feature branches → Vercel preview deployments (with a Neon branch DB).
- Schema changes: `pnpm db:generate`, commit the migration, run `pnpm db:migrate` with the deploy.
- Content changes are made in `/admin` and need **no deploy**.
- Lost admin password: run `pnpm admin:reset-password` locally against the production DB.

## 5. Backups
- Neon point-in-time restore (window depends on plan) plus a periodic `pg_dump` stored privately.
- Keep original images and videos in `design/assets/` and in a cloud drive; Blob is the serving copy.

## 6. Launch checklist
- [ ] Production env vars set; no secrets in the repo
- [ ] Migrations applied, seed complete, content matches Framer
- [ ] Admin login works; wrong password fails; lockout works
- [ ] All five URLs load: `/`, `/video-editing`, `/graphic-design`, `/3d-art`, `/motion-design`
- [ ] Anchor links work (#about, #disciplines, #technical-skills, #contact, #top)
- [ ] YouTube embeds load and play; project media tabs switch correctly
- [ ] CV download and email/Instagram/LinkedIn links correct
- [ ] Sitemap and robots correct; `noindex` on preview and admin
- [ ] OG image and favicon correct (test a social share preview)
- [ ] Lighthouse mobile ≥ 90 on home and one discipline page
- [ ] 404 page tested
- [ ] Owner walkthrough completed (see PRD §6, item 3)
- [ ] Hand-over notes: where each service account lives and who owns it
- [ ] Decide what happens to the Framer site: keep it until the new site is verified, then unpublish
