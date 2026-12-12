# DMS-0004 — Appointments: calendar, booking, detail — and toasts

Phase 4 of [`PLAN.md`](../../PLAN.md), plus app-wide toasts. Version **0.3.1 → 0.4.0** (feature).

## 1. Summary
The schedule can now be run from the browser and the phone: a calendar with Day / Week / Month / List views, booking by
tapping a free time, an appointment form that books an existing or a brand-new patient and warns about double bookings,
and an appointment page where the status changes with one tap. The dashboard and patient pages link into it.
Separately, the owner asked that the app always says what is happening: every create, update, delete and status change
now shows a success or failure toast, and failed background refreshes are reported.
Follow-up requests in the same ticket: service names can be translated per language; an appointment has a
**list** of reasons (chips, numbered once there are three or more); and every patient has a **History** tab with
their completed visits as cards that open the appointment. These needed a mock-server change (0.1.0 → 0.2.0).

## 2. Discussion & decisions
- **Toasts (owner request).** One `ToastCenter` (a plain class, no React) holds the toasts and timers; `ToastHost` draws
  them at the top (top-right on web), mounted once in the root layout. Success 4 s, errors 6 s, at most 3, a repeated
  message shows once. A success clears earlier error toasts (a failure that was fixed is no longer news).
  Errors are announced as alerts for screen readers.
- **Where toasts appear:** saving/creating/deleting clinic, services, patients, appointments; service on/off; patient
  activate/deactivate; appointment status; preferences; "could not open" for call/SMS/WhatsApp. Validation failures
  show a toast *and* stay next to the fields and in the save bar (the toast disappears, the field message does not).
  The delete-blocked explanation for patients stays a banner (it is guidance, not news).
- **Background:** `useQueryToasts` reports a refresh that failed while older data is on screen, and "connected again"
  once the server answers after a network failure. First-load failures stay in the screen's own error state.
- **Spinners:** the calendar shows one while a range loads; status chips show one on the chip being saved; save and
  delete buttons already had `loading`.
- **Calendar:** built in-house (no library): time grid for Day/Week (hours from the clinic's working hours, widened to
  include anything booked outside them), Month grid (chips on wide screens, dots on phones), List = the next 14 days.
  Week by default on wide screens, Day on phones (as in PLAN.md). Overlapping appointments sit side by side.
  The week starts on the day chosen in Preferences.
- **Booking:** tapping a free half-hour opens the form at that time; the end is filled from the clinic's
  `defaultAppointmentMinutes` and moves with the start; length chips 15–90 min; reason chips from active services.
  "New patient" creates the patient (name + phone) and then the appointment, in one save.
- **Double bookings warn, they do not block** (a dentist may squeeze a patient in). Cancelled/no-show slots are free.
- **Status changes are optimistic** on the appointment page and roll back if the server refuses.
- **Assumption:** the appointment detail is a normal page, not a sheet/popover; it works the same on web and Android.
- **Service names per language (owner request).** A service keeps its main `name` and gets optional
  `translations: { en, it, sq }`; the app shows the one for the UI language, falling back to the main name.
  Search matches every language; the list sorts by the shown name. Categories are still single-language (not asked).
- **Several reasons per appointment (owner request).** `reason` (one text) became `reasons: [{ serviceId, label }]`.
  A reason picked from (or typed as) a service keeps its id, so it is shown in the reader's language and can later
  prefill pro-forma lines (Phase 5); anything else is free text. Typing a service's name in any language is
  recognised as that service. `label` is the text at booking time and the fallback if the service is deleted.
  The field is a chips input: Enter or a comma adds, × or Backspace removes, suggestions are the active services not
  yet chosen, and text typed but not confirmed is kept when leaving the field. One or two reasons show as chips in a
  row; three or more as a numbered list of chips — the same in the form, the appointment page and the history.
- **Patient history (owner request).** A new **History** tab (Info · History · Appointments · Invoices) lists
  *completed* appointments, newest first, as cards: date tile, weekday and date, time and length, reasons, notes.
  A card opens the appointment. The Appointments tab still lists everything.
  **Assumption:** only status *Completed* counts as "done successfully".
