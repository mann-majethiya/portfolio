# Manual Test Checklist — Phase 7 (Skills, Disciplines & Projects)

1. **Skills (`/admin/skills`):**
   - Drag two skill groups to reorder → toast confirms order saved; reload and check persistence.
   - Click **+ Add skill** on a **bars** group → verify the `0–100%` slider is shown; on the **AI chips** group → verify no slider is shown.
   - Click **Delete** on a group → confirm dialog lists the child skills that will be deleted; cancel out.
2. **Disciplines (`/admin/disciplines`):**
   - Open **Edit** on a discipline → verify slug warning mentions public URL & home link, and **Projects in this discipline** shows a sortable list with **Add** / **Remove**.
   - Create a temporary discipline with **0 projects** and an empty-state message → verify `/<slug>` shows your empty-state link and the home Disciplines section shows the new row.
   - Try creating a discipline with slug `admin` or an existing page slug → confirm validation rejects it.
   - Delete the temporary discipline → confirm dialog notes project links are removed while projects are kept.
3. **Projects (`/admin/projects`):**
   - Test search and filters (`status`, `home group`, `discipline`).
   - Click **+ New project** → confirm `brandOrClient`, `roleNote`, `statusNote`, and `featured` are **not** shown; **Advanced: specs** starts collapsed.
   - Add a **YouTube** tab with an invalid URL → see inline error; paste a valid YouTube URL → see thumbnail preview.
   - Save as `draft` → verify it does **not** appear on `/` or its discipline page; change to `published` → verify it appears live.
   - Switch to **Home page order** tab → drag projects in **3D & Experiential** or **Motion & Video** → toast confirms saved.
   - Select the temporary project checkbox → **Delete** via bulk action bar and confirm cleanup.
