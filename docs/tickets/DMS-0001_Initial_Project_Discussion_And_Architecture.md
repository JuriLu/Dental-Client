# DMS-0001 — Initial Project Discussion And Architecture

| | |
|---|---|
| Ticket | DMS-0001 |
| Date | 2026-12-11 |
| Covers | Phase 0 (decisions + mock backend) and Phase 1 (app skeleton, design system, i18n, auth, dashboard) of `PLAN.md` |
| Version | none → **0.1.0** (initial; see §7) |
| Status | Implemented and verified on web (headless browser). **Not yet checked on a real Android device / first APK.** |

## 1. Summary

ManaDent is a dental-clinic admin tool for one user. This ticket covers the first conversation (idea, platform
choice, scope, design direction), the mock backend with a documented API, and the first runnable version of the
app: login, role-less single-admin session, a live dashboard, navigation for web and Android, a design system,
and full English/Italian/Albanian translation. Patients, appointments, clinic setup, services and invoices are
placeholders for later phases.

## 2. Discussion and decisions

**Request:** one codebase for web + mobile, installable without any store, only the owner uses it. Features:
add patients, add appointments, set up clinic details, generate a pro-forma invoice PDF from a list of services.
Design inspired by a purple mobile app and a green web app (screenshots in `Mobile-Version/`, `Web-Version/`) and
dentalclinicapp.com — but simpler and with its own look. Backend later on MongoDB (free tier); this folder is front-end only.

| # | Decision | Chosen | Why |
|---|---|---|---|
| 1 | Platform | **Expo (React Native) + Expo Router + TypeScript** | One codebase gives web + Android; APK via EAS without a store |
| 2 | Targets | **Android + web only** (no iOS) | iOS installs outside the App Store need a paid developer account |
| 3 | Look | Purple gradient brand | Owner choice |
| 4 | Languages | English, Italian, Albanian, chosen in Settings | Owner choice |
| 5 | Name | **ManaDent** | Owner choice |
| 6 | Invoice currency | **ALL or EUR, chosen per invoice** | Owner choice |
| 7 | Backend now | **json-server mock with OpenAPI docs** | Front-end can be built against a real HTTP contract before MongoDB exists |

**Assumptions (not explicitly confirmed — change if wrong):**
- No VAT line on invoices in v1.
- Web vs mobile differences as proposed in `PLAN.md` §4 (e.g. sidebar on wide web, native tabs on Android).

**Implementation choices made during Phase 1:**
- NativeWind dropped in favour of `StyleSheet` + tokens in `src/theme` (fewer moving parts, no build-time CSS layer).
- Settings pages live at `/more/clinic`, `/more/services`, `/more/preferences` (the "More" tab), not `/settings/*`.
- Tab label is "Calendar" (short) while the page title is "Appointments".
- Android allows cleartext `http://` so the APK can talk to the mock server over Wi-Fi. **Turn off once the backend has HTTPS.**
- Web is built as a single-page app (`web.output: "single"`): the host must rewrite unknown paths to `index.html`.
- Two garbled lines in `PLAN.md` §2 were repaired.

## 3. Architecture

```
┌──────────────────────────── Dental-Client (this repo) ───────────────────────────┐
│  Expo Router (src/app, routes only)                                              │
│        │ renders                                                                 │
│  Screens (src/screens)  ──uses──►  Components (src/components) ──►  Theme tokens │
│        │ hooks                                                                   │
│  TanStack Query ──► API client (src/lib/api) ──► fetch + bearer token            │
│  Auth context (src/lib/auth) · i18n (src/lib/i18n) · navigation helpers          │
└──────────────────────────────────────────┬───────────────────────────────────────┘
                                           │ HTTP  EXPO_PUBLIC_API_URL
                           ┌───────────────▼────────────────┐
                           │ Dental-Server (json-server 0.17 │   later: Node + MongoDB Atlas
                           │ + custom routes, OpenAPI 3)     │   implementing the same openapi.yaml
                           └─────────────────────────────────┘
```

