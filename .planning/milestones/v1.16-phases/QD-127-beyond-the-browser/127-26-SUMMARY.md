---
phase: QD-127-beyond-the-browser
plan: 26
subsystem: cli-mcp
tags: [mcp, diff-policy, policy-diff, agreement-corpus, effect-ai]
status: complete

requires:
  - phase: QD-127-beyond-the-browser
    provides: "plan 25: who_can, run_assertions and the six-tool read toolkit; plans 21-24: toolGrant, jsonTextParam, the projection, resolvePolicy, McpHarness and the sentinel property; plan 4's policyDiff and policyDiffText in @qadi/devtools"
provides:
  - "the MCP diff_policy tool: two revisions of one policy compared over the questions a server's held decisions asked, answering the widenings and narrowings apart, the failures, the count evaluated and the closed limit list, in the dock's words"
  - "a seven-name read-only tool list pinned by test, an unregistered tool refused, and a counting-upstream test of the path set each evaluating tool asks"
  - "the agreement corpus member mcp: the MCP check handler's answer, read back into a verdict, re-asked of evaluate"
affects: [127-27, 127-28, 127-35, 127-36, 127-38]

requirements-completed: [DVMCP-01, DVMCP-03]

actuals:
  tokens: 44400
  tasks: 3
  commits: 3
plan_head_before: a2898bbfbc3da140ac71b5f18cf884df14432c12
plan_head_after: 8982cd5ac9930fb5b27dd6c2c4aaf8bea4e23831
commits: 3

tech-stack:
  added: []
  patterns:
    - "a diff tool reads the backlog once, projects every record by the MCP redaction, orders a name's revisions by first sighting, seeds each question from a record through replaySeed, and hands policyDiff nothing else"
    - "a cross-package agreement runner lives test-side: it imports the CLI handler by relative path and the devtools vitest config resolves the bare package name to source"

key-files:
  created:
    - packages/cli/src/mcp/DiffTool.ts
    - packages/cli/test/mcp/DiffTool.test.ts
    - packages/cli/test/mcp/ToolList.test.ts
    - packages/cli/test/mcp/Seal.test.ts
    - packages/devtools/test/agreement/mcpRunner.ts
  modified:
    - packages/cli/src/mcp/Answers.ts
    - packages/cli/src/mcp/ToolGrant.ts
    - packages/cli/src/mcp/Toolkits.ts
    - packages/cli/test/mcp/ListDecisions.test.ts
    - packages/cli/test/mcp/ToolGrant.test.ts
    - packages/cli/test/mcp/McpRedaction.test.ts
    - packages/cli/test/support/SentinelRecords.ts
    - packages/devtools/test/agreement/AgreementFeature.ts
    - packages/devtools/test/agreement/Agreement.test.ts
    - packages/devtools/test/agreement/runners.ts
    - packages/devtools/vitest.config.ts
    - spec/overview.md
    - stryker.cli.mjs
    - scripts/check-mutation-files.mjs

key-decisions:
  - "diff_policy takes the policy by name and optional from and to refs, asks read alone, and runs sealed: the only evaluation is policyDiff's, over fixtures and the deterministic clock, so the upstream is asked for its diagnostics and its backlog and for no port route."
  - "The questions are the held records of the two revisions, each seeded by replaySeed and kept only when it calibrates; no weakening or strengthening is synthesised, and the answer's QuestionsOnly limit says so. A denied record's seed holds no met leaf, so a revision pair seen only through denials can show zero widenings; the limit list is always carried so an empty list is never a claim of none."
  - "The newest revision is the catalogue's policy of that name when no observed revision equals it; with no revision before the newest the answer is NoEarlierRevision, an unknown name or ref is the UnknownPolicy refusal, and equal policies answer Identical."
  - "The lead sentence's field and duty words are written in DiffTool.ts (marked shortcut) because devtools-ui's DiffView holds them and the CLI may not import it; moving questionOf, fieldsWords and obligationWords into @qadi/devtools beside policyDiffText removes the copy."
  - "The mcp agreement member asks check the subject-only form of each question (action defaults to read, resource to an empty object) and reads duties back by unfencing the id and parsing the attribute text, so 18 of the 20 corpus questions are compared and the two with their own ports or an unkeyable subject are not asked."

patterns-established:
  - "an agreement member for a tool answers a verdict through the tool's own handler over a probe-only HttpClient, not through a fixture server"

duration: 75min
completed: 2026-12-13
---

# Phase 127 Plan 26: the MCP diff_policy tool and the mcp agreement member Summary

`diff_policy` compares two revisions of one policy over the questions the server's held decisions asked and answers the widenings, narrowings, failures and limits in the dock's words; the tool list is pinned at seven read-only names and the agreement corpus gains an `mcp` member.

## What was built

