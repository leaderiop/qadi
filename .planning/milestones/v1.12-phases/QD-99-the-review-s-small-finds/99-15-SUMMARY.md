---
phase: QD-99-the-review-s-small-finds
plan: 15
subsystem: measurement
tags: [coverage, earlier-checks, reconcile, merge-gate, close]
status: complete

requires:
  - phase: QD-99-the-review-s-small-finds
    provides: "the coverage base (99-02), the earlier-phase checks (99-06), every landed table commit of plans 07 to 13, the mutation close (99-14)"
provides:
  - ".planning/phases/QD-99-the-review-s-small-finds/99-coverage-close.json: the coverage close of core, react and devtools, equal to the base totals"
  - "99-earlier-checks.mjs reconciled: every landed table commit's moves keyed on its exact subject, measured on a clone of each of the 16 landed commits"
  - ".planning/phases/QD-99-the-review-s-small-finds/99-EARLIER.md: Phases 85 to 98 re-verified at HEAD, each re-verified or a named delta"
affects: [verify-work, review]
requirements-addressed: [FINDS-05, WX-01, WX-05, WX-07]
requirements-completed: []

actuals:
  tokens: 41000
  tasks: 3
  commits: 3
plan_head_before: 686bdfd99889e4be00891b835366baddf5aebd91
plan_head_after: eaf40509

tech-stack:
  added: []
  patterns:
    - "A reconciled move is generated from consecutive measured states: the ledger, with every move so far applied, is compared with the rows measured on the next landed commit. The residual becomes that commit's drops and adds, keyed on its subject. The result is checked against all 16 measured commits"

key-files:
  created:
    - .planning/phases/QD-99-the-review-s-small-finds/99-coverage-close.json
    - .planning/phases/QD-99-the-review-s-small-finds/99-EARLIER.md
  modified:
    - .planning/phases/QD-99-the-review-s-small-finds/99-earlier-checks.mjs

key-decisions:
  - "None of the 236 earlier-phase differences at HEAD is a regression of an earlier phase's claim. Each one is an earlier judge reading, as its own phase's, a file or a record that this phase changes on purpose."
  - "Two predictions were corrected in their computation. The 91 rows now apply to `91-pinned-check.mjs --all-applied` too. The 87 run gains `Simulator.broke.test.tsx` under the stop-copy commit."
  - "Every unpredicted move is a `reconciled` row, keyed on the commit that first shows it: the `98-check.mjs rows --close` titles, the transient spec:verify line and the records runs under plan 13's three commits. The ledger uses `<n>` for line numbers and `<sha>` for hashes. No `<text>` was added and no row was dropped."
  - "`98-check.mjs rows --close` writes more than 65,536 bytes to stderr and then exits, so its row keeps only the lines that fit before the cut. A later commit's lines push older lines past the cut, and those lines are that commit's drops."
  - "The optional review rows have no commit. There is no `99-REVIEW-DISPOSITION.md` and no review fix yet, so no condition holds."

duration: 55min
completed: 2026-11-30
---

# Phase 99 Plan 15: The phase close Summary

**Coverage closes at exactly the base totals, and no touched file lost coverage. The earlier-phase ledger is reconciled against the 16 landed commits, each measured on its own clone, and the earlier checks pass at HEAD: 156 runs, all match their rows. Phases 85 to 98 are recorded as re-verified or as named deltas. `pnpm check:pr` and `99-check.mjs close` both pass on `eaf40509`.**

## Performance

- **Duration:** about 55 min, from 03:50 to 04:45 UTC
- **Tasks:** 3
- **Files:** 2 created and 1 modified, all in the phase directory

## The closing record: every commit since 2902beed, by plan

