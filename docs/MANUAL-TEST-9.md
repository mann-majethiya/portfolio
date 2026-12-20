# Manual Test Checklist — Phase 9 (SEO, Performance, A11y & Polish)

Run these quick visual/interactive checks on the **deployed Vercel site** (or local `pnpm build && pnpm start`):

1. **Tab icon & Apple touch icon:** Open `/` and a discipline page — verify the browser tab shows the dark `M.` icon with the orange dot (no broken/default globe icon, and no `/favicon.ico` 404 in DevTools Network).
2. **OG preview in a link-sharing tool:** Paste your deployed URL (and `/video-editing`) into a link preview checker (e.g. opengraph.xyz, LinkedIn Post Inspector, or Slack/WhatsApp) — verify the 1200×630 dark card with the orange vertical slab, Anton title, and tagline renders properly.
3. **Unknown URL 404:** Visit `/some-random-missing-page` in a fresh tab — verify you see the on-brand dark 404 page and DevTools Network shows HTTP `404` on the very first load.
4. **Canonical redirects:** Visit `/VIDEO-EDITING` and `/video-editing/` — verify both redirect (308) to `/video-editing`.
5. **Deep-link reveal & print:**
   - Open `/#contact` directly in a new tab and refresh mid-page — verify no section stays invisible.
   - Open Print Preview (`Ctrl+P`) — verify the floating nav bar is hidden and all sections appear visible.
6. **Reduced motion toggle:** Enable "Reduce motion" in your OS accessibility settings (or DevTools Rendering → `prefers-reduced-motion: reduce`), reload `/`, and verify hero elements and below-fold sections appear cleanly without distracting movement.
7. **Keyboard-only navigation:**
   - On `/`: press `Tab` first — verify the orange **Skip to content** button appears top-left and jumps to `<main>` when pressed. Continue tabbing through nav links, buttons, and project tabs (arrow keys switch tabs) — verify every focused control shows a clear orange focus ring.
   - On `/video-editing`: tab through nav, video preview play button, and footer `ALL DISCIPLINES` pill.
   - On `/admin/login`: tab through email, password, and Sign in button — verify clear focus rings and readable neutral contrast.
8. **PageSpeed Insights (post-deploy):** Run Lighthouse / PageSpeed Insights on `/` and `/video-editing` (mobile & desktop) to confirm scores (90+ target on mobile home).
