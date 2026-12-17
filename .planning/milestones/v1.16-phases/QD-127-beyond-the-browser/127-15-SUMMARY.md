---
phase: QD-127-beyond-the-browser
plan: 15
subsystem: cli
tags: [explain, terminal, remedies-grant, why-not, trace, json-answer, mutation-floor]
status: complete

requires:
  - phase: QD-127-beyond-the-browser
    provides: the upstream client and probe (plan 11), the fixture upstream (plan 12), terminalSafe, styled and the hostile corpus (plan 13), tail, tailLine, stateLineOf, Output helpers and the cli test harness (plan 14), cliText, logLine, readOutcome, traceView, whyNot and the grants (earlier plans)
provides:
  - "qadi explain <url> <decision>: one held decision explained in the dock's words, with Explanation, Trace, Why not, and remedies only under the remedies grant's exact 204"
  - "explainLines, glyphOf, nodesWithDepth, ExplainReading, RemediesReading: the pure layout (packages/cli/src/ExplainLayout.ts)"
  - "explainCommand, explainAnswerOf, readingOf, DecisionNotRetained (packages/cli/src/Explain.ts)"
  - "ExplainAnswer, NotGranted, NotApplicable, CheckedId: the answer schemas --json and the later MCP explain tool share (packages/cli/src/mcp/Answers.ts)"
  - "@qadi/devtools: RemedyRun and remedyRunOf (remedy verification for a host with no Simulator), dockText.nodeStates, whyNotText.skippedRemedy"
  - "write and timeOf moved from Tail.ts to packages/cli/src/Output.ts"
affects: [the MCP plans (the explain tool answers ExplainAnswer), the devtools proxy plan, the docs plan]

requirements-completed: [DVCLI-02]

actuals:
  tokens: 60500
  tasks: 3
  commits: 4
plan_head_before: b2eedffbaa9678f1f3b0a8f24bac38292cd58367
plan_head_after: a8fbc1402334570f7e9c871a8f2e5186e0823ad5

tech-stack:
  added: []
  patterns:
    - "a backlog is read through sourceFromStream's prelude (the same reader tail uses), because the CLI may not parse JSON itself (UNTRUSTED_DECODE_BUDGET)"
    - "one ExplainReading value feeds both the human layout and the JSON answer, so a terminal and an agent are shown one thing"
    - "a capability is probed at each use and printed only on its exact 204; absent, no heading and no word of it on either stream"

key-files:
  created:
    - packages/cli/src/Explain.ts
    - packages/cli/src/ExplainLayout.ts
    - packages/cli/src/Output.ts
    - packages/cli/src/mcp/Answers.ts
    - packages/cli/test/Explain.test.ts
    - packages/cli/test/ExplainLayout.test.ts
    - packages/devtools/test/model/WhyNotRemedyRun.test.ts
  modified:
    - packages/cli/src/Program.ts
    - packages/cli/src/ExitCode.ts
    - packages/cli/src/Tail.ts
    - packages/cli/README.md
    - packages/cli/test/ExitCode.test.ts
    - packages/cli/test/support/FixtureUpstream.ts
    - packages/devtools/src/index.ts
    - packages/devtools/src/model/DockText.ts
    - packages/devtools/src/model/WhyNotRun.ts
    - packages/devtools/src/model/WhyNotText.ts
    - packages/devtools/test/model/DockText.test.ts
    - packages/devtools/test/model/WhyNotText.test.ts
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts
    - packages/devtools-ui/src/state/VerdictTreatment.ts
    - spec/overview.md
    - stryker.cli.mjs
    - scripts/check-mutation-files.mjs

key-decisions:
  - "The backlog is the decisions stream's prelude, read with sourceFromStream, not the JSON backlog route: the CLI has no public array decoder and may not parse JSON"
  - "The n of 'not in the server's last n records' is the number of held records the server answered with, because the diagnostics reading carries no capacity"
  - "Remedies are asked for a denial only, the grant is probed once per run at use, and a non-denial is NotApplicable in JSON"
  - "explainAnswerOf takes the ExplainReading both outputs print, not the plan's (entry, grants)"
  - "ExplanationNode.state is a plain string: dockText.nodeStates is typed string, so the dock's word is the answer's word"

patterns-established:
  - "A new refusal joins CliRefusal, exitCodeOf and REFUSAL_TAGS together and carries a [CliError.userMessage] getter holding no value"

duration: ~26min since the previous plan's last commit
completed: 2026-12-11
---

# Phase QD-127 Plan 15: `qadi explain` Summary

