# DMS-0017 — Sprint process and Sprint-0 plan (v1.1.2)

## 1. Summary
With the app live, the owner asked to work like Jira: 2-week sprints, a plan per sprint, issues with keys and types, and a
document per sprint. This ticket adds those rules and plans Sprint-0 (2026-12-16 → 2026-12-29). Documentation only.

## 2. Discussion & decisions
- Sprint length 14 days, Wednesday to Tuesday, because Sprint-0 starts on a Wednesday ("tomorrow", 2026-12-16).
- Issue types follow the CHANGELOG types (`feature`, `bugfix`, `hotfix`, `chore`, `breaking`) plus `spike`; each maps to a version bump and a branch prefix.
- Keys continue the existing `DMS-` sequence and gain a sprint suffix: `DMS-<4 digits>-SP-<n>` (e.g. `DMS-0018-SP-0`). One counter is shared by
  FE and BE work; FE/BE is the first folder of the branch, not part of the key. The last number used is 0017; Sprint-0 reserves 0018–0026
  (0026 = try TypeScript 7). The keys are **proposed**; the owner confirms them as each starts.
- Git: branch `<FE|BE>/<type>/DMS-<4 digits>-SP-<n>` (e.g. `FE/feature/DMS-0018-SP-0`), always created from an up-to-date `develop`;
  PRs target `develop`, a release is `develop` → `master`. Commit message `feat|fix|patch(area): detail`, blank line, explanation.
- TypeScript 7 was tried next to 6.0.3 (`tsgo --noEmit`: 0 errors, 1.8 s against 9.1 s). The repo stays on 6.x because
  `typescript-eslint` (8.75 installed, 8.76 latest) only supports TypeScript `<6.1.0`. Tracked as DMS-0026-SP-0.
- The phase approval rule (§2.1) ends with phase 7; sprints replace it. Sprint-0 scope = what remained of phase 7 (CI/CD, security
  scanning, accessibility, empty/error states, README) plus the EAS environment variable.
- Assumption: sizes and the P1/P2/P3 split are estimates; they are reviewed at planning on 2026-12-16.
- The first over-the-air update (DMS-0016) had no API address in its bundle and rolled back on the phone; it was republished with
  the address set. Logged as DMS-0016-1 in the sprint baseline; DMS-0018 removes the cause.

## 3. What changed
- `docs/sprints/README.md` — index, calendar, issue types, issue template.
- `docs/sprints/Sprint-0_2026-12-16_to_2026-12-29.md` — goal, baseline, backlog with acceptance criteria and plans, capacity, definition of done, ceremonies, empty progress log and retro.
- `docs/INSTRUCTIONS.md` — new §8 (sprints and issues), §2.1 reworded, key format (§2.2), branch, merge-flow and commit rules (§5), quick-map row.
- `docs/README.md` — Sprints section, ticket row. `CHANGELOG.md`, `package.json`, `app.json` — 1.1.2.

## 4. How to run / verify
Documentation only; no code changed. Not verified beyond reading the files.

## 5. Version
1.1.1 → 1.1.2 (docs-only, PATCH). The first draft said 1.1.1, but that number had already gone to a hotfix.

## 6. Open points / follow-ups
- Confirm keys, order and sizes at planning (2026-12-16).
- Set the EAS environment variable (DMS-0018-SP-0) when the owner says go.
