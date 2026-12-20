# 01 — Product Requirements

## 1. Goal
Replace the Framer-hosted portfolio with a self-owned Next.js site on Vercel that:
1. Looks and behaves the same as the Framer site.
2. Is fully editable through a private admin panel.
3. Lets the owner add new content (projects, sections, pages) without developer help.

## 2. Users
- **Visitor:** views the portfolio, opens projects, contacts the owner. Anonymous.
- **Owner (admin):** one person. Logs in, edits everything, reads messages.

## 3. Scope

### 3.1 Public site (must match Framer)
- All pages and sections present in the Framer version, same order, same copy, same visuals.
- Same animations: page-load reveals, scroll-triggered reveals, hover effects, marquee/ticker, cursor effects, smooth scrolling, sticky nav behavior (whatever exists in Framer; catalogued in `04-DESIGN-SPEC.md`).
- Fully responsive with the same breakpoints Framer uses.
- Four discipline pages at the same URLs as Framer (`/video-editing`, `/graphic-design`, `/3d-art`, `/motion-design`). Projects are shown inline (home page and discipline pages); the Framer site has no per-project detail pages, so none in v1.
- Contact section with email, Instagram, LinkedIn and CV-download links, as in Framer. A contact form is optional and off by default.
- SEO: per-page title/description/OG image, sitemap.xml, robots.txt, canonical URLs, structured data (Person / CreativeWork).
- Custom 404 page that matches the design.

### 3.2 Admin panel (`/admin`)
- Secure login (see `05-ADMIN-PANEL.md`).
- Edit **site settings**: name, tagline, logo, favicon, OG image, social links, contact email, CV file, nav links, footer, SEO defaults. *(Theme/accent colour overrides are post-v1 — the design is tuned around the existing accent colour.)*
- Edit **every section** of every page: text, images, links, buttons, lists.
- **Reorder, show/hide, add, duplicate, delete** sections on a page.
- Full CRUD for **Disciplines, Projects, Skills groups**.
- **Add new pages** built from the same section types.
- Media library: upload, replace, rename, alt text, delete (with usage check).
- Draft / Published status with live preview before publishing.
- (Optional) Inbox for contact-form messages, only if the form is enabled.
- Changes appear on the public site within seconds of saving (on-demand revalidation).

### 3.3 Out of scope for v1
- Multi-user roles, comments, e-commerce, multilingual, visitor accounts.
- Visual drag-anywhere page builder (we edit via structured forms, with reorderable sections).

## 4. Functional requirements
| ID | Requirement |
|---|---|
| FR-1 | Public pages render from DB content; no hardcoded copy in components. |
| FR-2 | Owner can change any visible text or image from the admin without a deploy. |
| FR-3 | Owner can add a new project (title, description, brand/role, media tabs of images/YouTube/video, specs) and assign it to disciplines and to the home page group; it then appears there. |
| FR-4 | Owner can add a new section instance from a list of registered section types and place it on any page. |
| FR-5 | Owner can reorder items in any list via drag and drop. |
| FR-6 | Unpublished (draft) content never appears on the public site. |
| FR-7 | Admin routes and write APIs reject unauthenticated or non-allowlisted users. |
| FR-8 | Optional: if the contact form is enabled, submissions are validated, rate-limited, spam-protected, stored, and emailed. |
| FR-9 | All images are optimized and served with proper dimensions and alt text. |
| FR-10 | Seed script recreates the full current Framer content in a fresh database. |

## 5. Non-functional requirements
- **Performance:** Lighthouse ≥ 90 (all categories) on home and one discipline page, mobile profile.
- **Reliability:** public site keeps working from cached/static output even if the DB is briefly unavailable.
- **Security:** see `05-ADMIN-PANEL.md` §6.
- **Maintainability:** adding a section type touches one folder + one registry line.
- **Accessibility:** WCAG 2.1 AA for public site; keyboard-operable admin.

## 6. Acceptance criteria (launch gate)
1. Side-by-side with Framer at 1440 / 1024 / 768 / 390 px, no visible layout, spacing, typography, or color differences beyond sub-pixel rendering.
2. All animations catalogued in the design spec are implemented and feel equivalent.
3. Owner completes these tasks unaided in the admin: edit hero text; swap an image; reorder two sections; add a project; hide a section; publish a draft.
4. `pnpm build` passes; Lighthouse targets met; no console errors on any public page.
5. Deployed on Vercel with production env vars; domain connected (if chosen).
