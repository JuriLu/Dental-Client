# DMS-0003 — Patients: register, list, detail, add/edit and picker

Phase 3 of [`PLAN.md`](../../PLAN.md). Version **0.2.2 → 0.3.0** (feature).

## 1. Summary
Patients are now fully manageable on web and Android: a searchable, filterable list that is shown at once (table on
wide screens, cards on phones, loaded page by page), a detail page with allergy alert, call/SMS/WhatsApp actions and
Info · Appointments · Invoices tabs, an add/edit form (3-step wizard on phones, sectioned page on wide screens) with
photo from camera, gallery or file, activate/deactivate, delete, and a reusable `PatientPicker` for Phases 4 and 5.
No server change was needed. Checked with `npm run check` and a headless-browser scenario against the mock API.

## 2. Discussion & decisions
- **Server-side search, filter and paging.** The mock server already supports `q`, `status`, `_sort`, `_page/_limit`
  and the `X-Total-Count` header, so the list asks the server instead of loading every patient. `HttpClient` got
  `requestPage()` (items + total) for this; the total drives the "N in total" line and "Load more".
- **Infinite scroll plus a button.** `onEndReached` loads the next page; a "Load more" button is also shown because
  scroll events are unreliable on desktop web.
- **Search is debounced (300 ms)** so a request is not sent per keystroke.
- **Dates are typed in the user's own format** (Preferences → date format). `parseDateInput` is strict (rejects
  `31/02/1990`, short years) and the form sends `YYYY-MM-DD` to the API. Birth dates before 1900 or in the future are rejected.
- **Emergency contact is both-or-neither**: a name without a phone (or the reverse) is a validation error.
- **Allergy details are kept only while "has allergies" is on.**
- **Delete vs. deactivate.** The server answers 409 when a patient has appointments or invoices; the app explains it
  (`patients.deleteBlocked`) and offers Deactivate instead. After a delete the app goes to `/patients` rather than `back()`.
- **Placeholders (owner-approved):** "Schedule" and "New pro-forma" are shown on the detail page as disabled buttons
  until Phases 4 and 5 provide the screens they open.
- **Phone wizard:** *Next* validates only the fields of the current step (`PATIENT_STEPS`); on *Save* the wizard jumps
  to the first step that has an error.
