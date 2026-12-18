# Sprints

The app is live, so work now runs in **2-week sprints**, like Jira. Rules live in
[INSTRUCTIONS.md §8](../INSTRUCTIONS.md#8-sprints-and-issues-live-phase); this page is the index.

| Sprint | Dates | Goal | Status |
|---|---|---|---|
| [Sprint-0](./Sprint-0_2026-12-16_to_2026-12-29.md) | 2026-12-16 → 2026-12-29 | Make releases safe and repeatable | Planned |

## Sprint calendar (every sprint is 14 days, Wednesday to Tuesday)
| Sprint | Starts | Ends |
|---|---|---|
| Sprint-0 | 2026-12-16 | 2026-12-29 |
| Sprint-1 | 2026-12-30 | 2027-01-12 |
| Sprint-2 | 2027-01-13 | 2027-01-26 |

Dates are planned; if a sprint is moved, change them here and in the sprint file.

## Issue types and what they do to the version
| Type | Use for | Version bump (INSTRUCTIONS §6) | Branch `<FE\|BE>/<type>/…` and commit type |
|---|---|---|---|
| `feature` | New user-visible capability | MINOR | `feature`, `feat(…)` |
| `bugfix` | Wrong behaviour found in normal use or testing | PATCH | `bugfix`, `fix(…)` |
| `hotfix` | Urgent fix to something in use (APK on a phone, live web) | PATCH | `hotfix`, `fix(…)` |
| `chore` | Tooling, CI/CD, dependencies, docs, refactor, tests (no behaviour change) | PATCH | `chore`, `patch(…)` |
| `breaking` | Anything that forces the owner or users to change something | MAJOR | `breaking`, `feat(…)` |
| `spike` | A time-boxed question to answer (no shipped code required) | none, unless code ships | `spike`, `patch(…)` (or `feat` if code ships) |

## Every issue has
- **Key** `DMS-<4 digits>-SP-<n>` (rules: [INSTRUCTIONS §2.2](../INSTRUCTIONS.md#2-working-agreements-how-we-work-together)):
  the number is one shared counter (last used: **0026**, reserved by Sprint-0); `SP-<n>` is the sprint it
  was planned in. A follow-up of a finished issue is `<key>-<k>`. Old keys (up to 0017) have no `-SP-` part. **Side:** FE (front-end) or BE (back-end)
  is written on the issue and is the first folder of the branch (`FE/feature/DMS-0018-SP-0`).
- **Type**, **title** (imperative, short), **priority** (P1 must / P2 should / P3 could), **size** (S under half a day,
  M about a day, L two days or more; split anything bigger), **status**.
- **Description** and **acceptance criteria** (what must be true to call it done), written in the sprint plan.
- **Status flow:** To do → In progress → In review (PR open) → Done (merged, and released when it has a release step).

## Issue template
```
### DMS-00NN-SP-N — <title>
Side: FE | Type: feature | Priority: P1 | Size: M | Status: To do
Why: <the problem, in one or two lines>
Acceptance criteria:
- [ ] <observable result>
- [ ] <how it is verified>
Plan: <the steps, only if not obvious>
Depends on / needs approval: <other keys, outward-facing actions>
```
