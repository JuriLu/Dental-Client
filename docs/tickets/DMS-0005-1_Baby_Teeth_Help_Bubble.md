# DMS-0005-1 — Baby teeth help bubble

Follow-up of [DMS-0005](./DMS-0005_Pro_Forma_Invoices_And_PDF.md). Version **0.6.1 → 0.7.0** (feature).

## 1. Summary
The Teeth field of a pro-forma line already accepted baby teeth (FDI 51–85), but nothing on screen said how. A round
**?** beside its label now opens a bubble with the explanation and two tables, in English, Italian and Albanian.

## 2. Discussion & decisions
- No separate baby-tooth mode: they are typed in the same field with their own FDI numbers.
- The owner asked for a helper that is not a button to click. **Web:** opens on hover or keyboard focus. **Android** has
  no hover, so there a tap opens it and a tap outside (or Back) closes it.
- The bubble grows out of the "?" with a slight overshoot (`motion.slow`, 400 ms) and shrinks faster (`motion.fast`).
- **Fix found in review:** on the web a one-pixel row of the table header stayed painted across the second table. The
  likely cause is pixels left from the first, small frames of the scaling. The transform is now removed once the bubble
  is open, so it is redrawn.

## 3. What changed
### `src/components`
| File | What it does / what was done |
|---|---|
| `help-bubble.tsx` | New. `HelpBubble({ label, children })`: the "?", the animation, and placement below or above it. |
| `help-layer.tsx` | New. Native layer: a transparent `Modal`; a press outside closes. |
| `help-layer.web.tsx` | New. Web layer: a portal on `document.body` that lets the pointer through, so hover is kept. |
| `help-layer.types.ts` | New. Props shared by both layers. |
| `help-bubble.test.tsx` | New. Opens on press, closes on a press outside. |
| `field.tsx`, `text-field.tsx` | Optional `labelAccessory`, shown right after the label. |
| `index.ts` | Exports `HelpBubble`. |

### `src/screens/invoices`
| File | What it does / what was done |
|---|---|
| `tooth-help.tsx` | New. The content: text and the two tables. |
| `tooth-field.tsx` | Shows `ToothHelp` beside the label. |

### Other
| File | What was done |
|---|---|
| `src/lib/i18n/locales/{en,it,sq}.ts` | New `toothHelp` keys. |
| `package.json`, `package-lock.json` | Dev dependency `@types/react-dom` (types for the web portal); version. |
| `app.json`, `CHANGELOG.md`, `docs/README.md` | Version and history. |

## 4. Architecture / design notes
`HelpBubble` is generic: give any `TextField` or `Field` a `labelAccessory={<HelpBubble label="…">…</HelpBubble>}`.

## 5. How to run / verify
- `npm run check` (typecheck, lint, Vitest, Jest): clean.
- `npx expo export -p web`: built (before the redraw fix).
- The owner saw the bubble and approved it. The redraw fix has **not** been seen on screen; nothing was run on a device.

## 6. Version
0.6.1 → **0.7.0**: a new user-visible capability.

## 7. Open points / follow-ups
- Confirm on the web that the stray pixel row is gone.
- Try the tap, placement and animation on an Android phone.
- The owner to check the Italian and Albanian wording.
