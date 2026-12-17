---
phase: 126-exploring
fixed_at: 2026-12-10
review_path: .planning/phases/QD-126-exploring/126-REVIEW.md
iteration: 1
findings_in_scope: 36
fixed: 34
skipped: 0
no_change: 2
status: all_fixed
---

# Phase 126: Code Review Fix Report

Four sequential fixers (Sonnet) applied the orchestrator's autonomous decisions (the owner's standing instruction: the cleanest solution, not the simplest). The brief recorded each decision before any fix. No test expectation that existed at the phase base `183bb8d9f` changed, and no item needed the owner.

Also in scope: the UI review's items 1–11 (`126-UI-REVIEW.md`), the security audit's open threat T-126-99 and T-126-19 (`126-SECURITY.md`, E1), and two items the orchestrator added: `@qadi/http`'s `devtoolsRoutes` refuses a shared permission too, and there is one `DevtoolsPermissionShared` class.

## Group A: devtools, core, http, scripts

| Finding | Commit | Outcome |
|---|---|---|
| WR-A-01 | 4d5cb2ad4 | A stopped matrix draws the whole grid, with unfinished cells `NotRunCell.NotRun` (not selectable) |
| WR-A-02 | 7c20e0991 | Typed and directory candidates are compared as whole subjects with `Equal` |
| WR-A-03, IN-A-08 | 1041bee95 | `EXPECTED_FLOOR` table checked in both directions; the config URL is encoded once |
| WR-A-04 | a2de17958 | `seedFrom` takes the cell's own capture |
| IN-A-01 | 11c87c71f | The grants write runs before `configureMatrix` |
| IN-A-02 | 53c7de4e9 | `MeasuredUnder.catalogue` is compared with `Equal` (replaces `catalogueHash`) |
| IN-A-03 | 587f0654c | `remedySummary` includes `skipped` |
| IN-A-04 | ddb1b475d | A stopped Live run and a finished one read staleness alike |
| IN-A-05 | 8231dacb9 | `listHolds`' doc says it is public |
| IN-A-06 | 5e1afe226, c9699c68b, 2b74b12df, 1ec57a666 | `devtoolsServer` and `devtoolsRoutes` refuse a grant permission equal to read, throwing the one `@qadi/http` `DevtoolsPermissionShared` |
| IN-A-07 | c5d8813d6 | `panel-words-scan` reads through `as`, `satisfies`, `!` and `<T>x` |

## Group C: react, effect-ui

| Finding | Commit | Outcome |
|---|---|---|
| CR-C-01 | 7ded1c8ed | `QadiSubject` stays the real subject; the binding's entries read the private `QadiAskingSubject` (`qadiReads.qadiAsking`) |
| WR-C-01 | f16643fc6 | No 5 ms poll: the fix waits on the entry's change stream in the override's scope, and `Failed` counts as an answer |
| WR-C-02 | aa5eb9d25 | Suspense under an override keeps one promise per question |
| WR-C-03 | fecc0e98e, b0551cde8 | Host entries are watched for the sandbox's life, so a leave asks the host nothing |
| WR-C-05 | fd48c51de | React re-asks only the held question |
| WR-C-06, IN-C-05 | 9c422e010, fd48c51de | A closed seam refuses `enter` (`NoBinding`); a pending mint is discarded; an interrupted enter closes its scope |
| IN-C-04 | 569e7c71e | The live-seam sentinel survives tree-shaking, and the example bundle test sees it |
| (tests) | 286fe4a83 | Type follow-ups in tests |

## Group B: devtools-ui and the UI review

| Finding | Commit | Outcome |
|---|---|---|
| CR-B-01 | 31092996f | `addObserved` keeps the observed resource itself |
| WR-B-01 | e191fbd8f, 487eb22cb | The end announcement survives a rebuild, with its reason |
| WR-B-02 | b7de2b925 | `owns(key)` over every minted key replaces `ownKey` |
| WR-B-03 | 8baeda945 | "Stop verifying" calls `session.stop()` |
| WR-B-04 | 5829d5615 | Candidate keys are unique by construction (`candidateKeyOf`, `Typed.ordinal`) |
| WR-B-05 | bdb37da1f | The lane operator is the id part of the key (closes T-126-30's caveat) |
| WR-B-06 | 842ab4a9e | `WhoCanView` rules pinned by tests |
| WR-B-07 | edfc1db5f | `SubjectCard.tsx`, its words from `dockText.fields`, added to `PANEL_WORDS_FILES` |
| IN-B-01 | 32207d044 | `endNow` opens latches before leaving, as documented |
| IN-B-02 | none | No change: AGENTS.md §13 already lists the fourth `scrollIntoView` |
| IN-B-03 | 31b2f0c45 | The fault list id is minted per mount |
| UI 1–9, 11 | cdef658a1 | Applied as `126-UI-REVIEW.md` says; plain-page e2e pins row header ≥144px and the corner on top |
| UI 10 | none | No change: the spec requires the faults line per section |
| T-126-99, T-126-19 | f1d09f4c9, 7d8d0f99b | Browser proof that the banner stays painted over a host `showModal()` dialog |

## Group D: docs

| Finding | Commit | Outcome |
|---|---|---|
| WR-C-04, IN-C-01, IN-C-02, IN-C-03, IN-B-04 | 055eed991 | READMEs, AGENTS.md §13/§13a, website, ADR-QD-248 and BEH-QD-1034 |
| Sweep | 8ef2349c1 | Website pages, upgrading guide and package READMEs follow groups A–C |
| Changesets | cbaedbc47 | Six existing 0.13 changesets extended (no new files, never versioned) |

## Surface

`126-surface-expected.txt` was re-baselined from 74 to 78 lines. It adds `@qadi/devtools` `candidateKeyOf`, `GridCell` and `NotRunCell`, and `@qadi/http` `DevtoolsPermissionShared`. Member-level changes (`catalogueHash`→`catalogue`, `ownKey`→`owns`, `qadiAsking`, `NoBinding`, `capture`, `ordinal`) are recorded in the changesets.
