---
phase: QD-127-beyond-the-browser
plan: 25
subsystem: cli-mcp
tags: [mcp, who-can, run-assertions, pins, runPins, effect-ai]
status: complete

requires:
  - phase: QD-127-beyond-the-browser
    provides: "plan 24: the check and simulate tools, resolvePolicy, --catalogue on qadi mcp; plans 21-23: the read toolkit, toolGrant, jsonTextParam and decodeInput, the redaction projection, the sentinel property and McpHarness; plan 4: devtools' whoCan and the pins model"
provides:
  - "the MCP who_can tool: which candidates (the catalogue's roles, a subject with no role, the typed subjects given) may do an action on a resource under one policy, in the dock's words, with the closed limit list always carried"
  - "the MCP run_assertions tool: every pin of the --pins file run through the pins model, answering the tally, the failing pins and the unresolved ones"
  - "runPins and PIN_TEXT_BOUND published from the @qadi/devtools barrel"
  - "qadi mcp --pins <file>, read once at startup; PinsRefused (exit 2) names the path and the stage and no byte of the file"
affects: [127-26, 127-27, 127-28, 127-35, 127-36]

requirements-completed: [DVMCP-01]

actuals:
  tokens: 94700
  tasks: 3
  commits: 5
plan_head_before: ba3762c94106436e0dbc7bb7c4a7a465e22e6058
plan_head_after: 4ac649aaed59b96d04240433c9bc9afea0afb9fb
commits: 5

tech-stack:
  added: []
  patterns:
    - "an evaluating tool is requireGrants (read, then its own capability), then decodeInput per structured text, then the dock's model and nothing else; no evaluate( in packages/cli/src"
    - "a host with no dock runs a pin list through one published call (runPins), never by copying the session's assertion into the CLI"

key-files:
  created:
    - packages/cli/src/mcp/WhoCanTool.ts
    - packages/cli/src/mcp/Assertions.ts
    - packages/cli/test/mcp/WhoCanTool.test.ts
    - packages/cli/test/mcp/Assertions.test.ts
    - packages/devtools/test/model/PinsRun.test.ts
  modified:
    - packages/cli/src/mcp/Answers.ts
    - packages/cli/src/mcp/CheckTools.ts
    - packages/cli/src/mcp/ToolGrant.ts
    - packages/cli/src/mcp/Toolkits.ts
    - packages/cli/src/mcp/Server.ts
    - packages/cli/src/Files.ts
    - packages/cli/src/ExitCode.ts
    - packages/devtools/src/model/PinSession.ts
    - packages/devtools/src/model/CliText.ts
    - packages/devtools/src/index.ts
    - stryker.cli.mjs
    - scripts/check-mutation-files.mjs
    - spec/overview.md
    - spec/README.md
    - spec/decisions/249-beyond-the-browser-a-cli-a-loopback-proxy-and-a-read-only-mcp-server-over-the-same-models.md

key-decisions:
  - "makePinSession does not run headlessly (it needs a dock's explorer, sightings and simulation stores), so one headless runPins was published instead of copying the assertion into the CLI. It is the only new @qadi/devtools run name; PIN_TEXT_BOUND, already enforced by decodeStoredPins, is published beside it so --pins refuses an oversized file before reading a byte."
  - "run_assertions takes no parameter and asks only read: the pins are the server's own file, read once at startup, and each pin runs over its own fixtures; who_can asks read then whoCan."
  - "No --pins is the declared refusal NoPinsFile, never an empty tally."
  - "A pins file the codec refuses is PinsRefused (exit Usage, 2) with the codec's own stage, or Unreadable, and carries no content."

metrics:
  duration: "~1h30 across the session"
  completed: 2026-12-13
---

# Phase 127 Plan 25: MCP who_can and run_assertions Summary

`who_can` answers the dock's who-can model over the catalogue's roles and typed subjects, and `run_assertions` runs the `--pins` file through one newly published `runPins`; both are in the sentinel property and the cli mutation floor.

## What was built

- **Task 1 (tracer, `bb722262b`): `who_can`.** Parameters `policy`, `action`, `resource`, `candidates` (JSON text). The handler asks `read` then `whoCan` on every call, decodes `resource` and `candidates` with `decodeInput`, resolves the policy through `policyOf`, builds the candidate set with `candidatesOf` (catalogue roles, `NoRole`, typed subjects, no directory) and calls `@qadi/devtools`' `whoCan` under the fixtures source. The heading and summary are `whoCanText`'s, the limits are `whoCanText.limitLines` and are always carried; every string a policy, catalogue or agent wrote is fenced. A `Failed` or `NotCaptured` row is `Failed`, never a denial. A 403 on the whoCan route is `NotGranted whoCan` and decodes and evaluates nothing.
- **Task 2 (`40a7583f6` RED, `d9887c00f` devtools GREEN, `973643d32` CLI GREEN): `run_assertions`.** `runPins(pins, declared?)` runs each pin once through the pins model (fixtures, deterministic clock) and answers rows and tally with no store behind it; a parity test pins it against `makePinSession`. `--pins <path>` is read once through `FileSystem` by `decodeStoredPins` (byte pre-limit from `PIN_TEXT_BOUND`, never written back); `PinsRefused` joins `CliRefusal`, `exitCodeOf` (Usage) and `REFUSAL_TAGS`, its sentence is `cliText.startup.pins`. The tool answers the tally, the failing pins (id, fenced label, expectation, the dock's got word and detail) and the unresolved pins (fenced reason); an evaluation failure is `ERROR`, never a denial. Without `--pins` it answers `NoPinsFile`. The real command line is driven in `Stdout.test.ts` (a good file answers over stdio; an unreadable file exits 2 before the server starts).
- **Task 3 (`4ac649aae`):** `McpRedaction.test.ts` names both tools in the argument table and finds no pin-fixture sentinel in a `run_assertions` answer; `WhoCanTool.ts` and `Assertions.ts` are in `stryker.cli.mjs` (`mutate` and `perFileFloor`) and `EXPECTED_FLOOR`. Real stryker run of `stryker.cli.mjs`: `WhoCanTool.ts` 81.13, `Assertions.ts` 88.10, `node scripts/check-mutation-files.mjs` reports all 58 files at 80 or more.

## Deviations from Plan

### Design deviation (the plan's flagged assumption)

**1. [Rule 3 - Blocking] `makePinSession` does not run headlessly.** It needs a dock's explorer, sightings and simulation stores, which the CLI lacks. Instead of copying the assertion, one headless `runPins` was published (fewer names than the plan's `makePinSession`/`memoryPinStorage`/`PinDeps`). `PIN_TEXT_BOUND` was published with it (needed to refuse an oversized pins file before reading, as the catalogue read does). Documented in the overview rows, ADR-QD-249's Surface section (Rev 1.5), the CCR-QD-575 row and both `127-surface-expected*.txt` files.