| Plan | Commits |
| ---- | ------- |
| planning | `715b7101` docs(99): create phase plan; `90292c45` docs(99): start phase 99 execution (phase_base) |
| 01 | `c25ab812` record the mutation base; `2d7e3496` complete |
| 02 | `0209840b` record the coverage base; `96cfd3be` record the surface base; `2c309290` complete |
| 03 | `d98c40c6` add the phase check's shared modes; `72a286c2` complete |
| 04 | `6bbc48b8` add the phase check's timing … revert modes; `9dfd99fb` complete |
| 05 | `7a7be604` record the base titles; `5f02398a` record the modes seen failing; `9876b011` complete |
| 06 | `6d55f1cc` add the earlier-phase checks; `27a5ba79` record them seen failing; `8a68b202` complete |
| 07 (99c) | `a2fe6078` test: timing rows; `1a099dcb` refactor: resolution column deleted; `44f6329a` proof; `7bed91ba` complete; `48f259c3` chore: evidence judge's revert reading |
| 08 (99b) | `a572f58d` test: vocabulary pins; `8b52d1ee` refactor: drop and mismatch types in HydrationEvent.ts; `b2bc48d2` refactor: seed lookup beside the slot; `b8b7c0b0` proof; `a513ccfb` complete |
| 09 (99a) | `203c370c` test: pre-build snapshot rows; `3ddce86e` refactor: one idle store; `8ee4d44c` fix: the built feed's own value; `92c22635` proof; `3a5b3c0e` complete |
| 10 (99d) | `4c219251` test: stop-notice characterisation; `fe2938b0` refactor: copy in the box's table; `8a86e40b` proof; `a4e95ff5` complete |
| 11 (99e) | `7af98239` test: member pins; `fa4f4053` refactor: asks with the read members; `8ee276f6` proof; `313e577c` complete |
| 12 | `a5e8c876` the three changesets; `fb329ad3` complete |
| 13 | `a59446e2` ADR-QD-212; `8e982f5d` amended-decision notes; `4173268a` behaviours and invariants; `0bb5690e` complete |
| 14 | `e7655cac` chore: judges corrected before the mutation close; `3c996ab6` record the mutation close; `686bdfd9` complete |
| 15 | `f25738f2` docs(99-15): record the coverage close; `256dab1f` chore(99-15): reconcile the earlier-phase ledger with the landed commits; `eaf40509` docs(99-15): record the earlier phases re-verified; plus this plan's metadata commit |

Each plan-15 commit has exactly one `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` trailer, and the commit judge passes on each. `close` re-reads `trailers` and `stray` across the whole range from phase_base. Nothing was pushed, merged, tagged, released or published, and nothing under `.planning/milestones/` was staged.

## Per sub-plan: what landed and its revert proof

| Sub-plan | Landed | Revert proof (`99-RED-EVIDENCE.md`) |
| -------- | ------ | ----------------------------------- |
| 99c (07) | The four timing rows were added first. Then the developer-signal table's unread `resolved` column and `Resolution` type were deleted, and each resolution site states its moment | `revert-99c`; `revert-99c-after-99b`, `-after-99a`, `-after-99d`, `-after-99e`: reverted, react tests and typecheck green |
| 99b (08) | The hydration drop and mismatch types are declared in `HydrationEvent.ts`, and the re-export chain is gone. The seed lookup sits beside the seed slot | `revert-99b`; `-after-99a`, `-after-99d`, `-after-99e`: react green |
| 99a (09) | One `idleStore` builds every pre-build store. Each pre-build snapshot is the built feed's own value, so the four RED identity rows turned green through the code alone | `revert-99a`; `-after-99d`, `-after-99e`: devtools green |
| 99d (10) | Each stopped feed's copy is a row of `StoppedBox`'s `FEEDS` table, pinned first by a characterisation | `revert-99d`; `-after-99e`: devtools green |
| 99e (11) | Each fixture judgement asks its port with a `Pick` of the members it read. The two `_tag` copies and their carried survivors are gone | `revert-99e`: core green |

**Surface:** gate 13 prints 946 at every commit, and `surface-diff.mjs compare` against `99-surface-base.json` finds no difference at every commit (the per-commit proofs). `pnpm check:pr` reruns gate 13 at HEAD.

**Madge verdict of each code commit** (each read from a clone of its own sha): `a2fe6078`, `1a099dcb`, `a572f58d`, `8b52d1ee`, `b2bc48d2`, `203c370c`, `3ddce86e`, `8ee4d44c`, `4c219251`, `fe2938b0`, `7af98239` and `fa4f4053` each read 244 files and no cycle. No review fix exists, so the optional row `docs(99-15): record the review fixes' madge verdicts` has no commit.

## Mutation, base against close (from `99-mutation-close.json`, 99-14)

The score is (killed + timeout) / valid, compared as integer cross-products.

| File | normal base → close | static base → close |
| ---- | ------------------- | ------------------- |
| react `HydrationEvent.ts` | 37/37 → 37/37 | 47/47 → 47/47 |
| react `HydrationEngine.ts` | 126/126 → 126/126 | 163/163 → 163/163 |
| devtools `DiagnosticsFeed.ts` | 44/44 → 51/51 | 57/58 → 62/63 |
| devtools `TimelineFeed.ts` | 24/24 → 24/24 | 33/35 → 30/31 |
| devtools `TimelineStore.ts` | 39/39 → 43/43 | 40/40 → 44/44 |
| devtools `ExternalStore.ts` | 94/94 → 97/97 | 97/97 → 101/101 |
| devtools `HydrationView.ts` | 41/41 → 41/41 | 41/41 → 41/41 |
| core `DecisionHistory.ts` | 86/87 → 85/85 | 132/133 → 131/131 |
| core `SignatureHistory.ts` | 123/125 → 122/123 (122/122 with the EQUIVALENT left out) | 158/160 → 157/158 (157/157) |
| core `SignatureMatch.ts` | 19/19 → 19/19 | 21/21 → 21/21 |

