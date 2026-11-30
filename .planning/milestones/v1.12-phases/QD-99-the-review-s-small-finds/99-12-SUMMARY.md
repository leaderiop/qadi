---
phase: QD-99-the-review-s-small-finds
plan: 12
subsystem: release-notes
tags: [changesets, patch, no-export-changes]
status: complete

requires:
  - phase: QD-99-the-review-s-small-finds
    provides: "the landed code commits of 99-07 to 99-11 (react hydration vocabulary, devtools pre-build snapshots and stop box, core fixture judgement asks)"
provides:
  - ".changeset/react-hydration-vocabulary-in-its-module.md: the @qadi/react patch"
  - ".changeset/devtools-pre-build-snapshot-stated-once.md: the @qadi/devtools patch"
  - ".changeset/core-fixture-judgement-asks-read-members.md: the @qadi/core patch"
affects: [99-13, 99-14, 99-15]
requirements-addressed: [FINDS-05, WX-03]
requirements-completed: []

actuals:
  tokens: 1500
  tasks: 2
  commits: 1
plan_head_before: 313e577c
plan_head_after: a5e8c876

tech-stack:
  added: []
  patterns: []

key-files:
  created:
    - .changeset/react-hydration-vocabulary-in-its-module.md
    - .changeset/devtools-pre-build-snapshot-stated-once.md
    - .changeset/core-fixture-judgement-asks-read-members.md
  modified: []

key-decisions:
  - "The core changeset names the parameters that widened by their public reach (the asks and leafName of decisionHistoryPort and signatureHistoryPort) and leaves out signatureOutcomeOf, which is not exported from the @qadi/core root"
  - "The core prose states the members per port, because leafName reads one member but takes the same Pick as its port's ask"

coverage:
  - id: D1
    description: "Three patch changesets, one per edited public package, each opening No export changes. with a sentence after it"
    requirement: WX-03
    verification:
      - kind: other
        ref: "the plan's frontmatter and body check on all three files (and seen failing on a minor copy and on a copy with nothing after No export changes.)"
        status: pass
      - kind: other
        ref: "node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs commit \"chore(99-12): add the react, devtools and core changesets\" <the three paths>"
        status: pass
    human_judgment: false
  - id: D2
    description: "No export changes is true: the surface equals the base and gate 13 prints 946"
    requirement: WX-03
    verification:
      - kind: other
        ref: "node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs surface"
        status: pass
      - kind: other
        ref: "node scripts/check-api-surface.mjs (946)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Each sentence after No export changes. is true of the landed code"
    requirement: FINDS-05
    verification: []
    human_judgment: true
    rationale: "Prose read against git diff phase_base..HEAD by the executor; no script reads the meaning of a sentence"

duration: 8min
completed: 2026-11-30
---

# Phase 99 Plan 12: The three patch changesets Summary

**`@qadi/react`, `@qadi/devtools` and `@qadi/core` each have one patch changeset that opens "No export changes." and then says what changed, checked against the landed diff. They are in one commit, `a5e8c876`. The surface is equal to the base, gate 13 prints 946, and nothing ran `changeset version`.**

## Performance

- **Duration:** about 8 min
- **Completed:** 2026-11-30
- **Tasks:** 2
- **Files created:** 3 changesets, plus this summary

## Each changeset and the diff facts it rests on

The diff read is `git diff 90292c45 HEAD -- packages/{react,devtools,core}/src`. `90292c45` is `phase_base`. The plan's `2902beed` is the planning anchor and does not resolve as a revision here.

### `.changeset/react-hydration-vocabulary-in-its-module.md` (`"@qadi/react": patch`)

- "declared in `HydrationEvent.ts` beside `DecisionEntry` and the events they carry": `HydrationMismatch`, `HydrationMismatchReporter`, `HydrationDrop` and `HydrationDropReporter` were deleted from `DeveloperSignals.ts` and added to `HydrationEvent.ts` right after `DecisionEntry` (99-08).
- "the root names all five there": `index.ts` has one group, `export type { DecisionEntry, HydrationDrop, HydrationDropReporter, HydrationMismatch, HydrationMismatchReporter } from "./HydrationEvent.ts"`. The `DeveloperSignals.ts` group and the two names in the `QadiAtoms.ts` group are gone.
- "each keeps its name, its kind and its shape": `99-check.mjs surface` is equal name by name and kind by kind, and `HydrationVocabulary.tst.ts` pinned the five shapes before the move and stayed byte-identical through it (99-08).
- "no longer states when an entry point resolves its reporter": `Resolution` and `EntryFacts.resolved` are deleted, along with the eight `resolved:` literals in `SIGNALS` (99-07).
- "each entry point's own moment is pinned by a test": `describe("when each reporter is resolved")` in `DeveloperSignalReporters.test.tsx` has a row for each of the eight (signal, entry point) pairs (99-07).

