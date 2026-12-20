# Manual Test Checklist — Phase 6d (Draft/Publish & Preview)

1. Open `/admin` Dashboard → confirm **Draft pages** appears alongside Published projects, Draft projects, Disciplines, and Sections.
2. Go to `/admin/pages` → confirm **Home** shows `Preview` and `View live` (no `Unpublish` button).
3. Create a new page (title `Preview Check`, slug `preview-check`) → lands on editor with status `draft`.
4. Add a **Hero** section and a hidden **About** section (toggle About's visibility off).
5. Click **Preview** → opens `/preview/<pageId>` with the amber fixed banner **"Preview, not public"**.
   - Only **Hero** is visible by default.
   - Click **Show hidden sections** → **About** appears dimmed with a dashed amber outline and label.
   - Click **Back to editor** to return.
6. Verify `/preview-check` in a logged-out/incognito tab returns **404** and `/preview/<pageId>` redirects to `/admin/login`.
7. Back in the editor, click **Publish** → status badge changes to `published` (any missing-alt or zero-visible-sections warnings display in an amber banner without blocking publish).
8. Click **View live** → `/preview-check` loads publicly with your content; check `/sitemap.xml` includes `/preview-check`.
9. Click **Unpublish** → status returns to `draft`; confirm `/preview-check` is removed from `/sitemap.xml`.
10. Delete `Preview Check` from `/admin/pages`.
