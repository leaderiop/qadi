---
phase: "127"
slug: beyond-the-browser
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-13"
---

# Phase 127 — Validation Strategy

> Reconstructed from the 38 plans and summaries, `127-CONTEXT.md`, `127-UI-SPEC.md`, `127-REVIEW-FIX.md` and `127-SECURITY.md`, against
> the code as it stands after the review fixes. Every DVCLI, DVMCP and DVJOIN requirement and every ROADMAP success criterion was
> cross-referenced to the tests that pin it, and each cited file was confirmed to exist. One `<verify>` path does not resolve as written:
> plan 17's `packages/cli/test/island/IslandConfig.test.ts` became `packages/cli/test/IslandContract.test.ts` when plan 18 moved the
> contract to `src/IslandContract.ts` (plan 18 deviation 1). The joins were not deferred (`127-joins-deferred.md` is absent), so plans
> 31 to 34 are in scope.
> One gap found and filled: nothing pinned the Node floor DVCLI-04 states (gate 14 requires *a* `>=x.y.z` floor but reads no value).
> Targeted runs this audit, all green: the `cli` vitest project (43 files, 839 tests, the 838 recorded plus the new one); the joins files
> of `devtools-ui` (4 files, 17 tests) and `devtools`' `CommandIndex.test.ts` (14 tests).
> Not re-run here (no servers, shared ports): Playwright, gate 14 (`pnpm spec:package`), Stryker, `pnpm check`. They rest on plan 38's
> final gate and the review fixers' runs: cli 838, devtools 3,496, devtools-ui 2,277, http 428, newsroom 98 vitest + 71 e2e, plain page
> production 15.

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (`@effect/vitest`, fast-check, happy-dom), spawned-bin tests (`packages/cli/test/spawned`, skipped below the Node floor), tstyche, Playwright (effect-ui newsroom, plain page), Stryker (`stryker.cli.mjs` and the package configs), gate 14 |
| **Config file** | `vitest.config.ts`; `tsconfig.tstyche.json`; `stryker.cli.mjs`; `examples/effect-ui-newsroom/playwright.config.ts` |
| **Quick run command** | `pnpm exec vitest run --maxWorkers=6 --project <p> <paths> < /dev/null` |
| **Full suite command** | `pnpm check:pr` (and `pnpm check` with mutation for a release) |
| **Estimated runtime** | ~60 s the cli project, ~10 min `check:pr` |

## Sampling Rate

- **After every task commit:** the quick command on the touched test files
- **After every plan wave:** the touched project(s), `node scripts/check-house-style.mjs`, `pnpm spec:gates`
- **Before verify-work:** `pnpm spec:verify:strict && pnpm check:pr` green
- **Max feedback latency:** 120 s

## Per-Task Verification Map

`vt` = `pnpm vitest run --project <p> --maxWorkers=6`; `pw` = `pnpm exec playwright test`. Paths under `packages/<p>/test/` are relative to it.

