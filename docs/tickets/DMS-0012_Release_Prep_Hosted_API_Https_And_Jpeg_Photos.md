# DMS-0012 — Release prep: hosted API, HTTPS only, JPEG photos, "starting the server" notice (v1.0.0)

## 1. Summary
First step of Phase 7 (Polish & ship). The app now targets the hosted API (`https://manadent-api.onrender.com/api`) in
the `preview` and `production` EAS profiles, refuses plain `http://` outside development, switches Android cleartext
traffic off for those builds, saves patient photos as JPEG, and tells the user when the free-tier server is waking up.
Expo SDK 58 patch packages were updated first. The version goes to **1.0.0** (owner's decision).

## 2. Discussion & decisions
- The free Render instance sleeps; the first request can take about a minute. Decision: a request still pending after
  4 s shows a spinner toast, and the request time limit grows from 15 s to 75 s.
- Web hosting name chosen: Cloudflare Pages project `sdc-management` (`sdc-management.pages.dev`). Not created yet.
- Version: the owner asked to go straight to `1.0.0` (the backend note said 0.8.0, which was already used).
  Assumption: Phase 7's remaining work (polish, CI, update channel) ships under 1.0.x.
- Logos and signatures stay PNG (transparent backgrounds); only photos become JPEG (smaller, the Atlas free tier is 0.5 GB).

## 3. What changed
**Root**
- `app.config.ts` (new) — extends `app.json`; adds `expo-build-properties` with `usesCleartextTraffic` = `false` when
  `EAS_BUILD_PROFILE` is `preview` or `production`, `true` otherwise (local dev uses `http://` on the LAN).
- `app.json` — version 1.0.0; removed the hard-coded `expo-build-properties` plugin entry.
- `eas.json` — `preview` and `production` set `EXPO_PUBLIC_API_URL` to the hosted HTTPS API (replaces the LAN address).
- `package.json` / `package-lock.json` — version 1.0.0; `expo` ~58.1.3, `expo-router` ~58.1.0, `@expo/ui` ~58.1.2.

**`src/lib/api/`**
- `fetch-http-client.ts` — `REQUEST_TIMEOUT_MS` 75 000; new `SLOW_REQUEST_MS` (4 000) and `onSlowChange` option, called
  with `true` when the first request turns slow and `false` when none is left.
- `server-starting-notice.ts` (new) — `createServerStartingNotice(center, message)`: spinner toast while slow.
- `require-secure-api-url.ts` (new) — throws if the URL is not `https://` and the build is not development.
- `index.ts` — wires both into `API_URL` / `httpClient`.

**`src/lib/media/pick-image.ts`, `src/components/image-field.tsx`** — new `format` option (`jpeg` default, quality 0.8;
`png`). `src/screens/clinic/clinic-form.tsx` passes `format="png"` for the logo and the signature.

**`src/lib/i18n/locales/{en,it,sq}.ts`** — `common.serverStarting`.

**Tests** — `fetch-http-client.test.ts`, `server-starting-notice.test.ts`, `require-secure-api-url.test.ts`,
`pick-image.test.tsx`.

## 4. Architecture / design notes
- The "slow" signal lives in the HTTP client (counts slow requests, so parallel requests give one toast); the toast
  wiring is injected, keeping the client UI-free.
- `app.config.ts` receives the static `app.json` as `config`; only the build-dependent bit lives there.

## 5. How to run / verify
- `npm run check` — clean: `tsc`, `expo lint`, Vitest 317 passed, Jest 386 passed.
- `npx expo-doctor` — 20/20 checks passed. `npx expo config` shows cleartext `true` locally and `false` with
  `EAS_BUILD_PROFILE=production`.
- **Not verified:** on a device, a real EAS build, or against the live Render server.

## 6. Version
0.10.0 → **1.0.0**: owner's decision to release as 1.0.0 (see §2).

## 7. Open points / follow-ups
- Create the Cloudflare Pages project and tell the backend its origin for CORS.
- Rest of Phase 7: icons/manifest check, accessibility pass, `expo-updates` + `runtimeVersion`, CI/CD, security
  headers (`public/_headers`), security scanning, README for install/update.
- Photos saved earlier as PNG keep working; they are only converted if re-picked.
