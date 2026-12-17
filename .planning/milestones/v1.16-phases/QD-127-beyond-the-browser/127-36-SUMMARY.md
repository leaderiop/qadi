---
phase: QD-127-beyond-the-browser
plan: 36
subsystem: docs
tags: [docs, readme, website, changesets, upgrade-guide, cli, mcp, joins, traceability, re-verify]
status: complete

requires:
  - phase: QD-127-beyond-the-browser
    provides: "plans 02 to 35: the CLI, the served dock, the MCP server, the joins and the records as built"
provides:
  - "packages/cli/README.md as built: the credentials rule and its refusals, tail, explain, devtools (the served page and the proxy), mcp (the client configuration, read-only by default, the token recommendation, --redact, the refusals, the call bounds, --pins, --dev-writes), each with its exit codes"
  - "qadi mcp's description true in both modes (Server.ts, the overview's Commands row, BEH-QD-1043)"
  - "@qadi/http, @qadi/devtools and @qadi/devtools-ui READMEs and website pages describe the phase, every typescript fence compiled"
  - "four minor changesets (cli-initial, http-why-not-route, devtools-beyond-the-browser, devtools-ui-beyond-the-browser) and nine 0.13 guide sections"
  - "traceability §4 names the phase's fifteen test-support files; phases 120 to 126 re-verified for all 116 intersected files"
affects: [127-37, 127-38]

actuals:
  tokens: 56000
  tasks: 3
  commits: 3

plan_head_before: ea20bff5ada5ff027e6c886f24497c40ec83ee67
plan_head_after: 25dbf814631e4bdf581b05dcd67cb844920e31bd

tech-stack:
  added: []
  patterns:
    - "each **Breaking.** paragraph of a changeset has its own `## 0.13:` guide section with a compiled example"

key-files:
  created:
    - .changeset/cli-initial.md
    - .changeset/http-why-not-route.md
    - .changeset/devtools-beyond-the-browser.md
    - .changeset/devtools-ui-beyond-the-browser.md
    - .planning/phases/QD-127-beyond-the-browser/127-36-SUMMARY.md
  modified:
    - packages/cli/README.md
    - packages/cli/src/mcp/Server.ts
    - packages/devtools/README.md
    - packages/devtools-ui/README.md
    - packages/http/README.md
    - apps/website/src/content/docs/docs/packages/devtools.md
    - apps/website/src/content/docs/docs/packages/devtools-ui.md
    - apps/website/src/content/docs/docs/packages/http.md
    - apps/website/src/content/docs/docs/reference/upgrading.md
    - spec/behaviors/41-devtools-beyond-the-browser.md
    - spec/overview.md
    - spec/traceability.md

key-decisions:
  - "qadi mcp's description now reads 'Serve a Qadi server's decisions to an agent over MCP on standard input and output, read-only unless --dev-writes adds the in-memory draft tools against a development server.' (Server.ts, overview Commands row Rev 1.294, BEH-QD-1043 Rev 1.8); no test pinned the old sentence"
  - "The joins ran (no 127-joins-deferred.md), so the READMEs, pages, changesets and guide name CommandIndex, causedBy, DockModelInputs.commands, the commands bounds row, the cause column and the trace chip"
  - "Eight **Breaking.** paragraphs, each with its own guide section: http why-not route; devtools whyNot capability, declared deployment, MeasuredUnder.draft, command index, shared *Text words; devtools-ui upstreams option, joins with DevtoolsTimeTravel.commands. The upstreams option and the *Text members are marked breaking following the earlier subjects-option precedent (structural copies and hand-built texts break)"
  - "RemoteDiagnostics is a type-only export, so the docs describe its Read answer carrying deployment rather than calling a constructor a host cannot reach"
  - "Support files (fixtures, harnesses, corpora) get §4 rows like agreement/runners.ts already had, since the plan asks for every test path a phase-127 plan created"

requirements-completed: [DVCLI-01, DVCLI-02, DVCLI-03, DVCLI-04, DVMCP-01, DVMCP-02, DVMCP-03, DVJOIN-01, DVJOIN-02]

coverage:
  - id: D1
    description: "The CLI README and the six package pages describe the phase as built, every fence compiled"
    verification:
      - kind: other
        ref: "pnpm spec:examples (182 blocks compile); pnpm spec:website-examples (165 blocks compile); grep -e --token packages/cli/README.md prints nothing"
        status: pass
    human_judgment: true
    rationale: "Whether each prose sentence matches the built behaviour is a reading; the gates prove only that the examples compile"
  - id: D2
    description: "Four minor changesets, one guide section per breaking paragraph, nothing released"
    verification:
      - kind: other
        ref: "pnpm exec changeset status; the four files minor; pnpm website (47 pages); no package.json version above 0.12"
        status: pass
    human_judgment: true
    rationale: "Pairing of breaking paragraphs to guide sections was checked by reading both"
  - id: D3
    description: "Phases 120 to 126 re-verified for every intersected file"
    verification:
      - kind: unit
        ref: "pnpm vitest run --maxWorkers=6 (688 files, 13858 tests passed, 3 skipped)"
        status: pass
      - kind: e2e
        ref: "examples/plain-page playwright (46 passed); examples/effect-ui-newsroom playwright (71 passed)"
        status: pass
      - kind: other
        ref: "bash spec/scripts/verify-traceability.sh --strict (PASS 21, FAIL 0)"
        status: pass
    human_judgment: false

duration: 16min
completed: 2026-12-13
---

# Phase 127 Plan 36: Documentation, changesets and re-verify Summary

