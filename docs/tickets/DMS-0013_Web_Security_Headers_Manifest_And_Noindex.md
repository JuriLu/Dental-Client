# DMS-0013 — Web security headers, manifest and noindex (v1.0.1)

## 1. Summary
The web app is live on Cloudflare (Workers static assets): `https://sdc-management.saranda-dental-center.workers.dev`
(Cloudflare builds `master` with `npx expo export --platform web` + `npx wrangler deploy`; settings in `wrangler.jsonc`).
This ticket hardens it: security headers, no search-engine indexing, a web manifest and an iPhone home-screen icon.

## 2. Discussion & decisions
- Output is `web.output: "single"`, so `src/app/+html.tsx` is **not** used; the HTML shell is `public/index.html`
  (Expo template). Found out when a first attempt with `+html.tsx` changed nothing in the export.
- CSP: no inline scripts or eval exist in the export, so `script-src 'self'`. `style-src 'unsafe-inline'` is needed
  (react-native-web writes `<style>` tags). `img-src` allows `data:` (photos, logo) and `blob:`; `connect-src` allows
  only the hosted API. `object-src`/`frame-src` allow `blob:` so the PDF preview tab keeps working.
- COOP is `same-origin-allow-popups` (not `same-origin`) so the PDF preview tab the app opens keeps working.
- HSTS without `includeSubDomains`/`preload`: the host name is shared.
- The Android app is unaffected (headers are web only).

## 3. What changed
- `public/_headers` (new) — headers above; long cache for `/_expo/static/*` and `/assets/*` (hashed names).
- `public/robots.txt` (new) — disallow all. `X-Robots-Tag: noindex` and a robots meta tag as well.
- `public/index.html` (new) — Expo HTML template plus robots, apple-touch-icon, manifest, iOS web-app meta tags.
- `public/manifest.webmanifest`, `public/icon-192.png`, `public/icon-512.png`, `public/apple-touch-icon.png` (new)
  — made from `assets/images/icon.png`.
- `wrangler.jsonc` — added an empty `previews` block: Cloudflare's branch preview build runs `npx wrangler preview`, which failed
  without it on the first push of this ticket (production deploys were not affected).
- `package.json`, `app.json` — 1.0.1. `CHANGELOG.md`, `docs/README.md` updated.

## 4. How to run / verify
- `npm run check` — see the result in the chat. `npx expo export -p web` copies `public/` into `dist/`
  (`_headers`, manifest, icons present; `index.html` has the new tags).
- **Not verified:** the headers on the live site. Local `wrangler dev` failed on this machine (broken npx cache), so
  check after deploy: the browser Console shows no "Refused to …" CSP errors while using the app; PDF preview and
  download, photo/logo upload, login and language switch all work; `curl -I <url>` shows the headers.

## 5. Version
1.0.0 → 1.0.1 (hardening, no behaviour change).

## 6. Open points / follow-ups
- If a CSP error appears on the live site, loosen only the directive named in the error.
- Remaining Phase 7: CI/CD workflow, `expo-updates` + `runtimeVersion`, Dependabot/`npm audit`/CodeQL,
  accessibility pass, README install/update guide, Android production APK.