- **Task 1 (tracer, 7c5ee8e6b):** `DiffTool.ts` with `DiffAnswer` (Diffed, Identical, NoEarlierRevision) in `Answers.ts`, `ToolName`, `toolGrant`, `toolSections` and `ReadToolkit` widened to seven, the Tools-table row and Revision 1.288 in `spec/overview.md`, and `DiffTool.test.ts`: two records under `hasRole("admin")` and one under `anyOf(admin, editor)` answer exactly one widening, and the upstream is asked for `/__diagnostics` and `/__decisions` only. The verify command (`pnpm vitest run --project cli`, `pnpm build`, `pnpm spec:api`) was run after the commit and again as the tracer re-check: exit 0 both times. Tracer verified end-to-end, expanding.
- **Task 2 (bccf1a841):** `ToolList.test.ts` pins the seven names and the four annotations, the unregistered `draft_policy` refused as a protocol error, and the list unchanged after it and after fifty mixed calls. `Seal.test.ts` asserts the set of paths each of `check`, `simulate`, `who_can`, `run_assertions` and `diff_policy` asks of a counting upstream, and the pair of a held `name#hash` ref. `McpRedaction.test.ts` registers the new argument and policy-text rows (the sentinel property already iterates every tool through `SentinelRecords.ts`).
- **Task 3 (8982cd5ac):** `mcp` added to `AgreementFeature` (with its doc line), `mcpRunner.ts`, the `runners` row and `AGREEMENT` row (18 comparisons, no mismatch); `DiffTool.ts` added to `stryker.cli.mjs` (`perFileFloor` and `mutate`) and to `EXPECTED_FLOOR`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - plan assumption] diff_policy against a catalogue revision reads the backlog**
- **Found during:** Task 2
- **Issue:** the plan expected a diff against a catalogue revision to record only diagnostics and grant paths and an observed ref to add the backlog path. A diff's questions are the backlog's records, so it reads the backlog whatever names its revisions.
- **Fix:** `Seal.test.ts` states `diff_policy` asks `/__diagnostics` and `/__decisions` and no port route; the other four tools stay at diagnostics and grant paths, and an observed ref adds only the backlog.
- **Files modified:** packages/cli/test/mcp/Seal.test.ts
- **Commit:** bccf1a841

**2. [Rule 3 - blocking] the devtools vitest config could not resolve the CLI handler's import of @qadi/devtools**
- **Found during:** Task 3
- **Fix:** an alias of `@qadi/devtools` to `./src/index.ts` in `packages/devtools/vitest.config.ts`.
- **Commit:** 8982cd5ac

### Owner-approved expectation changes and plan-directed updates

- **Owner-approved expectation change, standing item (8):** the `mcp` member is additive to the closed `AgreementFeature` union and to `Agreement.test.ts`'s `AGREEMENT` record; no existing member's expectation or count changed.
- **Plan-directed update of a test written in this phase:** `packages/cli/test/mcp/ListDecisions.test.ts`'s tool-name list now holds seven names (created by 359839c0e) and `packages/cli/test/mcp/ToolGrant.test.ts`'s `toolGrant` and `toolSections` pins gain `diff_policy` (created by 5b5540325, both in plan 127-21).

## Carry notes

- Acted on: the new tool is registered in `Toolkits.ts` with its `ToolName`, `toolGrant` and `toolSections` entries and a Tools-table row that the api-surface script (`node scripts/check-api-surface.mjs`) reads; `diff_policy` joined `stryker.cli.mjs` `mutate` and `perFileFloor` and `EXPECTED_FLOOR` together; `toolArguments` and `showsPolicyText` rows added to `SentinelRecords.ts` (the policy text is shown by design); `.annotateMerge(readAnnotations)`, `MCP_PREAMBLE` and the bounded `policy`, `from`, `to` parameters; a refusal is a declared `ToolRefusal`; the observed-ref backlog read happens once after the grant probe and `Seal.test.ts` counts it; cli tests were run from the repository root; `pnpm typecheck` and `pnpm test:tstyche` over the whole repository both exit 0 before the docs commit.
- For plans 35 and 36 (documentation): document `diff_policy`, `DiffAnswer` and its `NoEarlierRevision` member, and that only recorded questions are asked.
- Not acted on: the `WhoCanTool.ts` surviving mutants (plan 25's review, not this plan's); the island and spawned-bin items belong to later plans.

## Verification

- `pnpm vitest run --project cli --maxWorkers=6` from the root: 36 files, 706 tests passed. `pnpm vitest run --project devtools packages/devtools/test/agreement`: 46 passed.
- `pnpm build`, `pnpm spec:api`, `pnpm spec:gates` (`node scripts/check-dod-table.mjs`), `node scripts/spec-revise.mjs --check`, `node scripts/check-house-style.mjs`, `pnpm circular`, `pnpm typecheck`, `pnpm test:tstyche`: all exit 0.
- Not run: the Stryker score of `DiffTool.ts`. A scoped run from a temporary config failed its dry run (no tests executed, the vitest paths resolve against the config's directory), so `node scripts/check-mutation-files.mjs` still reports the report holds no `DiffTool.ts` until the next full `stryker.cli.mjs` run on a release PR; the floor of 80 is unmeasured.
- Not run: gate 14 (`node scripts/check-package-install.mjs`) and `bash spec/scripts/verify-traceability.sh --strict`; no package manifest or public export of a package changed.

## Known Stubs

None.

## Threat Flags

None: the tool adds no network endpoint, reads only the routes the other read tools read, and evaluates sealed.

## Self-Check: PASSED

- packages/cli/src/mcp/DiffTool.ts, packages/cli/test/mcp/DiffTool.test.ts, ToolList.test.ts, Seal.test.ts, packages/devtools/test/agreement/mcpRunner.ts: found.
- Commits 7c5ee8e6b, bccf1a841, 8982cd5ac: ancestors of HEAD.