### `.changeset/devtools-pre-build-snapshot-stated-once.md` (`"@qadi/devtools": patch`)

- "the dock reads that feed's own initial snapshot, the same value by reference": the diagnostics pair writer returns `diagnosticsStarting` itself for a `Starting` over `noDiagnostics`. The default-bound timeline store starts at `EMPTY_AT_DEFAULT_BOUND`, which `idleTimeline` shows too, and `IDLE_TIMELINE` is gone. Every idle store is one `idleStore` (99-09). The stop condition did not fire (99-09 summary), so the prose covers both feeds.
- "one row per feed": `StoppedBox.tsx`'s `FEEDS` row per feed holds `hooks`, `focusTarget`, `lead`, `body`, `reasonLabel`, `restartLabel` and `sampled`. Both notices hand over only `notice`, `feed` and `stop` (99-10).
- "every string, test id, focus target and role is unchanged": the strings in `FEEDS` match the deleted notice constants word for word, and the characterisation written on the base stayed green and byte-identical (99-10).

### `.changeset/core-fixture-judgement-asks-read-members.md` (`"@qadi/core": patch`)

- `askedActed` (both `HasActed` and `HasNotActed` in `actedAsks`) takes `Pick<LeafOf["HasActed"] | LeafOf["HasNotActed"], "event" | "scope">`.
- `signatureAsks.HasSignature` takes `Pick<LeafOf["HasSignature"], "meaning" | "signerRole" | "scope">`.
- Each description's `ScopedName`, and so its `leafName`, takes the same `Pick` as its ask.
- Both `decisionHistoryPort` and `signatureHistoryPort` are exported from the `@qadi/core` root, so their asks and `leafName` are public reach. `signatureOutcomeOf` widened too, but it is not exported from the root, so the changeset leaves it out.
- "every call that compiled still compiles": the parameters only widened, because a whole leaf is assignable to a `Pick` of its own members. Gate 14's packed consumer calls both asks with members-only values (99-11).

## Task Commits

1. **Task 1 (tracer): the react changeset.** Its frontmatter, body and `surface` checks passed, and the check failed on a `minor` copy and on a copy with no sentence after "No export changes.". It was committed with Task 2.
2. **Task 2: the devtools and core changesets, then the one commit.** `a5e8c876` `chore(99-12): add the react, devtools and core changesets`.

The plan names one commit holding exactly the three files, so Task 1 has no commit of its own.

## Verification

- Frontmatter and body check on all three files: exit 0.
- `99-check.mjs surface`: built, 951 exports over 10 entries, equal to the base; `scripts/check-api-surface.mjs` prints 946.
- `node scripts/check-api-surface.mjs`: 946 exports documented across 9 packages.
- `99-check.mjs commit "chore(99-12): …" <three paths>`: pass.
- `99-check.mjs stray`: 39 commits since `phase_base`, each explained.
- `99-check.mjs unchanged`: pass.
- `99-check.mjs scan-ids` (after the commit): no id or phrase in the added lines.
- `99-earlier-checks.mjs` at HEAD: exit 1 on the 15 known mismatches (plans 07 to 11, left for plan 15). This commit adds none and moves no ledger row.
- Trailer: exactly one `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- No upgrade-guide file changed, no `minor` changeset was added, and nothing ran `changeset version`, published, tagged or pushed.

## Decisions Made

- `signatureOutcomeOf` is left out of the core prose because no consumer can reach it.
- The core prose gives the members per port rather than per method, because `leafName` takes its port's `Pick` while reading one member of it.

## Deviations from Plan

- **Phase base spelling.** The plan cites `2902beed` for the diff. That does not resolve as a revision in this checkout, so the diff was read from `90292c45`, the `phase_base` the orchestrator gave. Per the run rules, nothing outside `.planning/` differs between the two.
- **Single commit.** Task 1 is a tracer, but its file is committed together with Task 2's files in the one commit the plan's table names.

**Total deviations:** 0 auto-fixed. There are two notes above.

## Issues Encountered

None.

## Next Phase Readiness

Ready for 99-13, the decision record and the spec documents. The CCR register coverage window of `pnpm spec:verify:strict` stays open until then, as expected.

---
*Phase: QD-99-the-review-s-small-finds*
*Completed: 2026-11-30*

## Self-Check: PASSED

- The three changesets exist, and `a5e8c876` is an ancestor of HEAD.
