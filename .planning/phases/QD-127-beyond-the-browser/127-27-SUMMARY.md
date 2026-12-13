---
phase: QD-127-beyond-the-browser
plan: 27
subsystem: cli-mcp
tags: [mcp, dev-writes, drafts, mode, gate-13, effect-ai]
status: complete

requires:
  - phase: QD-127-beyond-the-browser
    provides: "plan 26: diff_policy and the seven-name read toolkit; plans 21-25: toolGrant, the projection, resolvePolicy, McpHarness, the sentinel property; the diagnostics Deployment of plan 2"
provides:
  - "McpMode = ReadOnly | DevWrites, decided once from --dev-writes and the upstream's own diagnostics deployment; DevWritesRefused (exit 2) for Production and Undeclared, never a read-only fallback"
  - "the DraftToolkit (draft_policy, draft_fixtures, draft_clear) over one bounded in-memory overlay, merged with the read toolkit only on the DevWrites branch"
  - "check, simulate and diff_policy read a draft only when the call names it, and the answer states measured.draft (omitted when no draft is involved); MeasuredUnder.draft in @qadi/devtools"
  - "gate 13 [tools] reads ReadToolkit and DraftToolkit each against its own mode's rows of the Tools table, both directions"
affects: [127-28, 127-35, 127-36, 127-38]

requirements-completed: [DVMCP-03]

actuals:
  tokens: 63000
  tasks: 3
  commits: 4
plan_head_before: b610476357add3fa5df462b994c2c524c790ed4c
plan_head_after: 888e9555e274b9fd8c70d7fd2afab6666f1aa1e6
commits: 4

tech-stack:
  added: []
  patterns:
    - "a mode is a value decided once at construction, and the toolkit that registers a tool is chosen by it, so a draft tool is never registered and then refused in its handler"
    - "a session test drives Command.runWith(qadiCommand) over in-memory Stdio, so a startup refusal is the exit code the teardown gives it with no process and no socket"
    - "a zero-write recorder is a FileSystem.layerNoop whose every writing operation records and dies"

key-files:
  created:
    - packages/cli/src/mcp/Mode.ts
    - packages/cli/src/mcp/Drafts.ts
    - packages/cli/test/mcp/Mode.test.ts
    - packages/cli/test/mcp/Drafts.test.ts
    - packages/cli/test/support/McpSession.ts
  modified:
    - packages/cli/src/Bounds.ts
    - packages/cli/src/ExitCode.ts
    - packages/cli/src/mcp/Answers.ts
    - packages/cli/src/mcp/CheckTools.ts
    - packages/cli/src/mcp/DiffTool.ts
    - packages/cli/src/mcp/Inputs.ts
    - packages/cli/src/mcp/PolicyRef.ts
    - packages/cli/src/mcp/Server.ts
    - packages/cli/src/mcp/ToolGrant.ts
    - packages/cli/src/mcp/Toolkits.ts
    - packages/cli/test/ExitCode.test.ts
    - packages/cli/test/mcp/ToolGrant.test.ts
    - packages/cli/test/support/McpHarness.ts
    - packages/cli/test/support/SentinelRecords.ts
    - packages/cli/README.md
    - packages/devtools/src/model/CliText.ts
    - packages/devtools/src/model/MeasuredUnder.ts
    - packages/devtools/test/model/CliText.test.ts
    - packages/devtools/test/model/MeasuredUnder.test.ts
    - packages/devtools/test/surface.tst.ts
    - scripts/check-api-surface.mjs
    - scripts/check-mutation-files.mjs
    - spec/overview.md
    - stryker.cli.mjs

key-decisions:
  - "The mode is decided from the flag and the diagnostics body's Deployment only (UpstreamRead.Granted.deployment): without the flag the upstream is not asked at startup, so lazy start and every existing request-count test are unchanged; with it, a server that is not Development ends the command with DevWritesRefused, exit 2"
  - "Draft precedence: a draft shadows a same-named catalogue policy or name#hash ref for the call that names it, and the answer always says measured.draft; who_can and every unnamed call never read the overlay"
  - "draft_fixtures rows are read by simulate only when its policy resolved to a draft, filling the kinds of rows the call's own fixtures leave out ({...held, ...fixtures}); the spec text did not say, so this is the narrowest reading"
  - "diff_policy naming a draft with no `to` compares the draft (newer) with the loaded policy of that name (the newest of the chain); NoEarlierRevision still names the draft"
  - "The draft bounds (16 drafts, 100,000 characters) are constants in Bounds.ts, not ModelBounds rows, because ModelBounds is @qadi/devtools' published model and the overlay is the CLI's alone"

