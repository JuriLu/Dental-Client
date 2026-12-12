# DMS-0004-1 — Button effects, confirm popover, soft delete and clinic branding

A pause from the phases in [`PLAN.md`](../../PLAN.md) for UI polish. Version **0.4.1 → 0.5.0** (feature).

## 1. Summary
Buttons now react to hover and press with a purple-to-gold glow, and selected choices are solid purple. Confirmations
(delete, sign out) are an in-app popover over a blurred background instead of the browser or system dialog. The clinic's
name and logo head the side menu, the clinic phone field matches the patient one, and a developer credit was added.
The mock server now soft-deletes records.

## 2. Discussion & decisions
- **Button effect (owner request).** Based on the "Neumorphic CTA Button" (no. 13) of
  [this list](https://veebilehed24.ee/en/blog/css-effects/20-modern-css-buttons-hover-effects-and-animations-2026/),
  with a purple-to-gold glow, kept subtle because this is a management app. It applies to the app's content, not to the
  side-menu actions.
  - Hover: lifts 3 px with a glow. Pressed: 1 px with the glow. Touch screens have no hover, so only the press shows.
  - Primary buttons (such as Save) keep their gradient and only get the movement and glow.
  - Delete turns solid red with a red glow.
  - **Assumption:** Deactivate / Activate is an outline button that fills with the purple-to-gold gradient on hover or press.
  - **Assumption:** list rows, calendar cells and side-menu items keep their old behaviour.
- **Selected state.** A choice that stays chosen is solid purple with white text (view switcher, segmented controls,
  chips). **Today** in the calendar is purple when the day, week, month or list on screen contains today.
- **Confirmations (owner request).** One popover for every yes/no question, with a blurred and dimmed background.
  Cancel, the Android back button and Escape all cancel; a second question cancels the first.
- **Soft delete (owner request).** A deleted patient, service, appointment or invoice moves to a `trash` list in the
  mock server's database. It is about recoverability; it is not a speed improvement. No cascade, and the existing rule
  still applies: a patient with history cannot be deleted. There is no restore screen yet.
- **Clinic phone and email (owner request).** The phone now uses the same field and check as the patient's. The email
  already used the same check as the patient's, so nothing changed there.
- **Branding (owner request).** Clinic name and logo replace "ManaDent" at the top of the side menu and update as soon as
  the profile is saved. Phones have no side menu, so they show the same block on the More screen. The launcher icon and
  app name are fixed at build time and cannot follow the profile; the login screen and browser tab still say ManaDent.
- **Developer credit:** "Developed by Jurgen Lubonja · 2026", under the signed-in user (and at the bottom of More on phones).
- **Future idea, not planned:** selling the app to other clinics, with a super admin view. Recorded in
  [`PLAN.md` §10](../../PLAN.md) and the server README.

## 3. What changed

### `src/components`
| File | What it does / what was done |
|---|---|
| `interaction.ts` | New. `isHovered`, `hoverTransition` (web) and `hoverEffect(state, 'brand' \| 'danger')`, shared by all pressables. |
| `button.tsx` | New `accent` variant and `selected` prop; `danger` turns solid red on hover; hover effect on enabled buttons. |
| `icon-button.tsx` | Hover effect. |
| `segmented-control.tsx` | Selected segment solid purple; others get the hover effect. |
| `chip.tsx` | New. Selectable chip (patient source, service category). |
| `confirm-host.tsx` | New. The popover (`alertdialog`) that shows the pending question over a blur. |
| `confirm-layer.tsx` / `.web.tsx` | New. Native overlay with back-button handling / web modal with Escape. |
| `clinic-brand.tsx` | New. Clinic logo and name, falling back to the app icon and name. |
| `developer-credit.tsx` | New. The credit line. |
| `app-shell.web.tsx` | Sidebar uses `ClinicBrand` and shows the credit; sign-out confirm button is labelled. |
| `index.ts` | Exports the new components. |

### `src/app`, `src/screens`
| File | What was done |
|---|---|
| `app/_layout.tsx` | App wrapped in a `BlurTargetView` (needed to blur on Android); mounts `ConfirmHost`. |
| `screens/more.tsx` | On narrow screens: clinic brand card on top, credit at the bottom. |
| `screens/home/index.tsx`, `appointments/status-chips.tsx` | Hover effect on tiles and status chips. |
| `screens/appointments/appointment-calendar-screen.tsx` | Today's selected state; Today and New appointment aligned (was 4 px off). |
| `screens/patients/patient-detail-screen.tsx` | Deactivate / Activate uses `accent`. |
| `screens/patients/patient-form.tsx`, `services/service-form-screen.tsx` | Use `Chip`. |
| `screens/clinic/clinic-form.tsx` | Phone is a `PhoneField`. |

### `src/lib`, `src/theme`
| File | What was done |
|---|---|
| `lib/confirm.ts` | Now a small store (`confirmStore`) plus `confirmAsync`, same signature as before. |
| `lib/confirm.web.ts` | Removed: one implementation serves both platforms. |
| `lib/appointments/schedule.ts` | `showsToday(view, anchor, weekStartsOn, now)`. |
| `lib/clinic/clinic-form.ts` | Phone validated like the patient's. |
| `lib/i18n/locales/{en,it,sq}.ts` | `common.developedBy`. |
| `theme/colors.ts`, `theme/tokens.ts` | `gold`, `gradients.accent`, `shadows.glow`, `shadows.glowDanger`, `type.fine`. |

### Tests
New: `confirm-host.test.tsx`, `clinic-brand.test.tsx`, `lib/confirm.test.ts`. Updated: `schedule.test.ts`,
`more.test.tsx`. Removed with the old dialog code: `lib/confirm.test.tsx`, `lib/confirm.web.test.ts`.

### Other
- `package.json`: added `expo-blur` (`npx expo install`); version 0.5.0, also in `app.json`.
- `Dental-Server` (own repository), 0.3.0: `server.js` soft delete, `/api/trash` answers 404, patient codes of trashed
  patients are not reused; `openapi.yaml` and README updated.

## 4. Architecture / design notes
- **Asking for confirmation:** call `confirmAsync(message, confirmLabel)` from anywhere; `ConfirmHost`, mounted once,
  draws it. Do not use `Alert` or `window.confirm`.
- **New pressables** should use `hoverEffect` from `components/interaction.ts` so they match.
- **Android blur** needs the blurred content inside a `BlurTargetView`. It blurs on Android 12+ only; older versions
  get the dim layer.

## 5. How to run / verify
- Restart the mock server to get soft delete (`npm start`, or keep `npm run dev` running).
- An existing Android development build or APK must be rebuilt for `expo-blur`; Expo Go already includes it.
- `npm run check` (typecheck, lint, Vitest, Jest): clean.
- Soft delete checked against a throwaway copy of the server: deleted records return 404 and appear in `trash`,
  patient codes are not reused, a patient with history still gets 409.
- Checked visually in a desktop browser (headless Edge, 1366×860): glow, Today state, Deactivate fill, confirm popover
  and Cancel, side menu after renaming the clinic, phone and email validation, credit line.
- **Not verified:** Android (emulator or device), phone-width layout, the red Delete hover (not looked at on screen).

## 6. Version
0.4.1 → 0.5.0: new user-visible behaviour, so a MINOR bump while the major version is 0. Mock server 0.2.0 → 0.3.0.

## 7. Open points / follow-ups
- Review on an Android device and at phone width.
- Confirm texts still say the deletion cannot be undone, which is true in the app but no longer for the data.
- A way to restore from the trash, if wanted.
- Live testing setup and performance work (next topics).
