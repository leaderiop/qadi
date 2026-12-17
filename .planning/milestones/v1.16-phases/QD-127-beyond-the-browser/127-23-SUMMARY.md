---
phase: QD-127-beyond-the-browser
plan: 23
subsystem: cli-mcp
tags: [mcp, explain, grants, redaction, effect-ai]

requires:
  - phase: QD-127-beyond-the-browser
    provides: "plan 22: the MCP's redaction, readAnnotations and the preamble, jsonTextParam, the sentinel property and McpHarness; plan 14: qadi explain, explainAnswerOf and ExplainAnswer"
provides:
  - "the MCP explain tool: the answer qadi explain --json prints, built by the one explainAnswerOf, over records and port calls projected by the MCP's own redaction"
  - "explainAnswerOf takes the why-not visibility the caller decided (ShowWhyNot, or NotGranted whyNot); the terminal passes ShowWhyNot and prints what it printed"
  - "toolGrant's explain row (read, whyNot, remedies) and toolSections, the capabilities that answer in a section's place instead of failing the tool"
  - "ToolRefusal gains NotRetained { held }, the typed answer for an id the server does not hold"
affects: [127-24, 127-25, 127-26, 127-27, 127-28, 127-35, 127-36]

actuals:
  tokens: 15500
  tasks: 2
  commits: 3
plan_head_before: 6fae7aba801608969cc36ecabfbcd8ad9767e88b
plan_head_after: d84fab78403ba3477ddd72ac11b40e3a2f295ca4

tech-stack:
  added: []
  patterns:
    - "a grant-gated section answers NotGranted in its place; the tool fails only for the capabilities of its row that are not sections"
    - "the sentinel model states per tool whether it shows a policy's own words (showsPolicyText), a compile error for a tool that does not say"

key-files:
  created:
    - packages/cli/src/mcp/ExplainTool.ts
    - packages/cli/test/mcp/ExplainTool.test.ts
  modified:
    - packages/cli/src/Explain.ts
    - packages/cli/src/Bounds.ts
    - packages/cli/src/mcp/Answers.ts
    - packages/cli/src/mcp/ToolGrant.ts
    - packages/cli/src/mcp/Toolkits.ts
    - packages/cli/test/mcp/ToolGrant.test.ts
    - packages/cli/test/mcp/ListDecisions.test.ts
    - packages/cli/test/mcp/McpRedaction.test.ts
    - packages/cli/test/support/SentinelRecords.ts
    - spec/overview.md
    - stryker.cli.mjs
    - scripts/check-mutation-files.mjs

key-decisions:
  - "The whyNot and remedies capabilities stay in explain's toolGrant row, as the plan states, and a second table, toolSections, names them as the capabilities that answer in place: requireGrants asks for the row minus its sections, so a token without whyNot gets an answer with a NotGranted section and never a refused tool"
  - "A section's grant is asked only once the decision is known to need it (a denial), the same rule the terminal already had for remedies, so an allow makes neither request"
  - "The trace is the same reading as the terminal's: the diagnostics reading's port-call log, projected row by row through core's redactPortRow with the MCP's own redaction (a server that forgot to project cannot show an id the operator's form drops)"
  - "The MCP does not announce the remedies plan: remediesOf takes the announcement as a parameter, the terminal writes it to stderr and the MCP passes none"
  - "An id the server does not hold is ToolRefusal NotRetained { held }, never an echo of the id the agent sent"

patterns-established:
  - "findHeldDecision, answerReadingOf and remediesOf are exported from Explain.ts so the terminal and the agent run one lookup, one reading and one remedy run"

requirements-completed: [DVMCP-01, DVMCP-02]

coverage:
  - id: D1
    description: "explain answers what qadi explain --json prints for the same record, every grant granted (whole-answer equality, decision, tree, trace, why-not, remedies)"
    requirement: DVMCP-01
    verification:
      - kind: integration
        ref: "packages/cli/test/mcp/ExplainTool.test.ts#answers what qadi explain --json prints for the same record, with every grant granted"
        status: pass
    human_judgment: false
  - id: D2
    description: "why-not shown only under the whyNot grant and remedies only under the remedies grant, each answered NotGranted in its place; qadi explain still shows why-not under read; no remedy runs without its grant"
    requirement: DVMCP-02
    verification:
      - kind: integration
        ref: "packages/cli/test/mcp/ExplainTool.test.ts#explain: one section per grant"
        status: pass
    human_judgment: false
  - id: D3
    description: "an id the server does not hold answers NotRetained and is never echoed; a 257-character id is refused by the parameter schema before any request"
    requirement: DVMCP-01
    verification:
      - kind: integration
        ref: "packages/cli/test/mcp/ExplainTool.test.ts#explain: a decision the server does not hold"
        status: pass
    human_judgment: false
  - id: D4
    description: "no sentinel outside what each --redact form admits (and the policy's own words, which explain shows by design) appears in any explain answer"
    requirement: DVMCP-02
    verification:
      - kind: integration
        ref: "packages/cli/test/mcp/McpRedaction.test.ts#finds no sentinel in any tool's answer that the default and each --redact form do not admit"
        status: pass
    human_judgment: false
  - id: D5
    description: "ToolName widened to explain, its toolGrant row and its Tools row, with gate 13 reading the row against the built toolkit and the module on the mutation floor"
    requirement: DVMCP-01
    verification:
      - kind: integration
        ref: "node scripts/check-api-surface.mjs"
        status: pass
      - kind: other
        ref: "node scripts/check-dod-table.mjs"
        status: pass
    human_judgment: false

