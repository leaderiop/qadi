---
phase: QD-99-the-review-s-small-finds
plan: 07
subsystem: react
tags: [developer-signals, timing-rows, signal-table, refactor, seen-failing]
status: complete

requires:
  - phase: QD-99-the-review-s-small-finds
    provides: "99-check.mjs timing, proof, circular, variant, evidence and revert modes (99-03, 99-04); 99-ROWS.md (99-05); 99-earlier-checks.mjs and its MOVES (99-06)"
provides:
  - "four timing rows in describe(\"when each reporter is resolved\"), so each of the eight (signal, entry point) pairs of SIGNALS has a row pinning when its reporter is resolved"
  - "SIGNALS without the unread resolved column: Resolution and EntryFacts.resolved deleted, EntryFacts keeps option alone"
  - "a one-line comment stating the moment at each resolution site that had none (GateWriter.ts makeGateRegistry; HydrationEngine.ts hydrateWith and dehydrateDecisions)"
  - "writtenOutTable closed over SignalTag, with no Record<string"
  - "99-COMMITS.md, born with the two proof blocks of this plan's code commits"
affects: [99-08, 99-13, 99-15]
requirements-addressed: [FINDS-01, WX-04, WX-06]
requirements-completed: []

actuals:
  tokens: 10700
  tasks: 3
  commits: 3
plan_head_before: 8a68b202778ae055080077802262cc82662b0c7e
plan_head_after: 44f6329a5bdc51274d6419675e977a4fb42a8bb3

tech-stack:
  added: []
  patterns:
    - "A timing row changes the environment or the reporter first and raises the signal after, so it fails on a variant that moves the moment of resolution"

key-files:
  created:
    - .planning/phases/QD-99-the-review-s-small-finds/99-COMMITS.md
    - .planning/phases/QD-99-the-review-s-small-finds/99-07-SUMMARY.md
  modified:
    - packages/react/test/DeveloperSignalReporters.test.tsx
    - packages/react/src/DeveloperSignals.ts
    - packages/react/src/GateWriter.ts
    - packages/react/src/HydrationEngine.ts
    - packages/react/test/DeveloperSignals.test.ts
    - .planning/phases/QD-99-the-review-s-small-finds/99-ROWS.md
    - .planning/phases/QD-99-the-review-s-small-finds/99-RED-EVIDENCE.md

key-decisions:
  - "The timing-provider variant holds the provider's first reporter. It deletes QadiProvider.tsx's `signalRef.current = onDeveloperSignal`. A cache inside providerSignalReporter would never fail rows (c) and (d): neither row reports anything before the reporter changes, so such a cache would first be filled with the second reporter"
  - "The revert-99c block keeps the result line the plan states (`reverted, react tests and typecheck green`). It is not rewritten to `seen failing` to satisfy the evidence judge, because no failure was seen"

coverage:
  - id: D1
    description: "A timing row for each of the eight (signal, entry point) pairs, each seen failing on the variant that moves its moment"
    requirement: FINDS-01
    verification:
      - kind: unit
        ref: "packages/react/test/DeveloperSignalReporters.test.tsx#when each reporter is resolved"
        status: pass
      - kind: other
        ref: "node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs timing"
        status: pass
      - kind: other
        ref: "node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs evidence --plan 07 timing-atom-set timing-dehydrate timing-provider resolved-excess option-changed"
        status: pass
    human_judgment: false
  - id: D2
    description: "The resolved column and the Resolution type deleted, each moment stated at its call site, and writtenOutTable closed over SignalTag"
    requirement: FINDS-01
    verification:
      - kind: other
        ref: "node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs proof"
        status: pass
      - kind: unit
        ref: "packages/react/test/DeveloperSignals.test.ts#agrees with a written-out statement of it, row by row"
        status: pass
    human_judgment: false

duration: 16min
completed: 2026-11-30
---

# Phase 99 Plan 07: The developer-signal timing rows, then the resolution column deleted Summary

**Four new behaviour rows pin when `makeQadiAtoms`, `dehydrateDecisions` and `QadiProvider` resolve the reporters no row covered. Each was green on the base and failed on the variant that moves its moment. The signal table then lost its unread `resolved` column and its `Resolution` type, and each of the three call sites that had no comment now states its moment.**

## Performance

- **Duration:** about 16 min
- **Started:** 2026-11-30T00:12:30Z
- **Completed:** 2026-11-30T00:28:30Z
- **Tasks:** 3
- **Files modified:** 7 tracked, plus 99-COMMITS.md created

## The four rows (test commit `a2fe6078`)

