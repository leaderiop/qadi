---
phase: QD-95-the-configure-prologue-owns-the-held-input
plan: 20
subsystem: testing
tags: [coverage, earlier-phase-ledger, configure-prologue, devtools]

requires:
  - phase: QD-95-the-configure-prologue-owns-the-held-input
    provides: the coverage base (plan 02), the earlier-phase ledger and its rehearsal (plans 07, 08), the mutation close (plan 19)
provides:
  - 95-coverage-close.json, the coverage close of the devtools package and its five touched model files, taken by the base invocation exactly
  - the earlier-phase ledger read against the landed commits: 90 runs, all match their rows, no correction needed
affects: [QD-95 plan 21 (the final check)]

phase_base: e32704f0c6380aeeebbed7c64d544abfadeacce1
plan_head_before: 260878609f912bce07aa55b1ce0a5f3786ed9303
plan_head_after: 76c29d9db3822890fb3ba5d49ccbea053a1a6169
commits: 1
status: complete

actuals:
  tokens: 3000
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: []

key-files:
  created:
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-coverage-close.json
  modified: []

key-decisions:
  - "No reconcile commit: every earlier-phase run matched its row against the landed subjects, so 95-earlier-checks.mjs was not edited"

requirements: [WX-05, WX-01]
---

# Phase QD-95 Plan 20: The coverage close and the earlier-phase ledger Summary

The devtools coverage close holds every touched file's base and both package floors, and the earlier-phase ledger reads as predicted for the landed commits (90 runs, all match), so only the close record was committed.

## Task 1: the coverage close (76c29d9d)

`node 95-mutation.mjs coverage close` ran alone on a tree whose source equals HEAD (114 test files, 2113 tests passed, 72 source files measured), wrote `95-coverage-close.json` with `head` equal to its parent (`26087860`), and `landed coverage-close` passes. No `.vitest/` was left in the tree.

Totals (lines / functions / branches / statements, percent):

| | Base | Close | Floor |
| --- | --- | --- | --- |
| devtools | 99.83 / 99.52 / 98.78 / 99.71 | 99.83 / 99.52 / 98.77 / 99.71 | 90 |
| `src/model` (covered/total) | lines 1818/1819, functions 792/793, branches 1129/1135, statements 2090/2093 | lines 1820/1821, functions 794/795, branches 1123/1129, statements 2095/2098 | 95 |

Both floors hold with wide margin; the 0.01 point branch figure is the whole-package total moving by the phase's own removed branches and is not a touched-file figure (touched files are compared as integer cross-products, never rounded).

Each touched file, covered/total at base then close (all four metrics held or improved as a ratio):

| File | lines | functions | branches | statements |
| --- | --- | --- | --- | --- |
| `ConfigurePrologue.ts` | 8/8 to 10/10 | 2/2 to 3/3 | 4/4 to 4/4 | 10/10 to 13/13 |
| `ExternalStore.ts` | 49/49 to 54/54 | 18/18 to 20/20 | 21/21 to 25/25 | 57/57 to 63/63 |
| `TimelineFeed.ts` | 29/29 to 27/27 | 23/23 to 21/21 | 4/4 to 4/4 | 33/33 to 31/31 |
| `DiagnosticsFeed.ts` | 45/45 to 41/41 | 22/22 to 20/20 | 14/14 to 10/10 | 49/49 to 45/45 |
| `GatesFeed.ts` | 86/86 to 87/87 | 19/20 to 22/23 | 50/50 to 44/44 | 94/94 to 96/96 |

`GatesFeed.ts` functions was the one base gap (19/20, ratio 0.950); it is 22/23 (0.9565) at the close, so the gap narrowed rather than widened (19*23 = 437 <= 22*20 = 440).

## Task 2: the earlier checks against the landed commits (no commit)

`node 95-earlier-checks.mjs` exited 0 with `earlier-checks: 90 runs, all match their rows`; `--self-test` printed `self-test: 92 passed`. Every computed row resolved on the subject it predicts:

| Subject (landed commit) | Rows the ledger keys on it (all matched the observed run) |
| --- | --- |
| `refactor(95-11)` pair writer | the edited `ExternalStore.tst.ts` line of the pinned rows |
| `refactor(95-12)` prologue move | `87-check.mjs prologue-shape` (the two `held(`/`hold(` names), the `ConfigurePrologue.test.ts` line of the pinned rows (observed in 88's), `92-check.mjs gatesfeed-body-held` body line |
| `refactor(95-14)` gates publish | the `./ExternalStore.ts` import line of the gates body row |
| `refactor(95-15)` memo | the `effect/Result` import line of the gates body row |
| `docs(95-17)` decision | the `spec/README.md` and `spec/traceability.md` Change History rows (93 and 94 `records`) and the ADR-QD-208 definitions |
| `docs(95-17)` amendments | the decision-note openings |
| `docs(95-18)` behaviours | BEH-QD-811..814, INV-QD-435..436, the restated openings, and the `STALE_93`/`STALE_94` banners (matched, dated 2026-11-28) |
| `test(95-09)` base pins | no row (the one subject that moves none) |

No row differed, so no `SUBJECT` key was added, no row was edited and no reconcile commit exists (`chore(95-20): reconcile the earlier-phase ledger with the landed commits` is not made). No row was widened.

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None.

## Threat Flags

None. No package was added and no install ran (T-95-SC); no ledger row was widened (T-95-35).

## Self-Check: PASSED

- `95-coverage-close.json` exists; commit `76c29d9d` is an ancestor of HEAD, holds exactly that file, carries the one trailer.
- `node 95-mutation.mjs landed coverage-close` printed `landed coverage-close: ok`.
- `node 95-earlier-checks.mjs` exit 0 and `--self-test` exit 0.
