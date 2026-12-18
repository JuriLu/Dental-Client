# Saranda Dental Center — Documentation

Start here. Rules for how this folder is maintained are in [INSTRUCTIONS.md](./INSTRUCTIONS.md).

## Reading order for someone new
1. [`../README.md`](../README.md) — run the app, build the APK.
2. [`../PLAN.md`](../PLAN.md) — what we are building and the phases.
3. [DMS-0001](./tickets/DMS-0001_Initial_Project_Discussion_And_Architecture.md) — decisions, architecture, per-file notes, how the backend runs.
4. [DMS-0002](./tickets/DMS-0002_Clinic_Setup_Services_And_Unit_Tests.md) — API layer (classes, repositories), forms + validation pattern, unit tests.
5. [DMS-0003](./tickets/DMS-0003_Patients_Register_List_Detail_And_Picker.md) — patients: paged list, wizard form, detail, picker.
6. [DMS-0004](./tickets/DMS-0004_Appointments_Calendar_And_Toasts.md) — calendar, appointment form/detail, toasts.
7. [DMS-0004-1](./tickets/DMS-0004-1_Button_Effects_Confirm_Popover_Soft_Delete_And_Clinic_Branding.md) — button effects, confirm popover, soft delete, clinic branding.
8. [DMS-0004-2](./tickets/DMS-0004-2_Android_Testing_Fixes_Keyboard_Week_View_Sync_And_Navigation.md) — fixes from the first Android device test.
9. [DMS-0005](./tickets/DMS-0005_Pro_Forma_Invoices_And_PDF.md) — pro-forma builder, invoice page, PDF per platform.
10. [DMS-0005-1](./tickets/DMS-0005-1_Baby_Teeth_Help_Bubble.md) — the "?" help bubble and how to reuse it.
11. [`../../Dental-Server/README.md`](../../Dental-Server/README.md) and `openapi.yaml` — the API.

## Tickets
| Ticket | Title | Version | Date |
|---|---|---|---|
| [DMS-0001](./tickets/DMS-0001_Initial_Project_Discussion_And_Architecture.md) | Initial Project Discussion And Architecture (phases 0 + 1) | 0.1.0 | 2026-12-11 |
| [DMS-0002](./tickets/DMS-0002_Clinic_Setup_Services_And_Unit_Tests.md) | Clinic Setup, Services And Unit Tests (phases 2, 2.1, 2.2) | 0.2.0, 0.2.1, 0.2.2 | 2026-12-11 |
| [DMS-0003](./tickets/DMS-0003_Patients_Register_List_Detail_And_Picker.md) | Patients: Register, List, Detail And Picker (phase 3) | 0.3.0, 0.3.1 | 2026-12-12 |
| [DMS-0004](./tickets/DMS-0004_Appointments_Calendar_And_Toasts.md) | Appointments Calendar And Toasts (phase 4) | 0.4.1 | 2026-12-12 |
| [DMS-0004-1](./tickets/DMS-0004-1_Button_Effects_Confirm_Popover_Soft_Delete_And_Clinic_Branding.md) | Button Effects, Confirm Popover, Soft Delete And Clinic Branding | 0.5.0 | 2026-12-12 |
| [DMS-0004-2](./tickets/DMS-0004-2_Android_Testing_Fixes_Keyboard_Week_View_Sync_And_Navigation.md) | Android Testing Fixes: Keyboard, Week View, Sync And Navigation | 0.5.1 | 2026-12-12 |
| [DMS-0005](./tickets/DMS-0005_Pro_Forma_Invoices_And_PDF.md) | Pro-Forma Invoices And PDF (phase 5) | 0.6.0 | 2026-12-13 |
| [DMS-0005-1](./tickets/DMS-0005-1_Baby_Teeth_Help_Bubble.md) | Baby Teeth Help Bubble | 0.7.0 | 2026-12-14 |
| [DMS-0006](../../Dental-Server/docs/tickets/DMS-0006_Real_Backend_With_MongoDB.md) | Real Backend With MongoDB (phase 6), documented in the server repository: **in progress** | — | 2026-12-14 |
| [DMS-0012](./tickets/DMS-0012_Release_Prep_Hosted_API_Https_And_Jpeg_Photos.md) | Release Prep: Hosted API, HTTPS Only And JPEG Photos (start of phase 7) | 1.0.0 | 2026-12-15 |
| [DMS-0013](./tickets/DMS-0013_Web_Security_Headers_Manifest_And_Noindex.md) | Web Security Headers, Manifest And Noindex (phase 7) | 1.0.1 | 2026-12-15 |
| [DMS-0014](./tickets/DMS-0014_Over_The_Air_Updates_With_Expo_Updates.md) | Over-The-Air Updates With expo-updates (phase 7) | 1.0.2 | 2026-12-15 |
| [DMS-0015](./tickets/DMS-0015_Clinic_Logo_App_Icon_And_Phone_List_Toolbar.md) | Clinic Logo App Icon And Phone List Toolbar (phase 7) | 1.0.3 | 2026-12-15 |
| [DMS-0016](./tickets/DMS-0016_Update_Toast_Phone_New_Buttons_And_Hover_Popovers.md) | Update Toast, Phone New Buttons And Hover Popovers (phase 7) | 1.1.0 | 2026-12-15 |
| [DMS-0017](./tickets/DMS-0017_Sprint_Process_And_Sprint_0_Plan.md) | Sprint Process And Sprint-0 Plan | 1.1.2 | 2026-12-18 |

> New ticket: create `tickets/DMS-<number>_<Description>.md`, add a row above, add a `CHANGELOG.md` entry.
