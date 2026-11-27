---
phase: QD-95-the-configure-prologue-owns-the-held-input
plan: 10
subsystem: testing
tags: [base-pins, variants, red-evidence, configure, gates-feed, failure-memo]

requires:
  - phase: QD-95-the-configure-prologue-owns-the-held-input
    provides: the base pins CH1 to CH6 and GF1 to GF8 (plan 09), the phase checks `variant`, `seen-failing` and `evidence` (plan 03)
provides:
  - seven `## Plan 10` blocks in 95-RED-EVIDENCE.md, each a variant of the base's source seen failing on a scratch clone, each with the reach it measured
  - every CH and GF row seen red under at least one variant
affects: [QD-95 plan 13 and plan 15, which re-apply the same variants after the moves]

phase_base: e32704f0c6380aeeebbed7c64d544abfadeacce1
plan_head_before: 44d84811f72620a98e8b31c8e25b218e7f5e077a
plan_head_after: 35986cba8fa89d52c4a44a2ec81110510bf9c12c
commits: 1

actuals:
  tokens: 6000
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["a variant is a hand edit to a shared clone of HEAD, run through `variant` and reset with `git checkout -- <file>` before the next", "a block's reach lines (`- reach:`) sit after its `- result:` line, so `evidence` still reads the result first"]

key-files:
  created: []
  modified:
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-RED-EVIDENCE.md

key-decisions:
  - "the third, closed-guard-dropped variant is added beside the context's two, because closed-after-normaliser leaves CH5 and CH6 green by a measured fact (neither normaliser reads host code)"

requirements: [CPRO-01, CPRO-04, WX-06]
requirements-completed: []

duration: 20 min
completed: 2026-11-28
status: complete
---

# Phase 95 Plan 10: The base pins seen failing Summary

**Each of the six held-input pins and the eight failure-memo pins is seen red on a scratch clone of the unchanged source under the variant that breaks its property, and every variant's whole devtools reach is written in its block.**

## Accomplishments

### Task 1 (tracer): the three prologue variants, end to end

One shared clone of HEAD (`arch-wave-17`, `node_modules` linked, `QD95_MAIN_TREE` set); each variant was edited by hand, run through `variant --plan 10`, then reset with `git checkout -- packages/devtools/src/model/ConfigurePrologue.ts`.

| Variant | Edit in the clone's `ConfigurePrologue.ts` | Red CH rows | Whole devtools project |
| ------- | ------------------------------------------ | ----------- | ---------------------- |
| `write-after` | `steps(wanted, before)` before `rule.hold(wanted)` | CH1, CH2, CH3 | 204 of 2106 red |
| `closed-after-normaliser` | `if (rule.closed()) return;` after `rule.complete(raw)` | CH4 | 6 of 2106 red |
| `closed-guard-dropped` | the closed guard deleted | CH4, CH5, CH6 | 12 of 2106 red |

- `write-after`: the context measured 197 of 2092. The 7 more of 2106 are exactly the 3 CH rows and the 4 `GF5` to `GF8` rows this phase's pins add. The four files the context names read as measured then: `DevtoolsDock.test.tsx` 43, `TimelineFeed.test.ts` 32, `GatesFeed.test.ts` 20, `DockModel.listeners.test.ts` 19, and `ConfigurePrologue.test.ts` CP3, CP4, CP5, CP7, CP8. CH4 to CH6 stay green, since the guard is untouched.
- `closed-after-normaliser`: CH5 and CH6 stay green, recorded in the block with the reason: `completeDiagnosticsOptions` and `completeGatesInputs` read no host code and cannot throw, so a guard after them still precedes every read and publish. The other red rows are CP1, CP2, CP3, CP8 and `StatedRun` SC12.
- `closed-guard-dropped`: CH4 (the refused capacity throws), CH5 (the `undefined` configure publishes `Off`) and CH6 (the publish reads the new registry, whose `instances()` throws). Also red: CP1, CP2, CP3, CP8, F25, M36, G36, SC12, TF24.

### Task 2: D-31's four memo variants, then the evidence commit

Each was written against the base's `GatesFeed.ts` in the same clone and reset with `git checkout -- packages/devtools/src/model/GatesFeed.ts`.

| Variant | Edit | Red rows |
| ------- | ---- | -------- |
| `memo-reason` | both reads store and compare `failure.reason` where they store the key | GF1, GF5 |
| `memo-always-keep` | the `previousKey === failure.key` term deleted from both keep tests | GF2, GF6 |
| `memo-remembers` | a closure-held `{ key, read }` cell per source, never cleared, replaces the per-read key and the previous-read compare | GF3, GF7 |
| `memo-key-throws` | `stated`'s `try`/`catch` removed, so the key is read in the open | GF4, GF8 |

For each, the whole of `GatesFeed.failures.test.ts` ran on the clone and only its two rows failed; the other six are recorded green. Measured beside them (not a block): deleting only the two per-read clears (`registryKey = undefined;`, `askedKey = undefined;`) leaves all eight GF rows green, as the context says, so that is written in the `memo-remembers` block as a measured fact of this clone.

Closing: `scratch-clean` then `scratch-clean --check`, `evidence --plan 10` over all seven tokens, `commit` (one commit, one path), `unchanged` (14 paths equal `phase_base`), `base-pins-held`, `trailers` (24 commits), all at exit 0.

Commit: `35986cba` `docs(95-10): record the base pins seen failing`, exactly `95-RED-EVIDENCE.md`, one trailer.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The clone's per-package `node_modules` links were missing on the first run**
- **Found during:** Task 1
- **Issue:** a shell glob for `packages/*/node_modules` expanded against the new clone, so no package link was made and vitest could not resolve `@testing-library/react`; the first `seen-failing` run therefore judged nothing.
- **Fix:** linked each package's `node_modules` from the main tree's own list; the run was repeated and judged the real source. No recorded block is from the unlinked run.
- **Files modified:** none in the repository (scratch only)

**Total deviations:** 1 auto-fixed (scratch setup). **Impact:** none on the recorded evidence.

The plan's third variant (`closed-guard-dropped`) is the plan's own addition to the context's two, listed in its Reversibility table, and not a deviation.

## Findings to carry forward

- `write-after` turns `GF5` to `GF8` red (`expected Failed, read Unhanded`): the questions rows depend on the held inputs being written before the steps. The context's list of write-after reach did not name them; plans 13 and 15 re-apply `write-after` and should expect these four beside the CH rows.
- No CH or GF row is left green by every variant; no defect of a pin was found.

## Known Stubs

None.

## Threat Flags

None. Every variant lived in `<S>/pins/repo`; `git diff -- packages` on the tree is empty and `scratch-clean --check` passes.

## Self-Check: PASSED

- `95-RED-EVIDENCE.md` holds the seven `### <token>:` blocks under `## Plan 10`, each with a real `- result: seen failing` line (`evidence --plan 10` exit 0).
- Commit `35986cba` is an ancestor of HEAD and holds the one path.
- No `src` or test file differs from `phase_base` beyond the phase's own committed files (`unchanged`, `base-pins-held` exit 0).
