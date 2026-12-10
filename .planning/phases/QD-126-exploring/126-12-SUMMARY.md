---
phase: QD-126-exploring
plan: 12
subsystem: devtools-model
status: complete
tags: [who-can, session, grants, withdrawal, remedies, surface, effect]

requires:
  - phase: QD-126-exploring
    provides: "who-can's runner whoCan, wayIn and whyNotOf (plan 11), the matrix session and its question (plans 09 and 10), the one Grant concept (plan 06), MeasuredUnder and staleReasonsOf (plan 08)"
provides:
  - "WhoCanText.ts: every who-can sentence in one record (whoCanText), counts derived from the three lists, never a total"
  - "WhoCanSession.ts: the model's whoCan member (WhoCanState, WhoCanSession), run and stop, the chosen action and resource, remedies through why-not's verified path"
  - "the whoCan store and its ModelBounds row (a Ring of CANDIDATE_BOUND over the rows held)"
  - "the who-can names public in the @qadi/devtools barrel, with WhoCanOptions added"
affects: [126-13, 126-14, 126-18, access-tab, who-can-view, faults]

actuals:
  tokens: 52000
  tasks: 3
  commits: 3

commits: 3
plan_head_before: 707f4e02f1e489d10e932a2c6c5d69cd7e697860
plan_head_after: 045fe2af23e9b41a3247ecd3253ff07b8ab99dde

tech-stack:
  added: []
  patterns:
    - "who-can borrows the matrix's question and source through MatrixLoan, so ports, capture and the rule that Live is for one run stay in one place"
    - "a stopped run holds the rows it finished: whoCan's optional onRows hears each chunk and answerOfRows partitions finished and stopped answers alike"
    - "a grants-store listener subscribed before the derived store drops a withdrawn capability's state first, so a later listener never reads it"

key-files:
  created:
    - packages/devtools/src/model/WhoCanText.ts
    - packages/devtools/src/model/WhoCanSession.ts
    - packages/devtools/test/model/WhoCanText.test.ts
    - packages/devtools/test/model/WhoCanSession.test.ts
    - packages/devtools/test/model/DockModel.whoCan.test.ts
  modified:
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools/src/model/ModelBounds.ts
    - packages/devtools/src/model/MatrixSession.ts
    - packages/devtools/src/model/MatrixText.ts
    - packages/devtools/src/model/WhoCan.ts
    - packages/devtools/src/index.ts
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts
    - scripts/check-package-install.mjs
    - spec/overview.md
    - spec/README.md
    - spec/traceability.md
    - spec/behaviors/28-devtools-screens.md
    - spec/decisions/241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md
    - spec/decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md
    - spec/decisions/index.yaml
    - .changeset/devtools-exploring.md
    - apps/website/src/content/docs/docs/reference/upgrading.md
    - .planning/phases/QD-126-exploring/126-surface-expected.txt

key-decisions:
  - "Who-can borrows the matrix's question and source through a new MatrixLoan rather than holding a second copy of ports and capture state"
  - "A stopped run keeps the rows it finished (WhoCanOptions.onRows) and states the count it was meant to cover as `partial: { of }`, so bounds occupancy counts rows held, never the plan"
  - "Remedies for a denied row go through why-not's planRemedies and verifyRemedies over a TimelineDecision built from the row's decision; no second remedy reader exists"
  - "WhoCanOptions is a public type, added to the expected surface list and ADR-QD-248's Surface section with a ccr-surface row"

patterns-established:
  - "Withdrawal clears in one update: a sync subscribed to the grants store ahead of the session's derived store drops the answer, the remedies and the matrix's directory rows before any later listener reads"

requirements-completed: []

duration: not measured
completed: 2026-12-10
---

# Phase 126 Plan 12: WhoCanText and WhoCanSession under the who-can grant Summary

**The who-can model exists only under its grant: a session over the matrix's question, a sentence record that counts the candidates asked and never claims a total, withdrawal clearing in one update, remedies through why-not's verified path only under both grants, and the who-can names published.**

## Tasks

