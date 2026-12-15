# Saranda Dental Center — Front-end Plan

Status: **approved decisions recorded** · 2026-12-11
Scope of this folder: **front-end only** (web + Android from one codebase). The API lives in `../Dental-Server`.

### Decisions (locked)

| Topic | Decision |
|---|---|
| App name | **Saranda Dental Center** (renamed 2026-12-14; was ManaDent, still used in internal identifiers) |
| Targets | **Web + Android APK.** iOS is ruled out (no Apple Developer account); an iPhone can still use the web app in Safari. |
| Framework | **Expo (React Native) + Expo Router + TypeScript** |
| Look | **Purple gradient** from the mobile references |
| Languages | **English, Italian, Albanian**, switchable by the user in Settings (saved in their profile) |
| Invoice currency | **ALL or EUR**, chosen per invoice when it's created; each service has a price in both |
| Backend for now | **json-server mock with an OpenAPI contract**, in `../Dental-Server` (done, see §6) |
| VAT on pro-forma | Not in v1 (totals + discounts only). Can be added later as a per-invoice tax %. |
| Web vs mobile split | As proposed in §4 unless you say otherwise |
| Release order (2026-12-14) | **Real backend (MongoDB) before going online**; first public release is **`1.0.0`** |
| Web hosting | **Cloudflare Pages** (free, HTTPS, no expiry); deploys from `master` via GitHub Actions after tests pass |
| Android updates | **EAS Update** over the air for JS changes; a new APK only for native changes |

---

## 1. Platform decision

### **Expo (React Native) + Expo Router + TypeScript**

One codebase → two outputs:

| Target | How it's produced | How you install it |
|---|---|---|
| **Web** | `npx expo export -p web` → static site | Any browser; host free (Netlify / Vercel / Cloudflare Pages). Also works on iPhone in Safari and can be added to the home screen. |
| **Android** | EAS Build, `preview` profile with `buildType: "apk"` (cloud) or a local Gradle build | Download the `.apk` → "Install unknown apps" → done. No Play Store. |

Why Expo, even without iOS:

- **One codebase incl. web.** Expo Router gives real URLs on web (`/patients/123`) and native navigation on Android from the same files.
- **No Android Studio required.** EAS Build produces the APK in the cloud. The free tier has a monthly build quota, which is plenty for one user. Local builds are still possible later.
- **Native feel on the phone.** Real bottom sheets, gestures, camera and share sheet, rather than a web page in a wrapper.
- **Updates without reinstalling.** EAS Update pushes UI/logic fixes straight to the installed APK, which helps because there's no store to update it.
- **iOS stays possible.** If you ever want it, it's a build profile and a $99/yr Apple account. No code changes.

Considered and rejected: **Capacitor** (best web fidelity, but the phone UX is a webview), **Flutter** (weaker web output for form/table-heavy screens, plus Dart).

**One rule for the APK:** the signing key (keystore) must be kept. EAS stores it for you. Every update must be signed with the same key, or Android will refuse to install it over the old version.

---

## 2. What I took from your screenshots

**From the mobile references (purple app):**
- Dashboard: "Next patient" card, today's counts (scheduled / pending / completed), quick-action tiles (New Patient, New Appointment)
- Bottom tabs (Home · Calendar · Patients · Recalls · More), a side drawer for settings, and a floating "+" button
- Patient form in 3 steps (Basic → Medical & Emergency → Additional), with photo from camera/gallery
- Patient detail: header card with **allergy alert**, last visit / last payment / balance, and action row (Schedule · Call · SMS · WhatsApp · Export PDF)
- Appointment form with a **New patient / Existing patient** toggle (quick-create patient inline)
- Calendar: Month / Week / Day / List views, status colour dots, day popup, appointment detail with status chip
- Full-screen searchable pickers (patient, dentist)
- Clinic profile (clinic info, dentist info, logo, signature), a Procedures price list, and app settings (date format, week start, notation)
- Success dialogs after save
- **Your note:** the patient picker must **list patients immediately**, without requiring a search first.