- **Data upgrade.** `Dental-Server/migrate.js` upgrades an existing `db.json` on start (once, after copying it to
  `db.before-0.2.0.json`): services get empty translations (the demo services get Italian and Albanian names unless
  renamed), and each old `reason` becomes a one-item `reasons` list (matched to a service when the text equals its
  name). Nothing is lost. Old free-text reasons such as "Cleaning" stay as typed, so they are not translated.
- **Removed:** `react-native-reanimated` is not used for toasts (it cannot load under Jest); RN `Animated` does the fade.
- **Time picker (owner request).** Every time input (appointment start and end, clinic opening and closing) is a
  `TimeField`, built like `DateField`: type it (24-hour, the colon is added) or tap the clock icon for a Material-style
  dial: hour : minute header, hours on two rings (1–12 outside, 13–00 inside), tap or drag to any minute, Cancel / OK.
  Built in-house (no library) so it is the same on web and Android.
- **Test gaps (owner request).** Files with logic but no direct test got one. Still untested on purpose (INSTRUCTIONS
  §4.6): app shells, `stack-options`, route files, the component gallery. `patient-form`, `clinic-form` and
  `appointment-form` are tested through their screens.

## 3. What changed
**`src/lib/toast/`** — `toast-center.ts` (`ToastCenter`, `toast` singleton), `use-query-toasts.ts`.
**`src/components/`** — `toast-host.tsx`, `icon-button.tsx`, `chip-list.tsx` (chips in a row, numbered list from 3),
`chips-input.tsx` (multi-value field with suggestions) — new; exported from `index.ts`.
**`src/app/_layout.tsx`** — mounts `ToastHost`, calls `useQueryToasts`.
**`src/lib/api/`** — `repositories/appointment-repository.ts` (`between`, `getWithPatient`, `setStatus`); `api.appointments`;
`queryKeys.appointments`. **`src/types/api.ts`** — `AppointmentInput`, `AppointmentReason`; `Appointment.reasons` replaces `reason`;
`ServiceInput.translations`.
**`src/lib/appointments/`** — `schedule.ts` (view ranges, navigation, `layoutDay`, `findOverlaps`, clock helpers),
`appointment-form.ts` (zod schema, `appointmentToFormValues`, `quickPatientInput`, `toIso`), `reasons.ts`
(`addReason`, `sameReason`, `reasonFromText`, `completedHistory`).
**`src/lib/services/`** — `service-name.ts` (`serviceName`, `allServiceNames`, `reasonLabel`); `service-list.ts` searches
all languages and sorts by the shown name; `service-form.ts` has the three translation fields.
**`src/hooks/`** — `use-service-names.ts` (service and reason names in the UI language), `use-appointments.ts` (range, detail, save incl. new patient, optimistic status, delete); `usePatient` waits for an id.
**`src/screens/appointments/`** — `appointment-calendar-screen.tsx`, `time-grid.tsx`, `month-view.tsx`, `agenda-view.tsx`,
`status-chips.tsx`, `appointment-detail-screen.tsx`, `appointment-form.tsx`, `appointment-form-screen.tsx`, `index.ts`.
**`src/app/(app)/appointments/`** — `_layout.tsx`, `index.tsx`, `new.tsx` (`?date&time&patientId`), `[id]/index.tsx`, `[id]/edit.tsx`.
**Existing screens** — toasts in clinic, services (form + list toggle), patients (form + detail), preferences
(the inline saved/failed banners were replaced). Services: row, list, toasts and delete prompt use the translated
name; the form has a "Name in each language" card. Patient page: new History tab with visit cards. Home: rows and next-patient card open the appointment; "New appointment"
opens the form. Patient page: "Schedule" books for that patient; history rows open the appointment.
**i18n** — `common.addMore/addItem/removeItem`, `services.sectionNames/namesHint`, `patients.tabHistory/noHistory`,
`appointments.reasonHint`, `appointments.*`, `validation.appointmentEnd`, `common.refreshFailed/backOnline`, `services.created/updated/deleted/enabled/disabled`,
`patients.created/updated/deleted/activated/deactivated` (en, it, sq).
**Tests / setup** — `test/render.tsx` draws `ToastHost`; `test/jest-setup.ts` clears toasts after each test; `plainAppointment` fixture.
**Docs** — `INSTRUCTIONS.md` §4.4 gains the toast rule; README code map; PLAN status.
**`../Dental-Server/`** (0.1.0 → 0.2.0) — `openapi.yaml` (`ServiceInput.translations`, `AppointmentReason`,
`AppointmentInput.reasons`); `server.js` validates and normalises both and runs the upgrade; `migrate.js` (new);
`seed.js` (translated demo services, demo appointments with several reasons); `README.md`; `.gitignore` ignores the backup.
**Time picker** — `lib/calendar/clock.ts`; `components/time-field.tsx`, `time-picker.tsx`, and `picker-modal.tsx` /
`picker-option.tsx`, now shared with the date picker (`date-field.tsx`, `calendar.tsx`). Used by the appointment and
clinic forms. i18n `common.openClock/chooseHour/chooseMinute/ok`.
**New tests** — API errors, query client, API entry point, token storage, web confirm, invoice number, date formats,
language handling, flags, clock, background toasts, service names; calendar, chip list, icon, icon button, phone field,
the picker parts; agenda, month, time grid, status chips, patient row; failure cases on the appointment, patient and
clinic screens. A racy test in `use-services.test.tsx` now holds its response back by hand.

