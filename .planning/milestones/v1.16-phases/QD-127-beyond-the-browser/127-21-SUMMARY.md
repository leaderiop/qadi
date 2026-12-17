---
phase: QD-127-beyond-the-browser
plan: 21
subsystem: cli
tags: [qadi-mcp, mcp-server, effect-ai, redaction, tool-grants, stdout-json-rpc]
status: complete

requires:
  - phase: QD-127-beyond-the-browser
    provides: "plans 11-20: Upstream/probeRead/grantOf/refusalOf, the Untrusted fence and Answers schemas, the Output stderr writer, the fixture upstream and the stdio capture"
provides:
  - "qadi mcp <url>: an MCP server over standard input and output (McpServer.layerStdio) reading one upstream, read-only"
  - "list_decisions: the newest limit (default 50, 1 to 200) matching rows of the server's log, each projected by redactRecord(mcpRedaction, record) and every record string fenced, with held, shown and dropped"
  - "toolGrant / requireGrants: a closed per-tool capability table asked of the upstream on every call, answering NotGranted and never an empty list"
  - "mcpStderr: a stderr Console, one stderr logger and a Warn minimum level, so stdout carries only JSON-RPC"
  - "the Tools table in spec/overview.md and gate 13's [tools] reading against the built ReadToolkit"
affects: [127-22 and the later MCP tool plans (each adds a ToolName, a toolGrant row, a Tools row and its mutation floor entries), 127-29 spawned stdio corpus]

actuals:
  tokens: 51600
  tasks: 3
  commits: 4

plan_head_before: f894a0a6cf7cf016bf56625be68354ae9248bc1f
plan_head_after: 1773634d0288134e86b0e130e43bbaacecf61eb2

tech-stack:
  added: []
  patterns:
    - "redact then filter: every backlog record is projected before the dock's applyFilters runs, so a filter cannot probe text the projection took out"
    - "a tool's refusal is its declared failure (ToolRefusal), so the success schema stays an object and an agent reads one tagged answer"
    - "the stderr guard is a Layer merged around the whole server (Layer.provideMerge), so forked server fibers inherit the Console and logger"
    - "gate 13 reads a built toolkit by name and description against a spec table, planting its own violations"

key-files:
  created:
    - packages/cli/src/Backlog.ts
    - packages/cli/src/Version.ts
    - packages/cli/src/mcp/Server.ts
    - packages/cli/src/mcp/Stdout.ts
    - packages/cli/src/mcp/ToolGrant.ts
    - packages/cli/src/mcp/McpRedaction.ts
    - packages/cli/src/mcp/ListDecisions.ts
    - packages/cli/src/mcp/Toolkits.ts
    - packages/cli/test/support/McpHarness.ts
    - packages/cli/test/mcp/ListDecisions.test.ts
    - packages/cli/test/mcp/Stdout.test.ts
    - packages/cli/test/mcp/ToolGrant.test.ts
  modified:
    - packages/cli/src/Explain.ts
    - packages/cli/src/Program.ts
    - packages/cli/src/Bounds.ts
    - packages/cli/src/mcp/Answers.ts
    - packages/cli/src/mcp/Untrusted.ts
    - packages/cli/bin/qadi.ts
    - packages/cli/test/CliTestLayer.ts
    - scripts/check-api-surface.mjs
    - scripts/lib/bin-only.mjs
    - scripts/check-mutation-files.mjs
    - stryker.cli.mjs
    - spec/overview.md

key-decisions:
  - "Redact then filter: list_decisions projects every record by mcpRedaction (resource id only, no subject attributes) before ingesting it into the dock's timeline and filtering, so no filter can match text an agent may not see (T-127-87, ADR-QD-235)."
  - "A refusal travels as the tool's declared failure (NotGranted | UpstreamUnavailable), not as a member of the success union; a 401 or 403 on the diagnostics probe or the stream is NotGranted read, every other upstream refusal is UpstreamUnavailable with the CLI's own sentence and no body."
  - "The tool descriptions and the server instructions begin with MCP_PREAMBLE, defined in Untrusted.ts and re-exported from Server.ts to avoid an import cycle; clients treat tool annotations as untrusted, so the boundary is that no write tool is registered."
  - "CliVersion is a small Context.Service the bin and CliTestServices provide, because effect/cli gives a handler no access to the version it was run with."
  - "readBacklog lives in a new non-mutated Backlog.ts and is shared with explain, rather than growing Upstream.ts, which is held at the mutation floor."

