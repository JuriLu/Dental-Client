# DMS-0004-2 — Android testing fixes: keyboard, week view, sync and navigation

The first test on a real Android phone (Samsung S23 Ultra, Expo Go). Version **0.5.0 → 0.5.1** (bugfix).

## 1. Summary
Fixes what the first device test found: the keyboard covering the login form, missing details in the phone's week view,
off-centre icon buttons, photo buttons that gave no feedback, data not updating between phone and web, and a web page
that got stuck on "New appointment".

## 2. Discussion & decisions
- **Testing setup.** Expo Go with the mock server on the PC; phone and PC on the same network (the phone's hotspot works).
  No build or settings change is needed: in development the app replaces `localhost` with the PC's address.
- **Week view on a phone.** Columns are too narrow for time and name, so blocks show the patient's last name only; the
  position already shows the time. The week view stays. Wide screens are unchanged.
- **Sync.** Not a json-server limitation: the app kept its cached copy and never asked again. It now refetches every 15 s
  while in front, and on return. **Assumption:** polling is enough for one user; no live push.
- **Web menu.** Choosing a section now opens its first page, so a half-filled form in that section is discarded. Android
  tabs behave as before.
- **Photos.** On the first try nothing opened and the gallery button kept spinning (both buttons shared one loading
  state). After a restart of the test session the camera asked for permission and worked. **The cause of the first hang
  is unknown.**
- **Login keyboard (owner request).** Only the login screen for now; other forms were not changed.

## 3. What changed

### `src/screens`
| File | What was done |
|---|---|
| `login.tsx` | `KeyboardAvoidingView` pads on Android too (the window no longer resizes for the keyboard). |
| `appointments/time-grid.tsx` | Compact blocks show the last name, on as many lines as fit. |
| `home/index.tsx`, `patients/patient-detail-screen.tsx`, `appointments/appointment-detail-screen.tsx` | Links into another section pass `withAnchor`, keeping that section's list underneath. |

### `src/app`
| File | What was done |
|---|---|
| `_layout.tsx` | Mounts `useAppFocus`. |
| `(app)/appointments/_layout.tsx`, `(app)/patients/_layout.tsx` | `unstable_settings.initialRouteName = 'index'`. |

### `src/components`
| File | What was done |
|---|---|
| `app-shell.web.tsx` | Menu tabs reset on focus; choosing the current section returns to its first page. |
| `icon.tsx` | Glyph centred in its box and unaffected by the phone's font size. |
| `image-field.tsx` | Separate spinner per button; refused camera permission shows a toast; failures are logged with `console.warn`. |

### `src/lib`
| File | What was done |
|---|---|
| `api/query-client.ts` | Refetch every 15 s and on every focus. |
| `api/use-app-focus.ts` | New. Tells React Query when the Android app is in front, so polling stops in the background. |
| `toast/use-query-toasts.ts` | A failing refresh is reported once, not on every attempt. |
| `media/pick-image.ts` | New `CameraPermissionError` instead of treating a refusal as cancel. |
| `i18n/locales/{en,it,sq}.ts` | `common.cameraDenied`. |

### Tests
New `use-app-focus.test.tsx`; cases added for the icon size, the refused camera and the single refresh toast; router
expectations and `test/mocks.ts` (`dismissTo`, options) updated.

## 4. Architecture / design notes
Server data is now polled. The real backend will receive one request per active query every 15 s from each open client;
revisit the interval, or push changes, when it exists.

## 5. How to run / verify
`npm run check`, then `npm start` in `Dental-Server` and `npx expo start` here.

- `npm run check`: typecheck and lint clean, Vitest and Jest pass. In one run all Vitest files failed to load; the
  reruns passed (not investigated).
- Owner, on the phone: camera permission and photo capture work.
- **Not yet verified on a device or in a browser:** login keyboard, week view, icon centring, sync, web navigation,
  choosing from the gallery.

## 6. Version
0.5.0 → 0.5.1: bug fixes only.

## 7. Open points / follow-ups
- Watch for the photo picker hanging again; the Metro terminal then shows any error.
- Other forms may also be covered by the keyboard on Android; not changed here.
- An edit form for an appointment reloads if the same appointment is changed on another device while it is open.
