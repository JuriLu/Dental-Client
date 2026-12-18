# Changelog

Versions follow [Semantic Versioning](https://semver.org); rules in [docs/INSTRUCTIONS.md](docs/INSTRUCTIONS.md) §6.
Newest first. Types: `feature`, `bugfix`, `hotfix`, `breaking`, `chore`.

## 1.1.2 — 2026-12-18 — DMS-0017 — chore
Documentation only: sprint process and Sprint-0 plan; key format `DMS-<4 digits>-SP-<n>`; branch names `<FE|BE>/<type>/<key>`
created from `develop`; commit messages `feat|fix|patch(area): …`; pull requests go to `develop`, releases to `master`.

## 1.1.1 — 2026-12-15 — hotfix
The app version is shown under "Developed by JL · 2026" (More screen on phones, sidebar on web). Also the first real test
of the over-the-air update and of the "Updated to version …" toast. No ticket key (owner decision).

## 1.1.0 — 2026-12-15 — DMS-0016 — feature
The app shows "Updated to version x.y.z" the first time it opens after an update (Android and web). On phones the
"New" buttons read "New" + an icon (person / receipt) instead of an icon alone. On web the "?" help popup stays open
1 s after the pointer leaves, and hovering the red allergy triangle in the patient list shows "Allergies: …". A patient
that cannot be deleted now reports it with a toast instead of a banner in the page. JavaScript only: arrives over the air.

## 1.0.3 — 2026-12-15 — DMS-0015 — bugfix
The app icon, splash screen, Android themed icon and web/home-screen icons are now the clinic's dental-tools logo (they
were still the Expo template icon). On phones the "New patient" and "New pro-forma" buttons are icon-only so they sit
on the same row as the filter instead of wrapping below it. A new APK is needed to see the icons; the buttons arrive
as an over-the-air update.

## 1.0.2 — 2026-12-15 — DMS-0014 — chore
Android builds can now receive over-the-air updates (`expo-updates`): JavaScript and asset changes reach an installed
app without a new APK. `preview` and `production` builds listen to the channel of the same name. Runtime version `1`
(raised by hand only when native code changes). No change to app behaviour.

## 1.0.1 — 2026-12-15 — DMS-0013 — chore
Web hardening for the live site (`https://sdc-management.saranda-dental-center.workers.dev`): security headers
(CSP, HSTS, nosniff, frame blocking, referrer and permissions policies), `noindex` + `robots.txt`, web manifest and
iPhone home-screen icon, long caching for hashed files. No change to app behaviour.

## 1.0.0 — 2026-12-15 — DMS-0012 — feature
First release version. The app uses the hosted API (`https://manadent-api.onrender.com/api`) in preview and production
builds. While the free server wakes up (about a minute) a "Starting the server…" notice shows, and requests wait up to
75 s. Outside development the API address must be HTTPS and Android cleartext traffic is off in preview/production
builds. Patient photos are saved as JPEG (logo and signature stay PNG). Expo SDK 58 patch updates (expo 58.1.3).

## 0.10.0 — 2026-12-15 — DMS-0011-1 — feature
A visit now links to its pro-forma: once one is made from it, the button reads **Open pro-forma** and goes straight there
(pro-formas made before this have no link). Patients and pro-formas can be **selected and deleted together**: an
icon button beside the total turns selecting on (or press and hold a row), picked rows show a tick, and a trash button
deletes them after a confirmation. Patients that have appointments or pro-formas are kept and reported. Needs server
0.5.0-alpha.7 (pro-formas store their visit); deploy them together.

## 0.9.0 — 2026-12-15 — DMS-0011 — feature
Pro-forma discounts are **per unit** (2 × 4,000 with a 2,000 discount is 4,000, not 6,000) and can be typed as an amount
or a percentage: filling one locks the other, which shows what it comes to. Services & prices, and "Add from price list",
are card grids. "New pro-forma" shows on a visit only once it is Completed (glowing), and on the patient page without the
glow. Smaller duplicate rows without the white line on hover; no stray dots in the baby-teeth help bubble. The app now
talks to the API on port 3002. Needs server 0.5.0-alpha.6: a discount is read per unit by both, so deploy them together;
pro-formas saved before keep their totals.