| Task | Name | Commit | Key files |
| ---- | ---- | ------ | --------- |
| 1 | Who-can asked through the model under the grant, and absent without it (tracer) | d6830708a | `WhoCanText.ts`, `WhoCanSession.ts`, `DockModel.ts`, `ModelBounds.ts`, `MatrixSession.ts`, `WhoCan.ts`, `DockModel.whoCan.test.ts` |
| 2 | Every sentence, withdrawal, remedies under their grant, staleness and occupancy | b1287eea8 | `WhoCanText.test.ts`, `WhoCanSession.test.ts`, `surface.tst.ts` |
| 3 | Publish the who-can names | 045fe2af2 | `index.ts`, `surface.test.ts`, `surface.tst.ts`, `check-package-install.mjs`, `spec/overview.md`, ADR-QD-248 and ADR-QD-241, `.changeset/devtools-exploring.md` |

The tracer gate passed: a granted run over two candidates held `1 of 2 candidates allowed, 1 denied.` and, without the grant, the runner was called zero times and the snapshot was the absent one.

## What was built

- **`WhoCanText.ts`** holds every who-can sentence. Each heading counts the candidates asked (`Allowed among N candidates (A)`, with `, partial` on a stopped run), each count derives from the three lists, and a test sweeps every output for the words of a total (`nobody else`, `only these`, `everyone`, `complete` outside `incomplete`) with a negative control.
- **`WhoCanSession.ts`** is the model's `whoCan` member. It reads the who-can grant before anything (the compute returns a constant absent snapshot without it), chooses an action and a resource from the matrix's question with the first of each as default, runs `whoCan` in chunks of 50 under the matrix's source, and marks a held answer stale by the question, the catalogue or the source it was measured under. `stop` builds a partial `Held` from the rows the run finished.
- **Withdrawal** is a `sync` subscribed to grants ahead of the derived store: a withdrawn who-can grant drops the answer, the remedies and the matrix's directory rows in the same update, and a withdrawn remedies grant drops the remedies alone and keeps the answer.
- **Remedies** run only when both grants are held, through why-not's `planRemedies` and `verifyRemedies` over a `TimelineDecision` built from the denied row's decision; a spy proves zero reader calls without the remedies grant.
- **`ModelBounds`** gains `whoCan`, a `Ring` of `CANDIDATE_BOUND` (200) over the rows held, after `matrix`; a stopped run states the rows it finished (50 of a planned 120), not the plan.
- **Names published**: `WhoCan`, `WhoCanAnswer`, `WhoCanLimit`, `WhoCanOptions`, `WhoCanPlan`, `WhoCanQuestion`, `WhoCanSession`, `WhoCanState`, `WhoCanText`, `whoCan`, `whoCanPlan`, `whoCanText`, `wayIn` and `whyNotOf`, each with an overview row, a surface value or type pin, and a packed-consumer probe.

## Verification

- `pnpm vitest run --project devtools --maxWorkers=6`: 183 files passed, 3 skipped, 3140 tests passed. `--project devtools-ui`: 120 files, 1724 tests passed.
- `pnpm test:tstyche packages/devtools`: 18 files, 140 tests, both passes.
- `pnpm build`, `pnpm spec:api` (1341 exports documented) and `pnpm spec:package` (gate 14, `node scripts/check-package-install.mjs`: 11 packages, 758 runtime exports) passed.
- `node scripts/check-house-style.mjs`, `node scripts/spec-revise.mjs --check`, `node scripts/check-dod-table.mjs` and `bash spec/scripts/verify-traceability.sh --strict` (21 pass, 0 fail) passed.
- The surface compare, captured with `2>&1`, has no `KIND` or `ENTRY` line and every `ADDED`/`REMOVED` line is in the expected list; `whoCan`, `wayIn` and `WhoCanOptions` are present. The 20 expected lines still absent belong to later plans.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `WhoCanText.ts` was written complete in Task 1 rather than started there and finished in Task 2.** The session's snapshot sentences needed every member, so Task 2 added its tests rather than the sentences.