- **Carried survivors:** both are gone. Neither `_tag` copy line exists at the close: `DecisionHistory.ts`' `HasActed` and its `SignatureHistory.ts` `HasSignature` twin. No EQUIVALENT entry names them. The floors hold: DecisionHistory 85/85 and 131/131, against floors of 86/86 and 132/132 over the base's valid count. SignatureHistory 122/122 and 157/157.
- **EQUIVALENT:** one entry, carried from Phase 98. It is `SignatureHistory.ts`, ConditionalExpression → `false`, on `row.resourceId === undefined ? undefined : makeResourceId(row.resourceId),`. The reason: `makeResourceId` is `Brand.nominal<ResourceId>()`, the identity at run time, so both arms give the same value for every row.

## Coverage, base against close (Task 1)

`node <D>99-mutation.mjs coverage close` was path-filtered, with no RED filter, run alone and measured at `686bdfd9`.

| Package | Base (lines / functions / branches / statements) | Close | Floor |
| ------- | ------------------------------------------------ | ----- | ----- |
| core (92 files) | 99.89 / 99.78 / 98.41 / 99.64 | 99.89 / 99.78 / 98.41 / 99.64 | 95 |
| react (19 files) | 99.5 / 98.68 / 99.04 / 99.54 | 99.5 / 98.68 / 99.04 / 99.54 | 90 |
| devtools (73 files) | 99.83 / 99.52 / 98.78 / 99.71 | 99.83 / 99.52 / 98.78 / 99.71 | 90 |

No touched file's covered-over-total fell, judged by cross-multiplication. For example, `TimelineFeed.ts` lines went from 27/27 to 22/22, and `DiagnosticsNotice.tsx` branches went from 2/2 to 0/0. Every touched file is fully covered at the close except three, which match their base: `DecisionHistory.ts` branches 11/12, `SeededQuestion.ts` 27/28, and `SeededDecision.ts` 18/19 lines. `landed coverage-close: ok`.

## The earlier phases (Task 2, `99-EARLIER.md`)

- **Before the reconcile** (`f25738f2`): exit 1, 236 differences in eight runs. That is the same set `--measure 4173268a` printed.
- **The measurements:** each of the five unmeasured landed commits was measured on its own clone: `4c219251`, `fe2938b0`, `7af98239`, `fa4f4053` and `a5e8c876`. The other eleven were already measured by plans 07 to 09 and 13.
- **The reconcile** (`256dab1f`) does three things:
  - Two computation corrections: the 91 rows apply to `--all-applied` too, and the 87 run gains `Simulator.broke.test.tsx`.
  - Four new `SUBJECT` keys: the member pins and plan 13's three records commits.
  - The `reconciled` rows, after the predicted ones.
- **The check:** with the moves up to each commit applied, the ledger matches the rows measured on all 16 landed commits, with 0 differences each. `--self-test: 38 passed`. At HEAD the run prints `earlier-checks: 156 runs, all match their rows`, exit 0.
- **Each new key seen failing:** six plants, each on its own `scratch --clone 256dab1f` clone, with that key's moves taken out. Each exited 1:

  | Plant | Differences |
  | ----- | ----------- |
  | memberPins | 16 |
  | decision | 46 |
  | amendedNotes | 15 |
  | records | 162 |
  | computations | 13 |
  | code rows | 343 |

  The unplanted commit exits 0.
- **States:** Phases 89 and 92 are re-verified. Phases 85, 86, 87, 88, 90, 91, 93, 94, 95, 96, 97 and 98 are named deltas. Each delta is an earlier judge reading a file or record this phase changes on purpose: a held test this phase edits under `99-ROWS.md`, a source file outside that phase's allowances, a spec document plan 13 bumps, an id this phase reserves, or a changeset plan 12 adds. The runs that hold the earlier products' claims are unmoved:
  - Phase 93's `seam`, so `HYDRATION_SEAM_BUDGET` still agrees.
  - Phase 95's `shape`.
  - Phase 97's `shape` and `base-pins-held`, so `[signature-row-leaf]` and `LeafRowAgreement.test.ts` hold.
  - Phase 98's `shape`, `names`, `typing` and `net-held`, so INV-QD-441 and INV-QD-442 hold.

  `99-EARLIER.md` quotes the moves for Phases 93, 95, 96, 97 and 98 with their table subjects and `- earlier:` records.

