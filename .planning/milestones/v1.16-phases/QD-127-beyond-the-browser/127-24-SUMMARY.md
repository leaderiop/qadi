---
phase: QD-127-beyond-the-browser
plan: 24
subsystem: cli-mcp
tags: [mcp, check, simulate, sealed-evaluation, catalogue, effect-ai]

requires:
  - phase: QD-127-beyond-the-browser
    provides: "plans 21-23: the read toolkit, toolGrant/toolSections, jsonTextParam and decodeInput, the redaction projection, the sentinel property and McpHarness; plan 4: devtools' simulate and the catalogue read"
provides:
  - "the MCP check tool: one sealed evaluation of a catalogue policy (or an observed name#hash ref) for a subject, action and resource, over no stored data"
  - "the MCP simulate tool: check over fixture rows (attributes, relationships, history, signatures) with the clock pinned to an ISO instant"
  - "simulate and SimulationOptions published from the @qadi/devtools barrel"
  - "qadi mcp --catalogue <file>, read once at startup as qadi devtools reads its own"
  - "resolvePolicy (catalogue name, then an exact observed ref, else UnknownPolicy with the ref fenced) and McpSource (Fixtures | Snapshot, no Live member, pinned by a type test)"
affects: [127-25, 127-26, 127-27, 127-28, 127-35, 127-36]

actuals:
  tokens: 28800
  tasks: 3
  commits: 3
plan_head_before: 524dbedc7
plan_head_after: dedb6bdaf6dba3caf44517a69929a491ff569f1c

tech-stack:
  added: []
  patterns:
    - "an evaluating tool is requireGrants, then decodeInput per structured text, then the policy lookup, then simulate and nothing else (git grep evaluate( over packages/cli/src prints nothing)"
    - "a pinned clock is a TestClock provided around the run (clockAt) and set to at, the way FixtureUpstream.decide stamps a record"

key-files:
  created:
    - packages/cli/src/mcp/CheckTools.ts
    - packages/cli/src/mcp/PolicyRef.ts
    - packages/cli/src/mcp/McpSource.ts
    - packages/cli/test/mcp/CheckTools.test.ts
    - packages/cli/test/mcp/PolicyRef.test.ts
    - packages/cli/test/mcp/McpSource.tst.ts
  modified:
    - packages/devtools/src/index.ts
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts
    - packages/cli/src/Bounds.ts
    - packages/cli/src/Explain.ts
    - packages/cli/src/mcp/Answers.ts
    - packages/cli/src/mcp/Server.ts
    - packages/cli/src/mcp/ToolGrant.ts
    - packages/cli/src/mcp/Toolkits.ts
    - packages/cli/test/mcp/ListDecisions.test.ts
    - packages/cli/test/mcp/McpRedaction.test.ts
    - packages/cli/test/mcp/ToolGrant.test.ts
    - packages/cli/test/support/FixtureUpstream.ts
    - packages/cli/test/support/McpHarness.ts
    - packages/cli/test/support/SentinelRecords.ts
    - scripts/check-house-style.mjs
    - scripts/check-mutation-files.mjs
    - stryker.cli.mjs
    - spec/overview.md
    - AGENTS.md

key-decisions:
  - "The subject and the fixture rows are decoded with the dock's own pin codec (PinWire.fields.input), and the resource with Schema.JsonObject, through decodeInput, so no second definition of a subject or a row exists and no Schema.decode or JSON.parse token enters cli/src"
  - "policyNamed is not public, so resolvePolicy does its own Object.hasOwn lookup; the catalogue is asked first and the server's decisions backlog is read only when the name is not the catalogue's, so a declared name makes no request beyond the grant probe"
  - "The observed-ref lookup reads the decisions backlog, never a port route (no PortRoutes call, McpSource has no Live member)"
  - "at is an ISO 8601 instant with a zone, matched by one regex and made with DateTime.make; anything else is InputRefused field at, reason Malformed, before the backlog is read"
  - "Failed is its own answer carrying the error's tag, fenced, and is never a deny (INV-QD-006); a relationship asked of a resource with no id is the way a port failure is shown through the tool"
  - "check and simulate each ask only for read, and have empty toolSections, since neither has a section answered in place of a grant"

patterns-established:
  - "clockAt(at, run) is the one place a pinned clock is made; a later tool that needs one reuses it"

requirements-completed: [DVMCP-01]