**2. [Rule 1 - Bug] The `captured` effect in `WhoCanSession.run` was untyped (TS2322).** Annotated as `Effect.Effect<CapturedAnswers | undefined>`, mirroring the matrix session.

**3. [Rule 3 - Blocking] A comment citing a phase decision id tripped `[no-planning-id]`.** Replaced with `BEH-QD-1030`.

**4. [Rule 2 - Missing critical functionality] A stopped run had no rows to keep.** `WhoCanOptions` gained an optional `onRows` and `WhoCan.ts` a package-private `answerOfRows`, so finished and stopped answers partition rows the same way. Two private helpers in `MatrixText.ts` (`counted`, `clockOf`, `joined`, `causeText`, `errorTagOf`) were exported to be shared.

**5. [Rule 3 - Blocking] `MatrixSession` needed a way to lend its question.** `MatrixLoan` (`catalogue`, `source()`, `prepare()`, `settle()`) and `lend()` were added, with the inline `measuredSourceNow` becoming the exported `measuredSourceOfView`.

### Approved test-pin changes (item 3, the new store-name pins)

Each lists a store or key name closed over the model's members and gained `whoCan`:

- `packages/devtools/test/model/ModelBounds.test.ts` (created 2125cfa40): `noMatrixRows` and `ROW_NAMES`.
- `packages/devtools/test/model/DockModel.test.ts` (created aab875769): the stores list.
- `packages/devtools/test/model/DockModel.listeners.test.ts` (created ac7578f3a): `whoCan: model.whoCan`, `"whoCan"` in `storeNames`, `whoCan: 0` in the catalogue-change heard counts, and "twenty-two" became "twenty-three".
- `packages/devtools/test/surface.tst.ts` (created b655b3bec): the `keyof ModelBounds` union gains `"whoCan"`.

No item (8) pin was changed beyond these four, and no RED, characterization or value-pin expectation outside approved items was edited.

### Plan-directed update of a test written in this phase

None. The tests changed above pre-date phase 126.

### Spec text added beyond the plan's file list

`spec/behaviors/28-devtools-screens.md` (BEH-QD-700: 23 stores and 30 bounds rows), ADR-QD-241 Rev 1.7 (a dated note and status line), `spec/decisions/index.yaml`, ADR-QD-248 Rev 1.5 (the Surface section and counts), `.planning/phases/QD-126-exploring/126-surface-expected.txt` (`ADDED @qadi/devtools WhoCanOptions (type)`) and `spec/traceability.md` (BEH-QD-1026, BEH-QD-1028, BEH-QD-1029, INV-QD-498, INV-QD-499 and INV-QD-504 now name real test paths, and the three new test files have rows). The `ccr-surface` row (CCR-QD-568) in `spec/README.md` records the `WhoCanOptions` addition.

## Known Stubs

None.

## Threat Flags

None. T-126-59 (the runner without its grant) is mitigated by `run` reading the grant first with a spy asserting zero runner calls; T-126-60 (an answer held after revocation) by the withdrawal sync with a listener reading the dropped state; T-126-61 (a list read as a total) by the heading wording, the always-carried limits and the refused-words sweep.

## Notes for later plans

- Listener order on the grants store is [matrix sync, matrix derived, whoCan sync, whoCan derived]. A host listener on the matrix store alone can briefly read stale who-can state mid-update; after `configure` returns the state is consistent, and who-can drops its answer before its own derived store reads.
- `whoCan` is `ABSENT` (one constant snapshot) without the who-can grant, so the listeners test shows `whoCan: 0` heard on a catalogue change without the grant.
- `WhoCanSession.remedyPlan(candidate)` and `verifyRemedies(candidate)` are the only entry points the access tab needs for a denied row; both answer `undefined` or do nothing without the remedies grant.
- The `FaultsActive` limit belongs to plan 18, not this plan.
- `DVEXR-02` is not marked complete here, by instruction; the access tab's who-can view (BEH-QD-1030) is a later plan's.

## Self-Check: PASSED

All files above exist; commits d6830708a, b1287eea8 and 045fe2af2 are ancestors of HEAD.
