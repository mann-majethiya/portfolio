# Manual Test Checklist — Phase 6c (Pages & Section Editor)

1. Sign in at `/admin/login` and click **Pages** in the sidebar.
   - See the `Home` row (`/`, `published`, `7` sections) with **Edit** and no **Delete** button.
2. Click **+ New page**, try slug `admin` or `video-editing` → confirm error; try valid slug `sandbox-test` with title `Sandbox Test` → redirects to `/admin/pages/<id>`.
3. On the new page, click **+ Add section** and verify all 7 registry types appear with labels and short descriptions.
4. Add **Hero** and **About** sections; drag one above the other using the drag handle (or `Space` + Arrow keys) → toast confirms order saved; reload and verify order persists.
5. Toggle the visibility switch on **About** → row shows `Hidden` badge and dimmed border.
6. Click **Edit** on **Hero** → drawer opens; change **Headline**, set **Anchor ID** to `sandbox-hero`, click **Save Hero** → toast confirms save.
7. Click **Duplicate** on **Hero** → a second Hero row appears directly below with anchor `#sandbox-hero-copy`.
8. Open the **Page & SEO** tab → verify **Slug** is editable for custom pages (and locked read-only on `Home`); set SEO title, description, optional OG image, toggle `Noindex`, click **Save Page & SEO**.
9. Return to `/admin/pages`, open **Home** → **Edit** on **About** → change **Anchor ID** temporarily → verify warning lists matching links from `Settings` (do not save unless intended).
10. Delete the `Sandbox Test` page from `/admin/pages` using the confirmation dialog → confirm it disappears from the list.
