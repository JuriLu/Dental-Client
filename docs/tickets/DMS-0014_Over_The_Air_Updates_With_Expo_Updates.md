# DMS-0014 — Over-the-air updates with expo-updates (v1.0.2)

## 1. Summary
The Android app can now receive JavaScript and asset changes over the air (EAS Update) without a new APK. This has to be
in the APK from the start, so it is done before the first production build.

## 2. Discussion & decisions
- **Runtime version is the manual string `"1"`, not the `appVersion` policy.** `eas update:configure` proposed
  `appVersion`, but every commit here bumps the app version (docs/INSTRUCTIONS.md §6), so an installed 1.0.2 APK would
  never match an update published from 1.0.3. With `"1"`, an update reaches every APK built with runtime `1`.
  **Rule:** raise it (`"2"`, …) only when native code changes (new native package, SDK upgrade, `app.config.ts`
  native settings); that needs a new APK.
- `fingerprint` policy was rejected: the fingerprint is computed locally on Windows and on EAS (Linux) and can differ.
- Default `expo-updates` behaviour kept: it checks at launch, downloads in the background and applies the update on the
  next launch (close and open the app twice).
- Channels: `development`, `preview`, `production` (one per EAS build profile). The web app is not affected.

## 3. What changed
- `package.json` / `package-lock.json` — `expo-updates` ~58.0.23; version 1.0.2.
- `app.json` — `runtimeVersion: "1"`, `updates.url` (the EAS project's update server); version 1.0.2.
- `eas.json` — `channel: "development"` added to the development profile (preview/production already had theirs).
- `CHANGELOG.md`, `docs/README.md` — entries.

## 4. How to run / verify
- `npm run check` — see chat for the result. `npx expo config` shows `runtimeVersion` and `updates.url`.
- To publish a JS-only change: `npx eas-cli update --channel production --message "…"` (after merging to `master`).
- **Not verified:** an update reaching a real device (needs a built APK first).

## 5. Version
1.0.1 → 1.0.2 (tooling, no behaviour change).

## 6. Open points / follow-ups
- Publishing updates from CI (next Phase 7 step).
- After the first APK is installed: publish a trivial update and confirm it arrives.