### Test updates

- **Owner-approved expectation change, standing item (8):** none needed beyond the two below, which only add a planned new member to a closed union.
- **Plan-directed update of a test written in this phase:** `packages/cli/test/mcp/ToolGrant.test.ts` (whole-table pins gain `who_can`, then `run_assertions`; created by plan 127-21) and `packages/cli/test/mcp/ListDecisions.test.ts` (the registered-tool-name list gains both; created by plan 127-21). Updated in `bb722262b` and `973643d32`.

### Plan wording

- The plan's "heading for two candidates" is inaccurate: `candidatesOf` adds `NoRole`, so a two-role catalogue gives three candidates (`Allowed among 3 candidates (1)`). Tests and this note use the real count.

### Mutation survivors left

- `WhoCanTool.ts` survivors that are not killable or not worth killing: the `reason` field bound (the dock's failure sentence never reaches 1024), path and closest labels (the dock's labels never reach 256), and the `grantsOf` argument and `catalogue ?? {}` handed to `whoCan`, which the model does not read for a fixtures run. Score 81.13 meets the floor.

## Carry-notes lines acted on

- `ToolName` widened with `toolGrant` and `toolSections` (`who_can: ["read","whoCan"]`, `run_assertions: ["read"]`); both tools registered in `Toolkits.ts`; `spec/overview.md` Tools rows added (Rev 1.285, 1.287), gate 13 (`node scripts/check-api-surface.mjs`, `pnpm spec:api`) passes against the built `ReadToolkit` (1384 exports in 12 packages).
- `toolArguments` and `showsPolicyText` rows added in `SentinelRecords.ts` for both tools.
- Refusals are the declared failure (`ToolRefusal`, now with `NoPinsFile`); a parameter-schema refusal is the framework's `invalidInput` error result. Both tools use `.annotateMerge(readAnnotations)`; `who_can` uses `jsonTextParam` + `decodeInput`, `InputRefused` through `ToolRefusal`. Harness: `mcpClient(fixture, { token?, redaction?, catalogue?, pins? })`.
- `pnpm test:tstyche` (both passes, 114 files each) and `pnpm typecheck` ran before the final commit and exit 0, because `runPins` and `PIN_TEXT_BOUND` entered the barrel.
- New refusal uses `ExitCode`/`CliRefusal`/`exitCodeOf`/`REFUSAL_TAGS` and a `[CliError.userMessage]` getter; the sentence is `cliText.startup.pins` in `@qadi/devtools`.
- `mcpCommand` reads the file with `FileSystem`; `McpSource.ts` was not needed.

## Notes for later plans

- 127-29 (drive `qadi mcp --catalogue` through the real command line): `Stdout.test.ts`'s `session` now takes `{ files, tool }`, which serves a file over a fixture path; `--pins` is driven there already.
- 127-26: the observed-ref lookup reads the backlog once after the grant probe; unchanged here.
- 127-35 and 127-36 (docs): document `qadi mcp --pins <path>`, `runPins`, `PIN_TEXT_BOUND`, `PinsRefused` (exit 2, stages `Unreadable`, `TooLong`, `NotJson`, `TooDeep`, `TooMany`, `OtherVersion`, `Malformed`), `who_can` (its heading counts three candidates for a two-role catalogue because `NoRole` is added by `candidatesOf`) and `run_assertions`. `packages/cli/README.md` was not touched.

## Verification

- `pnpm exec vitest run --project cli`: 33 files, 695 tests pass. `--project devtools`: 199 files pass, 3 skipped.
- `pnpm typecheck` exit 0. `pnpm test:tstyche` exit 0 (both passes). `node scripts/check-house-style.mjs`: 1307 files clean. `pnpm spec:gates` (`node scripts/check-dod-table.mjs`) and `node scripts/spec-revise.mjs --check` pass.
- Not run: gate 14 (`node scripts/check-package-install.mjs`), `bash spec/scripts/verify-traceability.sh --strict` and the full `pnpm check`.

## Known Stubs

None.

## Threat Flags

None. `--pins` reads one file through `FileSystem` with a byte pre-limit and strict decode, echoes no content (T-127-97), and `run_assertions` evaluates only the pin's own fixtures.

## Self-Check: PASSED

- Files: `WhoCanTool.ts`, `Assertions.ts`, `WhoCanTool.test.ts`, `Assertions.test.ts`, `PinsRun.test.ts` present.
- Commits `bb722262b`, `40a7583f6`, `d9887c00f`, `973643d32`, `4ac649aae` are ancestors of HEAD.