**Layers and rules**
- **Routes (`src/app`)** only declare navigation and render a screen. No business logic, no shared code.
- **Screens (`src/screens`)** compose components and call hooks/queries. Screen-private pieces sit in a folder beside the screen (`screens/home/…`).
- **Components (`src/components`)** are reusable UI primitives with variants and token-based styling. Platform splits use `.web.tsx`.
- **`src/lib`** is the non-UI layer: API client, auth, i18n, navigation helpers, platform utilities.
- **Server state** is TanStack Query (30 s stale time, no retry on 4xx). **Session state** is the auth context. No global store was needed yet.
- **Auth:** login returns a bearer token → stored in SecureStore (Android) / localStorage (web); user cached in AsyncStorage for fast start; refreshed with `GET /me`. A 401 clears the session and shows "session expired".
- **Language:** stored on the user profile (`PATCH /me`), also cached locally so the login screen uses the last language. Device language is the first-run default.
- **Navigation:** root `Stack` with `Stack.Protected` (login vs app). Android → `NativeTabs` (Material). Web → headless `Tabs` with a gradient sidebar (≥ 1024 px) or bottom bar (narrow). Header is a gradient on narrow screens, white on wide.
- **Responsive:** `useBreakpoint()` → `wide` ≥ 1024, `medium` ≥ 768. Screen content is left-aligned with a max width on wide screens.

**Tech stack:** Expo SDK 58 · React Native 0.88 · React 19.3 + React Compiler · TypeScript 6 (strict) · Expo Router (typed routes) · TanStack Query · i18next + react-i18next + expo-localization · react-hook-form + zod 4 · date-fns · expo-linear-gradient · expo-symbols (Material Symbols) · expo-secure-store · AsyncStorage · expo-build-properties.

## 4. What exists, file by file

### Repo root (`Dental-Client/`)
| File | What it does / what was done |
|---|---|
| `app.json` | Expo config: name ManaDent, slug `manadent`, Android package `com.manadent.app`, web `output: single`, plugins (router, splash, localization, secure-store, build-properties with cleartext HTTP), typed routes + React Compiler. |
| `eas.json` | EAS build profiles `development` (dev client APK), `preview` (APK, sets `EXPO_PUBLIC_API_URL`), `production` (APK, auto-increment). |
| `package.json` | Dependencies and scripts; added `typecheck` and `export:web`; removed template `reset-project`/`ios`. |
| `tsconfig.json` | Strict TS, `@/*` → `src/*` alias, typed-routes support. |
| `eslint.config.js` | ESLint flat config using `eslint-config-expo`; plus (documentation step) `explicit-member-accessibility` and `member-ordering` rules for `src/**`. |
| `.env.example` | Documents `EXPO_PUBLIC_API_URL` (emulator `10.0.2.2`, phone = PC LAN IP). Copy to `.env.local` (git-ignored). |
| `README.md` | Replaced the template: run, demo login, phone/LAN, checks, SPA rewrite note, EAS APK steps, code map, i18n rule. |
| `PLAN.md` | Plan and phases; updated stack/folder sections and Phase 1 status; repaired garbled §2 lines. |
| `AGENTS.md` | Expo/RN agent rules from the template (unchanged). |
| `CLAUDE.md` | Loads `AGENTS.md` and `docs/INSTRUCTIONS.md` into every Claude session. *(DMS-0001, documentation step)* |
| `CHANGELOG.md` | Version history. *(documentation step)* |
| `docs/` | This documentation (index, instructions, tickets). *(documentation step)* |

### `src/app/` — routes (routes only)
| File | Purpose |
|---|---|
| `_layout.tsx` | Root: imports i18n, wraps QueryClientProvider → AuthProvider → navigator; holds the splash until the session is restored; `Stack.Protected` gates `(app)` vs `login`. |
| `login.tsx` | Renders the login screen. |
| `+not-found.tsx` | 404 screen. |
| `(app)/_layout.tsx` | Renders `AppShell` (tabs/sidebar). |
| `(app)/(home)/_layout.tsx`, `index.tsx` | Home tab → dashboard screen. |
| `(app)/appointments/*`, `patients/*`, `invoices/*` | Stack + placeholder "coming in phase 4 / 3 / 5". |
| `(app)/more/_layout.tsx`, `index.tsx` | "More" tab: profile + settings links. |
| `(app)/more/clinic.tsx`, `services.tsx` | Placeholders (phase 2). |
| `(app)/more/preferences.tsx` | Language selection. |
| `(app)/more/components.tsx` | Component gallery; redirects away outside development (`__DEV__`). |