duration: 17min
completed: 2026-12-13
status: complete
---

# Phase 127 Plan 23: The MCP explain tool Summary

**`explain { decision }` answers `qadi explain --json`'s own answer, built by the one `explainAnswerOf` over records and port calls the MCP projected, with why-not and remedies each answered `NotGranted` in place without their grant**

## Performance

- **Duration:** about 17 min
- **Started:** 2026-12-13T01:13:00Z (approximate; not recorded at start)
- **Completed:** 2026-12-13T01:31:00Z
- **Tasks:** 2
- **Files modified:** 14

## Accomplishments

- An agent and a terminal read one explanation of one decision: whole-answer equality with `qadi explain --json` is pinned, trace and remedies included.
- The `whyNot` grant is a section's grant, not a tool's: without it the section is `NotGranted { capability: "whyNot" }` while `qadi explain` still prints `Why not` under read; without `remedies` the section is `NotGranted { capability: "remedies" }` and no remedy run is announced or made.
- `ToolRefusal` carries `NotRetained { held }` for an id the server does not hold; a hostile id is never echoed.
- Mutation: `mcp/ExplainTool.ts` 100% (21/21) and `mcp/ToolGrant.ts` 100% (31/31), measured with `stryker run stryker.cli.mjs --mutate` on both files; both are on the per-file floor list.

## Task Commits

1. **Task 1: `explain` end to end through `McpTest`** - `7a89ec50b` (feat)
2. **Task 2: grants per section, not-retained, the sentinel property, and the mutation scope** - `3861660a4` (refactor, the unreachable-status mutant) and `d84fab784` (test)

**Plan metadata:** the docs commit that follows this file.

## Files Created/Modified

- `packages/cli/src/mcp/ExplainTool.ts` - the tool, its parameters (`decision`, at most 256) and its handler
- `packages/cli/src/Explain.ts` - `findHeldDecision`, `answerReadingOf`, `remediesOf` (the announcement is a parameter), `ShowWhyNot` / `WhyNotWithheld`, and `explainAnswerOf(reading, shown)`
- `packages/cli/src/mcp/ToolGrant.ts` - the `explain` row, `toolSections`, `grantedRead` (the one place `read` is asked, which also yields the port-call log), `sectionGranted`, and `toolRefusal` as a tag match
- `packages/cli/src/mcp/Answers.ts` - `NotRetained` in `ToolRefusal`
- `packages/cli/src/Bounds.ts` - `DECISION_ID_BOUND`
- `packages/cli/src/mcp/Toolkits.ts` - `explain` registered in `ReadToolkit` and its handler
- `spec/overview.md` - the `explain` row of the Tools table
- `stryker.cli.mjs`, `scripts/check-mutation-files.mjs` - the module on `mutate`, `perFileFloor` and `EXPECTED_FLOOR`
- tests: `ExplainTool.test.ts` (new, 32 cases), `ToolGrant.test.ts`, `ListDecisions.test.ts`, `McpRedaction.test.ts`, `support/SentinelRecords.ts`

## Decisions Made

See `key-decisions`. In short: sections answer in place (a second table, `toolSections`), grants are asked lazily and per call, the trace is projected by the MCP's own redaction, and the MCP says nothing of the remedies plan.

## Deviations from Plan

### Plan-directed updates of tests written in this phase

Three tests written earlier in this phase pinned the interim one-tool state this plan supersedes. Each was updated, none weakened:

- `packages/cli/test/mcp/ListDecisions.test.ts` (created in `359839c0e`): the tool list is now `["list_decisions", "explain"]`, and the description pin reads the `list_decisions` tool by name.
- `packages/cli/test/mcp/ToolGrant.test.ts` (created in `5b5540325`): the table pin gains the `explain` row.
- `packages/cli/test/mcp/McpRedaction.test.ts` and `packages/cli/test/support/SentinelRecords.ts` (created in `573e08342` and `e4fc956b7`): the argument table gains its `explain` row (a compile error otherwise), and the model of what an answer may hold gains one fact per tool, `showsPolicyText`. `explain` is the policy's requirement tree, so its labels, why-not and remedies hold the policy's own host-authored words, which no redaction touches (ADR-QD-235); `list_decisions` holds none. Every other position (resource names the form drops, subject attribute values, any id) is still refused to `explain`, and the property is shown live: with `showsPolicyText.explain` set false the test fails on exactly the policy sentinel.

No test present at the phase base commit (`640451fc9034d79fd0ed0fd92657548912c69060`) was changed.