coverage:
  - id: D1
    description: "check answers Allow for a catalogue policy a member satisfies and Deny without the role, through the published simulate, reading no store"
    requirement: DVMCP-01
    verification:
      - kind: integration
        ref: "packages/cli/test/mcp/CheckTools.test.ts#check through the MCP machinery"
        status: pass
    human_judgment: false
  - id: D2
    description: "an allow's visible fields and duties are answered fenced, a denial's none; subject and resource that do not decode are refused naming the parameter and none of the text"
    requirement: DVMCP-01
    verification:
      - kind: integration
        ref: "packages/cli/test/mcp/CheckTools.test.ts#check through the MCP machinery"
        status: pass
    human_judgment: false
  - id: D3
    description: "simulate answers Allow with the fixture row and Deny without it, Failed (never Deny) when a port cannot answer, and refuses fixtures and at that do not decode"
    requirement: DVMCP-01
    verification:
      - kind: integration
        ref: "packages/cli/test/mcp/CheckTools.test.ts#simulate over fixture rows"
        status: pass
    human_judgment: false
  - id: D4
    description: "resolvePolicy finds a catalogue name before a record, matches an observed ref exactly, ignores a non-decision record and an inherited member, and answers UnknownPolicy with the ref fenced"
    requirement: DVMCP-01
    verification:
      - kind: unit
        ref: "packages/cli/test/mcp/PolicyRef.test.ts"
        status: pass
      - kind: integration
        ref: "packages/cli/test/mcp/CheckTools.test.ts#a policy named by a held decision's ref"
        status: pass
    human_judgment: false
  - id: D5
    description: "McpSource's tags are exactly Fixtures and Snapshot, with no Live member"
    requirement: DVMCP-01
    verification:
      - kind: type-test
        ref: "packages/cli/test/mcp/McpSource.tst.ts"
        status: pass
    human_judgment: false
  - id: D6
    description: "no sentinel of a held record reaches an answer of check or simulate under the default or any --redact form"
    requirement: DVMCP-01
    verification:
      - kind: property
        ref: "packages/cli/test/mcp/McpRedaction.test.ts#finds no sentinel in any tool's answer that the default and each --redact form do not admit"
        status: pass
    human_judgment: false
  - id: D7
    description: "PolicyRef.ts and CheckTools.ts are in the cli mutation scope and above the floor (95.24 and 90.91 against 80)"
    requirement: DVMCP-01
    verification:
      - kind: mutation
        ref: "stryker.cli.mjs, then node scripts/check-mutation-files.mjs: 56 file(s) in 5 suite(s) at 80 or more"
        status: pass
    human_judgment: false

duration: 
completed: 2026-12-13
status: complete
---

# Phase 127 Plan 24: The MCP check and simulate tools Summary

**`qadi mcp` answers "would this subject be allowed" and "what if these rows held" through `@qadi/devtools`' sealed `simulate`, over a catalogue name or an observed `name#hash` ref, and reads no store.**

## Performance

- Tasks 3 of 3, commits 3, files 26 (899 insertions, 33 deletions).
- Mutation: `CheckTools.ts` 90.91, `PolicyRef.ts` 95.24; the cli suite 96.20 overall (floor 80). A first run scored `CheckTools.ts` at 75.00, which is why the third commit adds the field, duty, refusal and clock pins.

## Accomplishments

- `simulate` and `SimulationOptions` are public on the `@qadi/devtools` barrel (surface test value list, type pin, overview rows).
- `check` (policy, subject, action, resource) and `simulate` (adds fixtures and `at`) are registered in `ReadToolkit`, both annotated read-only, both asking only for `read`.
- `--catalogue` on `qadi mcp`, read once before the upstream is asked.
- `UnknownPolicy` joins `ToolRefusal`; `CheckAnswer` and `SimulateAnswer` are in `Answers.ts`; `ExplanationNode` is exported and `Explain.ts`'s `explanationNodeOf` builds the root node `check` shows.
- `git grep -n -e "evaluate(" -- packages/cli/src` prints nothing; `grep -n simulate packages/devtools/src/index.ts` prints the barrel line.

## Task Commits

1. Task 1 (tracer): `f1f3d7328` the check tool through the published simulate. The tracer's verify was re-run end to end afterwards (check test, surface test, tstyche for devtools, build, spec:api) and passed before expanding.
2. Task 2: `dbaa4f3e0` the simulate tool, `resolvePolicy`, the `McpSource` pin and the `tstyche` allowance.
3. Task 3: `dedb6bdaf` mutation scope and floor, and the pins that bring the floor.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `cli-imports` refused `tstyche`**
- **Found during:** Task 2 (`McpSource.tst.ts`, which the plan requires in `packages/cli/test/mcp/`).
- **Issue:** the closed import set of `packages/cli/test` had no `tstyche` row, so `node scripts/check-house-style.mjs` failed on the required file.
- **Fix:** `tstyche` is admitted in a `.tst.ts` file of the cli tests only, with two planted cases (accepted in a type test, refused in a runtime test) and the AGENTS.md section 13c sentence.
- **Files modified:** scripts/check-house-style.mjs, AGENTS.md
- **Commit:** dbaa4f3e0