**`qadi explain <url> <decision>` prints one held decision's line, ids, Explanation, Trace, Why not and (only under the remedies grant's exact 204) verified remedies, in the dock's own words; `--json` prints the `ExplainAnswer` the MCP tool will share.**

## Performance

- **Tasks:** 3 of 3
- **Commits:** 4 (measured from the plan's ledger)
- **Files:** 25 changed in code and spec, 1650+ lines

## Accomplishments

- Task 1 (tracer): `explain` end to end against the fixture upstream. A denial of `allOf([hasRole member, hasRelationship author-of])` prints the decision line, the ids line and the `Explanation` section in the UI-SPEC shape. The tracer gate (the verify command, `pnpm build` and `pnpm spec:api`) passed before anything was added.
- Task 2 (TDD): the Trace as the dock's four-column table (or its not-retained sentence), Why not for a denial only, remedies on the exact 204 with the plan sentence on stderr first, and no remedy word anywhere under a 403 or 404 grant. An id not held is the typed refusal `DecisionNotRetained` (exit 3, stdout empty). 403 exits 3, a closed socket 4, a malformed body 5. Hostile text prints no control byte and no record text past 256 code points; a token run passes `assertNoSecret`.
- Task 3: `--json` prints one line decoding as `ExplainAnswer`, with no colour; under a 403 remedies grant its `remedies` is `{ _tag: "NotGranted", capability: "remedies" }`. README section. `ExplainLayout.ts` joined `stryker.cli.mjs` (`mutate`, `perFileFloor`) and `EXPECTED_FLOOR` in `scripts/check-mutation-files.mjs` together; the measured per-file score is 94.97 percent against the 80 floor, and `node scripts/check-mutation-files.mjs` reports 43 files at 80 or more.

## Task Commits

1. Task 1 (tracer): `5fb0cc0cb` feat(127-15): qadi explain prints a held decision's line, ids and Explanation
2. Task 2 RED: `033d0d9ee` test(127-15): explain's Trace, Why not, remedies grant, refusals and hostile text
3. Task 2 GREEN: `1e34dada4` feat(127-15): explain prints Trace, Why not and remedies under the grant
4. Task 3: `a8fbc1402` feat(127-15): explain --json prints the ExplainAnswer, README, and ExplainLayout joins the mutation floor

## TDD Gate Compliance

RED (`033d0d9ee`) held 8 failing cases of 36, each an assertion failure on behaviour the Task 1 code did not have (no `Trace`, no `Why not`, no `remedies` section; `ExplainLayout.test.ts` failed on the missing sections of `explainLines`), not an import or syntax failure. The other cases already passed because Task 1 held the refusal path, the Explanation and the hostile-text escaping. GREEN (`1e34dada4`) made all pass. Two of the RED commit's own expectations were corrected in the GREEN commit (see Deviations): both are tests written in this plan.

## Decisions Made

- The backlog comes from the decisions stream's prelude through `sourceFromStream`, the reader `tail` uses; the CLI does not parse JSON (UNTRUSTED_DECODE_BUDGET).
- `DecisionNotRetained` carries `held` (records the server answered with) as the `n` of its sentence.
- Only a `TimelineDecision` is explained, newest first by evaluation id; an orphan outcome alone is "not retained".
- The CLI prints the `connecting to` and `read: granted · environment …` state lines on stderr, as `cliText` says explain does.
- Why not is read under the read grant (no why-not grant probe in the CLI); only remedies are grant-gated.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The CLI could not verify remedies: `verifyRemedies` and the replay plumbing were package-private in `@qadi/devtools`, and the CLI may import only the root**
- **Found during:** Task 1 design
- **Fix:** added the minimal public `RemedyRun` and `remedyRunOf(entry, denied)` (replays the record over fixtures, plans the count first, answers a `RemedyReport`). No evaluator was written in the CLI (T-127-69); `[policy-walk]` in `node scripts/check-house-style.mjs` reports no walk in the CLI.
- **Files modified (outside the plan's list):** `packages/devtools/src/model/WhyNotRun.ts`, `packages/devtools/src/index.ts`, `packages/devtools/test/surface.test.ts`, `packages/devtools/test/surface.tst.ts`, `packages/devtools/test/model/WhyNotRemedyRun.test.ts`, `spec/overview.md` (row and revision 1.279)
- **Commit:** `1e34dada4`

**2. [Rule 3 - Blocking] The words `NOT REACHED` and the skipped-remedy footnote lived only in devtools-ui**
- **Fix:** `dockText.nodeStates` (`ALLOW`, `DENY`, `NOT REACHED`) and `whyNotText.skippedRemedy`; the island's `VerdictTreatment.ts` now reads `dockText.nodeStates.NeverResolved` (one line). devtools-ui's own `skippedRemedyText` in `WhatIfView.ts` is a duplicate of the same trivial format and was left as it was.
- **Files modified:** `packages/devtools/src/model/DockText.ts`, `WhyNotText.ts`, `packages/devtools-ui/src/state/VerdictTreatment.ts`, `packages/devtools/test/model/DockText.test.ts`, `WhyNotText.test.ts`, `spec/overview.md` (revision 1.278)
- **Commits:** `5fb0cc0cb`, `1e34dada4`

**3. [Rule 3 - Blocking] `write` and `timeOf` were private to `Tail.ts`**
- **Fix:** moved verbatim into `packages/cli/src/Output.ts`; `Tail.ts` imports them. **Commit:** `5fb0cc0cb`

**4. [Rule 1 - Bug] `Effect.orDie` in `--json`'s encode tripped `[no-effect-ordie]`**
- **Fix:** `Effect.sync(() => Schema.encodeSync(ExplainAnswer)(…))`; an encode of a value built from the schema's own types cannot fail, so a throw is a defect of this module. **Commit:** `a8fbc1402`

### Plan-directed changes to tests written earlier

- **A plan-directed update of tests written in this phase:** `packages/cli/test/support/FixtureUpstream.ts` (created in `1fae463d1`, plan 127-12) gained `policy` and `roles` on `decide` and a `remedies` option with the `REMEDIES` permission; all additive, no existing expectation moved. **Commit:** `5fb0cc0cb`.
- **Owner-approved expectation change, standing item (8):** `packages/cli/test/ExitCode.test.ts` (created in `75c78608b`, plan 127-11) gained one row for `DecisionNotRetained` in its `refusals` list: it only adds a planned member to a closed union and weakens nothing. **Commit:** `5fb0cc0cb`.
- **Corrections to RED expectations written in this plan (tests of `033d0d9ee`, changed in `1e34dada4`):** the CLI-level "not-retained sentence" case could not be reached, because the fixture's collector always sees the evaluation, so a decision that asked no port is a `Timed` trace of the evaluate row alone, and the test now pins that (the not-retained sentence is pinned in `ExplainLayout.test.ts`); and the hostile-cell check measured a fixed model sentence (the calibration card, 278 code points) as a cell, so it now checks that record text is cut at the bound, with an ellipsis, instead.

## Known Stubs

None.

## Issues Encountered

- `pnpm test:tstyche` fails on `packages/devtools/test/model/Source.tst.ts` (a pin of `sourceFromStream`'s `onMalformed` refusal type). Plan 15 changes neither that file nor core, so it was not caused by this plan; recorded in `deferred-items.md`. 112 of 113 type-test files pass, including the `RemedyRun` pin.
- A relation or role name with a colon is refused by core's wire, so the hostile-text policy case replaces `:` with `;` in the policy's label only.

## For Later Plans

- The MCP `explain` tool can answer `explainAnswerOf(readingOf(entry, time, portCalls, remedies))` with `ExplainAnswer` from `packages/cli/src/mcp/Answers.ts`; `CheckedId`, `NotGranted` and `NotApplicable` are there too. Remedies are `NotGranted` when the grant is absent: an agent never sees a remedy word without it.
- `remedyRunOf(entry, denied)` is the only way a host with no Simulator verifies remedies; call it only after the `remedies` grant's exact 204.
- A refusal's sentence is not written by `Command.runWith`: it is the failure's `[CliError.userMessage]`, written by the bin's exit. Tests read it from the exit's cause (`Explain.test.ts`'s `messageOf`).
- The fixture cannot make a `NotRetained` trace; a case needing one must script the diagnostics body.

## Self-Check: PASSED

- Created files exist: `Explain.ts`, `ExplainLayout.ts`, `Output.ts`, `mcp/Answers.ts`, both new cli test files and `WhyNotRemedyRun.test.ts`.
- Commits `5fb0cc0cb`, `033d0d9ee`, `1e34dada4`, `a8fbc1402` are ancestors of HEAD.
- `pnpm typecheck` exits 0; `pnpm build` clean; cli (316), devtools and devtools-ui test projects green; `node scripts/check-house-style.mjs` clean; `node scripts/check-api-surface.mjs` 1380 exports; `node scripts/check-dod-table.mjs` and `node scripts/spec-revise.mjs --check` pass; gate 14 (`node scripts/check-package-install.mjs`) passes with three commands answering `--help`; `bash spec/scripts/verify-traceability.sh --strict` 21 pass, 0 fail; `node scripts/check-mutation-files.mjs` passes.
