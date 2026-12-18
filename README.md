# Hisham’s portfolio

## Owner guide

Visitors can view the published portfolio, phone number, email and CV without signing in. Open /admin/ to manage it with your private username and password. Never share your editor login. Sign out from the dashboard. Sessions expire after four hours. Choose a section. Save draft persists changes privately across your devices. Open Preview to review them. Publish changes applies the whole draft immediately to the existing audience. Discard draft removes all pending edits. Delete removes an entry from the draft, and takes effect on the portfolio after publishing. If you get a conflict warning, copy unsaved text and reload the latest draft.

Use Projects to add, edit, reorder or remove wheel cards. Keep published URL slugs stable. Use Research for paper PDFs, external HTTPS links and cover images. Awards and Certificates accept document PDFs, images and verification links. The CV section replaces both CV downloads together. Use PNG, JPEG or WebP up to 6 MB and PDF up to 15 MB. Uploaded objects are private until referenced by published content. Removing their references hides them from visitors. It does not purge underlying objects from storage.

## Development

Run npm ci using Node 24, then npm run dev. Rebuild and restart after edits. The local preview uses an in-memory test bucket and a temporary local password only on loopback. Never expose or deploy the local preview server.

The backend build (scripts/build-worker.mjs) emits dist/server/index.js, which server/render.mjs runs on Render with Supabase Storage. The static frontend is built with npm run build:web and hosted on Netlify. See DEPLOYMENT.md. Configure PORTFOLIO_AUTH as a Render environment variable. Generate it with node scripts/make-auth.mjs. Replace it and redeploy to rotate access and invalidate sessions. Uploaded objects stay in the private Supabase bucket. This private export includes a copy of the live content and draft in backup/. See START HERE.txt for the local launcher and restore instructions. The initial data files are defaults for a fresh bucket. Once a snapshot exists, edit the portfolio through /admin/ on the Render address.

## Content

- Edit the introduction, education, skills, phone and email in src/main.tsx. Contact uses mailto and tel, with a clipboard shortcut.
- The initial project list is in src/catalog.mjs. Add a repo field such as `repo: "https://github.com/owner/repository"` to a project only when you have its actual URL. Omitting the field shows “Repository coming soon” in the dialog and individual page. The GitHub profile appears in Contact and the footer.
- The Worker serves project URLs from published records. Keep each slug unique and stable for shared links. The gallery uses src/rings.mjs to balance the visible projects across rotating rings. Each holds up to eight projects. With nine projects the inner ring holds four and the outer holds five. New slugs get an initials illustration by default. Hover or focus for a preview, then click, tap or press Enter for the full dialog. Use Try demo to open an interactive page or View project for entries without a demo. Drag or swipe to turn the rings. Reduced motion starts paused. All projects appear together. The cards travel along a circular path with their angle fixed at zero.
- The skills examples in src/main.tsx link to projects by name. Project popups use SVG concept illustrations. Five project pages include small interactive examples.
- Replace public/Hisham-CV.pdf with your approved CV if available. This version summarizes the supplied portfolio. Verify the project descriptions and contact information before public release.
- The homepage introduction and section entrances are in src/landing.ts and src/landing.css. Direct section links, back navigation and reduced motion skip the intro. Scroll, touch or keyboard input dismisses it immediately.
- The homepage Projects section (#work) and the standalone gallery use src/day-night.css. Night and day versions of each card are clipped at the screen midpoint using the same horizontal position that places the card. Change the two illustration variants in src/Work.tsx or src/FoodArt.tsx.
- General styling lives in src/style.css, src/carousel.css and src/projects.css. Fraunces and Plus Jakarta Sans are local with their license files in public.

Run `node --test scripts/*.test.mjs` after building to check gallery layout, access controls and file publication.

## Interactive examples

The registry in `src/Playground.tsx` maps each project slug to a standalone browser demo. The cart, task board, visual settings and rate limit are local examples. No network requests or transactions are made by these examples.

The research demos in `src/ResearchLab.tsx` use synthetic data or illustrations, independent of the actual studies. Keep the example labels until replacing these with approved results. New research entries fall back to the selected artwork.

Use Ctrl+K or Command+K to find work by name, technology or research method. The header search also works on touchscreens. Choosing a topic in Contact pre-fills the subject in the email link. The visitor sends the email from their own mail app.

## Animation

The greeting and desk clips play at normal speed and loop while visible. Each pauses out of view and starts again on re-entry from either direction. Scrolling inside a section never changes playback time. The player and timeline still allow manual pause, resume and seeking. Reduced motion leaves each clip on its poster until enabled.

The full recordings are in originals. The greeting uses the first 23 frames and returns to the initial pose. The desk loop starts at frame 132, includes the coffee break and goodbye, and returns to the keyboard. Each has a smaller mobile variant. Use silent H.264 at 24 fps with yuv420p and faststart for replacements. The range controls read the duration from the media.

## Type

The six main sizes are defined in src/style.css as label, body, lead-size, sub, section and title. The smallest project tiles fit their text to the orbit radius.

