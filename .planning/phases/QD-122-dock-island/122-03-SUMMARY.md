---
phase: QD-122-dock-island
plan: 03
subsystem: devtools
tags: [connection-view, dock-model, store, bounds, public-surface, owner-approval-row-8]

requires:
  - phase: QD-122-dock-island
    provides: the model names public and probed (plan 02), ADR-QD-242 and CCR-QD-545 reserved
provides:
  - the `connection` store on the dock model and the timeline feed, a closed `ConnectionView` (`NoSource`, `InProcess`, `Stream { state }`)
  - `ConnectionView` public on @qadi/devtools, pinned, listed in spec/overview.md and probed in the packed consumer
affects: [the island's status strip and empty states (DVISL-06), plan 31 surface compare]

actuals:
  tokens: 60000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns: ["a source's connection states are one fixed-bound store, merged to the most severe state and deduplicated by Equal"]

key-files:
  created:
    - packages/devtools/src/model/Connection.ts
    - .planning/phases/QD-122-dock-island/122-03-base.sha
  modified:
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools/src/model/TimelineFeed.ts
    - packages/devtools/src/model/TimelineStore.ts
    - packages/devtools/src/model/ModelBounds.ts
    - packages/devtools/src/index.ts
    - packages/devtools/test/model/Connection.test.ts
    - packages/devtools/test/model/DockModel.test.ts
    - packages/devtools/test/model/DockModel.listeners.test.ts
    - packages/devtools/test/model/ModelBounds.test.ts
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts
    - scripts/check-package-install.mjs
    - spec/overview.md
    - spec/README.md

key-decisions:
  - "A pending read of a stream source shows `Stream { Connecting }`, never the previous source's state"
  - "The `connected` hook on `runSource` is package-private and optional; with no source configured it is never handed over, so the view stays `NoSource`"
  - "The scope's last read of every connection is a finalizer, so a stream that ends right after a refusal still publishes it"

requirements-completed: [DVISL-06]

completed: 2026-12-05
plan_head_before: b0f026d7d758c7d32e30a493c2e3068a35804d68
plan_head_after: acf7f5c62
commits: 2
status: complete
---

# Phase QD-122 Plan 03: The connection store Summary

**The dock model publishes what its source is doing as a public, closed `ConnectionView`, held in a fixed-bound `connection` store, with its reset, merged fold and store-list membership pinned.**

## Tasks

1. **Task 1 (tracer): one stream source end to end into a public `connection` store with its bounds row** - `78adffcf9`. `Connection.ts` (new), the feed, the timeline store, the model and the bounds row; the bounds row is compile-enforced.
2. **Task 2: pin the reset, the merged fold and the store list (owner row 8), publish `ConnectionView`, run every gate** - `acf7f5c62`. `Connection.test.ts` at 13 cases, the row-8 edits, the barrel line, the surface pins, the packed-consumer probes, spec/overview.md Rev 1.210 and spec/README.md Rev 1.579 extending the CCR-QD-545 row.

## Verification

`pnpm vitest run --project devtools` (136 files, 2503 tests), `pnpm test:tstyche`, `pnpm typecheck`, `pnpm lint`, `pnpm circular`, `pnpm spec:api`, `pnpm spec:package`, `node scripts/spec-revise.mjs --check`, `bash spec/scripts/verify-traceability.sh --strict` and `node scripts/check-house-style.mjs` all exit 0; `pnpm exec tsc -b packages/devtools` exits 0. `git diff b0f026d7d -- pnpm-lock.yaml` is empty (T-122-SC).

## Owner approval row 8: every expectation change

Row 8 covers the store list growing from 13 to 14 with `connection`. These are all the expectation changes, and no other row was touched.

| File | Change |
| ---- | ------ |
| `test/model/DockModel.test.ts` | the "members with subscribe and getSnapshot are exactly this list" case gains `"connection"` (13 to 14) |
| `test/model/ModelBounds.test.ts` | `fixedRows` gains `connection: Fixed`; `ROW_NAMES` gains `"connection"` after `"drops"` |
| `test/model/DockModel.listeners.test.ts` | DL11: `storeNames` gains `"connection"` (13 to 14); `storesOf` gains `connection: model.connection`; the DL16 explicit heard-count literal gains `connection: 0`; the doc lines "thirteen stores" become "fourteen stores" (two of them); new row DL25 `throwingRow("connection", { heard: true })`, titled like DL21, DL23 and DL24 |
| `test/surface.tst.ts` | the `keyof ModelBounds` union pin gains `"connection"` |

## Deviations from Plan

**1. [Owner-approved extension of row 8] `DockModel.listeners.test.ts` and the `keyof ModelBounds` pin.** The plan's file list named only `DockModel.test.ts` and `ModelBounds.test.ts` under row 8. Two more pins were false only because the approved `connection` store exists: DL11 "the rows above cover every store a built model exposes" and the `keyof ModelBounds` union pin in `surface.tst.ts`. Work stopped at a checkpoint; the owner approved on 2026-12-05 ("Approve both"), extending row 8 to exactly these two pins. Nothing else outside row 8 moved. DL25 passes with `heard: true`: a configure notifies the connection store's listener, and the store applies every input and rethrows what it threw.

**2. [Rule 1 - Bug] Refused-stream race.** A stream that ended right after its last state (a 403 refusal) closed the scope before the forked merge heard it, so the refusal was never published. `watchConnections` now reads every connection's `current` once more as the scope closes (a scope finalizer), pinned by a test in `Connection.test.ts`. Commit `78adffcf9`.

## Flagged assumptions (the previous agent's design points)

- A pending read of a stream source reads `Stream { Connecting }`. Reconfiguring from a refused source A to a pending source B never shows A's refusal.
- The refused-stream race is fixed with the scope finalizer above and pinned by a test, not by a delay.
- The optional `connected` hook on `runSource` (`TimelineStore.ts`) is package-private; it hands the read's connections to the feed in the read's own scope. It is not in the barrel.
- With no source configured the hook is never handed over, so the view stays `NoSource` rather than `InProcess`.
- Several connections read as the most severe state (`Refused` over `Disconnected` over `Connecting` over `Connected`), the first on a tie; an empty list is `InProcess`.

## Deferred / follow-up

- `spec/behaviors/28-devtools-screens.md` BEH-QD-700 still says "thirteen stores". Left for the later behaviour plan, which owns that file.

## Known Stubs

None.

## Threat Flags

None. No endpoint, auth path or file access changed. T-122-05 is mitigated: the merge runs in the read's scope and is interrupted with it, and the store drops a repeated equal state. T-122-SC holds (no install, lockfile unchanged). `SourceState` carries a status number or a closed cause tag, never a server message.

## Self-Check: PASSED

- Files exist: `packages/devtools/src/model/Connection.ts`, `122-03-base.sha`, `packages/devtools/test/model/Connection.test.ts`.
- Commits `78adffcf9` and `acf7f5c62` are ancestors of HEAD (`git merge-base --is-ancestor`).
- `commits: 2` is `git rev-list --count b0f026d7d..acf7f5c62`.
