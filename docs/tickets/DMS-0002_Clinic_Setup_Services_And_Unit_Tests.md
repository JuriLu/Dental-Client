# DMS-0002 — Clinic Setup, Services And Unit Tests

| | |
|---|---|
| Ticket | DMS-0002 |
| Date | 2026-12-11 |
| Branch | `feature/DMS-0002-clinic-setup-services` — three commits: Phase 2 (0.2.0), Phase 2.1 (0.2.1), Phase 2.2 (0.2.2) |
| Covers | **Phase 2** of `PLAN.md` (clinic setup, services price list, my settings), a **TypeScript conventions pass** over the existing code, and **Phase 2.1** (unit tests with Vitest) |
| Version | 0.1.0 → **0.2.0** (Phase 2) → **0.2.1** (Phase 2.1) → **0.2.2** (Phase 2.2) — see §6 |
| Status | Implemented; typecheck, lint, 73 unit tests and a 21-step browser scenario pass. **Not yet checked on a real Android device / APK.** |

## 1. Summary

The owner can now set up the clinic (details, logo, dentist, appointment defaults, pro-forma invoice settings),
keep a price list of services with a price in ALL and in EUR (search, filter, add, edit, delete, switch on/off),
and choose date format and first day of the week in Preferences. All of it is saved through the mock API and
survives reloads. The API layer was rebuilt along the object-oriented rules of `docs/INSTRUCTIONS.md` §4.3
(error class hierarchy, `HttpClient` interface, repositories, platform token storage). Every function now has an
explicit return type, enforced by lint, and the compiler runs with stricter flags. Vitest unit tests cover the
whole non-UI layer.

## 2. Discussion & decisions

**Request:** continue with Phase 2 as ticket DMS-0002; go through the TypeScript conventions in the instructions
and implement what was missing, with help from the newly installed TypeScript plugin; finish with unit tests
using Vite, called Phase 2.1.

| # | Decision | Why |
|---|---|---|
| 1 | **Vitest** is the unit-test runner ("Vite" in the request) | Vitest is Vite's test runner: fast, TypeScript without config, Jest-compatible API. |
| 2 | Vitest tests cover the **non-UI layer only** (`src/lib`, plain TS) | These modules import no `react-native`, so they run in plain Node without mocks. Rendering RN components under Vitest needs `react-native-web` aliasing and mocks for every Expo native module; `jest-expo` is the supported path for that. See §7. |
| 3 | Tests live **next to the file** they test (`x.ts` → `x.test.ts`) | Easy to find; never under `src/app` (Expo Router would treat them as routes). |
| 4 | Clinic form is **one page of section cards** on phone and web, with a pinned save bar | Settings are edited rarely and field by field; a wizard would add taps. The wizard pattern stays for the patient form (Phase 3). |
| 5 | Clinic is saved with **`PUT /clinic`** (whole document) | The mock merges `PATCH` shallowly, which would drop nested fields (`dentist`, `invoice`). |
| 6 | The price list is **loaded whole and filtered on the device** | Tens of rows; instant search, works from the cache, accent-insensitive (`ç`, `ë`, `ì`). |
| 7 | Lek prices are **whole numbers**, euro prices allow **2 decimals**; `12,50` and `12.50` are both accepted; `1.500` is rejected | Comma is the decimal separator in Italian/Albanian; `1.500` is ambiguous (1.5 or 1500). |
| 8 | The logo is **picked from the gallery/file, scaled to ≤ 512 px and stored as a PNG data URL** | Small payload for json-server, keeps transparency; uses `expo-image-picker` + `expo-image-manipulator`. Server upload comes in Phase 7. |
| 9 | Empty "Name on invoices" becomes **"Dr. First Last"** | One less thing to fill in; shown as the placeholder so the result is visible. |
| 10 | Services toggle **optimistically** in the list | The switch moves immediately; rolls back with an error banner if the server refuses. |
| 11 | Deleting a service is allowed | The server keeps invoice lines as copies (description + price), so old invoices do not change. |
| 12 | Date formats offered: `dd/MM/yyyy` (default), `dd.MM.yyyy`, `yyyy-MM-dd`, `MM/dd/yyyy` | Covers Albania/Italy and ISO; US only for completeness. |

