# DMS-0005 — Pro-forma invoices and PDF

Phase 5 of [`PLAN.md`](../../PLAN.md). Version **0.5.1 → 0.6.0** (feature). Mock server **0.3.1 → 0.4.0**.

## 1. Summary
The owner can now quote treatments: build a pro-forma for a patient in lek or euro, from the price list or free text,
see the totals as they type, save it (the server numbers it `PF-YYYY-####`), and send it as an A4 PDF in the app's
language — through the phone's share sheet on Android, or the browser's Save as PDF on the web. Pro-formas have a
status, can be duplicated, edited and deleted, and are listed globally and on each patient. A pro-forma can start from
an appointment. The PDF is printed from the invoice's own frozen copy of the clinic and patient, so an old invoice
never changes; the clinic profile gained the dentist's signature for it.

## 2. Discussion & decisions
- **Approval.** The owner asked to continue with Phase 5 (this ticket); Phase 4 is code-done and awaiting device review.
- **PDF on the device, not the server** (PLAN.md §5). `lib/pdf/invoice-content.ts` words and formats the pro-forma
  once; two renderers lay it out, behind a `PdfExporter` interface:
  - **Android:** HTML (`invoice-html.ts`) → `expo-print` A4 file → renamed `PF-2026-0001.pdf` → share sheet.
    **Preview** opens the system print dialog, which also offers "Save as PDF".
  - **Web:** `pdfmake` (`invoice-definition.ts`) builds the file in the browser. **Download PDF** saves it directly;
    **Preview** opens it in a new tab. pdfmake and its fonts load on first use.
  - No new native module beyond the three in Expo Go; `pdfmake` is loaded by the web build only.
- **Frozen data.** The PDF uses only `invoice.items` and the `clinicSnapshot` / `patientSnapshot` the server stored
  when the invoice was created. Editing keeps the saved prices until the currency is changed.