**2. [Rule 1 - Bug] a scheduled test timed out once the `check` row was real**
- **Found during:** Task 1.
- **Issue:** the sentinel property's 5000 ms default was already near its limit; two more tools' rows pushed it over.
- **Fix:** an explicit 60 000 ms timeout on that one test (no expectation changed).
- **Commit:** f1f3d7328

**3. [Rule 1 - Bug] a mutant survived on `at`'s absence**
- **Found during:** Task 3 (stryker, `CheckTools.ts` at 75.00).
- **Fix:** `at` is read as an option of an option (given and malformed is refused as one value), and tests pin fields, duties, refusal field names, the exact `Failed` error text, the absent `at` key and the wall clock without a pin.
- **Commit:** dedb6bdaf

### Expectation changes

- **Owner-approved expectation change, standing item (8):** `packages/devtools/test/surface.tst.ts` held `// @ts-expect-error no exported member` over `export { simulate } from "../src/index.ts"`; the member is planned (on `127-surface-expected.txt`), so the pin is removed and a positive `toBe` pin of `simulate`'s signature added.
- **Plan-directed update of a test written in this phase:** `packages/cli/test/mcp/ToolGrant.test.ts` (created `5b5540325`, plan 21) pins `toolGrant` and `toolSections` with the two new rows; `packages/cli/test/mcp/ListDecisions.test.ts` (created `359839c0e`, plan 21) pins the registered tool names with `check` and `simulate`; `packages/cli/test/mcp/McpRedaction.test.ts` (created `573e08342`, plan 22) gains only an explicit timeout; `packages/cli/test/support/SentinelRecords.ts` (created `e4fc956b7`, plan 22) gains the two table rows.
- No other expectation was changed.

## Findings later plans need

- `McpSource` is used by later plans; `CheckTools.ts` does not import it (`Snapshot`'s answers arrive with the plan that replays a record). It has no `Live` member, pinned by `McpSource.tst.ts`.
- `at` has no observable effect on a verdict today: no policy leaf reads the clock. It is the instant any later reader would see, tested through `clockAt` directly and echoed in `simulate`'s answer as an ISO instant in UTC.
- An observed-ref lookup reads one decisions backlog, so plan 26's counting-upstream test sees one `/__decisions` read (after the grant probe) for such a call and none for a catalogue name. No port route is asked.
- `PinWire.fields.input` is reused rather than publishing `InputWire`; a change to the pin codec's subject or fixture row changes these tools' inputs.
- `qadi mcp` now takes `--catalogue`, so `mcpCommand` needs `FileSystem` in its environment, as `qadi devtools` does.
- Plans 35 and 36 still owe the documentation of `ToolRefusal`'s `NotRetained { held }` and now `UnknownPolicy { ref }`, that the MCP explain trace is projected by `--redact`, and BEH-QD-1069's tree-node wording corrected to the built `{ depth, glyph, label, state }`; plans 35/36 also document `--redact`, the preamble and the instructions sentence. Not done here.
- `scripts/check-mutation-files.mjs` reads `reports/mutation-cli/mutation.json`, which is stale until `pnpm mutation` runs (before this plan it also lacked `ExplainTool.ts`); it passes after a `stryker run stryker.cli.mjs`.
- `RemedyRun`/`remedyRunOf` are not part of this plan's surface (plans 35/38).

## Known Stubs

None.

## Threat Flags

| Flag | File | Description |
|------|------|-------------|
| threat_flag: file-read | packages/cli/src/mcp/Server.ts | `qadi mcp --catalogue <file>` reads an operator-named file at startup through the existing strict `readCatalogue`, the same reading `qadi devtools` does; the operator, not the agent, names the path. |

## Self-Check: PASSED

Files found: CheckTools.ts, PolicyRef.ts, McpSource.ts, CheckTools.test.ts, PolicyRef.test.ts, McpSource.tst.ts. Commits found: f1f3d7328, dbaa4f3e0, dedb6bdaf. `pnpm typecheck` exit 0, `pnpm test:tstyche` exit 0 (both passes), cli suite 648 passed, `pnpm build`, `pnpm spec:api`, `pnpm spec:gates`, `node scripts/check-house-style.mjs` clean. Gate 14 (`node scripts/check-package-install.mjs`) and the strict traceability script were not run.
