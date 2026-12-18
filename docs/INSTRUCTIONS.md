# Saranda Dental Center — Project Instructions

> The standing rules for this project. Claude reads this file at the start of every session (via `CLAUDE.md`)
> and bases its suggestions and code on it. When the owner gives a new standing rule, add it here.
> Keep rules short and testable. Last updated: DMS-0017 (key format changed afterwards, see §2.2).

## 1. Project in one paragraph

Saranda Dental Center (formerly ManaDent) is a dental-clinic admin app for a single user (the owner). Android APK + web, one codebase
(Expo / React Native / TypeScript). Features: patients, appointments, clinic setup, services, pro-forma
invoice PDF. Languages: English, Italian, Albanian. Invoices in ALL or EUR (chosen per invoice).
Not published to any store. The backend is a json-server mock for now (`../Dental-Server`), MongoDB later.
Plan and phases: [`../PLAN.md`](../PLAN.md). Work history: [`docs/`](./README.md).
The app's visible name is **Saranda Dental Center**; `manadent` stays in internal identifiers (slug, Android package,
URL scheme, storage keys, demo login) so the EAS project, installs and sessions keep working.

## 2. Working agreements (how we work together)

1. **Phases need approval** (phases 0–7 in `PLAN.md`, finished at release). From Sprint-0 on, work is planned in sprints (§8) instead.
2. **Tickets.** Work is tracked with ticket codes. **From Sprint-0 on the key is `DMS-<4 digits>-SP-<n>`**
   (e.g. `DMS-0018-SP-0`):
   - `<4 digits>` = one shared counter for FE and BE: if the next free number is 0018 and it is an FE task, the next BE task is 0019.
   - `SP-<n>` = the sprint the issue was planned in (Sprint-0 → `SP-0`). An issue carried over to a later sprint keeps its key.
   - **FE / BE** (front-end = this repo `Dental-Client`, back-end = `../Dental-Server`) is not part of the key: it is the first
     folder of the branch name (§5) and the `Side` of the issue in the sprint document.
   - A follow-up of a finished ticket is `<key>-<k>` (e.g. `DMS-0018-SP-0-1`).
   - Keys up to `DMS-0017` (and their follow-ups) have no `-SP-` part; the counter continues from **0017**,
     so the last number used is 0017 and the next is 0018 (0018–0026 are already reserved by the Sprint-0 plan).
   The owner gives the code; the ticket's description becomes the file name (see §3).
3. **"Document the work".** When the owner asks to document the work done in a chat, create/update the ticket
   file in `docs/` as described in §3. The owner supplies the ticket code; if missing, ask for it.
4. **Credentials are never used or stored.** If the owner shares a login or password in chat, do not use it,
   do not write it to files or memory, and advise changing it.
5. **Ask before** anything outward-facing or hard to reverse (pushing, publishing, deleting, building on EAS).
6. **Verify before declaring done:** `npm run check` must be clean (= `tsc --noEmit` + `expo lint` + Vitest + Jest).
   Report honestly what was and was not verified (e.g. "not run on a device").
7. **Expo changes fast.** Check the installed SDK version (`package.json`) and the matching versioned docs
   before touching Expo/RN APIs. Install packages with `npx expo install`, never `npm add`.

## 3. Documentation rules (`docs/`)

- Folder layout:
  ```
  docs/
    README.md                      index of all tickets + reading order
    INSTRUCTIONS.md                this file
    tickets/
      DMS-0001_Initial_Project_Discussion_And_Architecture.md
      DMS-0002_<Description_With_Underscores>.md      (old format, up to DMS-0017)
      DMS-0018_<Description_With_Underscores>.md      (same name pattern; the sprint is written inside)
  ```
- **File name:** `DMS-<4 digits>_<Description_In_Title_Case_With_Underscores>.md`.
- **Each ticket document contains** (omit a section only if truly empty):
  1. Summary — what the ticket was and the outcome, in 3–5 lines.
  2. Discussion & decisions — what was discussed, what was decided, what was assumed (mark assumptions).
  3. What changed — **per file**: path and what it does / what was done to it. Group by folder.
  4. Architecture / design notes — only what is new or changed in this ticket.
  5. How to run / verify — commands, and the checks that were actually run with their results.
  6. Version — version before → after and why (see §6).
  7. Open points / follow-ups.
