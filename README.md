# Hisham’s Portfolio

<img src="https://skillicons.dev/icons?i=react,ts,vite,nodejs,supabase,netlify" alt="React, TypeScript, Vite, Node.js, Supabase and Netlify" height="44">

[Visit the portfolio](https://shaikhhisham.netlify.app/) · [Local setup](#local-setup) · [Deployment](./DEPLOYMENT.md)

A personal site with a rotating project gallery, interactive demos and a private editor. Visitors can explore projects, search by technology and download published documents. The editor separates draft changes from the public site.

## Explore the site

| Feature | Try it | Source |
| --- | --- | --- |
| Project gallery | Drag or swipe the wheel, then open a project. Keyboard users can focus a card and press Enter. | [Project wheel](./src/ProjectWheel.tsx) |
| Interactive examples | Try a cart, task board or visual settings in the browser. The demos use local state. | [Playground](./src/Playground.tsx) |
| Quick search | Press Ctrl+K or ⌘K to find a project or technology. | [Quick find](./src/QuickFind.tsx) |
| Certificates | Select a thumbnail to see the full image alongside the option to download the document. | [Academic pages](./src/Academic.tsx) |
| Publishing | Save edits privately, check the preview and publish when ready. | [Studio](./src/Studio.tsx) |

## Local setup

Use Node.js 24 and npm. From a fresh checkout, run the following commands.

```bash
git clone https://github.com/shamsuzzamanhisham-alt/portfilio_hisham.git
cd portfilio_hisham
npm ci
npm run dev
```

Open [the site](http://127.0.0.1:4637/) or [the local editor](http://127.0.0.1:4637/admin/). The terminal prints temporary sign-in details for local testing. The preview runs on loopback and uses in-memory storage. Restarting resets local edits. Keep this test server local.

The development command builds the application before serving it. Stop the server and run the command again after source changes.

## How publishing works

```mermaid
flowchart LR
    V[Visitor] --> N[Netlify site]
    N -->|Published content| R[Render API]
    E[Owner editor] -->|Save or publish| R
    R --> S[(Supabase Storage)]
```

The [Render server](./server/render.mjs) runs the built [application handler](./worker/index.js). [Supabase Storage](./server/supabase-bucket.mjs) holds documents and content snapshots. The static frontend is built separately for Netlify.

<details>
<summary><strong>Owner guide</strong> · Drafts, media and access</summary>

- Sign in at `/admin/` on the backend host. Sign out when finished. Sessions expire after four hours.
- **Save draft** keeps changes private. **Preview** shows the draft. **Publish changes** publishes the entire draft. **Discard draft** removes pending edits. If you see a conflict, copy unsaved text and reload the latest draft before editing again.
- Keep project slugs stable so existing links keep working. Removing an entry affects the public site after publication.
- Upload PNG, JPEG or WebP images up to 6 MB and PDFs up to 15 MB. Files become public when referenced by published content. Removing all public references hides the file without purging the stored object.
- Check both CV download links after replacing the CV. Verify contact details and document contents before publication.
- Follow the [deployment guide](./DEPLOYMENT.md) for host configuration. Generate the editor authentication value using `node scripts/make-auth.mjs`. Keep it in the host environment, never in Git. Rotate it by replacing the value and redeploying.

</details>

<details>
<summary><strong>Development notes</strong> · Content, motion and styling</summary>

- The [homepage](./src/main.tsx) contains the introduction, education, skills and contact details. The [catalog](./src/catalog.mjs) seeds fresh storage. Once a snapshot exists, use the editor to manage the published project list.
- [Ring layout](./src/rings.mjs) distributes projects around the gallery. The [day and night styles](./src/day-night.css) control the split illustrations. The [landing sequence](./src/landing.ts) respects reduced motion and direct section links.
- [Motion controls](./src/Motion.tsx) pause clips outside the viewport. Use silent H.264 at 24 fps with yuv420p and faststart for replacements. Source clips are in [originals](./originals).
- [Global styles](./src/style.css) define typography. The fonts and their licenses are in [public](./public).

</details>

## Checks and builds

Run these commands from the repository root with a shell that expands wildcards.

```bash
npm run typecheck
npm run build
node --test scripts/*.test.mjs
```

The tests cover [gallery layout](./scripts/rings.test.mjs), [access](./scripts/access.test.mjs) and [publication controls](./scripts/security.test.mjs). For deployment, `npm run build:web` prepares the Netlify frontend and `npm start` runs the configured Render server after the backend build.
