# Deploy Hisham’s portfolio (free: Netlify + Render + Supabase)

- **Netlify** hosts the public website (static files).
- **Render** runs the backend: admin dashboard at `/admin/`, login, and the content API.
- **Supabase Storage** keeps your content and uploads. Render's free disk is erased on every restart, so content cannot live there.

Push this folder to a private GitHub repository first. `.gitignore` already excludes `node_modules`, `dist`, `backup` and `local-data`.

## 1. Supabase (storage)

1. Create a free project at supabase.com.
2. Storage → New bucket → name `portfolio`, **Private** (do not make it public).
3. Project settings → API: copy the **Project URL** and the **service_role** key. Keep the key secret. It goes only into Render.

## 2. Admin password

```powershell
node scripts/make-auth.mjs
```

Run this locally without arguments, in a private terminal. Store the generated password in your password manager. Copy only the `PORTFOLIO_AUTH` value into Render. The new `v2:` format uses PBKDF2-HMAC-SHA256 with 600,000 iterations. Existing credentials work unchanged at the old cost until you rotate them. Deploy the updated server before rotating. An older server cannot read v2 credentials.

### Enable an authenticator app (recommended)

1. Generate a 32-character Base32 secret locally in a private terminal using the command below. Save a secure recovery copy. Never put it in GitHub, Netlify, build logs or a public environment variable.
2. Add a time-based entry to your authenticator app with this key. Use SHA-1, six digits and a 30-second period.
3. Set `PORTFOLIO_TOTP` on the Render backend only, using the same uppercase key without spaces. Redeploy and confirm that sign-in asks for a code. Setting or changing the key invalidates current sessions. The server allows one step of clock drift and records accepted steps to prevent reuse.
4. If you lose your authenticator, use your recovery copy or replace the key through your secured Render account. Rotate the password too. Protect Render and GitHub with MFA.

```sh
node -e "const b=require('node:crypto').randomBytes(32); console.log(Array.from(b,n=>'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'[n%32]).join(''))"
```

Omitting `PORTFOLIO_TOTP` keeps password-only access. A present but malformed key blocks sign-in. A rollback to code without MFA removes this protection.

The single admin account allows eight failed or pending sign-ins per source and 24 overall in a rolling ten-minute window. Missing source addresses share a limit. Successful logins release only their own reservation. Existing sessions remain usable during throttling. Keep one Render instance because the Supabase write queue runs in one process. Before scaling, move conditional updates to a transactional store. Check sign-in, logout and draft publication with a private staging bucket before release.

## 3. Render (backend)

1. New → Blueprint, choose the repository (it reads `render.yaml`). Or New → Web Service with build command `npm ci --include=dev --ignore-scripts && npm run build`, start command `npm start`, health check `/healthz`, and `NODE_VERSION=24`.
2. Set the environment variables:

| Variable | Value |
| --- | --- |
| `SUPABASE_URL` | Supabase Project URL |
| `SUPABASE_SERVICE_KEY` | Supabase service_role key |
| `SUPABASE_BUCKET` | `portfolio` |
| `PORTFOLIO_AUTH` | value from step 2 |
| `FRONTEND_ORIGIN` | your Netlify address, e.g. `https://hisham.netlify.app` (add after step 4) |

3. Deploy. Note the address, e.g. `https://hisham-portfolio-api.onrender.com`.

## 4. Netlify (frontend)

1. Add new site → Import from Git, same repository. `netlify.toml` sets the build.
2. Site settings → Environment variables: `VITE_API_URL` = the Render address (no trailing slash).
3. Deploy. Then put the Netlify address into Render's `FRONTEND_ORIGIN` and redeploy Render.

## Using it

- Public site: your Netlify address.
- Admin: `https://<render-address>/admin/` (Netlify's `/admin` forwards there). Sign in as `hisham`, save a draft, preview, publish. Changes appear on the Netlify site within about 30 seconds.
- Free Render sleeps after 15 minutes idle and takes about a minute to wake. The Netlify site shows the built-in content for up to 6 seconds, then falls back to it if the backend is still asleep. To avoid this, ping `https://<render-address>/healthz` every 10 minutes with a free monitor such as UptimeRobot.

## Restoring the old content

`backup/snapshot-v1.json` is your exported live content and draft. After the first deploy, upload it to the Supabase `portfolio` bucket as `studio/snapshot-v1.json` (Storage → portfolio → create folder `studio` → Upload). Do this before the first edit in the admin. Upload any files from `backup/media/` as `media/<filename>`.

## Local test

`node scripts/portable.mjs` runs everything locally on `http://127.0.0.1:4637/` with a temporary admin password. Never expose it.

## Checks before release

```powershell
npm ci --ignore-scripts
npm run build
node --test scripts/*.test.mjs
```

## If something goes wrong

- **Admin sign-in shows 503** — `PORTFOLIO_AUTH` is missing or malformed. Rerun step 2.
- **Site shows default content only** — `VITE_API_URL` is wrong or the backend is asleep. Open `<render-address>/api/public/content`.
- **Content reset** — the bucket name or Supabase key differs from before. Check the Render variables.
- **Rotate access** — run step 2 again, replace `PORTFOLIO_AUTH`, redeploy. Old sessions stop working.