- Write for a developer who joins later and has not seen the chat. No chat-only references ("as I said above").
- After documenting, add the ticket to the table in `docs/README.md` and an entry to `CHANGELOG.md`.
- Update living docs in the same ticket if they became stale (`README.md`, `PLAN.md`, `../Dental-Server/README.md`).

## 4. TypeScript rules

### 4.1 Types everywhere
- `strict` stays on, plus `noUncheckedIndexedAccess`, `noImplicitOverride`, `noImplicitReturns`,
  `noFallthroughCasesInSwitch`. No implicit `any`; no explicit `any` (use `unknown` and narrow).
- Casts (`as X`) only at a real boundary (parsed JSON, a library gap), with a comment saying why.
- Declare types for: function parameters, **function return types** (components return `JSX.Element`, or
  `JSX.Element | null`; import `type JSX` from `react`), class properties, class method return types, exported
  constants where inference would be too wide, and component props (a named `type`, never inline `{ … }`).
- Use `import type` / inline `type` for type-only imports.
- Prefer `type` aliases for unions/props and `interface` for contracts that classes `implement`.
- API shapes live in `src/types/api.ts` and mirror `../Dental-Server/openapi.yaml`. Change both together.
- Use `as const` / `satisfies` for lookup tables instead of loosening types.

### 4.2 Classes: members, access modifiers, order
- **Always write an explicit access modifier** on every property and method: `public`, `protected`, `private`
  (use `readonly` wherever a value never changes after construction). Use `#private` only if runtime privacy is needed.
- **Order of class members** (top to bottom):
  1. `static` properties → `static` methods
  2. instance **properties**: `public` → `protected` → `private` (readonly/constants first within each group)
  3. `constructor`
  4. instance **methods**: `public` → `protected` → `private`
  5. Accessors (`get`/`set`) sit with the methods of the same visibility, before ordinary methods of that group.
  Properties always come before methods.
- Every method declares its return type (`void`, `Promise<T>`, …).
- Constructor parameter properties are allowed for simple injection, but must carry a modifier
  (`constructor(private readonly http: HttpClient) {}`).
- One class per file, file named after the class in kebab-case (`api-client.ts` → `ApiClient`).

### 4.3 Object-oriented design (use the four pillars where they fit)
- **Encapsulation:** state is `private`/`protected`; expose behaviour through small public methods, not fields.
- **Abstraction:** depend on interfaces / abstract classes, not on concrete implementations
  (e.g. `TokenStorage`, `HttpClient`, `PdfRenderer`). Callers must not know which implementation they got.
- **Inheritance:** use for true "is-a" families with shared behaviour (e.g. `ApiError` → `NetworkError`,
  `UnauthorizedError`, `ValidationError`; a base `Repository<T>`). Keep hierarchies shallow (≤ 3 levels).
  Prefer composition over inheritance when the relation is "has-a" or only code reuse is wanted.
- **Polymorphism:** one interface, several implementations chosen at runtime or per platform
  (e.g. SecureStore vs localStorage token storage; invoice renderer per currency/format; mock vs real API client).
- **React boundary (important):** React function components and hooks stay **functions** — do not turn UI into
  classes. Put OOP in the non-UI layer: API clients, repositories/services, storage, error types, formatters,
  PDF generation, validation. Components call these through hooks.
- Do not add classes or abstractions "just in case". Introduce one when there are ≥ 2 implementations or a
  clear seam to test/replace (e.g. the future MongoDB backend).

### 4.4 General style
- File names: kebab-case. Components: PascalCase named exports. Hooks: `use-*.ts` exporting `useX`.
- Platform-specific files use `.web.ts(x)` / `.android.ts(x)` with an identical exported API and a default file.
- Routes only in `src/app`; everything else outside it (screens in `src/screens`, shared UI in `src/components`).
- Design values come from `src/theme`; no hard-coded colours/spacing in screens.
- **Tell the user what happened, as it happens** (owner rule, DMS-0004). Every create, update, delete and status change
  shows a toast: success, or failure with the reason (`toast` from `src/lib/toast/toast-center.ts`). Anything that takes
  time shows a spinner (button `loading`, `ActivityIndicator`). Field-level problems also stay visible next to the field.