**The CLI's README as built, the three package READMEs and their website pages with compiled `whyNotRoute`, `decodeCatalogue`, `logLine` and `causedBy` examples, four minor changesets whose eight breaking paragraphs each have a 0.13 guide section, `qadi mcp`'s description made true in both modes, and a green re-verify of all 116 files phases 120 to 126 named.**

## Performance

- **Duration:** 16 min
- **Started:** 2026-12-13T12:01:22Z
- **Completed:** 2026-12-13T12:17:00Z
- **Tasks:** 3
- **Files modified:** 16

## Accomplishments

- `packages/cli/README.md`: credentials only through `QADI_TOKEN`/`QADI_HEADERS` (no `--token` anywhere), every startup refusal, each command's output and exit codes (a 5xx exits 3, refusal sentences described as plain, not coloured), the served page (opens the dock with no chord, production build: no sandbox, faults, pause or joins) and the proxy, the MCP section with a `json` client configuration, read-only by default, the `devtools:read`-only token recommendation, the preamble and instructions, `--redact` (32 paths of 128 characters), every `ToolRefusal` (`NotRetained { held }`, `TimedOut { afterMillis }`, `RateLimited { perMinute }`, `DraftsFull`), the three call bounds and the stderr call line, `--pins` and `PinsRefused`, `--dev-writes`, `DraftsHeld` and `measured.draft`.
- `qadi mcp`'s description is true in both modes: `packages/cli/src/mcp/Server.ts`, `spec/overview.md`'s Commands row (Rev 1.294) and BEH-QD-1043 (Rev 1.8), compared by gate 13 (`node scripts/check-api-surface.mjs`) and gate 14 (`node scripts/check-package-install.mjs`, check 3l), both green after a rebuild.
- `@qadi/http`: the why-not route with a compiled example (devtoolsRoutes option and `whyNotRoute` merged into a router), `DevtoolsRoute`'s seven members. `@qadi/devtools`: the why-not grant, the declared deployment, `logLine`, `CatalogueWire`/`decodeCatalogue`, `cliText`, `simulate`, `runPins`, `remedyRunOf`, `MeasuredUnder.draft`, and the caused-by join with `CommandIndex`/`causedBy`/`DockModelInputs.commands`. `@qadi/devtools-ui`: the trace chip and the cause column, development only through `#joins`; the website page gains the `upstreams` row it lacked and says eighteen options.
- Four changesets, minor each, and nine `## 0.13:` guide sections (the new package plus one per breaking paragraph), every example compiled.
- Traceability §4 gains the fifteen support files the phase's tests run through (Rev 1.517); `verify-traceability --strict` passes.

## Breaking paragraph to guide section pairs

| Changeset | Breaking paragraph | Guide section |
| --- | --- | --- |
| http-why-not-route | `whyNotRoute`, `DevtoolsRoute` and `DevtoolsPermissionShared` gain `whyNot` | `## 0.13: why-not has its own grant route` |
| devtools-beyond-the-browser | `DevtoolsCapability`/`Grants` gain `whyNot`, `devtoolsServer` takes `whyNot` | `## 0.13: a third grant, why-not` |
| devtools-beyond-the-browser | the diagnostics answer's `deployment` (server and clients upgrade together) | `## 0.13: the diagnostics answer declares its deployment` |
| devtools-beyond-the-browser | `MeasuredUnder` gains `draft` | `## 0.13: MeasuredUnder names the draft it measured` |
| devtools-beyond-the-browser | `DockModelInputs.commands`, `DockModel.commands`, the `commands` bounds row, `dockText.joins` | `## 0.13: the dock model gains the command index` |
| devtools-beyond-the-browser | `DockText`, `WhyNotText`, `PolicyDiffText` gain members | `## 0.13: the words a dock and a terminal share` |
| devtools-ui-beyond-the-browser | `MountDevtoolsOptions.upstreams` | `## 0.13: the mount's upstreams option` |
| devtools-ui-beyond-the-browser | the joins, `DevtoolsTimeTravel` gains `commands` | `## 0.13: the joins, and DevtoolsTimeTravel gains commands` |
| cli-initial | (no breaking paragraph: a new package) | `## 0.13: a new package, @qadi/cli` |

## Re-verify of phases 120 to 126

Every file changed since `127-01-base.sha` that a phase 120 to 126 SUMMARY names as a key file, with the tests re-run for it, their exit, and the phase-127 plan whose truth covers the change ("item 8" marks a plan that recorded an owner-approved expectation change, standing item (8)). The suites: `pnpm vitest run --maxWorkers=6` (688 files, 13858 passed, 3 skipped, exit 0), `pnpm test:tstyche` (both passes, exit 0), `pnpm spec:examples` and `pnpm spec:website-examples` (exit 0), `pnpm website` (exit 0), plain-page playwright (46 passed, exit 0), newsroom playwright on 3221/3222 (71 passed, exit 0), `bash spec/scripts/verify-traceability.sh --strict` (exit 0), `node scripts/check-house-style.mjs`, `node scripts/check-dod-table.mjs`, `node scripts/spec-revise.mjs --check`, `node scripts/check-api-surface.mjs` and `node scripts/check-package-install.mjs` (each exit 0).