## 4. Architecture / design notes
- `ToastCenter` is UI-free so any layer can report; React reads it with `useSyncExternalStore`.
- Times are stored in UTC and shown/entered in local time (`toIso`, `minutesOfDay`, `dayKey`).
- `useAppointments` keeps the previous range on screen while the next one loads (`keepPreviousData`).
- Saving an appointment invalidates appointments, the dashboard and that patient's history.

## 5. How to run / verify
`npm run check` → tsc clean, lint 0 problems, Vitest 33 files / 235 tests, Jest 72 files / 324 tests — all passing.
The clock dial was clicked and dragged in headless Edge on a temporary page; not yet tried on a device.
Upgrade checked on a copy of the real `db.json`: 8 services and 10 appointments upgraded, backup written, second start
changes nothing. Browser (copy of the API): 6/6 — four reasons (two services, two typed) saved in order with service
ids, list layout, History card opens the visit, reasons and service list in Italian, no page errors.
Headless Edge against a copy of the mock API (your `db.json` untouched), 1280 px and 390 px: 12/12 — week blocks,
slot booking prefill, validation toast, end follows start, new-patient booking + success toast, one-tap status,
overlap warning, edit, delete, dashboard row → appointment, no console errors.
**Not verified:** on an Android device (time grid scrolling, toasts above the tab bar, modal date picker).

## 6. Version
0.3.1 → **0.4.0** — new feature (Phase 4) and new user-visible behaviour (toasts, translations, history). `package.json`,
`app.json`, lock file. Pre-1.0, so the `reason` → `reasons` contract change rides in this MINOR (SemVer §4).
Mock server 0.1.0 → **0.2.0** (API change); pairs with app 0.4.0. Older app versions cannot save appointments against it.
0.4.0 → **0.4.1** — the unit tests, committed separately from the feature (tests only, so PATCH).

## 7. Open points / follow-ups
- **Restart the mock server** after pulling (`npm run dev` restarts by itself when `server.js` changes) so it upgrades
  `db.json`; until then the app cannot save appointments (the old server still requires `reason`).
- Service categories are not translated; old free-text reasons are not translated.
- Phase 5 can prefill pro-forma lines from a completed visit's service reasons.
- Drag to move/resize appointments; a "today" mini-month beside the day view on wide screens (from the mockups).
- "New pro-forma" on patient and appointment pages arrives with Phase 5.
- The branch was cut from `feature/DMS-0003-patient-form-tweaks` (0.3.1), which is not in `develop` yet: merge that first.