| Plan | Wave | Requirement | Test Type | Automated Command (from `<verify>`) | File Exists | Status |
|------|------|-------------|-----------|-------------------------------------|-------------|--------|
| 01 | 1 | all | doc | `spec-revise --check`, `verify-traceability --strict`, ADR greps | yes | green |
| 02 | 2 | all | doc | BEH-QD-1043..1072 greps, expected surface lists (17 / 13) | yes | green |
| 03 | 3 | DVMCP-02 | integration | `vt http WhyNotRoute.test.ts`; `vt devtools server model/Grants.test.ts` | yes | green |
| 04 | 4 | DVMCP-03 | unit | `vt devtools model/RemoteDiagnostics.test.ts model/DiagnosticsWire.test.ts` | yes | green |
| 05 | 5 | DVCLI-01, 02 | unit | `vt devtools model/LogLine.test.ts model/DockText.test.ts`; `vt devtools-ui state/LogRow.test.ts` | yes | green |
| 06 | 6 | DVCLI-01..03 | unit | `vt devtools model/CliText.test.ts surface.test.ts` | yes | green |
| 07 | 7 | DVCLI-03, DVMCP-01 | unit | `vt devtools model/CatalogueWire.test.ts model/ModelBounds.test.ts` | yes | green |
| 08 | 8 | DVCLI-04 | smoke | `pnpm build`; `node packages/cli/lib/bin/qadi.js --help`; shebang check; `vt cli` | yes | green |
| 09 | 9 | DVCLI-04 | gate | `check-house-style` with planted `node:*` in bin and src (`cli-imports`, `CLI_BIN_BUDGET`) | yes | green |
| 10 | 10 | DVCLI-04 | gate | `spec:api` (Commands table), `spec:package`, `spec:publish` | yes | green |
| 11 | 11 | DVCLI-01, 04 | unit | `vt cli Credentials.test.ts ExitCode.test.ts Flags.test.ts` | yes | green |
| 12 | 12 | DVCLI-01..03 | unit | `vt cli Upstream.test.ts ExitCode.test.ts` | yes | green |
| 13 | 13 | DVCLI-01, DVMCP-02 | unit | `vt cli Escape.test.ts mcp/Untrusted.test.ts TerminalText.test.ts` | yes | green |
| 14 | 14 | DVCLI-01 | unit | `vt cli Tail.test.ts TailLine.test.ts` | yes | green |
| 15 | 15 | DVCLI-02 | unit | `vt cli Explain.test.ts ExplainLayout.test.ts` | yes | green |
| 16 | 16 | DVCLI-03 | unit | `vt devtools-ui Mount.test.ts`; `spec:package` | yes | green |
| 17 | 17 | DVCLI-03, 04 | unit | `vt cli island` + `IslandContract.test.ts` (was `island/IslandConfig.test.ts`); `check-bundle-sentinel island-dist` | yes | green |
| 18 | 18 | DVCLI-03 | integration | `vt cli devtools/Serve.test.ts devtools/Secret.test.ts devtools/Guards.test.ts` | yes | green |
| 19 | 19 | DVCLI-03 | integration | `vt cli devtools/Proxy.test.ts` | yes | green |
| 20 | 20 | DVCLI-03 | integration | `vt cli devtools/Upstreams.test.ts ExitCode.test.ts` | yes | green |
| 21 | 21 | DVMCP-01, 02 | integration | `vt cli mcp/ListDecisions.test.ts mcp` | yes | green |
| 22 | 22 | DVMCP-02 | property | `vt cli mcp/McpRedaction.test.ts` | yes | green |
| 23 | 23 | DVMCP-01, 02 | integration | `vt cli mcp/ExplainTool.test.ts Explain.test.ts` | yes | green |
| 24 | 24 | DVMCP-01 | integration | `vt cli mcp/CheckTools.test.ts` | yes | green |
| 25 | 25 | DVMCP-01 | integration | `vt cli mcp/WhoCanTool.test.ts mcp/Assertions.test.ts` | yes | green |
| 26 | 26 | DVMCP-01, 03 | integration | `vt cli mcp/DiffTool.test.ts`; `vt devtools agreement` | yes | green |
| 27 | 27 | DVMCP-03 | integration | `vt cli mcp/Mode.test.ts mcp/Drafts.test.ts mcp/ToolList.test.ts` | yes | green |
| 28 | 28 | DVMCP-01, 02 | unit | `vt cli mcp/CallBounds.test.ts` | yes | green |
| 29 | 29 | DVCLI-01, 03, DVMCP-01, 02 | e2e (spawned) | `vt cli spawned` (`McpStdio`, `TailSignal`, `DevtoolsSocket`) | yes | green |
| 30 | 30 | DVCLI-02, 03 | e2e | `pw --project chromium e2e/cli-devtools.spec.ts` (effect-ui newsroom) | yes | green (recorded) |
| 31 | 31 | DVJOIN-02 | unit | `vt devtools model/CommandIndex.test.ts model/DockText.test.ts` | yes | green |
| 32 | 32 | DVJOIN-02 | unit | `vt devtools-ui effect-ui/CommandJoin.test.ts joins` | yes | green |
| 33 | 33 | DVJOIN-01 | integration | newsroom `test/EffectDevtoolsTrace.test.ts`; `vt devtools-ui dock/TraceChip.test.tsx` | yes | green |
| 34 | 34 | DVJOIN-01, 02 | e2e | `pw --project development e2e/dev/joins.spec.ts`; `e2e/devtools.spec.ts` | yes | green (recorded) |
| 35 | 35 | all | doc | `verify-traceability --strict`, `spec:examples`, `spec:claims`, `spec:api` | yes | green |
| 36 | 36 | all | doc | changesets, `spec:website-examples`, full vitest | yes | green |
| 37 | 37 | DVCLI-01, 03, 04, DVMCP-02, 03 | mutation | `stryker.cli.mjs`, `stryker.http.mjs`, `stryker.react.mjs`, `stryker.effect-ui.mjs` | yes | green (recorded) |
| 38 | 38 | all | gate | surface diff vs `127-surface-expected.txt`, `pnpm check` stepwise | yes | green (recorded) |
| audit | — | DVCLI-04 | unit | `vt cli Engines.test.ts` (added this audit) | yes | green |

## Per-Requirement Coverage