### `src/screens/` — screen bodies
| File | Purpose |
|---|---|
| `login.tsx` | Gradient background, card, zod-validated email/password form, error banners, language chips, demo-login hint (dev only). |
| `home/index.tsx` | Dashboard: loading/error/empty states, composes the sections below, retry on error. |
| `home/hero.tsx` | Greeting, date, four day statistics, next patient with allergy banner. |
| `home/appointment-row.tsx` | One appointment row (time, patient, treatment, status badge). |
| `more.tsx` | More menu: profile card, settings links, sign-out (with confirm). |
| `preferences.tsx` | Language list; saves via `PATCH /me` with saved/failed feedback. |
| `component-gallery.tsx` | Visual catalogue of every component and variant (dev only). |
| `coming-soon.tsx` | Placeholder used by unbuilt features. |

### `src/components/` — reusable UI
| File | Purpose |
|---|---|
| `app-text.tsx` | Text with the typography ramp (`variant`). |
| `icon.tsx` | Material Symbols icon via `expo-symbols`. |
| `button.tsx` | Variants (primary/secondary/ghost/destructive), sizes, loading/disabled, pressed feedback. |
| `text-field.tsx` | Labelled input with error text and ref forwarding. |
| `card.tsx` | `Card` and `SectionCard` containers. |
| `badge.tsx`, `avatar.tsx`, `info-banner.tsx`, `empty-state.tsx`, `list-row.tsx` | Small shared pieces. |
| `gradient-background.tsx` | Brand gradient container. |
| `screen.tsx` | Page wrapper: scrolling, padding, max width, left-aligned on wide screens. |
| `app-shell.tsx` | Android navigation: `NativeTabs`. |
| `app-shell.web.tsx` | Web navigation: headless tabs with gradient sidebar (wide) or bottom bar (narrow), settings links, user block. |
| `index.ts` | Barrel export. |

### `src/lib/` — non-UI layer
| File | Purpose |
|---|---|
| `api/client.ts` | `API_URL`, `ApiError` (class with explicit modifiers; status, code, field errors, `isNetworkError`), `apiRequest<T>()`, token holder, 401 handler. |
| `api/endpoints.ts` | `authApi` (login, logout, me, updateMe), `dashboardApi`. More endpoints arrive per phase. |
| `api/query-client.ts` | Shared `QueryClient` and `queryKeys`. |
| `auth/auth-context.tsx` | `AuthProvider`/`useAuth()`: status, user, `signIn`, `signOut`, `updatePreferences` (optimistic, rolled back on error), session restore, expiry. |
| `auth/token-storage.ts` / `.web.ts` | Token persistence: SecureStore on Android, localStorage on web. |
| `i18n/index.ts` | i18next instance, language list, `setLanguage`, `restoreLanguage`, device-language detection. |
| `i18n/locales/{en,it,sq}.ts` | Translations. `en` defines the key shape; the others must match (compile-time). |
| `i18n/use-formatters.ts`, `format.ts` | Locale-aware date, time and money formatting. |
| `i18n/i18next.d.ts` | Typed translation keys. |
| `navigation/tabs.ts` | Tab and settings-link definitions shared by Android and web shells. |
| `navigation/stack-options.tsx` | Header options (gradient on narrow, white on wide). |
| `confirm.ts` / `confirm.web.ts` | Confirmation dialog (`Alert` on Android, `window.confirm` on web). |

### Other `src/`
| File | Purpose |
|---|---|
| `types/api.ts` | TypeScript types mirroring `openapi.yaml` (User, Clinic, Service, Patient, Appointment, Dashboard, Invoice…). |
| `theme/colors.ts`, `tokens.ts`, `index.ts` | Brand colours, spacing, radius, typography, shadows. Single source for design values. |
| `hooks/use-breakpoint.ts` | `{ width, wide, medium }` from window size. |

