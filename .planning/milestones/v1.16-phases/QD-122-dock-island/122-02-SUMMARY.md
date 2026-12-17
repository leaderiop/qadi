---
phase: QD-122-dock-island
plan: 02
subsystem: devtools
tags: [public-surface, barrel, gate-13, gate-14, surface-snapshot, frozen-constants]

requires:
  - phase: QD-122-dock-island
    provides: ADR-QD-242 and the pre-stated surface list (plan 01), CCR-QD-545 reserved
provides:
  - 122-surface-base.json, the built surface at the phase base, read by plan 31's compare
  - 28 model names public on @qadi/devtools, each with an overview row, a surface pin and a packed-artifact probe
  - noStops and unwiredHydration frozen
affects: [QD-122 plans 03 to 35, the island package (plan 08 on), surface compare (plan 31)]

actuals:
  tokens: 73000
  tasks: 3
  commits: 4

tech-stack:
  added: []
  patterns: ["one packed-consumer block reads every newly public name: a call or property read for a value, an annotation for a type"]

key-files:
  created:
    - .planning/phases/QD-122-dock-island/122-surface-base.json
    - .planning/phases/QD-122-dock-island/122-02-base.sha
  modified:
    - packages/devtools/src/index.ts
    - packages/devtools/src/model/StopLedger.ts
    - packages/devtools/src/model/HydrationView.ts
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts
    - packages/devtools/test/model/PublicModel.test.ts
    - scripts/check-package-install.mjs
    - spec/overview.md
    - spec/README.md

key-decisions:
  - "No name was missing from the pre-stated list: the 26 names plan 01 computed plus makeExternalStore and ExternalStore are all that was published"
  - "The Data.taggedEnum constructor objects (CallsView, HydrationDropsView) are not frozen, as the already-public DropTotal and StoreBound are not; only the two shared non-function constants are"

requirements-completed: [DVISL-02]

duration: 40 min
completed: 2026-12-05
plan_head_before: d04a5a4e63e0ba3d6c92f51914899977af071768
plan_head_after: df148c7c48875290d276b7392835f63b9ca78d30
commits: 4
status: complete
---

# Phase QD-122 Plan 02: Publish the model names the island reads Summary

