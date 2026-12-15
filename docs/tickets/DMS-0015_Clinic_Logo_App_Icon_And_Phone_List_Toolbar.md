# DMS-0015 — Clinic logo as app icon, and the phone list toolbar (v1.0.3)

## 1. Summary
Found while testing the first production APK (1.0.2) on a phone: the launcher icon was still the Expo template icon,
and on the Patients and Invoices lists the "New …" button wrapped onto its own row below the filter. Both fixed.

## 2. Discussion & decisions
- Source artwork: `assets/images/sdc-logo.png` (512 × 512, transparent background, supplied by the owner). All icon
  files are generated from it; the 1024 px outputs are upscaled, so they are slightly soft. A larger original would
  be sharper (assumption: acceptable for now).
- Android adaptive icon: logo on a white background, logo about 60% of the canvas (inside the safe zone).
- Android themed (monochrome) icon: only the dark outlines of the logo, in white with alpha (a flat silhouette would be
  a blob, because the handles are filled white).
- Splash (dark purple background): the colour logo on a white rounded tile.
- Phone toolbar: the primary button is icon-only below the `medium` breakpoint (its title stays as the accessible
  name). Chosen over a floating button because it needs no new component; wide screens and web are unchanged.
- Release note: the icons are part of the native build (new APK needed); the toolbar change is JavaScript (over the air).

## 3. What changed
- `assets/images/icon.png`, `android-icon-foreground.png`, `android-icon-background.png` (now plain white),
  `android-icon-monochrome.png`, `splash-icon.png` — regenerated from the logo; `sdc-logo.png` added.
- `public/icon-192.png`, `icon-512.png`, `apple-touch-icon.png` — regenerated (web manifest / iPhone home screen).
- `src/screens/patients/patient-list-screen.tsx`, `src/screens/invoices/invoice-list-screen.tsx` — `iconOnly={!medium}`
  on the "New patient" / "New pro-forma" button.
- `package.json`, `app.json` — 1.0.3. `CHANGELOG.md`, `docs/README.md`.

## 4. How to run / verify
- `npm run check` — clean (Vitest 317, Jest 386); `npx expo-doctor` 20/20. Existing tests find the button by its
  accessible name, which is unchanged.
- **Not verified:** how the icons look in the launcher / splash / themed mode, and the toolbar on a real phone
  (needs the new build and the update).

## 5. Version
1.0.2 → 1.0.3 (bugfix).

## 6. Open points / follow-ups
- Build a new APK (icons), install it over the old one (same signing key, higher version code).
- If icon-only is not liked: keep the text and move the button (e.g. a floating "+").