- **Branching note:** `feature/DMS-0003-patients` was created from `feature/DMS-0002-clinic-setup-services`
  (DMS-0002 was not merged yet). After it was merged into `master` (PR #1), the branch was fast-forwarded to it.

## 3. What changed
**`src/lib/api/`**
- `http-client.ts` — `Page<T>` type and `requestPage()` on the `HttpClient` interface.
- `fetch-http-client.ts` — shared private `fetchJson()`; `requestPage()` reads `X-Total-Count` (missing/NaN → `null`).
- `repositories/patient-repository.ts` — `PatientRepository` (extends `CrudRepository`): `listPage`, `setStatus`, `appointments`, `invoices`.
- `index.ts`, `query-client.ts` — `api.patients`; `queryKeys.patients.*`.

**`src/types/api.ts`** — `GENDERS`/`Gender`, `Patient.gender`, `PatientInput`.

**`src/lib/`**
- `i18n/date-input.ts` — `parseDateInput`, `formatDateInput`. `i18n/use-formatters.ts` also exposes `dateFormat`.
- `patients/patient-utils.ts` — `fullName`, `ageOn`, `phoneUrl`, `smsUrl`, `whatsappUrl`, `dialableNumber`.
- `patients/patient-form.ts` — zod schema (`createPatientSchema`), `patientToFormValues`, `PATIENT_SOURCES`, `PATIENT_STEPS`.
- `validation/messages.ts`, `use-validation-messages.ts` — new `date(format)` message.
- `media/pick-image.ts` — `source: 'camera'` (asks for camera permission; denied → `null`).
- `i18n/locales/{en,it,sq}.ts` — `patients.*`, `invoiceStatus.*`, `validation.date`, `common.{next,step,select,clear,close}`.

**`src/hooks/`** — `use-patients.ts` (`usePatients` infinite query, `usePatient`, appointments/invoices, save/status/delete mutations), `use-debounced-value.ts`.

**`src/components/`** — `image-field.tsx` (optional camera button, hidden on web), `save-bar.tsx` (`saveIcon`).

**`src/screens/patients/`** — `patient-row.tsx` (table row / card, table header), `patient-list-screen.tsx`,
`patient-detail-screen.tsx`, `patient-form.tsx` (wizard/sections), `patient-form-screen.tsx` (New/Edit), `patient-picker.tsx`, `index.ts`.

**`src/app/(app)/patients/`** — `_layout.tsx` (4 screens), `index.tsx`, `new.tsx`, `[id]/index.tsx`, `[id]/edit.tsx`.
Home's "New patient" quick action now opens `/patients/new`.

**Tests** — Vitest: `date-input`, `patient-utils`, `patient-form`, `requestPage`, `PatientRepository`. Jest: `usePatients` family,
`useDebouncedValue`, list, detail, form (wide + wizard + edit) and picker screens; camera, `saveIcon` and `dateFormat` additions.

## 4. Architecture / design notes
- `usePatients` is a `useInfiniteQuery` whose `select` flattens pages into `{ patients, total }`; next page exists while `loaded < total`
  (or, with no total, while the last page was full).
- `PatientPicker` reuses `usePatients({ status: 'active' })`, so it lists patients immediately, as the plan requires.
- Photos are stored as a small PNG data URL (≤ 400 px), like the clinic logo.

## 5. How to run / verify
```bash
npm run check          # tsc + expo lint + Vitest + Jest
```
Result: tsc clean, lint 0 problems, Vitest 17 files / 127 tests, Jest 45 suites / 219 tests, all passing.
Headless Edge scenario against the mock API (web, 1280 px and 390 px): 26/26 checks — list/search/filter/pagination,
create with validation, edit, deactivate/activate, delete blocked (409) and delete, not-found, phone wizard, no console errors.
**Not verified:** on a real Android device (camera, `tel:`/`sms:`/WhatsApp links, wizard feel). Camera needs a **new APK**
(the `expo-image-picker` plugin adds the CAMERA permission at build time).

## 6. Version
0.2.2 → **0.3.0** — new user-visible capability (Phase 3 deliverable); `package.json` and `app.json` identical.

## 7. Open points / follow-ups
- Wire the disabled "Schedule" (Phase 4) and "New pro-forma" (Phase 5) buttons on the detail page.
- Photos as data URLs bloat `db.json`; move to file storage with the real backend (Phase 7).
- Table row actions (quick call/edit) from the mockups are not included; the whole row opens the patient.

## 8. Follow-up: form tweaks and loading time (0.3.0 → 0.3.1)

**Requested:** calendar for the date of birth; phone validation, country grouping and flag; stricter email; slow first
start; phone cannot reach the local API.

**Decisions**
- **Own calendar** (`components/calendar.tsx`, `date-field.tsx`): same behaviour on web and Android, with year and month
  shortcuts. Typing the date still works. The week starts as set in Preferences.
- **Phones** use `libphonenumber-js`; a number without `+` is read as Albanian. Saved in international spacing.
  A stored number that is not valid must be corrected before that patient can be saved again.
- **Flags** are SVG images from `country-flag-icons` (Windows has no flag emoji).
- **Email:** the ending must be in the IANA list (`tlds`), or `.example`/`.test` (demo data). Applies to patient and
  clinic. It cannot tell whether a mailbox exists. The server does not check this.
- **Speed:** `date-fns` imported by subpath. Shared web bundle 2.3 MB → 1.5 MB. The long first start seen with
  `expo start` is development bundling (Android: 11 MB, 19 s the first time); a production web build loaded in about
  0.6 s on the PC itself (no network delay).
- **Network:** 15 s request timeout; `resolveApiUrl` swaps `localhost` for the dev server's address on devices.

**Also changed:** `lib/phone/`, `lib/calendar/`, `lib/validation/{email,fields}.ts`, `lib/api/{fetch-http-client,resolve-api-url,index}.ts`,
`components/{phone-field,text-field}.tsx`, locales, `jest.config.js` + `test/asset-stub.js`. Tests added for each.

**Verified:** `npm run check`; headless Edge (web): grouping, flag, `.comtest` rejected, calendar pick, save.
**Not verified:** on an Android device (calendar modal, flags, automatic API address).