**Assumptions (not explicitly confirmed — change if wrong):**
- Clinic phone and country are required (they are printed on the invoice header); the server only requires the name.
- Appointment length between 5 and 480 minutes; invoice validity 0–365 days; invoice prefix up to 10 letters, digits or dashes.
- The dentist **signature** image is not in this phase; it is needed by the PDF in Phase 5 and can reuse `ImageField`.
- "Unsaved changes" are not guarded on navigation yet (Phase 6 polish).

**About the TypeScript plugin:** the plugin installed is `typescript-lsp`, a language-server integration (go to
definition, diagnostics), not a skill with conventions. It needs `typescript-language-server` on the PATH, which
is not installed, so it was not used; `tsc` and ESLint did the checking. The separate `microsoft/typescript-skills`
marketplace could not be added (GitHub was unreachable at the time).

## 3. What changed

### Repo root
| File | Change |
|---|---|
| `package.json` | Version 0.2.0. Added `expo-image-picker`, `expo-image-manipulator` (via `npx expo install`) and dev `vitest`. New scripts `test`, `test:watch`, `check` (typecheck + lint + test). |
| `app.json` | Version 0.2.0. Added the `expo-image-picker` config plugin: microphone permission removed (we never record video), crop screen in brand colours. Camera permission kept for patient photos (Phase 3). |
| `tsconfig.json` | Stricter flags: `noUncheckedIndexedAccess`, `noImplicitOverride`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, `forceConsistentCasingInFileNames`. Includes `*.mts` (Vitest config). |
| `eslint.config.js` | New rules for `src/**`: `explicit-function-return-type`, `no-explicit-any`, `consistent-type-imports`, `no-console` (warn/error allowed). `member-ordering` now also places abstract members and accessors (§4.2). |
| `vitest.config.mts` | **New.** Vitest config: `@/` alias, `src/**/*.test.ts`, Node environment. |
| `CHANGELOG.md`, `README.md`, `PLAN.md` | Updated (version entry, test commands, Phase 2/2.1 status, test stack). |
| `docs/INSTRUCTIONS.md` | Verification now includes `npm test`; enforcement section updated; new §4.6 testing rules. |

### `src/app/` — routes
| File | Change |
|---|---|
| `(app)/more/clinic.tsx` | Placeholder → `ClinicScreen`. |
| `(app)/more/services.tsx` | **Removed**, replaced by the folder below. |
| `(app)/more/services/index.tsx`, `new.tsx`, `[id].tsx` | **New.** Price list, new service, edit service (`/more/services/:id`). |
| `(app)/more/_layout.tsx` | Titles for the three service screens. |
| All routes and layouts | Explicit `JSX.Element` return types. |

### `src/screens/`
| File | Change |
|---|---|
| `clinic/index.tsx` | **New.** Loads the clinic; loading / error-with-retry states. |
| `clinic/clinic-form.tsx` | **New.** Five section cards (details, logo, dentist, appointments, pro-forma invoices), two columns on ≥ 768 px, live invoice-number preview (`MD-2026-0003`), server field errors shown under fields, pinned save bar with "unsaved / saved / last saved {date}". |
| `services/service-list-screen.tsx` | **New.** Search, All/Active/Inactive filter, groups by category, table columns on ≥ 768 px and stacked rows on phones, inline active switch, empty / no-match / error states, pull to refresh. |
| `services/service-row.tsx` | **New.** One price-list row and the table header. |
| `services/service-form-screen.tsx` | **New.** Add/edit form: name, category (+ chips of existing categories), ALL and EUR prices, active switch; delete with confirmation; "service no longer exists" state. |
| `services/index.ts` | **New.** Barrel. |
| `loading-screen.tsx` | **New.** `LoadingScreen` and `ErrorScreen` used by screens that load one record. |
| `preferences.tsx` | Adds date format (live example of today) and first day of week; the saving spinner is shown on the exact choice being saved. |
| `home/index.tsx`, `login.tsx` | Use `api.*` and the error classes (`UnauthorizedError`, `errorMessageKey`). Inline prop types named. |
| `home/hero.tsx`, `more.tsx`, `coming-soon.tsx`, `component-gallery.tsx`, `home/appointment-row.tsx` | Return types, named prop types; `as Href` casts removed. |