## 0.8.0 — 2026-12-14 — no ticket (feature/Rebranding_and_new_favicon) — feature
The app is now called **Saranda Dental Center** (login screen, browser tab, web and Android app name, all three
languages), and the browser tab icon is the clinic's logo. Internal identifiers keep `manadent`.

## 0.7.1 — 2026-12-14 — DMS-0006 — chore
Plan update: the real backend is now phase 6 and comes before polish and release (phase 7, `1.0.0`). Hosting, CI and
update decisions recorded. The project is linked to EAS. No change to the app itself. The backend plan lives in the
server repository (`docs/tickets/DMS-0006_Real_Backend_With_MongoDB.md`).

## 0.7.0 — 2026-12-14 — DMS-0005-1 — feature
A **?** beside the Teeth field of a pro-forma line explains how to enter baby teeth: two tables in the app's language, in
a bubble that inflates out of the button (hover on the web, tap on Android).
See [DMS-0005-1](docs/tickets/DMS-0005-1_Baby_Teeth_Help_Bubble.md).

## 0.6.1 — 2026-12-13 — DMS-0005 — bugfix
**Share PDF** on Android failed with "Could not create the PDF": the app no longer moves the printed file, it writes the
PDF into its own folder. The reason of a PDF failure now shows in the Expo terminal.

## 0.6.0 — 2026-12-13 — DMS-0005 — feature
Phase 5: pro-forma invoices. Builder with patient, currency (ALL or EUR), dates, lines from the price list or free text
(teeth as named chips, quantity, price, discount) and live totals; changing the currency takes that currency's prices. A
pro-forma can start from a patient, from an appointment (its treatments become lines) or as an unsigned duplicate of another (grouped under its original; teeth set the quantity). Invoice
page with status (draft / issued / accepted; "expired" follows from the date), duplicate, edit and delete; global list
with search, status and currency filters; patient Invoices tab opens them. A4 PDF in a language chosen per pro-forma,
printed from the invoice's frozen clinic and patient copies: shared through the phone's share sheet on Android, downloaded
directly on the web (`pdfmake`). Options per pro-forma: paid in cash (default, hides bank details) and show the
valid-until / payment deadline.
The clinic profile takes the dentist's signature. Adds `expo-print`, `expo-sharing`, `expo-file-system` (all in Expo Go).
Needs mock server 0.4.0. See [DMS-0005](docs/tickets/DMS-0005_Pro_Forma_Invoices_And_PDF.md).

## 0.5.1 — 2026-12-12 — DMS-0004-2 — bugfix
Fixes from the first test on an Android phone: the keyboard no longer covers the login form, the week view shows patient
names, icon buttons are centred, and photo buttons report a refused camera permission. Phone and web now pick up each
other's changes within 15 seconds, and the web no longer gets stuck on "New appointment".
See [DMS-0004-2](docs/tickets/DMS-0004-2_Android_Testing_Fixes_Keyboard_Week_View_Sync_And_Navigation.md).

## 0.5.0 — 2026-12-12 — DMS-0004-1 — feature
Buttons glow purple-to-gold on hover and press; selected choices, including Today in the calendar, are solid purple.
Delete and sign-out confirmations are an in-app popover over a blurred background. The clinic's name and logo head the
side menu, the clinic phone field is validated like the patient's, and a developer credit was added. Mock server 0.3.0
moves deleted records to a trash list. Adds `expo-blur`, so Android builds must be rebuilt.
See [DMS-0004-1](docs/tickets/DMS-0004-1_Button_Effects_Confirm_Popover_Soft_Delete_And_Clinic_Branding.md).