requirements-completed: [DVMCP-01, DVMCP-02]

duration: ~70min
completed: 2026-12-13
---

# Phase 127 Plan 21: the MCP server core and `list_decisions` Summary

**`qadi mcp <url>` serves one read-only tool over stdio: `list_decisions` answers the newest matching rows of the upstream's log, each record projected by `redactRecord(mcpRedaction, record)` and every record string fenced as `Untrusted`, with a per-call grant probe and a stdout that carries only JSON-RPC.**

## Performance

- **Duration:** about 70 minutes
- **Tasks:** 3 of 3
- **Commits:** 4 (measured from `plan_head_before`), plus this summary's docs commit

## Accomplishments

- `mcpCommand` is registered under `qadi`; it reads credentials and argv headers, parses and admits the upstream, writes a stderr "connecting" line and launches `McpServer.layerStdio` with the read toolkit, protocols 2025-11-25 and 2025-06-18, and `onStdinEnd: "interrupt"` (the server ends, exit 0, when its client closes stdin).
- `list_decisions` takes `verdict`, `environment`, `text` (each bounded to 256 characters) and `limit` (1 to 200, default 50); the parameter schema refuses anything else before the handler runs, so the upstream is asked nothing. It answers `held` (timeline entries), `shown` (rows returned) and `dropped` (matched but cut by `limit`).
- `requireGrants` asks the upstream for each capability the tool needs on every call (`probeRead` plus `refusalOf` for `read`, `grantOf` for the rest), keeps no answer, and answers `NotGranted` with the capability when the token lacks it, before any backlog read.
- `mcpStderr` gives the server a `Console` whose every printing method writes to the `Stdio` stderr, one stderr logger and a `Warn` minimum level; the stdio test drives `qadi mcp` through `Command.runWith` over `Stdio.layerTest` and shows stdout holds JSON-RPC lines only.
- Gate 13 (`node scripts/check-api-surface.mjs`) reads the built `ReadToolkit`'s tool names and descriptions against the Tools table's read-only rows, both directions, with its own planted violations; the `@qadi/cli` Commands table lists `qadi mcp`.
- `ToolGrant.ts`, `McpRedaction.ts` and `ListDecisions.ts` are held at the per-file mutation floor (last run 96.67, 100 and 100).

## Task Commits

1. **Task 1 (tracer): `list_decisions` end to end through `McpTest`**: `359839c0e` (feat). The tracer's verify (`vitest` on `ListDecisions.test.ts` and `tsc -b packages/cli`) was re-run green before expanding, and the whole cli suite stayed green after the `readBacklog` refactor of `explain`.
2. **Task 2: stdout reserved, edges of `list_decisions`, grants per call**: `88c7710a3` (test). See Deviations: no RED was observed.
3. **Task 2 follow-up: mutation-floor pins**: `5b5540325` (test).
4. **Task 3: Tools table, gate 13's tool reading, Commands row, mutation scope**: `1773634d0` (feat).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `commandsTableOf` read every table of the section as commands**
- **Found during:** Task 3
- **Issue:** the new Tools table's rows (`list_decisions`) would have been read as commands, and gate 13's `[stale]` check read them as exports.
- **Fix:** `scripts/lib/bin-only.mjs` reads only the table headed `Command` (and a new `toolsTableOf` the one headed `Tool`); `[stale]` skips a table headed `Tool` as it skips `Command`.
- **Files modified:** `scripts/lib/bin-only.mjs`, `scripts/check-api-surface.mjs`
- **Commit:** `1773634d0`

**2. [Rule 3 - Blocking] A shared backlog read and a version service the plan did not name**
- **Found during:** Task 1
- **Issue:** `explain` held an inline `sourceFromStream` / refused / no-backlog block the MCP tools need too, and effect/cli hands a handler no version for the MCP handshake. `Upstream.ts` is held at the mutation floor, so the shared read could not grow there without new mutants.
- **Fix:** `Backlog.ts` (`readBacklog`) is shared by `Explain.ts` and the tools; `Version.ts` adds `CliVersion`, provided by the bin and by `CliTestServices`.
- **Files modified:** `packages/cli/src/Backlog.ts`, `Version.ts`, `Explain.ts`, `bin/qadi.ts`, `test/CliTestLayer.ts`
- **Commit:** `359839c0e`