metrics:
  duration: "about 2 hours"
  completed: 2026-12-13
---

# Phase 127 Plan 27: the MCP `--dev-writes` mode Summary

`qadi mcp --dev-writes` registers three draft tools over an in-memory overlay only against a server whose diagnostics declare a development deployment, and exits 2 against anything else; `check`, `simulate` and `diff_policy` read a draft only when the call names it and say so in `measured.draft`.

## What was built

- **Task 1 (tracer), `ef6a27d9f`.** `mcp/Mode.ts` (`McpMode`, `devWritesFlag`, `DevWritesRefused`, `decideMode`), `mcp/Drafts.ts` (the overlay service and its live layer, the three tools, `DraftToolkit`, `draftHandlers`), `Server.ts` (`modeOf`, `registrationsOf`, the dev-writes instructions, the stderr mode line), `Toolkits.ts` (`DevWritesToolkit`, `devWritesToolkitLayer`), `ToolGrant.ts` widened to ten tools, `ExitCode.ts` and `Bounds.ts`, plus `cliText.startup.devWritesRefused` and `cliText.startup.mcpMode` in `@qadi/devtools`. `Mode.test.ts` pins the decision table, the 7 vs 10 tool lists with the draft annotations (not read-only, not destructive, idempotent), and the real command line: development lists ten tools, production and undeclared exit 2 with no stdout message, a production server reached at a loopback address is still refused.
- **Task 2 (tdd), `6c0594adf` red then `990cd47f5` green.** `Drafts.test.ts` was committed failing (six failures), then the readers were added: `draftedPolicyOf` in `CheckTools.ts`, `draftOf` in `PolicyRef.ts`, the draft branch in `DiffTool.ts`, `measured` on the answers, `MeasuredUnder.draft`. The zero-write recorder asserts a whole session records no write and that the upstream sees only `GET /__diagnostics` and `/__decisions`.
- **Task 3, `888e9555e`.** Gate 13 `[tools]` (`node scripts/check-api-surface.mjs`) now reads `ReadToolkit` against the `read-only` rows and `DraftToolkit` against the `dev-writes` rows, both directions, with planted self-check cases for each mode. Three `dev-writes` rows in `spec/overview.md` (revision 1.290), a `qadi mcp` section in `packages/cli/README.md`, and `mcp/Mode.ts` and `mcp/Drafts.ts` in `stryker.cli.mjs` (`mutate` and `perFileFloor`) and `EXPECTED_FLOOR`.

## Verification

- `pnpm exec vitest run --project cli`: 38 files, 736 tests pass. `--project devtools` model tests: 171 files, 3309 pass.
- `pnpm typecheck` exit 0, `pnpm test:tstyche` (both passes) exit 0, `node scripts/check-house-style.mjs` clean, `pnpm circular` clean, `node scripts/check-api-surface.mjs` and `node scripts/check-dod-table.mjs` pass, `node scripts/spec-revise.mjs --check` passes, `bash spec/scripts/verify-traceability.sh --strict` 21 pass, 0 fail. `pnpm build` ran (it includes the island build and its bundle sentinel).
- Stryker over `Mode.ts`, `Drafts.ts` and `ToolGrant.ts` only: `Mode.ts` 100, `ToolGrant.ts` 100, `Drafts.ts` 96.36 (two survivors on a join separator, since killed by a `measuredOf` unit test, and on the `"id"` field label of `untrusted`, equivalent under the name bound). Gate 13 was also seen to fail on a planted description change.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `Flag.Boolean("dev-writes")` had no default.** `mcp` without the flag exited 2 with `MissingOption`. Added `Flag.withDefault(false)`. Fixed before the Task 1 commit.

**2. [Rule 3 - Blocking] `draft_clear`'s parameters.** `Schema.Struct({})` does not encode to an object-rooted JSON Schema, so the server refused to register the tool; used `Tool.EmptyParams`. Fixed before the Task 1 commit.

**3. [Rule 1 - Bug] `McpSession` stopped waiting at the last id.** The server runs calls concurrently, so the session ended before slower calls answered. It now waits for every id; the zero-write test asserts the id set, not an order. A plan-directed update of a test-support file written in this phase (created by `ef6a27d9f`) and of `Drafts.test.ts` (created by `6c0594adf`); the commit message of `990cd47f5` names the wrong creating commits, which cannot be amended.

