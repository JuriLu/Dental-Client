# Saranda Dental Center — client

Dental clinic administration app for **Android (APK)** and **web**, built from one codebase with Expo SDK 58 and Expo Router.
See [PLAN.md](PLAN.md) for scope, decisions and phases. The API contract lives in `../Dental-Server/openapi.yaml`.

## Run it locally

```bash
# 1. Mock API (in ../Dental-Server)
npm install && npm start          # http://localhost:3001/api · docs at http://localhost:3001/docs

# 2. This app
npm install
cp .env.example .env.local        # set EXPO_PUBLIC_API_URL (see the comments in the file)
npx expo start                    # press w for web, a for an Android emulator
```

Demo login: `admin@manadent.local` / `admin123` (shown on the login screen in development).

### Testing on an Android phone

With the phone and the PC on the same Wi-Fi, run the API and `npx expo start`, then scan the QR code in Expo Go.
In development, a `localhost` API address is replaced by the address of the PC serving the app, so no setting is needed.
If it still cannot connect:

- Allow Node.js through Windows Firewall for your (private) network; the API listens on port 3001.
- Or connect by USB with USB debugging on: `adb reverse tcp:3001 tcp:3001` and `adb reverse tcp:8081 tcp:8081`, then `npx expo start --localhost`.
- An APK has no dev server: set `EXPO_PUBLIC_API_URL` to the PC's LAN address before building.

### Why the first start is slow in development

`npx expo start` builds an unminified bundle (about 11 MB for Android) the first time it is asked for. Later reloads use
the cache. To judge the real speed, use a production build: `npx expo start --no-dev --minify`, or an APK.

## Checks

```bash
npm run check                     # all three below — run before calling anything done
npm run typecheck                 # tsc --noEmit
npm run lint                      # expo lint
npm test                          # Vitest (pure logic, *.test.ts) + Jest (components, hooks, screens, *.test.tsx)
npm run test:unit                 # Vitest only (npm run test:watch while coding)
npm run test:ui                   # Jest only (npm run test:ui:watch)
npm run export:web                # static web build → dist/
```

The web build is a single-page app (`web.output: "single"`). Whatever hosts `dist/` must rewrite unknown paths to `index.html`; otherwise deep links like `/more/preferences` return 404 on reload. `npx expo serve` does not do this rewrite.

## Build the Android APK (EAS, in the cloud)

1. Create a free account at expo.dev, then run `npx eas-cli@latest login`.
2. Run `npx eas-cli@latest init` once to link the project.
3. In `eas.json` → `build.preview.env.EXPO_PUBLIC_API_URL`, put the API address the phone will use. The value is baked into the APK at build time. The `192.168.1.100` already there is a placeholder.
4. Run `npx eas-cli@latest build -p android --profile preview`. When it finishes, open the link on the phone and install the APK. You may need to allow "install unknown apps".

Plain `http://` is allowed in the APK (`usesCleartextTraffic` in `app.json`) because the mock server has no HTTPS. Turn this off once the real backend runs over HTTPS.

## Code map

```
src/
├─ app/                 routes only (Expo Router)
│  ├─ _layout.tsx       providers + auth gate (Stack.Protected)
│  ├─ login.tsx
│  └─ (app)/            signed-in area; _layout renders the AppShell
│     ├─ (home)/        dashboard  → /
│     ├─ appointments/  → /appointments, /appointments/new, /appointments/:id, /appointments/:id/edit
│     ├─ patients/      → /patients, /patients/new, /patients/:id, /patients/:id/edit
│     ├─ invoices/      → /invoices, /invoices/new (?patientId|appointmentId|from), /invoices/:id, /invoices/:id/edit
│     └─ more/          → /more, /more/clinic, /more/services[/new|/:id], /more/preferences, /more/components (dev only)
├─ screens/             screen bodies rendered by the routes
├─ components/          design-system primitives + app-shell (.tsx Android tabs, .web.tsx sidebar/bottom bar)
├─ lib/api/             HttpClient/FetchHttpClient, error classes, repositories (api.*), React Query client
├─ lib/clinic/, lib/services/, lib/patients/, lib/appointments/, lib/invoices/   form schemas, calendar and invoice maths per feature
├─ lib/pdf/             pro-forma content, HTML + pdfmake renderers, PdfExporter (share on Android, download on web)
├─ lib/services/service-name.ts   service and reason names in the UI language
├─ lib/toast/           toast center (success / error / info / loading) + background-refresh toasts
├─ lib/validation/      shared zod field schemas, server-error mapping
├─ lib/media/           image picking (logo, signature, patient photo)
├─ lib/auth/            auth context, token storage (SecureStore / localStorage on web)
├─ lib/i18n/            i18next setup, en/it/sq resources, date/money formatters
├─ lib/navigation/      tab definitions, shared stack header options
├─ hooks/               React Query data hooks (use-clinic, use-services, use-patients, use-appointments, use-invoices, use-invoice-pdf) + use-breakpoint
├─ test/                test helpers: fixtures, render helpers, router/auth mocks, Jest setup
├─ theme/               colours, gradients, spacing, radius, shadows, type ramp
└─ types/api.ts         domain types mirroring openapi.yaml
```

Adding a UI string means adding it to `src/lib/i18n/locales/en.ts`. TypeScript then reports any key missing from `it.ts` or `sq.ts`.