**From the web references (green "DrawDent"):**
- Persistent left sidebar grouped by section, breadcrumb top bar, page title + subtitle + primary action top-right
- Patients **table** (code, avatar initials, age, contact, source, status badge, row actions)
- Patient page: header with code / DOB / age, action buttons, and **tabs** (Personal data, Appointments, Invoices…)
- Agenda with a mini-month on the left, day/week/month/list switcher, coloured appointment blocks, and a hover/click popover with quick status changes
- "Waiting room" kanban (Arriving → Waiting → In chair → Completed → No-show)
- Price-per-service modal (base price, discount, net)
- Odontogram, anamnesis, clinical diary, accounting dashboard → **out of scope for now** (see §4)

**Note:** we build **our own brand** (name, logo, colours). We borrow layout patterns, not identity or assets.

---

## 3. Design system (one look for both)

**Chosen look: the purple gradient** of the mobile references (deep indigo `#2A0E8F` → violet `#4318D1` → magenta `#A3449A` on headers and primary buttons, light lavender `#F1EEFC` tints on cards and chips, white surfaces). Web keeps the **layout** ideas of the green reference (sidebar, tables, tabs) in the purple palette. All colours live in **design tokens** (`src/theme/tokens.ts`), so tuning them later is a one-file change. Shared across platforms:

- **Tokens:** colours (primary gradient, surface, text, success/warning/danger/info, status colours for appointments), spacing scale, radius (cards 16, inputs 12), shadows, typography scale (one sans font, e.g. Inter)
- **Core components** (`src/components/ui`): Button (primary/secondary/ghost/danger), TextField, TextArea, Select / SearchablePicker, DateField, TimeField, Switch, Card, SectionCard (icon + title, as in screenshots), Badge/StatusChip, Avatar (photo or initials), EmptyState, ConfirmDialog, SuccessDialog, Toast, BottomSheet (mobile) / Modal (web), DataTable (web) ↔ ListItem (mobile), FAB
- **Responsive shell:** width ≥ 1024 → sidebar + top bar (web style). Width < 768 → gradient header + bottom tabs (**Home · Calendar · Patients · Invoices · More**) + FAB (mobile style). Tablet sits in between, with a collapsible sidebar.

---

## 4. Feature scope

### MVP (what you asked for, plus the minimum that makes it usable)

| # | Feature | Web | Mobile |
|---|---|---|---|
| 1 | **Login** (single user, email + password) | ✅ | ✅ |
| 2 | **Dashboard**: today's counts, next patient, upcoming list, quick actions | ✅ | ✅ |
| 3 | **Patients**: list (shown immediately, search + status filter), add, edit, view, deactivate | table | cards |
| 4 | **Appointments**: calendar Month/Week/Day/List, create (existing or new patient), edit, status change, delete | ✅ | ✅ |
| 5 | **Clinic setup**: clinic profile (name, logo, address, phone, email, tax ID/NIPT, default currency), dentist info, invoice settings (prefix, validity days, bank details, footer text), default appointment length | ✅ | ✅ |
| 6 | **Services / price list**: name, category, **price in ALL and in EUR**, active (feeds the invoice) | ✅ | ✅ |
| 7 | **Pro-forma invoice**: pick patient → **choose currency (ALL / EUR)** → add services (prices prefilled in that currency; qty, price, discount, optional tooth/note) → totals → **PDF** (clinic header + logo, patient, lines, totals, validity, notes) → save / download / share; list per patient and global | ✅ | ✅ (share sheet) |
| 8 | **My settings**: **language (English / Italiano / Shqip)**, date format, first day of week. Saved to the user profile (`PATCH /me`), so the choice follows you between web and phone. | ✅ | ✅ |

### Platform-specific (proposal; we'll confirm together)

- **Web only:** Waiting-room board (useful at the desk, awkward on a phone), keyboard shortcuts, multi-column tables
- **Mobile only:** Call / SMS / WhatsApp buttons on the patient and appointment views, taking a patient photo with the camera, sharing the PDF directly to WhatsApp/email
- **Both but different layout:** forms are a 3-step wizard on mobile and a single page with section cards on web. The calendar defaults to Day on mobile and Week on web.

### Explicitly NOT in v1 (from the references, deliberately cut)
Guided onboarding tours · odontogram · anamnesis / consents / prescriptions / drug list · recalls · insurance · expense categories · accounting / first-note dashboard · public booking page & appointment requests · multi-user roles · notifications · lab / sterilization / UDI registry.
Candidates for **v2**: recalls (6-month check-ups), odontogram (simple), payments on invoices / balance, WhatsApp reminders, VAT/tax line on invoices.