**28 dock-model names (display states, a role's grants, the stop ledger, the external store and more) are public on `@qadi/devtools`, each documented, pinned and probed in the packed artifact, with the surface base recorded first.**

## Performance

- **Duration:** about 40 min
- **Tasks:** 3 of 3 (task 1 a tracer: the surface test, gate 13 and gate 14 all passed on `displayOfVerdict` before expansion)
- **Files:** 11 created or modified

## Snapshot

`122-surface-base.json` was taken after `pnpm build` and before the first package edit: `phase_base` and `head` are both `d04a5a4e63e0ba3d6c92f51914899977af071768`, 1113 exports over 11 entries. Plan 01 touched no package, so that is the phase's before-surface.

## Published names (28: 23 values, 7 types, two of them both)

| Module | Values | Types |
| ------ | ------ | ----- |
| `Catalogue` | `policyLabel` | |
| `Gates` | `displayOfGateState`, `isLocatable`, `locatableIds` | |
| `HeldChoice` | `heldIndex`, `heldValue` | |
| `HydrationView` | `HydrationDropsView`, `unwiredHydration` | `HydrationDropsView` |
| `Inspect` | `readOutcome` | |
| `PortCards` | `CallsView` | `CallsView`, `CardTone`, `PortCardRow` |
| `Replay` | `erasedInputOf` | |
| `RoleTree` | `grantPath`, `roleSummary` | |
| `StopLedger` | `announcesStop`, `noStops`, `recordStop`, `stoppedKey` | `StopLedger` |
| `Verdict` | `FAILURE_IS_NOT_A_DENIAL`, `displayOfNodeStatus`, `displayOfVerdict`, `withheldSentence` | `DisplayState` |
| `WhatIf` | `isChanged` | |
| `ExternalStore` | `makeExternalStore` | `ExternalStore` |

Acceptance greps, `grep -cw <name> packages/devtools/src/index.ts`: every name prints 1, except `StopLedger` and `ExternalStore` which print 2 because the module path on the line also matches `-w`. `makeExternalStore` prints 1.

**Additions to the pre-stated list for plan 31's compare: none.**

## Frozen constants

| Constant | Change | Why safe |
| -------- | ------ | -------- |
| `noStops` (`model/StopLedger.ts`) | `{ stop: undefined, count: 0 }` becomes `Object.freeze({ stop: undefined, count: 0 })` | `recordStop` returns a new ledger and never writes |
| `unwiredHydration` (`model/HydrationView.ts`) | `idleStore(UNWIRED)` becomes `Object.freeze(idleStore(UNWIRED))` | the store is read through `subscribe` and `getSnapshot` only; its snapshot `UNWIRED` was already frozen |
| `FAILURE_IS_NOT_A_DENIAL` | none (a string) | primitive |

The two changed lines in `packages/devtools/src/model`, quoted from `git diff <base> -- packages/devtools/src/model`:

```
-export const unwiredHydration: ReadableStore<HydrationView> = idleStore(UNWIRED);
+export const unwiredHydration: ReadableStore<HydrationView> = Object.freeze(idleStore(UNWIRED));
-export const noStops: StopLedger<never> = { stop: undefined, count: 0 };
+export const noStops: StopLedger<never> = Object.freeze({ stop: undefined, count: 0 });
```

Every name was already exported from its own module, so no `export` keyword was added. `PublicModel.test.ts` pins both frozen and the sentence a string.

## Counts

- Names published: 28. New probes in `scripts/check-package-install.mjs`: 30 = 23 runtime (`DEVTOOLS_RUNTIME_PROBES`, one of them `displayOfVerdict` from the tracer, and `FAILURE_IS_NOT_A_DENIAL` also in `VALUE_PROBES`) + 7 type (`TYPE_ONLY_PROBES`). `CallsView` and `HydrationDropsView` are probed in both lists, which is why 28 names give 30 probes.
- Gate 14 reports 659 runtime exports (637 before). Gate 13 reports 1136 documented (1109 before).

## Task Commits

1. **Task 1 (tracer): snapshot, then `displayOfVerdict` end to end** - `c2a628460`
2. **Task 2 RED: surface lines, type pins and frozen-constant tests, failing** - `e979c411d`
3. **Task 2 GREEN: the barrel lines, the freezes, the overview rows** - `08b26f5d6`
4. **Task 3: every newly public name probed in the packed consumer, CCR-QD-545 and the two revisions** - `df148c7c4`

**Tracer gate:** after task 1, the surface test, `pnpm spec:api` and `pnpm spec:package` passed on the committed tree; expansion proceeded.

## Verification

`pnpm vitest run --project devtools` (135 files, 2489 tests), `pnpm test:tstyche` (all), `pnpm typecheck`, `pnpm lint`, `pnpm circular`, `pnpm spec:api`, `pnpm spec:package`, `node scripts/spec-revise.mjs --check` and `bash spec/scripts/verify-traceability.sh --strict` (PASS 21, FAIL 0, SKIP 0) all exit 0. `node scripts/check-house-style.mjs` is clean (790 files). `git diff <base> -- pnpm-lock.yaml` is empty (T-122-SC).

## Deviations from Plan

**Total deviations:** 1 auto-fixed (Rule 3), 1 plan-wording discrepancy.

1. **[Rule 3 - Blocking] Eight refusal pins in `surface.tst.ts` removed.** `surface.tst.ts` carried `// @ts-expect-error no exported member` pins that each root import of a private name must fail. Eight of those names are on the approved list and are public now, so the compiler reported "unused directive" and tstyche failed. Removed, and only these: `roleSummary`, `policyLabel`, `readOutcome`, `StopLedger`, `noStops`, `stoppedKey`, `announcesStop`, `recordStop`, each imported from `../src/index.ts`, plus the comment above `readOutcome` that said its read is not public. Every refusal from `../src/react/index.ts` stays, so the dock entry still refuses them. These are the pins the publication in this plan makes false by decision, not a regression expectation or a characterization test, so no owner checkpoint was raised; flagged here so the owner can object. Commit `08b26f5d6`.
2. **Plan wording: "a runtime probe checked with `expect(label, typeof displayOfVerdict, \"function\")`".** The packed-consumer guard counts a probe only when the run calls it (or reads a property), so the tracer calls `displayOfVerdict("Deny")` and checks the result. A `typeof` alone is not a use the hook records.

## Deferred / follow-up

- Doc comments in four model modules still say package-private for a name that is public now: `Inspect.ts` (`readOutcome`), `StopLedger.ts` (module header), `HeldChoice.ts` (header) and `RoleTree.ts`. The plan's acceptance criterion allows only an `export` keyword or an `Object.freeze` wrapper in `src/model`, so they are not edited here. A later plan that touches those files, or the docs plan, should correct them.
- The `Data.taggedEnum` constructor objects `CallsView` and `HydrationDropsView` are not frozen, matching the already-public `DropTotal`, `StoreBound` and `LensSnapshot`. Freezing a `Data.taggedEnum` result was not tried.

## Known Stubs

None.

## Threat Flags

None. No endpoint, auth path, file access or schema changed. T-122-03 is mitigated (the two shared constants are frozen and pinned); T-122-SC holds (no install, lockfile unchanged).

## Self-Check: PASSED

- Files exist: `122-surface-base.json` (has `phase_base` and `head`), `122-02-base.sha`, `packages/devtools/src/index.ts`.
- Commits `c2a628460`, `e979c411d`, `08b26f5d6`, `df148c7c4` are ancestors of HEAD (`git merge-base --is-ancestor`).
- `commits: 4` is `git rev-list --count d04a5a4e6..df148c7c4`.