| Requirement | Status | Tests |
|-------------|--------|-------|
| DVCLI-01 | COVERED | `Credentials.test.ts` (`QADI_TOKEN` as `Redacted`, no secret byte rendered), `Flags.test.ts` (credential on argv refused exit 2, no `--token`), `Tail.test.ts`, `TailLine.test.ts`, `spawned/TailSignal.test.ts` |
| DVCLI-02 | COVERED | `Explain.test.ts`, `ExplainLayout.test.ts` (explanation and why-not), `http/test/WhyNotRoute.test.ts`, `devtools/test/model/CliText.test.ts` |
| DVCLI-03 | COVERED | `devtools/Serve.test.ts`, `devtools/Secret.test.ts` (per-run secret), `devtools/Guards.test.ts` (Host 421, Origin 403, method 405), `devtools/Proxy.test.ts` (closed route table, forwarded headers), `devtools/Upstreams.test.ts` (several streams, `MAX_UPSTREAMS`), `island/Session.test.ts`, `IslandContract.test.ts`, `spawned/DevtoolsSocket.test.ts` (loopback), e2e `cli-devtools.spec.ts` |
| DVCLI-04 | COVERED | `cli-imports` and `CLI_BIN_BUDGET` with plants (`check-house-style.mjs`), gate 14 check 3l (shebang, mode 755, `--help` offline, island asset), `Bounds.test.ts`, **`Engines.test.ts` (added)**; ADR-QD-049 rev and gate 12 claims via plans 01 and 35 |
| DVMCP-01 | COVERED | `mcp/ToolList.test.ts` (exactly the seven), each tool's test decodes `structuredContent` against its `Schema` (`ListDecisions`, `ExplainTool`, `CheckTools`, `WhoCanTool`, `Assertions`, `DiffTool`), `mcp/Stdout.test.ts` and `spawned/McpStdio.test.ts` (stdout only JSON-RPC) |
| DVMCP-02 | COVERED | `mcp/McpRedaction.test.ts` (sentinels under every `--redact` form), `mcp/Untrusted.test.ts` (fence, control-strip, caps, hostile corpus), `mcp/ToolGrant.test.ts` (server-side grants, `who_can` and why-not behind their own), `mcp/Inputs.test.ts`, `mcp/CallBounds.test.ts` |
| DVMCP-03 | COVERED | `mcp/Mode.test.ts` (`--dev-writes` only against a declared development server, refused on production/undeclared/tunnel), `mcp/Drafts.test.ts`, `mcp/ToolList.test.ts` (no `list_changed`), `devtools/test/model/RemoteDiagnostics.test.ts` |
| DVJOIN-01 | COVERED | newsroom `test/EffectDevtoolsTrace.test.ts` (record traceId equals the received `qadi.evaluate` span's; production, no `NODE_ENV` and `test` send nothing), `devtools-ui/test/dock/TraceChip.test.tsx`, `joins/JoinsOff.test.ts`, e2e `dev/joins.spec.ts` |
| DVJOIN-02 | COVERED | `devtools/test/model/CommandIndex.test.ts`, `devtools-ui/test/effect-ui/CommandJoin.test.ts`, `joins/Joins.test.ts`, newsroom `test/CommandTrace.test.ts`, e2e `dev/joins.spec.ts` |
| SC-1 (tail, explain) | COVERED | DVCLI-01, DVCLI-02 rows |
| SC-2 (devtools proxy) | COVERED | DVCLI-03 row |
| SC-3 (mcp) | COVERED | DVMCP-01..03 rows |
| SC-4 (package) | COVERED | DVCLI-04 row |
| SC-5 (joins) | COVERED | DVJOIN-01, DVJOIN-02 rows |

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Opening the copied trace id in Effect DevTools' own VS Code panel | DVJOIN-01 | The panel is an editor extension; the automated test proves the same trace id reaches a DevTools server, not the extension's UI | Run the newsroom under `development` with the DevTools extension open, copy a decision's trace chip, find that trace in the panel |

## Gaps

| Gap | Requirement | Resolution |
|-----|-------------|------------|
| The declared Node floor `>=22.19.0` had no pin: gate 14 check 3l only requires some `>=major.minor.patch` floor, and `NodeFloor.ts` is a test helper with its own constant, so lowering `engines.node` passed every check | DVCLI-04 | Added `packages/cli/test/Engines.test.ts`: `engines.node` is `>=22.19.0` and equals `@effect/platform-node`'s own. Proved by a temporary edit of `packages/cli/package.json` to `>=22.12.0` (test failed: expected `>=22.19.0`, received `>=22.12.0`), reverted |

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 120 s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-12-13

## Validation Audit 2026-12-13

| Metric | Count |
|--------|-------|
| Gaps found | 1 |
| Resolved | 1 |
| Escalated | 0 |
| Requirements COVERED | 9/9 |
| Success criteria COVERED | 5/5 |