They are added at the end of `describe("when each reporter is resolved", …)`, after its five base rows and in `SIGNALS`' order of their pairs. Each asserts the exact list its console or reporter was told:

- (a) `an atom set built in development keeps its mismatch default after the environment turns to production`: the atom set is built under development and seeded with the superseded payload under production. The console says `[seedSuperseded]`.
- (b) `dehydrateDecisions reads the environment at each call`: the same `[own, foreign]` call says `[]` under production and `[dehydrationDropped]` under development.
- (c) `a reporter supplied on a later render is the one told the next production-instrumentation signal`: in production the provider renders with `instrument` off and reporter one, then re-renders with `instrument` on and reporter two. Reporter two is told `["InstrumentedInProduction"]` and reporter one `[]`.
- (d) `a reporter supplied on a later render is the one told the next unwritable-registry signal`: in development the provider renders instrumented over `makeGateRegistry()` with reporter one, then re-renders over `unwritable` with reporter two. Reporter two is told `["UnwritableGateRegistry"]` and reporter one `[]`.

The file went from 35 to 39 tests, all green on the base. `99-ROWS.md` sets the file's 39 base titles to `kept` and lists the four under `## Added titles`.

## The deletions (refactor commit `1a099dcb`), against the test commit

- `DeveloperSignals.ts`:
  - `:16-17`: the header's resolution paragraph drops "when the entry point resolves it".
  - `:292-293`: the `Resolution` alias and its doc are gone.
  - `:295`: `EntryFacts`' doc reads "What one entry point states about a signal: its reporter option."
  - `:298`: the `readonly resolved: Resolution;` member is gone.
  - `:396-398`: `SIGNALS`' doc drops the `OnEveryReport` sentence, and the rest of that paragraph is rewrapped.
  - `:406`, `:413-414`, `:425`, `:432`, `:439`, `:445`, `:451`: the eight `resolved:` literals are gone.
  - No `speaks`, `often`, `says`, option or console sentence changed.
- `DeveloperSignals.test.ts`:
  - The header's first sentence now reads "where and how often a default speaks, and the option each entry point passes a reporter under".
  - `providerEntry` and the four `writtenOutTable` literals lose `resolved`.
  - The admission paragraph now says the table states where, how often and which option, and that the "when each reporter is resolved" rows pin the timing.
  - `writtenOutTable` is typed `{ readonly [T in SignalTag]: { readonly speaks: string; readonly often: string; readonly entries: { readonly [entry: string]: { readonly option: string } } } }`.
  - The two table `it`s are unchanged.
- The three comments, each a single line directly above its `reporterFor` argument. None names a counted identifier:
  - `GateWriter.ts` `makeGateRegistry`: `// Resolved once per registry, when it is built, so its default is decided then.`
  - `HydrationEngine.ts` `hydrateWith` (above `dropped:`): `// Resolved at each call, from the environment that call runs in.`
  - `HydrationEngine.ts` `dehydrateDecisions` (above `leftOut:`): `// Resolved at each call, from the environment that call runs in.`
- `bash -c "/usr/bin/grep -rnE 'type Resolution|: Resolution|resolved: \"' packages/react/src"` prints nothing.
- `check-house-style.mjs` prints the base summary line: `664 file(s) clean (3 declared switch(es), 88 type-test file(s))`.
- `QadiAtoms.ts`, `QadiProvider.tsx` and `DeveloperSignals.tst.ts` are untouched.

## Seen failing (`99-RED-EVIDENCE.md` `## Plan 07`)

Each ran on its own variant clone of a `scratch --clone HEAD` clone:

| Token | Variant | Command | Outcome |
| ----- | ------- | ------- | ------- |
| timing-atom-set | the book's `build` resolves `reporterFor(SIGNALS.SeedSuperseded, …)` per question | vitest -t row (a) | exit 1, `expected [] to deeply equal [ Array(1) ]` |
| timing-dehydrate | a module-scope `dehydrationDefault` resolved at load, used when `onDropped` is absent | vitest -t row (b) | exit 1, `expected [ Array(1) ] to deeply equal []` |
| timing-provider | `signalRef.current = onDeveloperSignal` deleted in `QadiProvider.tsx` | vitest -t rows (c) and (d) | exit 1, 2 failed of 2 |
| resolved-excess | `DehydrationDropped`'s entry given `resolved: "OncePerCall"` back | `pnpm exec tsc -b tsconfig.json` | exit 2, TS2353, `'resolved' does not exist in type 'EntryFacts<…>'` |
| option-changed | `makeGateRegistry`'s option changed to `onGateIdCollision` | vitest -t `agrees with a written-out statement of it, row by row` | exit 1 |

`evidence --plan 07` passes for these five tokens.