- Yes/no questions use `confirmAsync` (never `Alert` or `window.confirm`). New pressables in the app's content use
  `hoverEffect` from `src/components/interaction.ts`. Deleting on the server is a soft delete (DMS-0004-1).
- All user-visible strings go through i18n keys in **all three** locales (`en`, `it`, `sq`) — the type system
  enforces it.
- Prefer small pure functions; no `console.log` left in committed code.

### 4.5 Enforcement
Rules above are the standard even when a tool does not check them yet. ESLint (`eslint.config.js`) makes these
errors for `src/**`: `explicit-member-accessibility`, `member-ordering` (§4.2), `explicit-function-return-type`
(inline callbacks exempt), `no-explicit-any`, `consistent-type-imports`, `no-console` (warn/error allowed).
The compiler flags in §4.1 live in `tsconfig.json`. Not yet enforced: type-aware rules (`no-floating-promises`).

### 4.6 Tests (Vitest + Jest)
Two runners, split by file extension, so they never pick up each other's files:

| | Vitest | Jest (`jest-expo` + React Native Testing Library) |
|---|---|---|
| Files | `*.test.ts` | `*.test.tsx` |
| Runs | `npm run test:unit` | `npm run test:ui` (`test:ui:watch`) |
| Config | `vitest.config.mts` | `jest.config.js`, setup in `src/test/jest-*.ts` |
| For | pure TypeScript in `src/lib`, `src/theme` — nothing that imports `react-native` or Expo native modules | components, hooks, screens, and `src/lib` code that touches React Native / Expo modules (auth context, confirm, image picking) |

`npm test` runs both; `npm run check` = typecheck + lint + both.

- Place tests next to the code: `foo.ts` → `foo.test.ts`, `foo.tsx` → `foo.test.tsx`. **Never under `src/app`**
  (Expo Router would make them routes). Shared helpers/fixtures live in `src/test/`.
- Import `describe/it/expect/vi` from `'vitest'`, and `describe/it/expect/jest` from `'@jest/globals'` (no globals).
- Prefer injecting dependencies (a fake `HttpClient`, a fake `fetch`) over mocking modules. In UI tests, replace the
  data layer with `jest.spyOn(api.<repository>, 'method')`; `expo-router` and the auth context are the only module
  mocks (`@/test/router-module`, `@/test/auth-module`, state in `@/test/mocks`).
- UI tests assert on what the user sees and does: find things by role / label / text (`screen.getByRole('button', { name })`),
  use `t('some.key')` from `@/test/i18n` instead of hard-coded English, drive them with `fireEvent`. No snapshots.
  RNTL 14: `render`, `fireEvent`, `renderHook` are async — `await` them. `renderWithProviders` adds React Query.
- Every new pure function, schema, repository or class in `src/lib` gets tests in the same ticket. A new component,
  hook or screen gets a Jest test once its behaviour has settled (not while the design is still moving).
- Not unit-tested on purpose: the navigation shells (`app-shell*.tsx`, `stack-options.tsx`, route files in `src/app`) and
  the dev-only component gallery — they are thin wiring over Expo Router; cover them with an end-to-end test later.
- Tests must not depend on the machine's time zone or locale data: build dates with `new Date(y, m, d, h, min)`
  and assert on digits where ICU output may vary. Don't race mocked promises — hold them back by hand if order matters.

## 5. Git rules

- Commit only when the owner asks.
- **Always work on a working branch created from an up-to-date `develop`** (`git switch develop && git pull`, then branch).
  Never commit on `develop` or `master` directly.
- **Merge flow:** a working branch is merged into `develop` through a pull request (target `develop`). A release is a pull request
  from `develop` into `master`; `master` is what is deployed (web) and published (over-the-air update, APK builds).
