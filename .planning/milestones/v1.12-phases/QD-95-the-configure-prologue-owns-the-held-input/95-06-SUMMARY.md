---
phase: QD-95-the-configure-prologue-owns-the-held-input
plan: 06
subsystem: testing
tags: [phase-check, barrel, stryker, changesets, records, close, red-evidence, scratch-clone]

requires:
  - phase: QD-95-the-configure-prologue-owns-the-held-input
    provides: 95-check.mjs shared modes (plan 03), net-held, base-pins-held, rows, shape, comments and proof modes (plan 04), the rows ledger and the shared-mode evidence (plan 05), the scorer 95-mutation.mjs (plan 01), phase_base
provides:
  - barrel, stryker, changesets, records [--close] and close modes of 95-check.mjs, each a pure judge with planted self-test cases (710 passed)
  - a Plan 06 section of 95-RED-EVIDENCE.md with every phase mode of the check seen failing once (eleven blocks)
affects: [QD-95 plans 07, 08, 09, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]

phase_base: e32704f0c6380aeeebbed7c64d544abfadeacce1
plan_head_before: 4c23e4832e65e0d8dd4fc05e733da5b683f6c5d6
plan_head_after: 23ff45dc286cbbaa8effb258b1e88d9c21afec9b
commits: 2
phase_check_commit: 22cd012a
evidence_commit: 23ff45dc

actuals:
  tokens: 17700
  tasks: 3
  commits: 2

tech-stack:
  added: []
  patterns: ["a barrel judged by bytes before anything is built", "close refuses at once on a missing required table commit, then runs every mode on one HEAD and stops at the first failure", "a record's removed names read over its whole section but its amended blockquote", "each phase mode seen failing on the unchanged tree or on a committed plant in a scratch clone"]

key-files:
  created: []
  modified:
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-RED-EVIDENCE.md

key-decisions:
  - "barrel reads both devtools barrels byte for byte against phase_base before it builds, so a moved barrel fails with no build; only equal barrels reach `pnpm build`, the surface snapshot compare and gate 13"
  - "close checks the required table commits first and fails at once naming the first missing one, then runs the children in the plan's order and stops at the first that exits non-zero, printing that child's own reasons; HEAD and `git status --porcelain` are compared before and after so no check passes against a tree another did not see"
  - "records reads a restated or new record's removed names (rule.held, rule.hold, registryKey, askedKey, five callbacks, backticked hold, sameFields(held, wanted)) over its whole section but its amended blockquote, a wider scope than Source, Enforcement and Pinned by paragraphs alone, so a requirement block that keeps one is caught"
  - "an ADR's index status clause is read as `; amended <date> (ADR-QD-208: <clause>)`, the shape plan 17 states, and every note of that ADR must carry the same date"

requirements: [WX-06, WX-01, WX-02, WX-03]
requirements-completed: []

duration: about 40 min
completed: 2026-11-27
status: complete
---

# Phase 95 Plan 06: The phase check's barrel, stryker, changesets, records and close modes Summary

**`95-check.mjs` now judges the two untouched barrels, the stryker list, the one devtools patch changeset, every dated note, id and record of the phase with INV-QD-419 held byte-identical, and a `close` that re-runs every mode on one HEAD; each phase mode has refused once, recorded under `## Plan 06` of the evidence file.**

## Accomplishments

- `barrel`: both barrels byte-identical to `phase_base` (read first, so a moved barrel never reaches a build), then `pnpm build`, a fresh surface snapshot compared with `95-surface-base.json` and gate 13 printing 943. Run end to end on the unchanged tree: it passes ("both barrels are the base's, the built surface equals the base snapshot and gate 13 documents 943").
- `stryker`: `stryker.devtools.mjs` byte-identical to `phase_base`, its `mutate` literal selects each of the five touched files, and the close invocation in `95-mutation.mjs` names exactly those five files, each present. Passes on the tree.
- `changesets`: exactly one changeset added, `.changeset/devtools-configure-prologue-owns-held-input.md`, front matter exactly `"@qadi/devtools": patch`, body `No export changes.` plus exactly one sentence; any other changed `.changeset/` path fails. Fails on the tree (none added yet), as it must.
- `records [--close]`: `NOTE_SHAPES` (the two shapes of D-06), one Change History entry per bumped document, a note dated as that one revision, every id defined a reserved one, and INV-QD-419's section equal to `phase_base`. `--close` adds ADR-QD-208 (Document ID, revision 1.0, the D-38 Status, thirteen required names, the sentence that INV-QD-419 was re-read and left unchanged), its index entry, the six notes (ADR-QD-192 two, ADR-QD-200 two, ADR-QD-169 one, ADR-QD-196 one) with their status clauses, the CCR-QD-487 row (`changeset: patch`, `No export changes`, `INV-QD-419 re-read, unchanged`, an `Unused:` list equal to the reserved ids no heading defines), a traceability row per defined id and for ADR-QD-208, the nine restated records with their amended blockquote and no removed name, every cited row id opening a title of the file it follows and every quoted title existing, and `check-doc-examples.mjs` and `pnpm spec:verify:strict` at exit 0.
- `close`: refuses at once while a required table commit is missing and names the first; otherwise runs the plan's children in order (hygiene, a commit check per required or existing optional row, the stray rule, the tree and phase modes, evidence per plan from `EVIDENCE_LABELS` plus the kill plan when its commit exists, `scratch-clean --check` last among the tree checks, then the scorer's `landed close` and `landed coverage-close`), prints one passing line per check, stops at the first failure with that child's reasons, and fails when HEAD or the working tree moved meanwhile.
- Every phase mode seen failing once: the staged and history modes on the unchanged tree (`shape` at all four stages in one block, `comments` at the prologue stage on `rule.held` and the memo stage on `registryKey`, `base-pins-held` naming both absent pins, `close` naming the first missing required commit), the rest on a committed plant in a scratch clone (`net-held`, `rows`, `proof`, `barrel`, `stryker`, `changesets`, `records` with both its date and its INV-QD-419 reason).