**4. [Rule 3 - Blocking] `toolArguments` typed over `ToolName`.** The three new names made it a compile error, and `McpRedaction.test.ts` pins its keys equal to `ReadToolkit`'s. Typed it over the read tools (`Exclude<ToolName, DraftToolName>`), so the existing key pin stands unchanged; the draft tools take no record and answer a count. `showsPolicyText` gained three `false` rows as the carry-notes said.

### Plan assumptions and additions

- **Draft bounds are constants in `Bounds.ts`** (`DRAFT_COUNT_BOUND = 16`, `DRAFT_TEXT_BOUND = 100_000`), not `ModelBounds` rows: the plan flagged this assumption.
- **Files beyond the plan's list:** `cliText.startup.devWritesRefused` and `.mcpMode` in `packages/devtools/src/model/CliText.ts` (with tests in `CliText.test.ts` and type pins in `surface.tst.ts`), `mcp/Inputs.ts` (`FixturesText` moved there from `CheckTools.ts` so `Drafts.ts` does not import `CheckTools.ts`, which imports it), `mcp/PolicyRef.ts`, `mcp/DiffTool.ts`, `mcp/CheckTools.ts`, `mcp/Answers.ts` (`DraftsFull`, `DraftsHeld`, `MeasuredAnswer`), and the new `test/support/McpSession.ts`.
- **Owner-approved expectation change, standing item (8):** additive new-member pins only. `toolGrant` and `toolSections` in `ToolGrant.test.ts` gained the three draft rows, and `ExitCode.test.ts` gained two `DevWritesRefused → Usage` rows. No existing expectation was altered otherwise.
- The `qadi mcp` command description still says "read-only", unchanged; the flag's own description states the draft tools. The help sentence is worth revisiting when plan 35 or 36 documents the command.
- `CheckAnswer`, `SimulateAnswer` and `DiffAnswer` gained an `optionalKey` `measured`, omitted when no draft is named, so every existing `toEqual` on an answer is untouched.

## Carry-notes handled

- Line 2: `modeOf` reads `UpstreamRead.Granted.deployment`. Line 14: `DevWritesRefused` joined `CliRefusal`, `exitCodeOf`, `REFUSAL_TAGS`, has a `[CliError.userMessage]` getter and a row in `ExitCode.test.ts`. Line 15: Mode and Drafts went into `stryker.cli.mjs` mutate, `perFileFloor` and `EXPECTED_FLOOR` together. Line 19: `pnpm test:tstyche` run on the final tree. Line 31: `ToolName`/`toolGrant` widened, Tools-table rows added. Lines 33 and 35: `showsPolicyText` rows added; `toolArguments` deliberately left read-only (above).
- Line 32: the Stryker run over `ToolGrant.ts` shows 31 killed, 0 survived on the tree as it stands, so there is no surviving 401/403 mutant to remove; I did not change that condition.
- Line 38: `mcpCommand` is exercised by `mcpSession` with `FileSystem` provided by `CliTestServices`.
- Lines 34 and 36 (docs for plans 35 and 36): `--dev-writes`; `DevWritesRefused` (exit 2); `cliText.startup.devWritesRefused` and `cliText.startup.mcpMode`; `ToolRefusal.DraftsFull`; the `DraftsHeld` answer; the `measured.draft` field.
- Line 9: no Commands-table change; the command is already listed.

## Things later plans must know

- `mcpClient(fixture, { mode })` and `mcpSession(fixture, flags, calls, files?)` are the harnesses for the two modes; `mcpSession` sends every call at once, so a test needing order reads one call's answer per session.
- `check-mutation-files` needs a full `pnpm mutation` run to hold entries for `Mode.ts` and `Drafts.ts`; the existing report predates them, so the script reports the two files missing until the next full run. I did not run the full mutation suite.
- `.planning/config.json` was already modified before this plan and was never staged.

## Known Stubs

None.

## Threat Flags

None beyond the plan's threat model: no new endpoint, auth path or file access; the draft tools reach no upstream route and write nothing.

## Self-Check: PASSED

All created files exist (`Mode.ts`, `Drafts.ts`, `Mode.test.ts`, `Drafts.test.ts`, `McpSession.ts`) and the four task commits `ef6a27d9f`, `6c0594adf`, `990cd47f5` and `888e9555e` are ancestors of HEAD.
