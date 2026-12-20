# Manual Test Checklist — Phase 8 (Hardening & Revision History)

1. Open the public site (`/`) and `/video-editing` with the **browser DevTools Console** open.
   - Confirm the site loads normally and note **any** `Content-Security-Policy` report-only violation messages (if any appear, copy them back so we can tighten directives before setting `CSP_ENFORCE=true`).
2. Sign in at `/admin/login` and open `/admin/settings`, `/admin/pages`, `/admin/disciplines`, `/admin/projects`, and `/admin/history` with the Console open.
   - Report any CSP report-only warnings on admin pages, media uploads, or YouTube thumbnail previews.
3. Make a small edit (e.g. tagline in Settings), click **History** → confirm the revision appears with timestamp, `update`, and your email.
4. Click **Download content backup** in `/admin/settings` → confirm a `portfolio-backup-YYYY-MM-DD.json` file downloads containing your content tables and **no** `admin_users` or password hashes.
5. Delete a test project or section → visit `/admin/history` → confirm it appears under **Recently deleted** → click **Restore** → confirm it comes back cleanly.
6. Confirm an unknown admin route (e.g. `/admin/does-not-exist`) shows the neutral admin 404 page with a link back to Dashboard.