## Task Commits

1. **Task 1 (tracer): the late modes and their self-test** - `22cd012a` `chore(95-06): add the phase check's barrel, stryker, changesets, records and close modes` (holds exactly `95-check.mjs`, one trailer; `commit`, `trailers`, `stray`, `scan-ids` and `scan-forbidden` pass on it)
2. **Tasks 2 and 3: the phase modes seen failing** - `23ff45dc` `docs(95-06): record the phase check's phase modes seen failing` (holds exactly `95-RED-EVIDENCE.md`; `commit` passes; Task 2 recorded its six blocks without a commit of its own, as the plan's single evidence commit follows Task 3)

**Plan metadata:** the plan's docs commit (summary, state, roadmap).

## Failing direction

- The self-test grew from 566 to 710 cases, each planted and reading no real constant of the tree: a barrel differing, missing at either side or equal with no step; a build, snapshot, compare and gate 13 each wrong; a stryker list that misses, negates or comments away a touched file, a close invocation naming other files; a second changeset, a `minor`, another package, a body with no or two further sentences; notes with another CCR id, another date, another shape, a document bumped twice or not at all; `BEH-QD-816`, `INV-QD-437` and `BEH-QD-810` defined (and `BEH-QD-815` passing); INV-QD-419 changed, added to, gone or missing at the base; every item of the close records removed in turn (each required name of the decision, every status, each note count, each README token, the Unused list both ways, each traceability row, each banner, each removed phrase, a banner naming a removed phrase passing, a row id cited with no title, a range past the last title, a quoted title absent, a test file missing, a row matched by prefix); the child order, the evidence lists, the kill list, the scratch check last and the table gate, the first-failure stop, and the tree judge.
- Seventeen mutations of the new judges were each run on the finished script and all seventeen turned the self-test red at once (barrel bytes ignored, steps judged beside a moved barrel, optional rows counted as required, no stop at the first failure, scratch check not last, INV-QD-419 compare loosened, Unused ignored, banner exemption dropped, `minor` accepted, note date unjudged, two bumps allowed, reserved ids unjudged, row prefix matching, tree movement unjudged, removed phrases ignored, stryker bytes ignored, the re-read sentence unchecked); the script was restored byte for byte after each batch.
- Each evidence block records the real failing text of the mode; `evidence --plan 06` of all eleven tokens passes; `scratch-clean` removed the scratch root (clone included) and `scratch-clean --check` passes.

## Files Created/Modified

- `.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs` - grew from 2568 to 3234 lines
- `.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-RED-EVIDENCE.md` - gained `## Plan 06`, eleven blocks

## Decisions Made

See `key-decisions` above. No context decision was re-decided.

## Deviations from Plan

None - plan executed exactly as written. Notes on how the plan's wording was read, none a change of it:

- The `shape` block's command prints one line (the stage-specific first reason of each of the four stages joined by `||`) because `variant` records only the first three non-blank lines; it exits non-zero only when all four stages fail, so a stage that passed would have been refused.
- Task 2 ends without a commit and Task 3's single evidence commit carries all eleven blocks, as the plan's subject table lists one evidence commit; `close` on the tree therefore names `docs(95-06): record the phase check's phase modes seen failing` as the first missing required commit, which is the plan's stated direction.
- `barrel` was also run once on the unchanged tree to its pass (a heavy runner, alone, in the background); it leaves only ignored build output.

## Issues Encountered

- A vitest-free plan: nothing left a `.vitest/` or `.stryker-tmp/`. One stray empty `/tmp/x` created by a mistyped probe was removed at once.

## Known Stubs

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Ready for plan 07 (the earlier-phase checks). Requirements WX-06, WX-01, WX-02 and WX-03 are not marked complete; they close at verification.
- `records --close` was judged only against planted text; its first real read is plan 17 and 18's commits, where a falsified rule is corrected by a reviewed edit with its own explanation, never widened.

## Self-Check: PASSED

- `95-check.mjs` and `95-RED-EVIDENCE.md` exist; commits `22cd012a` and `23ff45dc` are ancestors of HEAD, each holds exactly its one path and the one trailer; `commit`, `trailers` (14), `stray`, `scan-ids`, `unchanged` and `net-held` pass.
- `95-check.mjs --self-test` ends `self-test: 710 passed`; `pnpm exec oxlint` on the script is clean; the script names no literal phase directory; no `.vitest/`, `.stryker-tmp/` or scratch directory is left; nothing outside `.planning/` changed.

---
*Phase: QD-95-the-configure-prologue-owns-the-held-input*
*Completed: 2026-11-27*