### `../Dental-Server/` — mock backend
| File | Purpose |
|---|---|
| `server.js` | json-server 0.17 plus custom middleware/routes (auth, validation, ids/timestamps, patient codes, invoice numbering/totals, dashboard) mounted under `/api`; serves `/docs` and `/openapi.yaml`. |
| `seed.js` | Generates demo data in `db.json` (dates relative to today). |
| `openapi.yaml` | The API contract (OpenAPI 3). **Must be kept in sync with `server.js` and `src/types/api.ts`.** |
| `db.json` | Runtime data (git-ignored). |
| `README.md` | Server usage and behaviours. |

## 5. Running the backend (for now)

```bash
cd Dental-Server
npm install            # first time
npm start              # http://localhost:3001  — creates db.json with demo data on first run
npm run dev            # restart on server.js / openapi.yaml change
npm run reset          # wipe and re-seed demo data
```
- Swagger UI: `http://localhost:3001/docs` (Authorize with the token from `POST /api/auth/login`). Contract: `/openapi.yaml`. Base URL: `/api`.
- Demo login: `admin@manadent.local` / `admin123`.
- Env: `PORT` (3001), `HOST` (0.0.0.0), `AUTH=off` to skip the token check while debugging.
- Behaviour beyond plain json-server: bearer-token auth; 400 validation errors `{ error, message, fields }`; server-set `id/createdAt/updatedAt`; patient codes `P-0001…`; patient DELETE refused (409) if appointments/invoices exist; per-currency service prices `{ ALL, EUR }`; appointment end > start; invoice number `PF-YYYY-0001`, server-computed totals, frozen patient/clinic snapshots; `GET /api/dashboard?date=`.
- Not for production: JSON file storage, plain-text passwords, unsigned tokens.

## 6. Running the app and verifying

```bash
cd Dental-Server && npm start          # terminal 1
cd Dental-Client
cp .env.example .env.local             # first time (phone: use the PC's LAN IP)
npx expo start                         # terminal 2 — press w for web, a for Android emulator
npm run typecheck && npx expo lint     # checks
```
APK: `npx eas-cli@latest login`, `init`, put the PC's LAN IP into `eas.json` → `preview.env.EXPO_PUBLIC_API_URL`, then
`npx eas-cli@latest build -p android --profile preview`.

**Checks run for this ticket**
- `tsc --noEmit`: pass. `expo lint`: 0 errors, 0 warnings. `expo-doctor`: 20/20.
- `expo export` for web and Android: both bundle.
- Headless Edge against the mock API (phone + desktop widths): login, session restore, live dashboard, sidebar/bottom bar, More, Preferences, placeholders, 404, switching to Albanian saved via `PATCH /me` and translated the whole UI (reverted afterwards). No console errors.
- **Not verified:** a real Android device/emulator (NativeTabs, gradient header, SecureStore), and the last visual tweak (left-aligned content on wide screens) was not re-screenshotted.

## 7. Version

`none → 0.1.0`. Reason: first feature set (Phases 0–1) in pre-release (`0.x`); `package.json` and `app.json` set to `0.1.0` (the Expo template had `1.0.0`). First real use will be `1.0.0`. See `docs/INSTRUCTIONS.md` §6.

## 8. Open points and follow-ups

- Owner to review the look on web and on a phone (APK) — Phase 1 is complete only after approval.
- Authorize the Expo MCP server (`/mcp`) — optional; the Expo skills work without it.
- Project is in OneDrive: `node_modules` syncing is slow; consider moving it or excluding the folder.
- Nothing is committed yet; `Dental-Server` is not a git repository.
- Existing code is functional/React-style; the OOP guidance (instructions §4.3) will be applied to the non-UI layer
  (API client, token storage, errors) in the phase that next touches it.
- Disable cleartext HTTP once the real backend is on HTTPS.
- Next: Phase 2 (clinic setup & services) after approval.