## The merge gate and the close (one HEAD: `eaf40509`)

- `pnpm check:pr < /dev/null` ran alone with both RED sets green. Last line: `run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).` Exit 0, and no step failed.
- `scratch-clean`, then `scratch-clean --check`: exit 0.
- `node <D>99-check.mjs close < /dev/null` ran in the background. HEAD was `eaf40509` before and after. Last line: `close: 31 checks pass on one HEAD`. Exit 0.
- No `.vitest/`, `.stryker-tmp/`, `.website-doc-examples` or scratch root is left. The tree is clean, apart from the owner's never-staged paths.

## Cases reported to the owner, across the phase

- **No RED row was rejected:** D-15's stop condition never fired (99-09), and no RED expectation was amended.
- **No gate step failed at the close.** The `spec:verify:strict` window, which ran from `8b52d1ee` to `a59446e2` (99-08, 99-13), closed with the CCR-QD-491 row.
- **Judge corrections, each in its own table row:**
  - `48f259c3`: the evidence judge's reading of a revert record.
  - `e7655cac`: the records judge's retitled amended record, and the carried floors over a valid count that leaves out EQUIVALENT mutants.
  - `256dab1f`: the earlier-phase ledger.
- **Unmeasured files and why** (`UNMEASURED_WHY`):
  - Outside `stryker.react.mjs`'s `mutate`: react `DeveloperSignals.ts`, `GateWriter.ts`, `QadiAtoms.ts`, `SeededQuestion.ts`, `SeededDecision.ts` and `index.ts`.
  - Outside `stryker.devtools.mjs`, which mutates only `src/model/`: devtools `src/react/*`.
  - Outside coverage and mutation: `scripts/check-api-surface.mjs` and `scripts/check-package-install.mjs`.
  - Each behaviour line among these has a scratch variant that fails a named test (plans 07 to 11). The coverage of the touched react and devtools source files is in the close above.

## Flagged assumptions

- **FINDS-05** (unclassified by the probe): the earlier-phase half is delivered here.
  - Phases 93, 95 and 96, as the requirement names, plus 97 and 98, are re-verified on the landed commits. Each is shown as a named delta with its moves quoted.
  - ADR-QD-212 is plan 13's, and the changesets are plan 12's.
  - What judges it: `99-earlier-checks.mjs` at HEAD, inside `close`, and the `99-EARLIER.md` verify.
  - What remains: the verifier reads each delta's explanation, and the reviewer confirms that no delta hides a product regression.
- **WX-07** (unclassified, never auto-resolved):
  - `close` re-reads `scan-ids`, `trailers` and `stray` across the range from phase_base.
  - Nothing was pushed, merged, tagged, released or published, and `changeset version` was not run. Nothing under `.planning/milestones/` was staged. The local `arch-wave-16` branch is kept.
  - What remains for the reviewer: the phase's review, and any `fix(99): …` commit it names in `99-REVIEW-DISPOSITION.md`. When a review fix lands, `pnpm check:pr` and `close` must be re-run on one HEAD, and the optional review rows apply.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Two predicted ledger computations were incomplete**
- **Found during:** Task 2.
- **Issue:** the predicted 91 rows named only the plain run, though `--all-applied` reads the same held files. The 87 run's hold on `Simulator.broke.test.tsx`, which it holds against the commit that added it, was not predicted.
- **Fix:** the 91 rows now map over both labels, and one 87 row is keyed on the stop-copy commit.
- **Commit:** `256dab1f`.

**2. [Process] The unpredicted moves were generated, not hand-written**
- `--measure` printed each landed commit's rows. A scratch generator, outside the repository, turned the residual at each commit into that commit's `reconciled` row and checked the result against all 16 measured commits.
- The `98-check.mjs rows --close` lines are folded through `baseTitles98` and `gainedTitles98`, so each title is written once.

**3. [Process] The new keys were seen failing on planted clones, and the result is recorded in `99-EARLIER.md`**
- The table gives plan 15 no `99-RED-EVIDENCE.md` row except the madge one, so the result is not in the evidence file.

**Total deviations:** 1 auto-fixed, and 2 process notes. **Impact:** no expectation was widened, and no gate, threshold or base record was edited.

## Self-Check: PASSED

- `99-coverage-close.json`, `99-EARLIER.md` and the reconciled `99-earlier-checks.mjs` exist, committed in `f25738f2`, `eaf40509` and `256dab1f`, each an ancestor of HEAD.
- `landed coverage-close`, the earlier checks, `pnpm check:pr` and `close` pass on `eaf40509`. `stray` is run again after this summary.

---
*Phase: QD-99-the-review-s-small-finds*
*Completed: 2026-11-30*