### `src/components/`
| File | Change |
|---|---|
| `field.tsx` | **New.** Label + required star + hint/error frame for any control. |
| `text-field.tsx` | Uses `Field`; multiline support (bank details, footer). |
| `form-text-field.tsx` | **New.** `TextField` bound to react-hook-form; `name` accepts only string paths of the form (`FieldPathByValue`). |
| `form-row.tsx` | **New.** Side-by-side fields on ≥ 768 px, stacked on phones. |
| `segmented-control.tsx` | **New.** Generic radio group (`SegmentedControl<T>`) for currency, filter, week start. |
| `switch.tsx` | **New.** `AppSwitch` (brand colours, incl. the web-only thumb prop) and `SwitchField`. |
| `image-field.tsx` | **New.** Image preview + choose/change/remove (logo now; signature/photos later). |
| `save-bar.tsx` | **New.** Pinned footer with status line, optional secondary action (Delete) and Save; aligned with the form column. |
| `card.tsx` | `SectionCard` gets optional `icon` and `subtitle`. |
| `screen.tsx` | New `footer` prop (pinned under the scroll view). |
| `index.ts` | Exports the new components. |
| Other components, `app-shell*.tsx` | Return types; `as Href` cast removed (settings links are typed `Href`). |

### `src/lib/` — non-UI layer
| File | Change |
|---|---|
| `api/client.ts`, `api/endpoints.ts` | **Removed**, replaced by the files below. |
| `api/http-client.ts` | **New.** `HttpClient` interface (+ `RequestOptions`, `QueryParams`): the seam between app and backend. |
| `api/fetch-http-client.ts` | **New.** `FetchHttpClient implements HttpClient`: JSON, bearer token, 401 → "session expired" only when a token was sent, aborts pass through, network failures → `NetworkError`. `fetch` is injectable for tests. |
| `api/build-url.ts` | **New.** Base + path + query string (skips empty values, repeats array keys). |
| `api/errors/*.ts` | **New.** `ApiError` → `NetworkError`, `UnauthorizedError`, `ValidationError` (with `fields`), `NotFoundError`, `ConflictError`; `createApiError(status, body)` picks the subclass and reads malformed bodies safely; `errorMessageKey(error)` gives the i18n key for generic messages. One class per file. |
| `api/repositories/crud-repository.ts` | **New.** Abstract `CrudRepository<TEntity, TInput, TQuery>`: list/get/create/replace/update/remove. Patients, appointments and invoices will extend it. |
| `api/repositories/service-repository.ts` | **New.** `/services` + `setActive`. |
| `api/repositories/clinic-repository.ts`, `auth-repository.ts`, `dashboard-repository.ts` | **New.** Single-resource repositories. |
| `api/index.ts` | **New.** Wires one `FetchHttpClient` and exposes `api.{auth, clinic, dashboard, services}`, `API_URL`, the error classes. |
| `api/query-client.ts` | Retry rule uses `ApiError.isClientError`; keys for clinic and services. |
| `auth/token-storage.types.ts` | **New.** `TokenStorage` interface and key. |
| `auth/secure-store-token-storage.ts`, `auth/local-storage-token-storage.ts` | **New.** The two implementations (Android Keystore / browser localStorage). |
| `auth/token-storage.ts`, `.web.ts` | Now just pick the implementation per platform. |
| `auth/auth-context.tsx` | Uses `api`/`httpClient`; `UnauthorizedError` instead of status checks; exported `AuthContextValue`; return types. |
| `clinic/clinic-form.ts` | **New.** `ClinicFormValues`, `createClinicSchema()` typed `ZodType<ClinicInput, ClinicFormValues>` (the compiler checks it against both shapes), `clinicToFormValues()`, `defaultDisplayName()`. |
| `clinic/invoice-number.ts` | **New.** `formatInvoiceNumber()` (mirrors the server's `PREFIX-YYYY-####`). |
| `services/service-form.ts` | **New.** Service form schema and mapping. |
| `services/service-list.ts` | **New.** `filterServices`, `groupByCategory`, `categoriesOf`, `normalizeSearch` (pure). |
| `validation/messages.ts`, `fields.ts` | **New.** Field schemas (`requiredText`, `optionalText`, `optionalEmail`, `amountText`, `integerText`, `timeText`) and `parseDecimal`; texts passed in, so schemas are plain functions. |
| `validation/use-validation-messages.ts` | **New.** The texts from i18n. |
| `validation/apply-server-errors.ts` | **New.** Puts a 400's field errors under the matching inputs. |
| `media/pick-image.ts` | **New.** Gallery/file → scaled PNG data URL; releases native image memory. |
| `i18n/date-formats.ts` | **New.** Offered date formats and guard. |
| `i18n/format.ts` | Exports `intlLocales` (used for sorting); return types. |
| `i18n/use-formatters.ts` | New `shortDate()` in the user's chosen format; `Formatters` type. |
| `i18n/locales/{en,it,sq}.ts` | New sections `validation`, `clinic`, `services`; new `common` and `preferences` keys — all three languages. |
| `i18n/index.ts`, `navigation/*` | Return types; settings links typed as `Href`. |

### Other `src/`
| File | Change |
|---|---|
| `types/api.ts` | New `ClinicInput`, `ServiceInput`, `UserUpdate`, `CURRENCIES`; `APPOINTMENT_STATUSES` as `const satisfies`. |
| `hooks/use-clinic.ts` | **New.** `useClinic`, `useSaveClinic` (response becomes the cache). |
| `hooks/use-services.ts` | **New.** `useServices`, `useService` (list cache as placeholder), `useSaveService`, `useDeleteService`, `useToggleService` (optimistic). |
| `hooks/use-breakpoint.ts` | `Breakpoint` return type. |
| `test/fixtures.ts` | **New.** Test data and plain validation messages. |
| `**/*.test.ts` (12 files) | **New.** See §5. |

## 4. Architecture / design notes

```
Screen ──► hook (use-services.ts) ──► api.services (ServiceRepository extends CrudRepository)
                                            │ depends on the interface only
                                            ▼
                                   HttpClient ◄── FetchHttpClient (fetch, token, errors)
                                                       │ throws
                                                       ▼
                         ApiError ◄─ NetworkError · UnauthorizedError · ValidationError · NotFoundError · ConflictError
```
- **OOP where it fits (§4.3):** encapsulation (token and handler are private to the client), abstraction (repositories
  and auth depend on `HttpClient` / `TokenStorage`), inheritance (error family, `CrudRepository`), polymorphism
  (SecureStore vs localStorage storage per platform; fake `HttpClient` in tests; the MongoDB backend later).
  UI stays in function components and hooks.
- **Forms:** form values mirror the API shape with numbers as text. A zod schema both validates and converts
  (`ZodType<ApiInput, FormValues>`), so `handleSubmit` hands the exact request body to the mutation, and server
  field paths (`invoice.prefix`) are also form paths. Validation texts are passed in, keeping schemas testable.
- **Errors in the UI:** screens never compare status codes; they use `instanceof` on the error classes and
  `errorMessageKey()` for the generic message.
- **Typed routes:** adding routes needs `.expo/types/router.d.ts` regenerated (it happens on `npx expo start`).

## 5. How to run / verify

```bash
cd ../Dental-Server && npm start      # mock API
npx expo start                        # w = web, a = Android
npm run check                         # tsc + expo lint + Vitest + Jest
npm test                              # both test runners
npm run test:unit                     # Vitest (src/lib, theme);  npm run test:watch  while developing
npm run test:ui                       # Jest (components, hooks, screens);  npm run test:ui:watch
```

**Checks run for this ticket**
- `tsc --noEmit`: pass. `expo lint`: 0 errors, 0 warnings. `expo-doctor`: 20/20. `npx expo config`: valid.
- `npm test`: **12 files, 73 tests, all pass** — URL building; `FetchHttpClient` (headers, JSON body, 204,
  400 → `ValidationError`, network failure, abort, 401 handler only with a token, sign-out); error mapping and
  malformed bodies; repositories' methods and paths; field schemas and decimal parsing; clinic and service
  schemas (round-trip, conversions, every error at its API path); list filtering/grouping/sorting; money and date
  formatting in en/it/sq; token storage; server-error mapping; translations (same keys, no empty strings,
  same `{{placeholders}}` as English).
- `expo export` for web and for Android: both bundle.
- **Browser scenario** (headless Edge, web build against the mock API, desktop 1280 px and phone 390 px), 21 checks,
  all pass, no console errors or warnings: login; clinic form prefilled; validation (empty name, `9:00`) with focus
  on the first error; save → API has name, EUR, prefix `MD`, validity 45, opening time, generated display name;
  reload keeps it; invoice-number preview follows the prefix; services search, inline deactivate, Inactive filter;
  empty new-service form rejected; create with `129,90` EUR → stored 129.9; edit; delete with confirm; date format
  and week start saved to `/me`; "last saved" uses the chosen format; Albanian UI on clinic and services; phone
  layouts; unknown service id → not-found state. Preferences and mock data were restored afterwards.
- **Not verified:** a real Android device/APK (image picker + cropper, `Switch`, SecureStore, layout on Android),
  picking an actual logo file (the picker dialog cannot be driven headless), and Italian screens visually
  (covered by the translation tests only).

## 6. Version

The ticket is committed in three steps, each with its own version (§6 of the instructions: every commit bumps):

| Commit | Content | Bump | Version |
|---|---|---|---|
| Phase 2 | Clinic profile, services price list, preferences; the new API layer and components they need; image-picker plugin | MINOR (new features) | 0.1.0 → **0.2.0** |
| Phase 2.1 | TypeScript conventions on existing code (return types, named props, `Href` typing, token-storage classes, stricter `tsconfig`/lint), Vitest + 73 unit tests, instructions update | PATCH (tooling/refactor/tests, no behaviour change) | 0.2.0 → **0.2.1** |
| Phase 2.2 | UI tests with Jest + React Native Testing Library (171 tests: components, hooks, auth context, utilities, screens); `InfoBanner` made one accessible element | PATCH (tests; one accessibility tweak) | 0.2.1 → **0.2.2** |

The mock server is unchanged (stays 0.1.0).

## 7. Open points / follow-ups

- **Owner review of Phase 2** on web and on a phone before Phase 3 starts (§2.1 of the instructions). A new APK is
  needed: `expo-image-picker` and `expo-image-manipulator` are native modules.
- UI tests (Phase 2.2): done with Jest — see §8. The navigation shells (`app-shell*.tsx`, `stack-options.tsx`, route files)
  and the dev component gallery are not unit-tested; cover them with an end-to-end test later.
- `typescript-language-server` is not installed, so the `typescript-lsp` plugin is inactive
  (`npm i -g typescript-language-server typescript` would enable it).
- Lint rules that need type information (`no-floating-promises`, `no-misused-promises`) are not enabled; they need
  `parserOptions.project` and make lint slower. Candidate for Phase 6.
- `openapi.yaml`: `Clinic.email` is not marked `nullable` although the app and seed treat it as nullable — fix in
  the server's next change.
- date-fns capitalises Albanian month names ("Dhjetor"); Albanian normally writes them in lower case. Cosmetic.
- Guard against leaving a form with unsaved changes (Phase 6).

## 8. Phase 2.2 — UI tests (Jest)

**Why a second runner:** components, hooks and screens import `react-native` and Expo modules, which Vitest cannot load.
Expo's documented route is `jest-expo` + `@testing-library/react-native` (v14, async `render`/`fireEvent`). Files are split by
extension: `*.test.ts` → Vitest, `*.test.tsx` → Jest (`jest.config.js`). Rules are in `docs/INSTRUCTIONS.md` §4.6.

**Packages (dev):** `jest`, `jest-expo`, `@testing-library/react-native` (installed with `npx expo install`).

**Helpers in `src/test/`:** `jest-mocks.ts` (AsyncStorage and safe-area official mocks, `setupFiles`), `jest-setup.ts` (i18n),
`render.tsx` (`renderWithProviders`, `renderHookWithProviders`, `setWindowWidth`), `i18n.ts` (typed `t()`),
`mocks.ts` + `router-module.ts` + `auth-module.ts` (the two module stand-ins: `expo-router`, auth context),
`fixtures.ts` (adds `user`, `patientSummary`, `appointment`, `dashboard`).

**Result:** 39 Jest files, 171 tests, plus 2 more Vitest files (navigation tables, theme) — `npm run check` clean
(typecheck, lint, 81 Vitest tests, 171 Jest tests). Covered: 18 components; `useBreakpoint`, `useClinic`, `useServices` family,
`useFormatters`, `useValidationMessages`; `AuthProvider`; `confirmAsync`; `pickImageAsDataUrl`; `SecureStoreTokenStorage`; screens
login, home (+hero, appointment row), more, preferences, clinic, services (list, row, new/edit).

**Source change:** `components/info-banner.tsx` — added `accessible` so the whole banner is one element and the danger tone
is exposed with role `alert` (a test needs it, and screen readers read it as one message).

**Not verified:** on a device; these are simulated-environment tests.
