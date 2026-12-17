---
phase: QD-127-beyond-the-browser
plan: 22
subsystem: cli
tags: [qadi-mcp, redaction, untrusted-decoder, fast-check, sentinel, annotations, preamble]
status: complete

requires:
  - phase: QD-127-beyond-the-browser
    provides: "plan 21: the MCP server core, list_decisions, toolGrant, the Untrusted fence, McpHarness and the fixture upstream"
provides:
  - "qadi mcp --redact whole|id|paths:<a,b>: loosens only the resource projection of mcpRedaction (id by default, at most 32 paths of at most 128 characters); subject attributes are always dropped and no value restores a field the upstream erased"
  - "mcpRedactionOf, resourceRedactionOf, redactFlag; mcpLayer, readToolkitLayer and listDecisionsHandler take the redaction every handler projects by"
  - "mcp/Inputs.ts: jsonTextParam (a string capped at INPUT_TEXT_BOUND = 100,000), decodeInput (core's untrustedDecoder, unknownKeys refuse) and InputRefused { field, reason: NotJson | TooDeep | Malformed }, now a member of ToolRefusal"
  - "readAnnotations: the one Context a read tool merges (read-only, not destructive, idempotent, closed-world)"
  - "test/support/SentinelRecords.ts: sentinelRecords, toolArguments (a row per ToolName, a missing row is a compile error), the model of what each form admits, and the property test over every registered tool"
affects: [127-23 to 127-28 (each MCP tool plan: add a toolArguments row in SentinelRecords.ts, take readAnnotations, use jsonTextParam/decodeInput for structured input, add a Tools row), 127-35 and 127-36 (README and docs: --redact and the preamble)]

actuals:
  tokens: 11900
  tasks: 3
  commits: 4

plan_head_before: 04065fdcba973783c1fe8178141f7408170b2755
plan_head_after: 2fe18da199859882ffeb6ede491c35f19cccf062

tech-stack:
  added: ["fast-check (catalog:, already a workspace dependency of five packages) as a CLI devDependency; three lines in pnpm-lock.yaml, no new name"]
  patterns:
    - "a tool's boundary is inherited, not restated: projection, input decode, preamble and annotations each have one definition every tool reads"
    - "the sentinel sweep iterates the toolkit's registered tool names and a per-tool argument table typed by ToolName"
    - "a generated record set is served by the real fixture upstream, so a sentinel is checked on the upstream's wire first and in the tool's answer second"

key-files:
  created:
    - packages/cli/src/mcp/Inputs.ts
    - packages/cli/test/mcp/Inputs.test.ts
    - packages/cli/test/mcp/McpRedaction.test.ts
    - packages/cli/test/mcp/Preamble.test.ts
    - packages/cli/test/support/SentinelRecords.ts
  modified:
    - packages/cli/src/Bounds.ts
    - packages/cli/src/mcp/McpRedaction.ts
    - packages/cli/src/mcp/Server.ts
    - packages/cli/src/mcp/Toolkits.ts
    - packages/cli/src/mcp/ListDecisions.ts
    - packages/cli/src/mcp/Answers.ts
    - packages/cli/src/mcp/Untrusted.ts
    - packages/cli/test/mcp/Stdout.test.ts
    - packages/cli/test/support/McpHarness.ts
    - packages/cli/test/support/FixtureUpstream.ts
    - packages/cli/package.json
    - pnpm-lock.yaml
    - scripts/check-house-style.mjs
    - scripts/check-mutation-files.mjs
    - stryker.cli.mjs
    - AGENTS.md

key-decisions:
  - "readAnnotations lives in mcp/Untrusted.ts beside MCP_PREAMBLE (and Server.ts re-exports both), not in Server.ts: ListDecisions importing Server.ts would be a madge cycle (Server -> Toolkits -> ListDecisions)"
  - "InputRefused is declared in Inputs.ts and Answers.ts imports it into ToolRefusal, so Inputs.ts imports nothing from Answers.ts and every tool shares one failure union"
  - "--redact is parsed in McpRedaction.ts with Flag.filterMap over core's own redaction(), so core's definition of a valid path is the only one; effect/cli's formatter echoes the typed value, as it does for --port and --backlog (an operator's own argument, never a credential)"
  - "fast-check is admitted to the CLI's test row of cli-imports and to section 13c together (reviewed edit), as the plan's own devDependency requires"
  - "the sentinel test draws its record sets with FastCheck.sample (seeded) inside it.effect rather than an async property, so no async/await enters and a failing case is the same case next run"