- **Signature and licence on the PDF.** The snapshot had neither. The mock server now copies `dentistLicenseNo` and
  `dentistSignatureUrl` into new snapshots; existing invoices get `null` (a snapshot is what was true at creation, so
  today's signature is not added to old invoices). The signature is uploaded in **Clinic profile → Dentist**
  (free crop, not square).
- **Currency rule** (changed after the first review): an amount in one currency is never carried into another. On a
  switch, a line takes what it cost in that currency earlier in this editing session, else its service's price-list
  price (no discount), else an empty price to fill in (free lines). Switching back restores the previous amounts.
  Lek must be whole numbers; euro may have cents; quantity up to 2 decimals.
- **Status.** The owner sets Draft / Issued / Accepted (builder and invoice page, one tap, optimistic with rollback).
  **"Expired" is not stored**: an *issued* pro-forma whose "valid until" has passed is shown as Expired (badge, banner,
  and the list filter asks the server for issued + `validUntil` before today). *Assumption:* drafts and accepted
  pro-formas never expire.
- **Dates.** New pro-forma: today, valid for the clinic's `validityDays`. Moving the issue date moves "valid until" by
  the same gap (new `DateField.onValueChange`, like `TimeField`'s).
- **Starting points** for `/invoices/new`: blank (dashboard, list), `?patientId=` (patient page "New pro-forma", now
  enabled), `?appointmentId=` (new button on the appointment page: patient + one line per **price-list** reason; free-text
  reasons have no price and are left out — *assumption*), `?from=` (Duplicate: same patient, currency, lines, notes;
  new dates and number).
- **Patient shown when editing** is the invoice's snapshot (name, code), not the live patient record.
- **List:** search (server `q`: number, patient name, line text), status chips, currency filter ("Any currency" rather
  than "All", which read like the lek code next to it), newest first, paged; table on wide screens, cards on phones.
- **Builder layout:** one page with section cards on both web and phone (like the appointment form), not a wizard.
- **Test harness:** clearing toasts after each Jest test now runs inside `act()`, which removes the "not wrapped in
  act" warnings that every screen test printed.

## 3. What changed

The second subsection below lists what the first review added.

### `src/lib`
| File | What it does / what was done |
|---|---|
| `invoices/invoice-form.ts` | New. Builder values and zod schema → `InvoiceInput`; `freeLine`, `serviceLine`, `repriceLines`, `linesFromReasons`, `formTotals`, `newInvoiceFormValues`, `invoiceToFormValues`, `duplicateFormValues`, `addDaysToApiDate`, `invoicePatient`. |
| `invoices/invoice-totals.ts` | New. `lineTotal`, `invoiceTotals`, `round2` — the server's arithmetic, for live totals. |
| `invoices/invoice-status.ts` | New. `shownStatus` (derived Expired), `invoiceStatusTone`, `SETTABLE_INVOICE_STATUSES`, `invoiceFileName`. |
| `invoices/invoice-list.ts` | New. `invoiceListQuery`: filters → server query (issued vs expired by date). |
| `pdf/invoice-html.ts` | New. `invoiceHtml(content)`: A4 page; escapes all text; images only from data URLs or http(s). Tooth/discount columns only when used. |
| `pdf/pdf-exporter.types.ts` | New. `PdfExporter` interface, `PdfDocument`, `SharingUnavailableError`. |
| `pdf/native-pdf-exporter.ts`, `pdf/web-pdf-exporter.ts` | New. The two implementations; native calls / browser objects are injected, so both are unit-tested. |
| `pdf/pdf-exporter.ts`, `pdf/pdf-exporter.web.ts` | New. The `pdfExporter` instance per platform (wires `expo-print` / `expo-file-system` / `expo-sharing`, or `window`). |
| `api/repositories/invoice-repository.ts` | New. `InvoiceRepository` (`listPage`, `setStatus`); `api.invoices`; `queryKeys.invoices`; `InvoiceQuery` exported. |
| `validation/messages.ts`, `use-validation-messages.ts` | `anyDate`, `positive`, `discountTooHigh`, `validUntil`, `noLines`. |
| `i18n/locales/{en,it,sq}.ts` | `invoices.*`, `pdf.*` (PDF labels), `validation.*` above, `clinic.*Signature*`; removed `patients.laterPhaseHint`. |

### `src/hooks`
| File | What it does |
|---|---|
| `use-invoices.ts` | New. `useInvoices` (paged list), `useInvoice`, `useSaveInvoice` (also refreshes the clinic's next number), `useSetInvoiceStatus` (optimistic), `useDeleteInvoice`. |
| `use-invoice-pdf.ts` | New. Builds the translated labels and the document; `preview` / `send` / `sendKind`. |
| `use-appointments.ts` | `useAppointment` fetches nothing for an empty id. |

### `src/screens`
| File | What it does / what was done |
|---|---|
| `invoices/invoice-list-screen.tsx` | New. `/invoices`. |
| `invoices/invoice-row.tsx` | New. Row (table or card), header, `InvoiceStatusBadge`; also used by the patient's Invoices tab. |
| `invoices/invoice-form.tsx` | New. The builder: patient, currency, dates, status, lines (`useFieldArray`), live totals, notes. |
| `invoices/service-picker.tsx` | New. Full-screen list of active services priced in the invoice currency; stays open to add several, with a count. |
| `invoices/invoice-form-screen.tsx` | New. `NewInvoiceScreen` (blank / patient / appointment / copy), `EditInvoiceScreen`, `InvoiceNotFound`. |
| `invoices/invoice-detail-screen.tsx` | New. `/invoices/[id]`: summary, Share/Download PDF, Preview, Duplicate, Open patient, status, lines, totals, edit, delete. |
| `invoices/total-row.tsx`, `invoices/index.ts` | New. |
| `patients/patient-detail-screen.tsx` | "New pro-forma" enabled; Invoices tab uses `InvoiceRow` and opens the invoice. |
| `appointments/appointment-detail-screen.tsx` | "New pro-forma" from the visit. |
| `home/index.tsx` | Quick action opens `/invoices/new`. |
| `clinic/clinic-form.tsx` | Signature image under the dentist's details. |

### `src/app/(app)/invoices`
`_layout.tsx` (stack, list always underneath), `index.tsx`, `new.tsx` (`?patientId&appointmentId&from`), `[id]/index.tsx`, `[id]/edit.tsx`.

### `src/components`
`date-field.tsx` — `onValueChange(next, previous)`. `image-field.tsx` — `aspect` prop (`null` = free crop).

### `src/types/api.ts`
`InvoiceItemInput`, `InvoiceInput`, `InvoicePatientSnapshot`, `InvoiceClinicSnapshot` (+ `dentistLicenseNo`, `dentistSignatureUrl`), `INVOICE_STATUSES`.

### Tests
New: `invoice-form`, `invoice-totals`, `invoice-status`, `invoice-list`, `invoice-html`, `native-pdf-exporter`,
`web-pdf-exporter` (Vitest); `invoice-form-screen`, `invoice-detail-screen`, `invoice-list-screen` (Jest). Added cases:
`InvoiceRepository`, patient Invoices tab and New pro-forma, appointment New pro-forma, clinic signature, home link.
`test/fixtures.ts` — `invoice()`, new messages. `test/jest-setup.ts` — toasts cleared inside `act()`.

### Root and docs
`package.json` / `app.json` / lock: 0.6.0, `expo-print`, `expo-sharing`, `expo-file-system`, `expo-sharing` plugin.
`README.md` (code map), `PLAN.md` (Phase 5 status), `CHANGELOG.md`, `docs/README.md`.

### `../Dental-Server` (0.3.1 → 0.4.0)
`server.js` and `seed.js` — clinic snapshot gains `dentistLicenseNo`, `dentistSignatureUrl`. `migrate.js` — adds them as
`null` to existing invoices; the backup is now named after the server version (`db.before-0.4.0.json`).
`openapi.yaml`, `package.json`, `README.md`.

### After the first review (owner's web test)
| Asked / found | Cause and change |
|---|---|
| Changing ALL → EUR kept "30000" | Saved lines were locked against re-pricing. New currency rule (§2): `repriceLines(lines, services, from, to)`. |
| Signature missing | The running mock server had been started before the change (`npm start` does not reload), so the snapshot had no signature. No code change; restart the server. Pro-formas saved meanwhile keep none. |
| Download opened the print dialog; browser header/footer on the page | Web now builds the file with `pdfmake` (`invoice-definition.ts`, `web-pdf-exporter.ts`). |
| Some letters looked bold | Seen in the browser-printed file; pdfmake embeds Roboto and renders evenly. |
| Language per pro-forma | `invoice.language` (null = app language). Dropdown (`language-select.tsx`) in the builder and next to "Open patient". PDF labels and price-list treatment names follow it (`invoices/line-names.ts`); typed text is not translated. |
| Standard footer stayed English | A clinic footer equal to the standard disclaimer in any language is printed translated; any other text is printed as typed. |
| Tooth chips | `tooth-field.tsx` + `lib/teeth/tooth.ts`: FDI numbers, chips with the tooth's name, five per row (also in the PDF column). Stored as before, in `tooth` ("16, 26"). *Assumption:* FDI notation. |
| "Valid until" only for drafts | Draft: "Valid until". Issued/accepted: a formal "payment is due no later than …" sentence. `invoice.showDueDate` checkbox shows either; unticked by default (owner, after the review). The builder and invoice page call the field "Payment due date" outside drafts. The stored field is still `validUntil`. |
| Cash payment option | `invoice.paymentMethod` (`cash` default, `bank`). Cash prints nothing about payment; bank prints the method and the bank details. Checkbox (`components/checkbox.tsx`) in a "PDF options" card at the top of the builder. |

The mock server validates and stores `language`, `paymentMethod`, `showDueDate`; `migrate.js` gives existing invoices
`null`, `cash`, `false` (so their PDFs stop showing bank details until set to bank transfer).

### After the second review
- **Developer credit** is "JL" (owner's choice); `more.test.tsx` updated.
- **Quantity follows the teeth:** adding or removing a tooth sets the line's quantity to the number of teeth (1 when none).
  It can still be typed over; the next tooth change sets it again.
- **Duplicates** are now unsigned copies of an original, not independent quotes. The server stores `duplicateOf`
  (a duplicate of a duplicate points at the first one) and leaves the signature out of its snapshot. They carry a
  "DUPLICATED" chip and are folded under the original (`lib/invoices/group-duplicates.ts`, `invoice-group.tsx`,
  `duplicated-chip.tsx`), whose right arrow becomes a small blue down arrow inside the card. A duplicate whose original is filtered out, not loaded yet or
  deleted is listed on its own. Copies made before this change have no link and stay ordinary pro-formas.

### Android: Share PDF (0.6.1)
On the phone, Share PDF showed "Could not create the PDF". *Likely cause (read from the module sources, not from a
device log):* `expo-print` writes into the host app's cache, outside the folder Expo Go lets the project write to, so
moving the file to rename it was refused. The exporter now takes the PDF as base64 and writes `PF-….pdf` into
`Paths.cache` itself (`native-pdf-exporter.ts`, `pdf-exporter.ts`). The error is also logged with `console.warn`.
The owner confirmed on their Android phone that it works.

## 4. Architecture / design notes
- `PdfExporter` follows the `TokenStorage` pattern: an interface, one class per platform, chosen by `.web.ts` file;
  callers (`useInvoicePdf`) do not know which. The classes import nothing native: their dependencies are injected.
- Two renderers over one content model: what the pro-forma says is decided in `invoice-content.ts`; a wording or
  rule change is made once, a layout change in both `invoice-html.ts` and `invoice-definition.ts`.
- Totals shown in the builder are previews; the saved numbers are always the server's.

## 5. How to run / verify
Restart the mock server after pulling (`npm run dev` in `Dental-Server`) so it upgrades `db.json`; then `npx expo start`.

Checks run:
- `npm run check`: typecheck and lint clean; Vitest 304 tests and Jest 366 tests pass.
- Web check of the second review: quantity follows teeth, grouped duplicate on desktop and phone width, original PDF
  signed and duplicate not.
- Vitest fails to load every file (`reading 'config'`) when the shell's folder path starts with a lowercase `c:`; run it from `C:\...`.
- Android JavaScript bundle built (`expo export --platform android`).
- Web, headless Edge against a **copy** of the database: currency switch on a saved invoice and back; tooth chips and
  rows; language in builder and invoice page; cash default; direct download (no print dialog); preview tab. The
  Albanian and Italian PDFs were checked visually, signature included. No console errors.
- **Not verified on an Android device:** share sheet, renamed file, print preview, the HTML layout of the new fields,
  signature crop, checkbox and language menu touch behaviour.

## 6. Version
0.5.1 → **0.6.0** — new feature (Phase 5). Mock server 0.3.1 → **0.4.0** (additive API change); pairs with app 0.6.0.
Older apps keep working against it.

## 7. Open points / follow-ups
- Data saved before the currency fix can hold wrong amounts (e.g. PF-2026-0001 has teeth whitening at 175 lek, its euro
  price); correct or delete such pro-formas by hand.
- The owner's review message was cut off after the remark on bold letters; anything else in it is still to be done.
- Try on the phone: Share PDF to WhatsApp and email, Preview, and the signature picker.
- `screens/coming-soon.tsx` is no longer used by any route; remove it (and its test) or keep it for later sections.
- Free-text appointment reasons are not turned into lines (no price); could be added as empty-price lines.
- VAT line (PLAN.md §9) and payments/balance on invoices are still out of scope.
- The Vitest lowercase drive letter failure above (a tooling quirk, not fixed).