### Auto-fixed Issues

**1. [Rule 1 - Bug] The 401/403 condition of `toolRefusal` was reachable by every refusal class**
- **Found during:** Task 2 (mutation run on `mcp/ToolGrant.ts`, the orchestrator's carry note)
- **Issue:** `refusal.status` was read on any refusal, so a redirect's status could in principle be read as a missing token, and the mutant `true && ...` survived.
- **Fix:** `toolRefusal` is a `Match` on the tag: only `UpstreamRefused` reads a status; every other refusal answers `UpstreamUnavailable` by construction.
- **Files modified:** `packages/cli/src/mcp/ToolGrant.ts`
- **Verification:** `ToolGrant.ts` 31/31 mutants killed; the 401, 403 and every-other-refusal tests pass.
- **Committed in:** `3861660a4`

### Plan divergences, stated

- **Task 2 is `tdd="true"` but its tests were written after the tracer's implementation, so there is no RED commit.** Task 1 is a tracer (production quality, whole slice), and the sections, grants and not-retained behaviour it needed came with it. The tests were then checked as a RED would be: stryker's 21 mutants of `ExplainTool.ts` and 31 of `ToolGrant.ts` are all killed, and the sentinel property was shown to fail when its policy fact is flipped. No `## TDD Gate Compliance` row applies (the plan is `type: execute`).
- **The acceptance grep** `grep -n "\"explain\"" packages/cli/src/mcp/ToolGrant.ts` prints the union member only, because the table's keys are unquoted (`explain: [...]`, as `list_decisions` already is). The row exists at `ToolGrant.ts` `toolGrant`.
- **Section grants are asked after the backlog read, not before it**, and only for a denial. The plan's wording ("asks `whyNot` and `remedies` with `grantOf`, reads the backlog") reads either way; asking lazily matches the terminal's existing remedies rule and makes an allow ask for neither route (pinned).

**Total deviations:** 1 auto-fixed (Rule 1), 3 plan-directed test updates, 3 stated divergences.
**Impact on plan:** none on the goal; the orchestrator's carry note on `ToolGrant.ts` is closed.

## Issues Encountered

None that blocked. One probe of my own: `Schema.Struct` tool parameters ignore an extra key, so `{ decision, extra }` is answered rather than refused; `list_decisions` behaves the same and I did not add a strict-keys rule that the plan does not state.

## Known Stubs

None.

## Threat Flags

None. The new surface is the `explain` tool itself, inside T-127-92's boundary: the diagnostics reading's port-call log now reaches an agent, so it is projected by the MCP's own redaction before `traceView` reads it (`redactPortRow`), pinned by a test that drops the resource id from a trace row.

## User Setup Required

None - no external service configuration required.

## Notes for later plans

- **Plans 24 to 28:** the sentinel model needs one more row per tool, `showsPolicyText` in `packages/cli/test/support/SentinelRecords.ts` (a compile error otherwise), beside `toolArguments`. A tool that answers a policy's tree, a why-not, a remedy or a trace says `true`.
- **Plans 24 to 28:** a tool that needs a capability for a section of its answer lists it in `toolGrant` and in `toolSections` together; `requireGrants` then asks for the rest. `grantedRead(upstream)` is `read` with the diagnostics reading in hand, and `sectionGranted(upstream, capability)` is a section's grant.
- **Plans 35 and 36:** `ToolRefusal` has a fourth member, `NotRetained { held }`; the MCP `explain` answers the trace from the diagnostics port-call log projected by `--redact`, so a form that drops the resource id drops it from a trace row too; the MCP announces nothing of the remedies plan (the terminal writes it to stderr); an extra key in a tool's arguments is ignored. Gate 13 (`node scripts/check-api-surface.mjs`) reads the new Tools row against the built toolkit.
- **Plan 35 (records):** `spec/behaviors/41-devtools-beyond-the-browser.md` BEH-QD-1069 names `explain`'s answer as "tree nodes `{ kind, label, outcome }`"; the built shape is `ExplainAnswer`'s `{ depth, glyph, label, state }`, which `Answers.ts` documents.

## Next Phase Readiness

Plan 24 (`check`, the first tool that evaluates) can follow `ExplainTool.ts`'s shape: a parameters schema, `.annotateMerge(readAnnotations)`, a handler asking its grants per call, and a `toolArguments` and `showsPolicyText` row.

## Self-Check: PASSED

- `packages/cli/src/mcp/ExplainTool.ts`, `packages/cli/test/mcp/ExplainTool.test.ts`: present.
- Commits `7a89ec50b`, `3861660a4`, `d84fab784`: ancestors of HEAD.
- `pnpm typecheck` and `pnpm test:tstyche` (whole repo): both exit 0.
- `pnpm exec vitest run --project cli --maxWorkers=6`: 625 passed. Gate 4 (`node scripts/check-house-style.mjs`), gate 11 (`node scripts/check-dod-table.mjs`), gate 13 (`node scripts/check-api-surface.mjs`), `pnpm circular` and `node scripts/spec-revise.mjs --check`: clean.