### Internationalisation (en / it / sq)
- Every visible string comes from `src/i18n/{en,it,sq}.json` via i18next. No hard-coded text in components, enforced by review and a lint rule.
- Language resolution: the user's saved preference, else the device/browser language, else English.
- Switching in Settings re-renders immediately; no reload needed.
- Dates, times and numbers are formatted with the active locale (date-fns locales `enGB` / `it` / `sq`; `Intl.NumberFormat` for ALL/EUR amounts).
- The **PDF is printed in the current UI language** (labels like "Pro-forma invoice", "Total" and "Valid until" are translated too).
- English is written first. Italian and Albanian are filled in at the end of each phase, so no screen ships untranslated.

---

## 5. Data model

**Source of truth: [`../Dental-Server/openapi.yaml`](../Dental-Server/openapi.yaml).** The front-end TypeScript types in `src/types` mirror it. Summary:

```ts
User          { id, email, firstName, lastName, role: 'admin',
                preferences: { language: 'en'|'it'|'sq', dateFormat, weekStartsOn: 0|1 } }

Clinic        { name, logoUrl?, phone, email?, address?, city?, country, taxId?, defaultCurrency: 'ALL'|'EUR',
                defaultAppointmentMinutes, workingHours: { start, end },
                dentist: { firstName, lastName, displayName, licenseNo?, degree?, signatureUrl? },
                invoice: { prefix: 'PF', nextNumber, validityDays: 30, bankDetails?, footerNote? } }

Patient       { id, code /* P-0001, server-assigned */, firstName, lastName, gender?, birthDate?, phone, email?,
                address?, city?, idNumber?, profession?, source?, photoUrl?,
                allergies: { has, details? }, medicalNotes?, notes?,
                emergencyContact?: { name, phone }, status: 'active'|'inactive', createdAt, updatedAt }

Service       { id, name, category?, prices: { ALL: number, EUR: number }, active }

Appointment   { id, patientId, start, end /* ISO UTC */,
                status: 'scheduled'|'confirmed'|'completed'|'cancelled'|'no_show', reason, notes? }

Invoice       { id, number /* PF-2026-0001, server-assigned */, patientId, currency: 'ALL'|'EUR',
                issueDate, validUntil, status: 'draft'|'issued'|'accepted'|'expired', notes?,
                items: [{ serviceId?, description, tooth?, qty, unitPrice, discount, lineTotal }],
                subtotal, discountTotal, total,          // computed by the server
                patientSnapshot, clinicSnapshot }        // frozen copies, so old PDFs never change
```

**Currency rule:** the invoice has one currency, picked when you create it. Line prices are prefilled from `service.prices[currency]` and stay editable. Changing the currency in the builder re-prefills only the untouched lines.