## 0.4.1 — 2026-12-12 — DMS-0004 — chore
Unit tests for the new appointment, toast and time picker code and for the older files that had none; a racy test in
`use-services.test.tsx` fixed. No behaviour change.

## 0.4.0 — 2026-12-12 — DMS-0004 — feature
Phase 4: appointments. Calendar with Day / Week / Month / List views, status colours, "now" line and tap-a-free-slot
booking; book an existing or a brand-new patient, end time from the clinic's default length, double-booking warning;
appointment page with one-tap status, call/SMS/WhatsApp, edit and delete. Dashboard and patient pages open appointments,
and "Schedule" on a patient now books them. Toasts now confirm every save, update, delete and status change (or say why
it failed), and report failed background refreshes. Service names can be translated per language; appointments take
several reasons (chips, numbered from three); each patient has a History tab of completed visits. Needs mock server
0.2.0 (it upgrades `db.json` on start and keeps a backup). Times are typed or picked from a clock.
See [DMS-0004](docs/tickets/DMS-0004_Appointments_Calendar_And_Toasts.md).

## 0.3.1 — 2026-12-12 — DMS-0003 — bugfix
Patient form: date of birth can be picked from a calendar; phone numbers are validated, grouped by country and shown with
the country flag; email endings that do not exist (e.g. `.comtest`) are rejected.
Faster and more robust: smaller web bundle, requests time out after 15 s, and on a phone in development the API address
follows the computer running Expo.

## 0.3.0 — 2026-12-12 — DMS-0003 — feature
Phase 3: patients. Searchable, filterable, paged list (table on web, cards on phones), detail page with allergy alert,
call/SMS/WhatsApp and Info · Appointments · Invoices tabs, add/edit form (3-step wizard on phones) with camera/gallery/file
photo, activate/deactivate, delete, and a reusable patient picker. Dates are typed in the user's chosen format.
See [DMS-0003](docs/tickets/DMS-0003_Patients_Register_List_Detail_And_Picker.md).

## 0.2.2 — 2026-12-11 — DMS-0002 — chore
Phase 2.2: UI tests with Jest (`jest-expo` + React Native Testing Library): 171 tests for the shared components,
hooks, auth context, utilities and the login, home, more, preferences, clinic and services screens (`npm run test:ui`).
`InfoBanner` is now one accessible element so the danger tone is announced as an alert. No other behaviour change.
See [DMS-0002](docs/tickets/DMS-0002_Clinic_Setup_Services_And_Unit_Tests.md).

## 0.2.1 — 2026-12-11 — DMS-0002 — chore
Phase 2.1: TypeScript conventions applied to the existing code (explicit return types, named prop types, `Href`-typed
links, token storage as classes per platform), stricter `tsconfig` flags and lint rules, Vitest with 73 unit tests
for the non-UI layer (`npm test`, `npm run check`). No behaviour change.
See [DMS-0002](docs/tickets/DMS-0002_Clinic_Setup_Services_And_Unit_Tests.md).

## 0.2.0 — 2026-12-11 — DMS-0002 — feature
Phase 2: clinic profile (details, logo, dentist, appointment defaults, pro-forma invoice settings), services price
list in ALL and EUR (search, filter, add/edit/delete, on/off), date format and week start in Preferences.
API layer rebuilt on an `HttpClient` interface, repositories and error classes (needed by the new screens).
See [DMS-0002](docs/tickets/DMS-0002_Clinic_Setup_Services_And_Unit_Tests.md).

## 0.1.0 — 2026-12-11 — DMS-0001 — feature
Initial project: mock backend with OpenAPI docs, Expo app skeleton (Android + web), purple design system,
English/Italian/Albanian i18n, login + session, dashboard, navigation, project documentation and instructions.
See [DMS-0001](docs/tickets/DMS-0001_Initial_Project_Discussion_And_Architecture.md).