## Per-commit proof and madge

- Both code commits have a block in `99-COMMITS.md` with all 10 steps at exit 0. vitest ran 273 files and 6421 tests, tstyche 495 passed with 2 skipped, the api-surface figure is 946, and the surface is equal at 951 exports over 10 entries.
- `circular --record --clone` found 244 files and no cycle for each code commit.
- `proof`, `circular`, `budgets`, `rows`, `net-held`, `unchanged`, `scan-ids`, `scan-forbidden`, `timing`, `stray` and `trailers` pass at HEAD.
- `budgets` confirms: `DeveloperSignals.ts` is still the one `no-ambient-console` exempt file and keeps its one `MODULE_STATE_BUDGET` row.

## The earlier phases measured on the landed commits (for plan 15's reconcile)

Each commit was measured alone with `99-earlier-checks.mjs --measure <sha>` and recorded as a `- earlier:` line under `## Plan 07`. Both differ from the predictions. Nothing was fixed here.

- **`a2fe6078`** (test), two differences:
  - `91-pinned-check.mjs --all-applied` gains the unexpected reason `packages/react/test/DeveloperSignalReporters.test.tsx: changed by a2fe6078c0 "test(99-07): pin when each entry point resolves its reporter", and phase 86's pinned check holds it (only "refactor(91-11): fold the gate registry constructor into the gate writer" may)`.
  - `98-check.mjs rows --close` exits 1, not 0: `98-ROWS.md has 0 rows for the base title of DeveloperSignalReporters.test.tsx: makeQadiAtoms: onHydrationMismatch and onGateIdCollision`.
- **`1a099dcb`** (refactor): it carries both differences above and adds a third. `91-pinned-check.mjs --all-applied` gains the unexpected reason `packages/react/test/DeveloperSignals.test.ts: differs from its base text at line 3`.

## Revert

`revert --subplan 99c` printed: `revert: 99c: its 2 code commit(s) reverted alone on a clone of HEAD, its tests and pnpm typecheck green`. It is recorded as `### revert-99c: 99c reverts alone` with `- result: reverted, react tests and typecheck green`.

## Task Commits

1. **Task 1: the four timing rows**: `a2fe6078` (test)
2. **Task 2: the resolution column deleted**: `1a099dcb` (refactor)
3. **Task 3: the signal table's proof**: `44f6329a` (docs)

## Deviations from Plan

**1. [Rule 3 - Blocking] The timing-provider variant edits QadiProvider.tsx, not providerSignalReporter**
- **Found during:** Task 1
- **Issue:** A first-reporter cache inside `providerSignalReporter` cannot fail rows (c) and (d). Neither row reports before the reporter changes, so such a cache would first be filled with reporter two.
- **Fix:** The variant deletes `signalRef.current = onDeveloperSignal`, so the provider keeps the first reporter it is handed. Rows (c) and (d) both fail on it.
- **Files modified:** none in the repository; the edit was on a scratch clone only.

**2. [Judge mismatch, not fixed] The `evidence --plan 07 … revert-99c` verify fails**
- **Found during:** Task 3
- **Issue:** `judgeEvidence` accepts a token only when its first result line is `seen failing`. The plan says to record revert-99c with `- result: reverted, react tests and typecheck green`, and its fails_when asks only for "a `- result:` line". So the command exits 1 with `the evidence holds no ### revert-99c: block reading seen failing under ## Plan 07`, while the other five tokens pass.
- **Not done:** The result line was not changed to `seen failing`, because that would be false. The judge was not edited either: this plan has no row for a judge edit.
- **Who it affects:** Plans 08, 09 and 10 use the same `revert-…` tokens in their `evidence` verifies and will hit the same refusal. The optional rows `chore(99-14): correct the phase judges before the mutation close` and `chore(99-15): correct a phase judge after the review` are where `judgeEvidence` can be made to accept a `revert-` block's `reverted` result.

**Total deviations:** 1 auto-adjusted variant and 1 judge mismatch left for a later plan.

## Issues Encountered

- `99-check.mjs circular --record` appends its line at the end of the file, which fell under `## Plan 06`. `## Plan 07` was inserted above it, as the evidence file's header prescribes, before the first variant was recorded.

## Next Phase Readiness

Ready for 99-08. The react suite is green at `1a099dcb` with 47 files and 739 tests. Plan 08's `evidence` verify will meet the same `revert-` judge refusal described in deviation 2.

## Self-Check: PASSED

- Files: `99-COMMITS.md`, `99-07-SUMMARY.md` and the five modified source and test files exist.
- Commits: `a2fe6078`, `1a099dcb` and `44f6329a` are ancestors of HEAD.