- **Branch name:** `<FE|BE>/<type>/DMS-<4 digits>-SP-<n>`, e.g. `FE/feature/DMS-0018-SP-0`, `BE/bugfix/DMS-0021-SP-0`.
  `FE`/`BE` = the side of the work, `<type>` = the issue type (`feature`, `bugfix`, `hotfix`, `chore`, `breaking`, `spike`).
  Git stores these as folders, so branches group by side, then by type. (Git cannot have a branch named `FE` next to `FE/…`.)
- **Commit message:**
  ```
  <feat|fix|patch>(<area touched>): <more detail if needed>

  Explanation: what changed and why (and the version when it changed, e.g. "v1.2.0").
  ```
  `feat` = new capability (MINOR; or MAJOR for a breaking change), `fix` = bug or hotfix (PATCH), `patch` = chore, docs,
  refactor, tests, tooling (PATCH). The area is the feature or module touched, e.g. `feat(patients): add search by phone`.
  First line ≤ 72 chars. The issue key is in the branch name, so it is not repeated in the message.
- Never commit secrets (`.env.local`, credentials, tokens).

## 6. Versioning (every commit)

**Every commit changes the version**, following [Semantic Versioning](https://semver.org) `MAJOR.MINOR.PATCH`:

| Kind of change | Bump | Example |
|---|---|---|
| **Breaking change** — API/contract incompatible, data reset needed, removed feature, anything that forces the owner or users to change something | **MAJOR** (`+1.0.0`) | 1.4.2 → 2.0.0 |
| **Feature** — new user-visible capability, new screen/endpoint, new phase deliverable | **MINOR** (`0.+1.0`, patch resets) | 1.4.2 → 1.5.0 |
| **Bugfix** — fixes incorrect behaviour found in normal development | **PATCH** (`0.0.+1`) | 1.4.2 → 1.4.3 |
| **Hotfix** — urgent fix to something already built/distributed (APK in use, deployed web) | **PATCH** (`0.0.+1`), on a `hotfix/` branch, labelled `hotfix` in the changelog | 1.4.2 → 1.4.3 |
| Docs-only, refactor, tooling, tests (no behaviour change) | **PATCH** | 1.4.2 → 1.4.3 |

Rules:
- Version lives in **both** `package.json` (`version`) and `app.json` (`expo.version`). Keep them identical.
  The Android `versionCode` is auto-incremented by EAS (`appVersionSource: remote`), never edited by hand.
- While the major version is `0` the app is pre-release (before the first real use): features bump MINOR,
  everything else PATCH, and breaking changes may bump MINOR. First real use = `1.0.0`.
- If one commit contains several kinds of change, apply the highest bump once.
- Record each bump in `CHANGELOG.md` (version, date, ticket code, type, one-line summary) and in the ticket doc.
- The mock server (`../Dental-Server/package.json`) is versioned separately; bump it when its API changes
  and note the front-end version it pairs with.

### 6.1 Semantic Versioning 2.0.0 — the reference rules (https://semver.org)

The table above applies these rules to ManaDent. When in doubt, the spec wins. Summary of the spec:

1. **Public API.** SemVer needs a declared public API. For ManaDent that is: the REST contract in
   `../Dental-Server/openapi.yaml`, the persisted data shapes, and what the owner sees/does in the app.
2. **Format `X.Y.Z`** — non-negative integers, no leading zeroes, each increases numerically (1.9.0 → 1.10.0).
3. **A released version is immutable.** Never edit what a version contains after releasing it; ship a new version.
4. **`0.y.z` is initial development.** Anything may change at any time; the API is not stable.
   Start at `0.1.0` and increase MINOR for each release (this is where ManaDent is now).
5. **`1.0.0` defines the public API.** Release it when the app is in real use or something depends on a stable API.
6. **PATCH** (`x.y.Z`): only backward-compatible bug fixes (an internal change that corrects incorrect behaviour).
7. **MINOR** (`x.Y.z`): new backward-compatible functionality. **Also required when something is marked deprecated.**
   PATCH resets to 0.
8. **MAJOR** (`X.y.z`): any backward-incompatible change. MINOR and PATCH reset to 0.
9. **Pre-releases**: append `-identifier` (`1.0.0-alpha`, `1.0.0-rc.1`). Identifiers use `[0-9A-Za-z-]`, are not
   empty, numeric ones have no leading zeroes. A pre-release is lower than its normal version.
10. **Build metadata**: append `+identifier` (`1.0.0+20261211`); ignored when comparing versions.
11. **Precedence** compares major, minor, patch numerically, then pre-release identifiers left to right
    (numeric < alphanumeric; more fields wins if all earlier ones are equal):
    `1.0.0-alpha < 1.0.0-alpha.1 < 1.0.0-alpha.beta < 1.0.0-beta < 1.0.0-beta.2 < 1.0.0-beta.11 < 1.0.0-rc.1 < 1.0.0`.

FAQ decisions we follow:
- **Deprecation:** document it, ship a MINOR with the deprecation, keep it for at least one MINOR, then remove it in a MAJOR.
- **Accidental breaking change in a MINOR/PATCH:** do not edit the released version; release a fixed version that
  restores compatibility and note the bad version in `CHANGELOG.md`. If reverting would hurt more than keeping it, bump MAJOR.
- **Updating our own dependencies** without changing our API is compatible: PATCH for a fix, MINOR if it adds functionality.
- **Git tags** use a `v` prefix (`v0.1.0`); the version itself (in files, changelog) has no `v`.
- Pre-release labels (`-alpha`, `-rc.N`) are optional; use them for APK test builds that are not yet accepted.

## 7. Where things live (quick map)

| Need | Look here |
|---|---|
| Project plan & phases | `PLAN.md` |
| How to run, build an APK | `README.md` |
| History of work, architecture, per-file notes | `docs/tickets/` |
| Sprint plans, issue types, calendar | `docs/sprints/` |
| API contract | `../Dental-Server/openapi.yaml` (and `/docs` when the server runs) |
| API types / client | `src/types/api.ts`, `src/lib/api/` (`api.*` repositories, error classes) |
| Data hooks (React Query) | `src/hooks/use-*.ts` |
| Form schemas / validation | `src/lib/<feature>/*-form.ts`, `src/lib/validation/` |
| Unit tests | `src/**/*.test.ts` (Vitest), `src/**/*.test.tsx` (Jest), helpers in `src/test/` |
| Design tokens / shared UI | `src/theme/`, `src/components/` |
| Translations | `src/lib/i18n/locales/{en,it,sq}.ts` |

## 8. Sprints and issues (live phase)

The app is live, so work runs like Jira with **2-week sprints**. Index, calendar and issue template: [`sprints/README.md`](./sprints/README.md).

1. **Sprint = 14 days, Wednesday to Tuesday.** Sprint-0 runs 2026-12-16 → 2026-12-29; the next one starts the day after.
2. **One document per sprint:** `docs/sprints/Sprint-<n>_<start>_to_<end>.md`, with goal, baseline, backlog, order, definition of done,
   progress log, and review + retrospective. It is written the day before the sprint starts and updated as work finishes.
3. **Every piece of work is an issue with a key** `DMS-<4 digits>-SP-<n>` (§2.2), numbered on in one shared FE/BE sequence
   across sprints (a follow-up is `<key>-<k>`). Each has a **type** (`feature`, `bugfix`, `hotfix`, `chore`, `breaking`, `spike`), a priority (P1/P2/P3), a size
   (S/M/L), a status (To do → In progress → In review → Done), a description and acceptance criteria.
4. **Issue type decides the version bump and the branch prefix** (table in `sprints/README.md`, rules in §6).
5. **Plan first, then work:** new work is added to the sprint document as an issue before it starts. Work found during a sprint
   (a bug, a request) gets the next key and is added to the sprint; if it does not fit, it goes to the next sprint's backlog.
   Urgent breakage of the live app is a `hotfix`, done at once and logged in the sprint.
6. **Finished issue** = the definition of done in the sprint document (checks clean, ticket doc, CHANGELOG, version, merged,
   released and checked on a device when it changes the app).
7. Rules §2.4 (credentials) and §2.5 (ask before anything outward-facing) apply to every issue; the sprint document names the
   issues that need an approval.