patterns-established:
  - "toolArguments: a tool plan adds one row of call arguments; the property test reaches it by name from ReadToolkit.tools"
  - "admittedBy / resourceNamesUnder: the model of what each --redact form lets a row show, read as names and never computed as a record"

requirements-completed: [DVMCP-02]

duration: 14min
completed: 2026-12-13
---

# Phase 127 Plan 22: The MCP's boundary, completed Summary

**`qadi mcp --redact` loosens only the resource projection (never subject attributes, never past the upstream's erasure), structured tool inputs go through core's `untrustedDecoder` as capped JSON text, and a seeded generative test plants a sentinel in every erasable position and calls every registered tool under every form.**

## Performance

- **Duration:** 14 min
- **Started:** 2026-12-13T01:02:00Z
- **Completed:** 2026-12-13T01:16:00Z
- **Tasks:** 3
- **Files modified:** 21 (908 insertions, 80 deletions)

## Accomplishments

- `--redact whole|id|paths:<a,b>` parsed into the resource form; `mcpRedactionOf` fixes `subjectAttributes: "Dropped"`; the toolkit and `list_decisions` project every record by it. A record the upstream erased reports its erasure under every form (`erased` was already a `DecisionRow` field from plan 21, built from `logLine`, so the union of the upstream's and the MCP's erasure is what a row says).
- `Inputs.ts`: `jsonTextParam` (100,000-character cap in the parameter schema), `decodeInput`, `InputRefused`. A refusal names the parameter and a closed reason, never a fragment of the input (checked against the hostile corpus).
- `McpRedaction.test.ts`: twelve seeded record sets, each of one to three real decisions with a sentinel in a resource id, resource field names and values, policy text and a subject attribute, served by the fixture upstream; every registered tool (read from `ReadToolkit.tools`) is called under the default and five `--redact` forms with its argument rows, including each erased sentinel as filter text, and no sentinel appears that the form does not admit. A mutation of the projection (always `Whole`) fails four tests.
- `Preamble.test.ts` pins the preamble as one literal, the server's instructions (preamble, then the annotations-are-not-the-boundary sentence), every listed tool's description prefix, exact read annotations, and that no parameter is untyped or recursive. The stdio session test now also pins the handshake's `instructions` and runs `--redact whole` end to end.
- `mcp/Inputs.ts` joins `stryker.cli.mjs` `mutate`, `perFileFloor` and `EXPECTED_FLOOR`. A scoped Stryker run over `Inputs.ts` and `McpRedaction.ts` (throwaway config, deleted): `Inputs.ts` 8 killed, 13 ignored as static; `McpRedaction.ts` 39 killed and one survivor (`some` to `every` on the path-length check), killed by the commit `2fe18da19` test.

## Task Commits

1. **Task 1: tracer, one sentinel end to end** - `573e08342` (feat)
2. **Task 2: generative sentinel test and structured inputs** - `e4fc956b7` (feat)
3. **Task 3: preamble pin, annotations, mutation scope** - `5320aaee9` (feat), plus `2fe18da19` (test: the surviving mutant)

**Plan metadata:** the docs commit that carries this file.

The plan is `type: execute` with `tdd="true"` on task 2 only as a flavour; tests landed with their code in one commit each, so there is no separate RED commit and no `## TDD Gate Compliance` obligation (the plan has no `type: tdd`).

## Decisions Made

See `key-decisions` above. The one with consequences for later plans: a tool plan must add its row to `toolArguments` in `test/support/SentinelRecords.ts` and take `readAnnotations`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `readAnnotations` placed in `Untrusted.ts`, not `Server.ts`**
- **Found during:** Task 3
- **Issue:** the plan's artifact list puts `readAnnotations` in `Server.ts`; `ListDecisions.ts` importing it would make `Server -> Toolkits -> ListDecisions -> Server`, which `pnpm circular` refuses.
- **Fix:** defined beside `MCP_PREAMBLE` in `Untrusted.ts` and re-exported from `Server.ts` in the same line `MCP_PREAMBLE` already is.
- **Files modified:** `packages/cli/src/mcp/Untrusted.ts`, `packages/cli/src/mcp/Server.ts`, `packages/cli/src/mcp/ListDecisions.ts`
- **Committed in:** `5320aaee9`

**2. [Rule 2 - Missing critical] `fast-check` reach for the CLI's tests**
- **Found during:** Task 2
- **Issue:** the `cli-imports` rule refuses `fast-check` in `packages/cli/test`; the plan adds it as a devDependency and needs it there.
- **Fix:** admitted in the test row of `cli-imports` with two plants (allowed in a test, refused in `src`) and in AGENTS.md section 13c, together.
- **Files modified:** `scripts/check-house-style.mjs`, `AGENTS.md`
- **Committed in:** `e4fc956b7`

**3. [Rule 1 - Spec clarification] "under `--redact whole` it holds both" cannot hold for a field value**
- **Found during:** Task 1
- **Issue:** a `list_decisions` row shows a resource as the dock's `resourceText` does: the string id, else the field names, never a value. So `SENTINEL-1` as a field value appears under no form. The observable loosening is: a resource's field names (when it has no id) and the absent `erased` count.
- **Fix:** the tracer test asserts the real observables (default hides the field name and reports `1 resource field`; `whole` shows the name and reports no erasure; the value is absent under both). The property test plants values and names separately and its model (`admittedBy`) states exactly this.
- **Committed in:** `573e08342`, `e4fc956b7`

**4. [Rule 3 - Blocking] `FixtureUpstream.DecideOptions.attributes`**
- **Found during:** Task 2
- **Issue:** no way to plant a subject-attribute sentinel through `decide`.
- **Fix:** one optional field passed to `makeSubject`. A subject attribute never reaches a record (a record holds `subjectId` only), so the attribute sentinel is exempt from the on-the-wire check and is checked absent from every answer.
- **Committed in:** `e4fc956b7`

---

**Total deviations:** 4 (1 blocking cycle, 1 missing reach, 1 spec clarification, 1 blocking fixture field). **Impact:** none weakens a must-have; each is in service of it.

**Plan-directed update of a test written in this phase:** `packages/cli/test/mcp/Stdout.test.ts` (created by plan 21, `git log --diff-filter=A`) was refactored so its stdio session is one helper, and the first test gained the `instructions` pin. No expectation was weakened. No existing pre-phase expectation changed; no owner-approved closed-union addition was needed beyond `ToolRefusal` gaining `InputRefused`, a union this phase created in plan 21.

## Issues Encountered

- `effect/cli`'s own formatter echoes the typed `--redact` value in its usage error, as it does for `--port`; the first draft of the test asserted otherwise and was corrected to the true behaviour.
- A throwaway Stryker config in the repo root tripped `node scripts/check-dod-table.mjs` while it existed; it, its temp dir and its report were deleted and the gate is green.
- Gate 14 (`node scripts/check-package-install.mjs`) was not run: this plan adds a devDependency only, and no packed artifact changed.

## Threat Flags

None. The plan's threat register (T-127-89, T-127-90, T-127-91) is mitigated as stated; `T-127-SC` held (`fast-check` was already in the catalog).

## Known Stubs

None.

## Next Phase Readiness

- Plans 23 to 28: add `ToolName`, a `toolGrant` row, a `Tools` row in `spec/overview.md`, mutation-floor entries, a `toolArguments` row, and `.annotateMerge(readAnnotations)`; structured parameters are `jsonTextParam` and `decodeInput`, and their failure is `InputRefused` through `ToolRefusal`. `McpHarness.mcpClient(fixture, { token?, redaction? })` and `callTool(client, name, args)` are the test entry points.
- For plans 35/36: `--redact` and the preamble need their text in the README and behaviour docs; `ToolGrant.ts` still holds the surviving 401/403 mutant the carry note names (not touched here).
- Run `node scripts/check-mutation-files.mjs` only after the phase's Stryker run: the report on disk predates `Inputs.ts`.

## Self-Check: PASSED

- Created files exist: `packages/cli/src/mcp/Inputs.ts`, `packages/cli/test/mcp/Inputs.test.ts`, `packages/cli/test/mcp/McpRedaction.test.ts`, `packages/cli/test/mcp/Preamble.test.ts`, `packages/cli/test/support/SentinelRecords.ts`.
- Commits `573e08342`, `e4fc956b7`, `5320aaee9`, `2fe18da19` are ancestors of HEAD.
- `pnpm typecheck` and `pnpm test:tstyche` (whole repo) exit 0; cli vitest 588 passed; `node scripts/check-house-style.mjs`, `node scripts/check-dod-table.mjs`, `node scripts/check-api-surface.mjs`, `pnpm circular` and `pnpm build` clean.

---
*Phase: QD-127-beyond-the-browser*
*Completed: 2026-12-13*