| File | Earlier phase key file of | Tests re-run | Exit | Covering phase-127 plan |
| --- | --- | --- | --- | --- |
| `.changeset/config.json` | 122-31 | full vitest; check-dod-table; check-house-style; gate 14 | 0 | 127-10 |
| `.github/workflows/check.yml` | 122-08, 122-30 | full vitest; check-dod-table; check-house-style; gate 14 | 0 | 127-11 |
| `AGENTS.md` | 120-02, 120-13, 120-17, 121-03, 121-08, 121-20, 122-34, 122-35, 123-06, 123-19, 124-04, 124-09, 124-11, 124-21, 124-25, 125-11, 125-32, 126-13, 126-24, 126-34, 126-38 | full vitest; check-dod-table; check-house-style; gate 14 | 0 | 127-09, 127-12, 127-17, 127-18 (item 8), 127-19 (item 8), 127-22, 127-24 (item 8), 127-33, 127-35 |
| `CONTRIBUTING.md` | 120-01, 122-08 | full vitest; check-dod-table; check-house-style; gate 14 | 0 | 127-11 |
| `README.md` | 121-02, 122-08, 122-30 | full vitest; check-dod-table; check-house-style; gate 14 | 0 | 127-11 |
| `apps/website/src/content/docs/docs/packages/devtools-ui.md` | 122-31, 123-20, 124-26, 124-28, 126-35, 126-36 | pnpm spec:website-examples; pnpm website | 0 | 127-36 |
| `apps/website/src/content/docs/docs/packages/devtools.md` | 120-14, 122-29, 122-31, 123-20, 124-26, 126-07, 126-35 | pnpm spec:website-examples; pnpm website | 0 | 127-36 |
| `apps/website/src/content/docs/docs/packages/http.md` | 124-26, 126-35 | pnpm spec:website-examples; pnpm website | 0 | 127-36 |
| `apps/website/src/content/docs/docs/reference/upgrading.md` | 120-14, 120-17, 121-05, 121-20, 122-29, 123-20, 124-26, 124-28, 125-34, 126-03, 126-07, 126-10, 126-12, 126-13, 126-20, 126-35 | pnpm spec:website-examples; pnpm website | 0 | 127-36 |
| `examples/effect-ui-newsroom/README.md` | 122-27, 123-18, 124-23, 124-28, 125-31, 126-32 | newsroom vitest (full run); newsroom playwright (71 passed) | 0 | 127-30, 127-33, 127-34 |
| `examples/effect-ui-newsroom/e2e/devtools.spec.ts` | 122-27, 123-18, 124-23, 124-28, 126-32, 126-38 | newsroom vitest (full run); newsroom playwright (71 passed) | 0 | 127-34 |
| `examples/effect-ui-newsroom/package.json` | 122-27, 123-18 | newsroom vitest (full run); newsroom playwright (71 passed) | 0 | 127-30 |
| `examples/effect-ui-newsroom/src/server/app.ts` | 122-27, 123-18, 124-23, 126-32 | newsroom vitest (full run); newsroom playwright (71 passed) | 0 | 127-33 |
| `examples/plain-page/e2e/production.spec.ts` | 123-15, 126-31, 126-38 | plain-page playwright (46 passed) | 0 | 127-34 |
| `package.json` | 121-02, 122-08, 122-28, 126-30 | full vitest; check-dod-table; check-house-style; gate 14 | 0 | 127-11, 127-17 |
| `packages/devtools-ui/README.md` | 122-08, 122-31, 123-19, 123-20, 124-26, 124-28, 125-13, 125-33, 126-35, 126-36 | pnpm spec:examples | 0 | 127-16 (item 8), 127-36 |
| `packages/devtools-ui/package.json` | 122-08, 122-12, 122-14, 122-16, 122-25, 122-31, 123-07, 123-10, 123-12, 124-21, 126-21 | vitest project devtools-ui (full run); plain-page and newsroom e2e | 0 | 127-32 |
| `packages/devtools-ui/src/IslandOptions.ts` | 124-22 | vitest project devtools-ui (full run); plain-page and newsroom e2e | 0 | 127-32 |
| `packages/devtools-ui/src/Mount.ts` | 122-08, 122-09, 122-10, 122-13, 123-07, 123-08, 123-09, 123-12, 124-13, 124-22, 125-07, 125-13, 126-07, 126-28 | vitest project devtools-ui (full run); plain-page and newsroom e2e | 0 | 127-16 (item 8), 127-32 |
| `packages/devtools-ui/src/Options.ts` | 122-08, 123-07, 123-08, 123-09, 123-12, 125-13, 126-13 | vitest project devtools-ui (full run); plain-page and newsroom e2e | 0 | 127-16 (item 8) |
| `packages/devtools-ui/src/dock/Log.tsx` | 124-19, 124-20, 126-27 | vitest project devtools-ui (full run); plain-page and newsroom e2e | 0 | 127-32 |
| `packages/devtools-ui/src/dock/Shell.tsx` | 122-28, 124-15, 124-16, 124-19, 124-20, 124-22, 125-08, 125-09, 125-13, 125-20, 125-23, 126-13, 126-14, 126-19, 126-27, 126-28, 126-37 | vitest project devtools-ui (full run); plain-page and newsroom e2e | 0 | 127-16 (item 8), 127-32 |
| `packages/devtools-ui/src/dock/panels/Inspector.tsx` | 124-15, 124-16, 124-17, 124-22, 125-09, 125-13, 126-27 | vitest project devtools-ui (full run); plain-page and newsroom e2e | 0 | 127-32, 127-33 |
| `packages/devtools-ui/src/effect-ui/DevtoolsMount.ts` | 122-25, 123-11, 123-12, 124-22, 125-13, 126-13, 126-24 | vitest project devtools-ui (full run); plain-page and newsroom e2e | 0 | 127-16 (item 8), 127-32 |
| `packages/devtools-ui/src/effect-ui/TimeTravelLive.ts` | 124-21 | vitest project devtools-ui (full run); plain-page and newsroom e2e | 0 | 127-32 |
| `packages/devtools-ui/src/effect-ui/TimeTravelService.ts` | 124-21 | vitest project devtools-ui (full run); plain-page and newsroom e2e | 0 | 127-32 |
| `packages/devtools-ui/src/state/DiffView.ts` | 125-20 | vitest project devtools-ui (full run); plain-page and newsroom e2e | 0 | 127-26 (item 8) |
| `packages/devtools-ui/src/state/InspectorView.ts` | 124-15, 124-16, 124-17, 125-13, 126-27 | vitest project devtools-ui (full run); plain-page and newsroom e2e | 0 | 127-06, 127-32, 127-33 |
| `packages/devtools-ui/src/state/LogRow.ts` | 124-19 | vitest project devtools-ui (full run); plain-page and newsroom e2e | 0 | 127-32 |
| `packages/devtools-ui/src/state/StatusStrip.ts` | 122-10, 124-22, 125-08, 126-19 | vitest project devtools-ui (full run); plain-page and newsroom e2e | 0 | 127-16 (item 8) |
| `packages/devtools-ui/src/state/WhyNotView.ts` | 124-16, 126-16 | vitest project devtools-ui (full run); plain-page and newsroom e2e | 0 | 127-06 |
| `packages/devtools-ui/src/styles/Stylesheet.ts` | 122-09, 122-13, 122-26, 122-28, 124-15, 124-16, 124-17, 124-19, 124-20, 125-08, 125-09, 125-13, 125-20, 125-23, 125-29, 126-14, 126-15, 126-16, 126-19, 126-25, 126-26, 126-27, 126-29 | vitest project devtools-ui (full run); plain-page and newsroom e2e | 0 | 127-32, 127-33 |
| `packages/devtools-ui/test/Mount.test.ts` | 122-08, 122-09, 122-10, 123-08, 125-07, 126-07 | vitest project devtools-ui (full run); plain-page and newsroom e2e | 0 | 127-03 (item 8), 127-16 (item 8) |
| `packages/devtools-ui/test/Options.test.ts` | 122-08, 123-07, 123-12, 125-13 | vitest project devtools-ui (full run); plain-page and newsroom e2e | 0 | 127-16 (item 8) |
| `packages/devtools-ui/test/Preset.test.ts` | 123-07, 126-07 | vitest project devtools-ui (full run); plain-page and newsroom e2e | 0 | 127-03 (item 8) |
| `packages/devtools-ui/test/state/StatusStrip.test.ts` | 122-10, 124-22, 126-19 | vitest project devtools-ui (full run); plain-page and newsroom e2e | 0 | 127-16 (item 8) |
| `packages/devtools-ui/test/support/records.ts` | 124-15 | vitest project devtools-ui (full run); plain-page and newsroom e2e | 0 | 127-33 |
| `packages/devtools-ui/test/surface.tst.ts` | 122-12, 122-25, 123-08, 123-09, 123-11, 123-12, 124-21, 125-13 | pnpm test:tstyche (both passes) | 0 | 127-16 (item 8) |
| `packages/devtools-ui/vitest.config.ts` | 122-08, 123-07, 123-10, 123-12, 124-21, 126-21, 126-22 | vitest project devtools-ui (full run); plain-page and newsroom e2e | 0 | 127-32 |
| `packages/devtools/README.md` | 120-14, 121-05, 122-29, 122-31, 123-20, 124-26, 125-33, 126-07, 126-35 | pnpm spec:examples | 0 | 127-36 |
| `packages/devtools/src/index.ts` | 120-11, 120-13, 120-15, 120-16, 121-05, 121-13, 121-15, 121-16, 121-17, 121-18, 122-02, 122-03, 122-04, 122-07, 123-04, 124-11, 124-13, 124-14, 125-05, 125-12, 125-19, 125-22, 125-28, 126-06, 126-10, 126-12, 126-18, 126-20, 126-22, 126-24 | vitest project devtools (full run) | 0 | 127-06, 127-07 (item 8), 127-15 (item 8), 127-24 (item 8), 127-25 (item 8), 127-31 (item 8) |
| `packages/devtools/src/model/DiagnosticsWire.ts` | 120-16, 123-02, 124-03 | vitest project devtools (full run) | 0 | 127-04 (item 8) |
| `packages/devtools/src/model/DockModel.ts` | 121-05, 121-07, 121-11, 121-13, 121-15, 121-16, 121-17, 121-18, 122-03, 122-04, 122-29, 122-31, 123-04, 124-13, 124-14, 125-06, 125-19, 125-21, 125-27, 126-06, 126-10, 126-12, 126-16, 126-18, 126-20 | vitest project devtools (full run) | 0 | 127-31 (item 8) |
| `packages/devtools/src/model/DockText.ts` | 125-05, 125-12, 125-18, 125-22, 125-27, 126-13, 126-14, 126-19, 126-26, 126-27, 126-29 | vitest project devtools (full run) | 0 | 127-06, 127-15 (item 8), 127-31 (item 8) |
| `packages/devtools/src/model/Grants.ts` | 126-06 | vitest project devtools (full run) | 0 | 127-03 (item 8) |
| `packages/devtools/src/model/MeasuredUnder.ts` | 126-08, 126-18 | vitest project devtools (full run) | 0 | 127-27 (item 8) |
| `packages/devtools/src/model/ModelBounds.ts` | 121-16, 122-03, 122-04, 124-13, 124-14, 125-06, 125-19, 125-21, 125-27, 126-06, 126-10, 126-12, 126-18, 126-20 | vitest project devtools (full run) | 0 | 127-31 (item 8) |
| `packages/devtools/src/model/PinSession.ts` | 125-04, 125-06, 125-21, 125-28 | vitest project devtools (full run) | 0 | 127-25 (item 8) |
| `packages/devtools/src/model/PolicyDiffText.ts` | 125-18, 125-20 | vitest project devtools (full run) | 0 | 127-26 (item 8) |
| `packages/devtools/src/model/RemoteDiagnostics.ts` | 123-04, 124-03, 124-13, 126-06 | vitest project devtools (full run) | 0 | 127-04 (item 8) |
| `packages/devtools/src/model/StreamSource.ts` | 120-11 | vitest project devtools (full run) | 0 | 127-14 |
| `packages/devtools/src/model/WhyNotRun.ts` | 124-09, 124-10, 124-14 | vitest project devtools (full run) | 0 | 127-15 (item 8) |
| `packages/devtools/src/model/WhyNotText.ts` | 124-05, 124-09, 124-10 | vitest project devtools (full run) | 0 | 127-06, 127-15 (item 8) |
| `packages/devtools/src/server/DevtoolsServer.ts` | 123-05, 124-12, 126-05 | vitest project devtools (full run) | 0 | 127-03 (item 8) |
| `packages/devtools/test/agreement/Agreement.test.ts` | 121-19, 124-10, 125-06, 125-12, 125-17, 125-27, 125-28, 126-09, 126-11, 126-17 | vitest project devtools (full run) | 0 | 127-26 (item 8) |
| `packages/devtools/test/agreement/AgreementFeature.ts` | 121-19, 124-10, 125-06, 125-12, 125-17, 125-27, 126-09, 126-11, 126-17 | vitest project devtools (full run) | 0 | 127-26 (item 8) |
| `packages/devtools/test/agreement/runners.ts` | 121-19, 124-10, 125-06, 125-12, 125-17, 125-27, 125-28, 126-04, 126-09, 126-11, 126-17 | vitest project devtools (full run) | 0 | 127-03 (item 8), 127-26 (item 8) |
| `packages/devtools/test/model/ConfigureInputs.tst.ts` | 121-06 | pnpm test:tstyche (both passes) | 0 | 127-31 (item 8) |
| `packages/devtools/test/model/DiagnosticsWire.test.ts` | 120-16, 123-02, 124-03 | vitest project devtools (full run) | 0 | 127-04 (item 8) |
| `packages/devtools/test/model/DockModel.remedies.test.ts` | 124-13 | vitest project devtools (full run) | 0 | 127-03 (item 8) |
| `packages/devtools/test/model/DockText.test.ts` | 125-05, 125-12, 125-18, 125-22, 125-27, 126-19, 126-26 | vitest project devtools (full run) | 0 | 127-06, 127-15 (item 8), 127-31 (item 8) |
| `packages/devtools/test/model/Grants.test.ts` | 126-06 | vitest project devtools (full run) | 0 | 127-03 (item 8) |
| `packages/devtools/test/model/Matrix.sealed.test.ts` | 126-09 | vitest project devtools (full run) | 0 | 127-03 (item 8) |
| `packages/devtools/test/model/Matrix.test.ts` | 126-09 | vitest project devtools (full run) | 0 | 127-03 (item 8) |
| `packages/devtools/test/model/MeasuredUnder.test.ts` | 126-08 | vitest project devtools (full run) | 0 | 127-27 (item 8) |
| `packages/devtools/test/model/ModelBounds.test.ts` | 121-16, 122-03, 122-04, 124-14, 125-06, 125-19, 125-21, 125-27 | vitest project devtools (full run) | 0 | 127-31 (item 8) |
| `packages/devtools/test/model/PolicyDiffText.test.ts` | 125-18, 125-20 | vitest project devtools (full run) | 0 | 127-26 (item 8) |
| `packages/devtools/test/model/PortFaults.sealed.test.ts` | 126-17 | vitest project devtools (full run) | 0 | 127-03 (item 8) |
| `packages/devtools/test/model/PortFaults.test.ts` | 126-17 | vitest project devtools (full run) | 0 | 127-03 (item 8) |
| `packages/devtools/test/model/RemoteDiagnostics.test.ts` | 123-04, 124-03 | vitest project devtools (full run) | 0 | 127-04 (item 8) |
| `packages/devtools/test/model/Source.tst.ts` | 120-13 | pnpm test:tstyche (both passes) | 0 | 127-14 |
| `packages/devtools/test/model/StreamSource.test.ts` | 120-11, 120-13 | vitest project devtools (full run) | 0 | 127-14 |
| `packages/devtools/test/model/WhoCan.sealed.test.ts` | 126-11 | vitest project devtools (full run) | 0 | 127-03 (item 8) |
| `packages/devtools/test/model/WhoCan.test.ts` | 126-11 | vitest project devtools (full run) | 0 | 127-03 (item 8) |
| `packages/devtools/test/model/WhyNotText.test.ts` | 124-05, 124-09, 124-10 | vitest project devtools (full run) | 0 | 127-06, 127-15 (item 8) |
| `packages/devtools/test/server/DevtoolsRouteList.test.ts` | 126-05, 126-28 | vitest project devtools (full run) | 0 | 127-03 (item 8) |
| `packages/devtools/test/server/DevtoolsServer.test.ts` | 123-05, 124-12 | vitest project devtools (full run) | 0 | 127-03 (item 8) |
| `packages/devtools/test/surface.test.ts` | 120-11, 120-13, 120-15, 120-16, 121-15, 121-16, 121-17, 121-18, 122-02, 122-03, 122-04, 122-07, 122-29, 123-04, 123-05, 124-11, 124-14, 125-05, 125-12, 125-19, 125-22, 125-28, 126-10, 126-12, 126-20, 126-22 | vitest project devtools (full run) | 0 | 127-06, 127-07 (item 8), 127-15 (item 8), 127-24 (item 8), 127-25 (item 8), 127-31 (item 8) |
| `packages/devtools/test/surface.tst.ts` | 120-11, 120-13, 120-15, 120-16, 121-06, 121-13, 121-15, 121-16, 121-18, 122-02, 122-03, 122-04, 122-07, 122-29, 123-04, 123-06, 124-11, 124-12, 124-14, 125-05, 125-06, 125-12, 125-19, 125-21, 125-22, 125-27, 125-28, 126-10, 126-12, 126-20 | pnpm test:tstyche (both passes) | 0 | 127-03 (item 8), 127-06, 127-07 (item 8), 127-12, 127-15 (item 8), 127-17, 127-19 (item 8), 127-24 (item 8), 127-25 (item 8), 127-27 (item 8), 127-31 (item 8) |
| `packages/devtools/vitest.config.ts` | 121-02, 123-05 | vitest project devtools (full run) | 0 | 127-26 (item 8) |
| `packages/http/README.md` | 120-14, 123-20, 124-26, 126-05, 126-35 | pnpm spec:examples | 0 | 127-36 |
| `packages/http/src/DevtoolsCors.ts` | 120-12, 124-12 | vitest project http (full run) | 0 | 127-03 (item 8) |
| `packages/http/src/DevtoolsRouteAddress.ts` | 120-10, 124-12 | vitest project http (full run) | 0 | 127-03 (item 8) |
| `packages/http/src/DevtoolsRoutes.ts` | 120-10, 120-12, 124-12 | vitest project http (full run) | 0 | 127-03 (item 8) |
| `packages/http/src/index.ts` | 120-10, 120-12, 124-12 | vitest project http (full run) | 0 | 127-03 (item 8) |
| `packages/http/test/DevtoolsCors.test.ts` | 120-12, 124-12 | vitest project http (full run) | 0 | 127-03 (item 8) |
| `packages/http/test/DevtoolsRouteAddress.test.ts` | 124-12 | vitest project http (full run) | 0 | 127-03 (item 8) |
| `packages/http/test/DevtoolsRouteAddress.tst.ts` | 120-10, 124-12 | pnpm test:tstyche (both passes) | 0 | 127-03 (item 8) |
| `packages/http/test/DevtoolsRoutes.test.ts` | 124-12 | vitest project http (full run) | 0 | 127-03 (item 8) |
| `packages/react/src/SandboxRead.ts` | 126-24 | vitest project react (full run) | 0 | none: a phase-126 review fix (0cfa4499f) landed after the base |
| `pnpm-lock.yaml` | 122-08, 122-14, 122-16, 122-26, 122-27, 122-28, 123-05, 123-07, 123-10 | full vitest; check-dod-table; check-house-style; gate 14 | 0 | 127-08, 127-17, 127-22, 127-30 |
| `scripts/check-bundle-sentinel.mjs` | 123-15, 126-21 | check-bundle-sentinel on plain-page dist and newsroom dist-e2e | 0 | 127-32 |
| `scripts/check-house-style.mjs` | 120-07, 120-08, 120-13, 121-03, 121-08, 121-09, 122-08, 122-12, 122-25, 122-29, 122-30, 122-34, 123-03, 123-05, 123-06, 123-10, 124-04, 124-09, 124-11, 124-21, 125-11, 126-13, 126-14, 126-15, 126-16, 126-19, 126-21, 126-24, 126-25, 126-26 | node scripts/check-house-style.mjs | 0 | 127-09, 127-11, 127-12, 127-17, 127-18 (item 8), 127-22, 127-24 (item 8), 127-32 |
| `scripts/check-mutation-files.mjs` | 126-30 | node scripts/check-mutation-files.mjs | 1 (stale reports; see Deferred) | 127-11, 127-12, 127-13, 127-14, 127-15 (item 8), 127-17, 127-18 (item 8), 127-19 (item 8), 127-20, 127-21, 127-22, 127-23, 127-24 (item 8), 127-25 (item 8), 127-26 (item 8), 127-27 (item 8), 127-28, 127-31 (item 8), 127-32, 127-33 |
| `scripts/check-package-install.mjs` | 120-14, 120-17, 120-18, 121-03, 121-05, 121-13, 121-15, 121-16, 121-17, 121-18, 122-02, 122-03, 122-04, 122-07, 122-12, 122-25, 122-28, 122-29, 122-32, 123-14, 124-03, 124-21, 124-24, 125-28, 125-30, 126-05, 126-07, 126-10, 126-12, 126-13, 126-18, 126-20, 126-21, 126-22, 126-23, 126-24, 126-25, 126-26, 126-37 | node scripts/check-package-install.mjs | 0 | 127-10, 127-16 (item 8), 127-17, 127-28, 127-32 |
| `spec/README.md` | 120-02, 120-03, 120-17, 120-18, 121-01, 121-02, 121-03, 121-04, 121-05, 121-08, 121-13, 121-14, 121-15, 121-16, 121-17, 121-18, 121-20, 122-01, 122-02, 122-03, 122-04, 122-07, 122-08, 122-12, 122-16, 122-30, 122-32, 123-01, 123-19, 123-20, 124-01, 124-11, 124-13, 124-14, 124-27, 125-01, 125-02, 125-32, 126-01, 126-02, 126-03, 126-04, 126-07, 126-12, 126-22, 126-23, 126-34, 126-38 | verify-traceability --strict; spec-revise --check | 0 | 127-01, 127-02, 127-03 (item 8), 127-06, 127-07 (item 8), 127-09, 127-10, 127-11, 127-25 (item 8), 127-31 (item 8), 127-35 |
| `spec/behaviors/27-devtools-timeline.md` | 120-03, 120-17, 121-20, 122-30 | verify-traceability --strict; spec-revise --check | 0 | 127-14 |
| `spec/behaviors/36-devtools-island.md` | 122-30, 123-19, 124-25, 125-32 | verify-traceability --strict; spec-revise --check | 0 | 127-35 |
| `spec/behaviors/37-devtools-presets.md` | 123-19, 124-01, 125-32 | verify-traceability --strict; spec-revise --check | 0 | 127-35 |
| `spec/behaviors/40-devtools-exploring.md` | 126-02, 126-05, 126-08, 126-09, 126-11, 126-14, 126-15, 126-16, 126-28, 126-34, 126-38 | verify-traceability --strict; spec-revise --check | 0 | 127-35 |
| `spec/behaviors/index.yaml` | 122-30, 123-19, 124-01, 125-02, 126-02 | verify-traceability --strict; spec-revise --check | 0 | 127-02 |
| `spec/decisions/059-a-gate-runs-where-its-toolchain-runs.md` | 122-08, 122-30 | verify-traceability --strict; spec-revise --check | 0 | 127-11 |
| `spec/decisions/index.yaml` | 120-02, 121-01, 121-02, 122-01, 123-01, 124-01, 125-01, 126-01, 126-05, 126-12, 126-20, 126-34 | verify-traceability --strict; spec-revise --check | 0 | 127-01 |
| `spec/devtools-spec/00-overview.md` | 122-30, 123-19 | verify-traceability --strict; spec-revise --check | 0 | 127-35 |
| `spec/devtools-spec/01-shell.md` | 122-30, 123-19, 125-32 | verify-traceability --strict; spec-revise --check | 0 | 127-35 |
| `spec/devtools-spec/README.md` | 123-19, 124-25, 125-32, 126-34 | verify-traceability --strict; spec-revise --check | 0 | 127-35 |
| `spec/invariants.md` | 120-03, 121-20, 122-30, 123-19, 124-01, 124-25, 124-28, 125-02, 125-25, 125-32, 126-02, 126-03, 126-34, 126-38 | verify-traceability --strict; spec-revise --check | 0 | 127-02, 127-35 |
| `spec/overview.md` | 120-17, 121-03, 121-04, 121-05, 121-08, 121-13, 121-15, 121-16, 121-17, 121-18, 122-02, 122-03, 122-04, 122-07, 122-08, 122-12, 122-25, 122-29, 122-32, 123-02, 123-04, 123-05, 123-08, 123-09, 123-10, 123-11, 123-12, 123-20, 124-02, 124-11, 124-12, 124-13, 124-14, 124-21, 125-05, 125-12, 125-19, 125-20, 125-22, 125-28, 125-32, 126-04, 126-07, 126-12, 126-22, 126-23, 126-34 | verify-traceability --strict; spec-revise --check | 0 | 127-03 (item 8), 127-06, 127-07 (item 8), 127-08, 127-10, 127-14, 127-15 (item 8), 127-16 (item 8), 127-18 (item 8), 127-21, 127-23, 127-24 (item 8), 127-25 (item 8), 127-26 (item 8), 127-27 (item 8), 127-31 (item 8), 127-35, 127-36 |
| `spec/process/definitions-of-done.md` | 121-02, 122-08, 122-30 | verify-traceability --strict; spec-revise --check | 0 | 127-11 |
| `spec/roadmap.md` | 121-02, 122-08, 122-30 | verify-traceability --strict; spec-revise --check | 0 | 127-11 |
| `spec/traceability.md` | 120-02, 120-03, 120-17, 121-01, 121-02, 121-20, 122-01, 122-29, 122-30, 122-31, 122-34, 123-01, 123-19, 124-01, 124-25, 124-28, 125-01, 125-02, 125-25, 125-32, 125-34, 126-01, 126-02, 126-04, 126-07, 126-08, 126-09, 126-11, 126-12, 126-14, 126-15, 126-16, 126-17, 126-19, 126-21, 126-22, 126-23, 126-25, 126-26, 126-28, 126-29, 126-34, 126-38 | verify-traceability --strict; spec-revise --check | 0 | 127-01, 127-02, 127-31 (item 8), 127-35, 127-36 |
| `stryker.devtools-ui.mjs` | 122-08, 124-21, 124-24, 125-07, 126-21, 126-24, 126-26 | full vitest; check-dod-table; check-house-style; gate 14 | 0 | 127-32, 127-33 |
| `stryker.devtools.mjs` | 125-30 | full vitest; check-dod-table; check-house-style; gate 14 | 0 | 127-31 (item 8) |
| `tsconfig.build.json` | 122-08 | full vitest; check-dod-table; check-house-style; gate 14 | 0 | 127-08 |
| `tsconfig.json` | 122-08 | full vitest; check-dod-table; check-house-style; gate 14 | 0 | 127-08, 127-17 |
| `vitest.config.ts` | 122-08, 122-25 | full vitest; check-dod-table; check-house-style; gate 14 | 0 | 127-08, 127-17 |
 |