**On MongoDB vs relational:** MongoDB is fine here. An invoice is a natural *document*: it embeds its lines and **snapshots** of patient and clinic data. That is exactly what you want for a PDF that must not change later. Nothing here needs joins or transactions that Mongo can't handle. One constraint: the apps **can't talk to MongoDB directly** (credentials would ship inside the APK, and Atlas's old Data API has been retired). So `Dental-Server` must be a small API (e.g. Node + Express/Fastify + Mongoose) on top of the free Atlas M0 cluster.

**PDF location:** v1 generates the PDF **on the device/browser** from an HTML template (`expo-print` on Android; `pdfmake` on web, which downloads the file directly). This works before the backend exists, and the template is plain HTML, so moving generation to the server later is a copy-paste. Server-side PDFs are only needed if you want invoices archived/emailed automatically.

---

## 6. Tech stack (front-end)

| Concern | Choice |
|---|---|
| Framework | Expo SDK 58 · React Native 0.88 · react-native-web · TypeScript (strict) · React Compiler |
| Routing | Expo Router (file-based, shared web/mobile); native Material tabs on Android, headless tabs → sidebar / bottom bar on web |
| Styling | `StyleSheet` + typed design tokens in `src/theme` (NativeWind dropped: not needed, and one less SDK-compatibility risk) |
| Server state | TanStack Query |
| Forms / validation | react-hook-form + zod (zod schemas reusable on the server) |
| Dates | date-fns |
| Calendar views | `react-native-big-calendar` (month/week/day, works on web); custom list view |
| Icons | Material Symbols via `expo-symbols` (same names on Android and web) |
| Native bits | expo-image-picker, expo-print, expo-sharing, expo-secure-store, expo-linking |
| i18n | i18next + react-i18next + expo-localization, with en / it / sq resources and date-fns locales |
| Tests | **Vitest** for pure logic and **Jest (jest-expo + React Native Testing Library)** for components, hooks and screens (`npm test`); Playwright smoke test on web later |
| Build/ship | EAS Build (Android APK), EAS Update (OTA), static web export |

### Backend during development: json-server (done)

`../Dental-Server` contains a working mock API (see its `README.md`):

- `npm start` → API at `http://localhost:3001/api`, interactive docs at **`http://localhost:3001/docs`**
- Login `admin@manadent.local` / `admin123` → bearer token
- Endpoints: `auth/login`, `me`, `dashboard`, `clinic`, `services`, `patients`, `appointments`, `invoices`. These cover filtering, search, sorting and pagination (`X-Total-Count`), plus `_expand=patient` for calendars.
- Server-side rules already implemented: validation (400 with field errors), patient codes, invoice numbering/totals/snapshots, ALL/EUR, and refusing to delete patients that have history (409).
- Demo data: 10 patients, 8 services, 10 appointments placed around *today*, and 2 invoices. `npm run reset` restores it.

The front-end talks to it over plain HTTP through a typed client (`src/lib/api`). The base URL comes from `EXPO_PUBLIC_API_URL`. To test the APK, the phone must be on the same Wi-Fi and use the PC's LAN address, which the server prints at startup. Later, the real MongoDB backend implements the same `openapi.yaml`, so the switch is just the URL.

---

## 7. Folder structure

```
Dental-Client/
├─ src/
│  ├─ app/                       # routes ONLY (Expo Router) — same files for web & Android
│  │  ├─ _layout.tsx             # providers (query client, auth, i18n) + auth gate (Stack.Protected)
│  │  ├─ login.tsx · +not-found.tsx
│  │  └─ (app)/
│  │     ├─ _layout.tsx          # AppShell: native tabs (Android) | sidebar ≥1024px / bottom bar (web)
│  │     ├─ (home)/index.tsx     # dashboard  → /
│  │     ├─ patients/            # index · new · [id] · [id]/edit          (phase 3)
│  │     ├─ appointments/        # index · new · [id]                      (phase 4)
│  │     ├─ invoices/            # index · new · [id]                      (phase 5)
│  │     └─ more/                # index · clinic · services · preferences · components (dev)
│  ├─ screens/                   # screen bodies the routes render (+ their private parts)
│  ├─ components/                # design-system primitives, app-shell(.web).tsx
│  ├─ hooks/                     # use-breakpoint …
│  ├─ lib/api/                   # HttpClient + FetchHttpClient, error classes, repositories, React Query client
│  ├─ lib/<feature>/              # form schemas and pure logic per feature (clinic, services, …) + *.test.ts
│  ├─ lib/validation/            # shared zod field schemas, server-error mapping
│  ├─ lib/auth/                  # auth context, token storage (SecureStore | localStorage)
│  ├─ lib/i18n/                  # i18next setup, locales/en.ts · it.ts · sq.ts, formatters
│  ├─ lib/navigation/            # tab definitions, shared header options
│  ├─ lib/pdf/                   # invoice HTML template + PdfExporter per platform (phase 5)
│  ├─ theme/                     # colours, gradients, tokens
│  └─ types/api.ts               # domain models mirroring openapi.yaml (§5)
├─ assets/                       # icon, splash
├─ app.json · eas.json · tsconfig.json · .env.example
└─ Mobile-Version/ · Web-Version/  # your references (git-ignored)
```

---

## 8. Execution phases

Each phase ends with something you can **open and click**, checked on web and on the Android APK, in all three languages.

### Phase 0 — Decisions & mock backend ✅ (done 2026-12-11)
- Decisions recorded at the top of this file
- json-server mock API + OpenAPI docs in `../Dental-Server`, smoke-tested (auth, validation, CRUD, invoice numbering/totals, dashboard)
- Still to do on your side: create a free **Expo account** (needed for cloud APK builds). Android Studio is optional (emulator / local builds only).

### Phase 1 — Skeleton, design system, i18n — 🟡 code done 2026-12-11, awaiting your review on device + first APK
- `create-expo-app` with TypeScript + Expo Router, ESLint, path aliases (StyleSheet + tokens instead of NativeWind, see §6)
- Purple theme tokens, fonts, core UI components (§3), plus a hidden `/dev/components` gallery page to review them
- **i18n wired from the start:** en / it / sq resource files, language switch in Settings, locale-aware date/number formatting
- Responsive shell: sidebar on web/wide, bottom tabs + drawer on phone; placeholder pages for every route
- API client (base URL from env, bearer token, error → field mapping), **login screen against json-server**, auth gate
- **First Android APK build + web deploy**, to prove the pipeline early
- **Done when:** you can log in and navigate every (empty) section on web and on the installed APK, switch language, and you approve the look.

### Phase 2 — Clinic setup & services — 🟡 code done 2026-12-11 (DMS-0002), awaiting your review on device
- Clinic profile form (logo upload/pick, contact, tax ID, default currency, dentist, invoice settings, default duration)
- Services price list with ALL + EUR prices: list + add/edit/delete + search
- My settings: language, date format, week start (saved via `PATCH /me`)
- **Done when:** you can configure the clinic and the data persists across reloads/app restarts.

### Phase 2.1 — TypeScript conventions + unit tests — ✅ done 2026-12-11 (DMS-0002)
- Instructions §4 applied to existing code: explicit return types everywhere, named prop types, stricter `tsconfig`
  flags and lint rules; API layer rebuilt as classes (`HttpClient`, repositories, error hierarchy, token storage)
- **Vitest** unit tests for the non-UI layer: API client, errors, repositories, schemas, formatters, list logic, translations
- **Done when:** `npm run check` (typecheck + lint + tests) is clean.

### Phase 3 — Patients — 🟡 code done 2026-12-12 (DMS-0003), awaiting your review on device
_Schedule and New pro-forma are disabled placeholders on the detail page until Phases 4 and 5._
- List: shown immediately, search (name/phone/code), status filter. Table on web, cards on mobile, with pagination/infinite scroll
- Add/Edit: 3-step wizard on mobile, sectioned single page on web, with zod validation (required: first name, last name, phone)
- Photo: camera or gallery (mobile), file upload (web)
- Detail: header card (avatar, age, code, **allergy alert**), actions (Schedule, Call, SMS, WhatsApp, New pro-forma), tabs: Info · Appointments · Invoices
- Searchable patient picker (reused by appointments and invoices), listing all patients without a search
- **Done when:** full CRUD works on web and Android.

### Phase 4 — Appointments — 🟡 code done 2026-12-12 (DMS-0004), awaiting your review on device
_Also in DMS-0004: toasts for every save/update/delete/status change and for background refresh failures; service names
per language; several reasons per appointment; a History tab of completed visits on every patient._
- Calendar Month / Week / Day / List, status colours, date navigation, "today" line
- Create: existing patient (picker) **or** new patient (quick inline form); date, start/end (end auto-filled from the default duration), reason, notes; overlap warning
- Detail sheet/popover: change status in one tap (confirmed / completed / cancelled / no-show), edit, delete, open patient
- Dashboard wired to real data: today's counts, next patient, upcoming
- **Done when:** you can run a full day's schedule from the phone and from the browser.

### Phase 5 — Pro-forma invoices + PDF — 🟡 code done 2026-12-13 (DMS-0005), awaiting your review on device
_Also in DMS-0005: dentist signature in the clinic profile; a pro-forma can start from an appointment (its price-list
treatments become lines). "Expired" is shown from the date, not stored. Needs mock server 0.4.0._
- Builder: patient → **currency ALL / EUR** → add lines from the price list (prefilled in that currency) or free text, qty, unit price (editable), per-line discount, optional tooth/note → live totals formatted in the chosen currency
- Server assigns the number `PF-YYYY-####`; issue date, valid-until (from settings), notes
- PDF template (in the current UI language): clinic logo/header, patient block, lines table, totals with currency, validity, bank details, footer, signature
- Actions: preview, download (web), share (Android → WhatsApp/email), duplicate, mark accepted
- Invoice list (global + per patient) with status and currency filters
- **Done when:** you can produce a correct PDF in ALL and in EUR for a real patient on web and Android, and reopening an old invoice shows the same numbers even after prices change.

> **Order changed (decided 2026-12-14):** the real backend (formerly Phase 7) is done **before** Polish & ship, because
> the json-server mock cannot go online: its tokens can be forged, passwords are plain text and `db.json` would be wiped
> on a free host. Real patient data only goes online on the real backend. The first public release is **`1.0.0`**.

### Phase 6 — Real backend (`Dental-Server` moves to MongoDB)
- Implement `openapi.yaml` with Node + MongoDB Atlas (free M0, EU region), with hashed passwords and signed tokens
- Server-side validation of every request body against the contract (blocks NoSQL operator injection such as `{"$gt": ""}`)
- Locked-down CORS (only the web app's origin), HTTPS only, no plain-text secrets in the repo
- Point `EXPO_PUBLIC_API_URL` at it; no screen changes expected. Production builds drop cleartext HTTP (`usesCleartextTraffic`)
- Upload patient photos and logos to the server (or object storage) instead of base64
- Free host for the Node API to be chosen at the start of this phase
- Optional: move PDF generation server-side if invoices should be archived/emailed

### Phase 7 — Polish & ship (release `1.0.0`)
- Empty/loading/error states, success dialogs, confirm-before-delete, form autosave on the wizard
- Complete Italian and Albanian translations, with a check that no key is missing
- App icon, splash, web manifest (also lets an iPhone add the web app to its home screen)
- Accessibility pass (labels, contrast, touch targets ≥ 44 px)
- **Web hosting: Cloudflare Pages** (`*.pages.dev`, automatic HTTPS). Security headers in `public/_headers`
  (HSTS, CSP, nosniff, Referrer-Policy, Permissions-Policy, COOP, `frame-ancestors 'none'`), `noindex` + `robots.txt`
- **CI/CD (GitHub Actions):** PRs run `npm run check` + build; a push/merge to `master` runs the checks and, only if
  green, deploys the web app and publishes an EAS Update to the `production` channel. `master` is protected (checks required)
- **Android:** `expo-updates` + `runtimeVersion`; one production APK built on EAS (EAS-managed keystore — keep it, updates
  need the same key). JS-only changes arrive over the air; native changes need a new APK
- **Security scanning:** Dependabot, `npm audit` in CI, secret scanning, CodeQL if available; OWASP ZAP baseline +
  Mozilla Observatory against a preview URL. XSS tests for user input in the UI and the invoice PDF
- Short `README.md`: how to run, build, install and update each target
- **Done when:** both install paths are documented and verified on your devices, and `1.0.0` is tagged and live.

**Rough total for v1 front-end:** ~3–4 weeks of focused work (Phases 1–5 and 7).

---

## 9. Open points

All blocking decisions are made (see the table at the top). Defaults I've assumed, which you can change at any time:
- **No VAT line** on the pro-forma in v1.
- **Web vs mobile split** as in §4 (waiting-room board on web only; call/WhatsApp/camera on Android).
- Seed/demo dentist name is "Dr. Juri". Change it in Clinic settings.

---

## 10. Future ideas (noted 2026-12-12, not planned)

Not approved work: no phase starts from this list without the owner's approval.

**ManaDent for more than one clinic.** Offer the app to other users, each with their own instance.
- **Super admin view** to oversee all instances.
- **Per instance:** its own repository, with its own design, app name, logo and some different functionality.
- **Insight and incident reports:** for each instance, see what happened.
- Changing name and logo from inside one installed app is of limited use (the launcher icon and name are fixed at
  build time); per-instance branding would be set when the instance is built.

**To decide when this is taken up**
- A repository per client, or one codebase with per-instance configuration and feature flags. The second is much cheaper
  to maintain (one fix reaches everyone); separate repositories only pay off if clients diverge a lot.
- Data isolation: a database per instance, or one database with a tenant id on every record.
- Roles beyond the single admin, and what a super admin may see of patient data (health data: privacy law applies).

**Cheap to keep in mind until then:** keep the app name, logo and colours in one place, and the API address configurable.
