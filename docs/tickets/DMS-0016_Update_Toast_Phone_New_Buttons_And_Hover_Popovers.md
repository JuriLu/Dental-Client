# DMS-0016 — Update toast, phone "New" buttons and hover popovers (v1.1.0)

## 1. Summary
Five owner requests after testing the 1.0.3 APK: (1) a toast the first time the app opens after an update, (2) phone
"New" buttons with text again, (3) the web "?" popup lingers 1 s, (4) a blocked patient delete reports with a toast,
(5) the allergy triangle in the patient list has a hover popover. All JavaScript, so it ships over the air.

## 2. Discussion & decisions
- **Update toast:** compares the running version (`Constants.expoConfig.version`) with the last one seen, stored per
  platform (SecureStore on Android, localStorage on web) with the same classes as the session token. The very first
  launch only records the version (nothing was "updated"). Assumption, not yet verified on a real OTA: after an update
  `expoConfig.version` reflects the new bundle's `app.json`. If it does not, the toast would never fire; the fix would
  be to read `Updates.manifest` instead.
- **Phone buttons:** title "New" + icon (`person_add` for patients, `receipt_long` for pro-formas, also on wide
  screens); the full name stays as the accessibility hint. This supersedes the icon-only decision of DMS-0015.
- **"?" popup:** on pointer leave the bubble closes after 1000 ms; re-entering the "?" cancels the close. The popup
  layer lets the pointer through (so the "?" keeps its hover), so the card itself opts back in (`pointerEvents: auto`, web
  only): it stays open while the pointer is on the card and closes at once when the pointer leaves it. The 1 s delay is
  the time to travel from the "?" to the card. Touch behaviour unchanged.
- **Delete blocked:** `ConflictError` → `toast.error(patients.deleteBlocked)`; the in-page banner (state `notice`) was removed.
- **Allergy popover:** new `HoverTip`: web only (no hover on phones), shrink-to-fit, above the icon, uses `HelpLayer`.
  `tone="danger"` (used for allergies) gives the light red background and red text of the delete button.

## 3. What changed
- `src/lib/updates/announce-update.ts` (+ test) — pure logic; `last-seen-version-storage.ts` / `.web.ts` — storage per platform.
- `src/app/_layout.tsx` — runs the announcement once per launch; `i18n` is now imported first as a value.
- `src/components/hover-tip.tsx` (+ test), `index.ts` — the popover. `help-bubble.tsx` — 1 s linger.
- `src/screens/patients/patient-row.tsx` — allergy icon wrapped in `HoverTip`.
- `src/screens/patients/patient-list-screen.tsx`, `src/screens/invoices/invoice-list-screen.tsx` — "New" buttons.
- `src/screens/patients/patient-detail-screen.tsx` — toast instead of banner; tests updated.
- `src/lib/i18n/locales/{en,it,sq}.ts` — `common.updatedTo`, `common.new`.
- `package.json`, `app.json` — 1.1.0. `CHANGELOG.md`, `docs/README.md`.

## 4. How to run / verify
- `npx tsc --noEmit`, `npx expo lint` clean; Vitest 321 passed; Jest 387 passed (run as separate commands;
  once, Vitest failed on every file when started from `npm run check` and passed on rerun).
- **Not verified:** the hover popovers and the 1 s delay in a browser, the "New" buttons on a phone, the update toast on
  a real over-the-air update.

## 5. Version
1.0.3 → 1.1.0 (feature: new user-visible behaviour; MINOR by §6).

## 6. Open points / follow-ups
- The first toast appears on the update after this one (this version only records the version).
- **Follow-up DMS-0016-1 (bugfix, found after merge):** the first over-the-air bundle was exported without `EXPO_PUBLIC_API_URL` (`eas.json` `env` applies to builds, not to `eas update`), so it contained `http://localhost:3002/api`; release builds refuse that at start-up and the app rolled back to the embedded build. Republished with the variable set and the bundle checked. The permanent fix (EAS environment variable and a guard) is DMS-0018 in Sprint-0.