## Task Commits

1. **Task 1: The CLI's README end to end, then every package page, compiled** - `3ed45b016` (docs)
2. **Task 2: Four changesets and the upgrade guide agree** - `dd77b579a` (docs)
3. **Task 3: Re-verify phases 120 to 126 for every file this phase touched** - `25dbf8146` (docs)

## Carry-notes lines naming plan 36 and what was done

- (127-04) older client's strict decode refuses `deployment`: said in the devtools changeset and the guide section, both "upgrade a server and every devtools client together".
- (127-14) refusals are unstyled: the README calls a refusal "one plain sentence" and claims no colour for it.
- (127-17) changeset mentions `cliText.page`: done.
- (127-19) `cliText.startup.tooManyUpstreams` and `listenFailed` beside `cliText.page`: in the devtools changeset; the proxy's behaviour text was plan 35's (present in 41 doc), and the proxy is in the README and the cli changeset.
- (127-20) `CatalogueWireRead.Decoded` carries `Required<Catalogue>` (devtools changeset and README); `readCatalogue` refuses a non-file and a file over `3*CATALOGUE_TEXT_BOUND+3` bytes before reading (cli changeset and README).
- (127-22) `--redact whole|id|paths:<a,b>` (<=32 paths of <=128 chars), the preamble and the instructions sentence: README and cli changeset.
- (127-23) `NotRetained { held }` and the `explain` trace projected by `--redact`: README and cli changeset; the BEH-QD-1069 tree-node wording was plan 35's.
- (127-25) `--pins`, `PinsRefused` (exit 2), `who_can`, `run_assertions`; `runPins` + `PIN_TEXT_BOUND` published: README, cli and devtools changesets, devtools README.
- (127-27) the `qadi mcp` description (see below), `--dev-writes`, `DevWritesRefused` (exit 2), `cliText.startup.devWritesRefused`/`mcpMode`, `DraftsFull`, `DraftsHeld`, `measured.draft`: README, cli and devtools changesets.
- (127-28) `TimedOut { afterMillis }`, `RateLimited { perMinute }`, the three bounds (10 s, 60/min fixed window, 4 concurrent), the stderr call line (lengths only, Warning level), a restart forgets the minute: README and cli changeset.
- (127-30) the served page loads the dock when the link is opened, no chord: README and cli changeset (the behaviour text was plan 35's).
- (127-31) the devtools changeset names `CommandIndex`, `COMMAND_INDEX_BOUND`, `CausedBy`, `causedBy`, `dockText.joins`, `DockModelInputs.commands`, `DockModel.commands`, the `ModelBounds` `commands` row and that a host builds the index from its `MessageLog`: done.
- (127-35, orchestrator) change the `qadi mcp` description so it is true in both modes: done in `Server.ts`, the overview's Commands row, BEH-QD-1043 and the README; gates 13 and 14 green.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The upgrade guide's earlier `Record<DevtoolsRoute, string>` example did not compile**
- **Found during:** Task 1 (its `pnpm spec:website-examples` verify)
- **Issue:** plan 03 widened `DevtoolsRoute` with `"whyNot"`, and the 0.13 "dock explains a decision" example's table lacked the key (TS2741), so the website fences had failed since then.
- **Fix:** added `whyNot: "the why-not grant"` to that table.
- **Files modified:** apps/website/src/content/docs/docs/reference/upgrading.md
- **Committed in:** 3ed45b016

**2. [Rule 2 - Correctness] Breaking paragraphs beyond the plan's list**
- **Found during:** Task 2
- **Issue:** the plan listed four breaking changes; reading the built surface found three more that break a host: `DevtoolsPermissionShared.grant` gains `"whyNot"` (folded into the http paragraph), the `*Text` modules gain members (`DockText` verdicts, nodeStates, resourceText, ids, subViews; `WhyNotText` headings, skippedRemedy; `PolicyDiffText` questionParts, fieldsWords, obligationWords), and `DevtoolsTimeTravel`'s service gains `commands`; and the upstreams option breaks structural copies as the subjects option did.
- **Fix:** each has a `**Breaking.**` paragraph, an `Upgrade:` line and a guide section.
- **Committed in:** dd77b579a

**3. [Rule 1 - Bug] newsroom `scripts/e2e.mjs` run outside pnpm cannot find `playwright`**
- **Found during:** Task 3
- **Issue:** run as `node scripts/e2e.mjs` the child `playwright` is not on PATH and exits 1 with no output; inside `pnpm check` the script runs under pnpm and has it.
- **Fix:** ran `pnpm exec playwright test` directly (71 passed). No file changed.

**Total deviations:** 3 auto-fixed (1 blocking, 1 correctness, 1 run-only). **Impact:** documentation only beyond the one description string; no expectation changed.

## Deferred Issues

- `node scripts/check-mutation-files.mjs` exits 1: the Stryker reports on disk predate this phase's modules (Mode.ts, Drafts.ts, CallBounds.ts, the devtools-ui sandbox and joins modules, Grants.ts). This is the close-out's full Stryker run (carry notes 127-27, 127-28, 127-31), plan 38's.

## Known Stubs

None.

## Issues Encountered

None.

## User Setup Required

None.

## Next Phase Readiness

Ready for 127-37. Plan 38 still owns the full Stryker runs before `check-mutation-files.mjs`, and the phase-review items in the carry notes.

## Self-Check: PASSED