**3. [Rule 1 - Process] Task 2's tests passed on first run, so no RED was observed**
- The tracer carried the whole implementation (grants, bounds, filters and the stderr guard), so the Task 2 tests were written against code that already satisfied them. They were not proven to fail first; the mutation run (ToolGrant 76.67 on the first run, then 96.67 after `5b5540325`; ListDecisions 88.10 then 100) is the evidence that they bite.

**4. [Expectation change, additive] `NotGranted.capability` gained `"read"`**
- `NotGranted`'s capability literals were widened to the full union `read | remedies | whoCan | whyNot` (the closed union, not `old | "read"`) with a doc comment. A test pins that it names every `Capability` a tool may ask. No existing test expectation changed.

## Authentication Gates

None.

## Verification run

- `pnpm exec vitest run --project cli --maxWorkers=6`: 25 files, 560 tests green before the last test-only edits; `packages/cli/test/mcp` 96 tests green after.
- `pnpm typecheck` exit 0 and `pnpm test:tstyche` exit 0 (113 files, 643 passed, 2 skipped) after the last source change.
- `node scripts/check-house-style.mjs` clean, `pnpm circular` clean, `pnpm lint` shows only warnings in untracked `.codex`/`.agents` files and one existing `Explain.test.ts` warning.
- `pnpm build`, `pnpm spec:api` (with a planted `planted_tool` row refused as `[tools]`, then restored), `pnpm spec:gates` (`node scripts/check-dod-table.mjs`), `node scripts/spec-revise.mjs --check` and `pnpm spec:package` (gate 14, `node scripts/check-package-install.mjs`: five commands answer `--help` offline from the packed tarball) all pass.
- `stryker run stryker.cli.mjs` then `node scripts/check-mutation-files.mjs`: 52 files in 5 suites at 80 or more.
- No dependency added: `effect/ai/*` ships inside `effect@4.2.0`. **No lockfile change.**

## Known Stubs

None.

## Threat Flags

None beyond the plan's threat model: the new surface is the stdio transport, which carries only JSON-RPC (INV-QD-511), and a read of the upstream that sends the configured credential only to the admitted origin as every other command does.

## Carry notes for later plans

- `ToolName` is a closed union. Each tool plan widens it together with `toolGrant` (`ToolGrant.ts`), adds its tool to `ReadToolkit` or its own toolkit in `Toolkits.ts`, a row to the Tools table (gate 13 reads only the `read-only` rows against `ReadToolkit`), and its pure module to `stryker.cli.mjs` `mutate`, `perFileFloor` and `EXPECTED_FLOOR`.
- A tool's refusal is `ToolRefusal = NotGranted | UpstreamUnavailable` (declared as the tool's `failure`); `toolRefusal` maps any `UpstreamRefusal`, `probeCapability` is exported for a capability other than `read`.
- `readBacklog` is shared with `explain`; `CliVersion` is a new service the bin and `CliTestServices` provide; `mcpStderr` must wrap the whole run (`Layer.provideMerge`).
- `MCP_PREAMBLE` is defined in `Untrusted.ts` and re-exported by `Server.ts`; every tool description and the server instructions begin with it.
- Test harness: `test/support/McpHarness.ts` (`mcpClient(fixture, { token? })`, `fixtureBearer`) runs the read toolkit through `McpTest.makeClient` with the fixture's `fetch`; the stdio test in `Stdout.test.ts` runs the whole command over `Stdio.layerTest`. Plan 29's spawned corpus is the out-of-process check.
- A parameter-schema refusal comes back as an `isError` result with `_meta["website.effect/toolError"].kind === "invalidInput"`, not as a thrown protocol error.

## Self-Check: PASSED

Files created (Backlog, Version, Server, Stdout, ToolGrant, McpRedaction, ListDecisions, Toolkits, McpHarness, the three test files) exist; commits `359839c0e`, `88c7710a3`, `5b5540325` and `1773634d0` are ancestors of HEAD; `grep -n "^| \`list_decisions\`" spec/overview.md` prints one row; `git grep -n "console\." -- packages/cli/src` prints nothing; no commit deleted a file.
