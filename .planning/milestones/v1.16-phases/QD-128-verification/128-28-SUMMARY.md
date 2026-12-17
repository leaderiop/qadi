---
phase: QD-128-verification
plan: 28
subsystem: website docs (devtools)
status: complete
tags: [website, devtools, devtools-ui, presets, docs, DVVER-05]
requires: ["128-27"]
provides:
  - "docs/packages/devtools.md: the server preset's every option with its default and why, one compiled call with every option, the client preset and production loading"
  - "docs/packages/devtools-ui.md: the eleven tabs, the keyboard model, the lens, the four import conditions and what a production dock withholds, large feeds"
affects: ["128-29 (cli.md, upgrading.md, astro.config.mjs)", "128-35 (spec reconciliation)"]
tech-stack:
  added: []
  patterns: ["every TypeScript fence on both pages is compiled by gate 29 (`node scripts/check-website-doc-examples.mjs`)"]
key-files:
  created:
    - .planning/phases/QD-128-verification/128-28-base.sha
  modified:
    - apps/website/src/content/docs/docs/packages/devtools.md
    - apps/website/src/content/docs/docs/packages/devtools-ui.md
    - .planning/phases/QD-128-verification/128-ui-ledger.md
key-decisions:
  - "The devtools page's one call with every option is a production server exposing all seven routes, so allowInProduction, the three grants, cors, reauth and services all appear in one compiled fence"
  - "The two `ts` fences on devtools.md became `typescript`, so every TypeScript fence on both pages is compiled (170 blocks, was 166)"
  - "Ledger L-34 (the presets' website pages) closed by this plan; L-96's website half (the CLI and MCP pages) stays open for plan 128-29"
requirements-completed: []
duration: 6 min (wall clock from the recorded start; reading the code and specs before it took longer)
completed: 2026-12-15
estimate:
  tokens: 110000
  tasks: 3
actuals:
  tokens: 7040
  tasks: 3
  commits: 5
plan_head_before: 78fe4ccb192ddc774b92a4cc29e8f680181d4928
plan_head_after: 58089b19412621cc3997b31928c630457d9f6a89
coverage:
  - deliverable: "Server preset: every option, its default and why, one compiled call"
    human_judgment: false
    verification:
      - kind: command
        ref: "pnpm build && pnpm spec:website-examples && pnpm website"
        status: pass
  - deliverable: "Client preset and production loading on devtools.md, fences compiled"
    human_judgment: false
    verification:
      - kind: command
        ref: "pnpm spec:website-examples && pnpm website"
        status: pass
  - deliverable: "Island page: tabs, keyboard, lens, four conditions, large feeds; only the two pages changed under apps/website"
    human_judgment: false
    verification:
      - kind: command
        ref: "Task 3 verify (gates 29 and 30, and the apps/website diff limited to the two pages)"
        status: pass
  - deliverable: "Every claim on the pages is true of the shipped code"
    human_judgment: true
    rationale: "Checked by reading the source, spec rows and BEH docs (listed below); no test reads prose against code"
---

# Phase 128 Plan 28: The website's devtools pages Summary

**The server preset documented option by option (default and why) with one compiled `devtoolsServer` call carrying every option, the client preset and on-demand production loading on `devtools.md`, and the island page brought to the shipped dock: eleven tabs, the keyboard model, the lens, the four import conditions with what production withholds and why, and the measured large-feed results.**

## Performance

- Started 2026-12-15T15:59:01Z, finished 2026-12-15T16:05:48Z (load average 27 to 45 on the host).
- 3 tasks, 5 commits, 3 files changed plus the base sha.
- Gates: gate 29 (`node scripts/check-website-doc-examples.mjs`) 170 blocks compile; gate 30 (`node scripts/check-website-build.mjs`) 47 pages built. `node scripts/check-dod-table.mjs` and `node scripts/check-devtools-claims.mjs` pass. No TypeScript source changed, so `pnpm typecheck` and `pnpm test:tstyche` were not required; no `spec/` text was written.

## Accomplishments

- `devtools.md` "Every option": a table of all fourteen `DevtoolsServerOptions` fields (`environment`, `redact`, `permission`, `deployment` required; `allowInProduction`, `policy`, `prefix`, `capacity`, `remedies`, `whoCan`, `whyNot`, `cors`, `reauth`, `services`), each with its default and why, the shared-permission refusal, and one compiled call with every option. A negative check (a string `capacity`) was seen to fail gate 29, so the fence is compiled.
- `devtools.md` "The client call" and "Production loading": `url` as the whole preset and the addresses built from it, the three host kinds, `url` as a host constant, `headers` and `subjectKey`; the `#mount` condition and why its default is on demand, the probe and its exact 200, focus at the dock's first draw (owner approval 2's behaviour, BEH-QD-1079), `onLoad` matched exhaustively over `DevtoolsLoad`, what a production dock withholds and why, and the host's sentinel duty. The two `ts` fences became compiled `typescript`.
- `devtools-ui.md`: "The tabs" (TAB_ORDER's eleven labels, the panel as the one scroller), "The keyboard" (the chord, both tablists, the Log grid, the Access matrix, the separator, the lens), "The lens" (toggle, legend, line styles, overlay root, popover actions, disabled and paused states, not-locatable reasons), "Four import conditions" (`#mount`, `#sandbox`, `#timeTravel`, `#joins`), "Large feeds" (ADR-QD-251, ADR-QD-252, ADR-QD-253 measured runs, F3 stated as the known gap it is), the erased mark's one description carrier (owner approval 1's behaviour, BEH-QD-1077), `capacity`'s default, and why a React host gets no pause.
- The UI ledger closes L-34.

## Names checked against `spec/overview.md` (by reading)

| Name on the pages | Overview row |
| ----------------- | ------------ |
| `devtoolsServer` | `@qadi/devtools` row `devtoolsServer` (line 1171) |
| `DevtoolsServerOptions`, `DevtoolsDeployment` (and their fields `environment`, `redact`, `permission`, `deployment`, `allowInProduction`, `capacity`, `remedies`, `whoCan`, `whyNot`) | row `DevtoolsServerOptions`, `DevtoolsDeployment` (line 1172); `policy`, `prefix`, `cors`, `reauth` and `services` are fields of the type in `server/DevtoolsServer.ts` the row names, not exports |
| `DevtoolsServer` | row `DevtoolsServer` (line 1173) |
| `allowInProduction`'s routes (`decisions` … `whyNot`) | `@qadi/http` row `devtoolsPath`, `DevtoolsRoute` (line 754) |
| `DevtoolsPermissionShared` | `@qadi/http` row (line 755) |
| `cors` | `@qadi/http` row `devtoolsCors`, `DevtoolsCorsOptions` (line 752) |
| `reauth` default | `@qadi/http` row `DEFAULT_REAUTH_INTERVAL` (line 747) |
| `NO_REDACTION`, `redaction`, `ResourceRedaction` | `@qadi/core` rows (lines 374, 375) |
| `hasPermission`, `hasRole`, `allOf`, `labeled` | `@qadi/core` rows (lines 124, 129) |
| `makeDecisionLog` (capacity default 500) | `@qadi/core` row `makeDecisionLog`, `DEFAULT_LOG_CAPACITY` (line 326) |
| `AttributeResolver` | `@qadi/core` row (line 279) |
| `sourceFromStream`, `fetchDiagnostics`, `fetchGrant` | `@qadi/devtools` rows (lines 981, 1113, 1116) |
| `mountDevtools`, `MountDevtoolsOptions`, `DevtoolsHandle`, `DevtoolsLoad` | `@qadi/devtools-ui` rows (lines 1187, 1192, 1193, 1194) |
| `QadiDevtools`, `devtoolsMount`, `devtoolsTimeTravel` | `@qadi/devtools-ui` subpath rows (lines 1200, 1202, 1203) |
| `QadiProvider`, `useProvidedDevtoolsFeed` | `@qadi/react` rows (lines 639, 654) |
| `@qadi/devtools/server`, `@qadi/devtools-ui/react`, `@qadi/devtools-ui/effect-ui` | "Entry points" table |
| `#mount`, `#sandbox`, `#timeTravel`, `#joins` | internal `imports` conditions, not exports: read from `packages/devtools-ui/package.json` and AGENTS.md section 13b, and named in the `mountDevtools` and `devtoolsTimeTravel` rows |

No command or flag is named on these pages except `qadi mcp`'s `explain` (in the `whyNot` row and the existing why-not section), which is the `@qadi/cli` Tools table's `explain` row.

Other facts read from source: the dock labels (`dockText`, `TAB_LABELS`, `GuardsView.popoverActionText`, `Geometry`'s two not-locatable reasons, the lens legend), the key handlers (`tabKey`, `subViewKey`, `gridKey` with `p`, `m`, `c`, `matrixGridKey`, `separatorStep`), the Log's container widths (`Stylesheet.ts`), the erased mark (`Log.tsx`), `DEFAULT_TIMELINE_CAPACITY`, the on-demand probe (`mount/OnDemand.ts`), and the grant probes (`Mount.ts`).

## Absences stated with their reason

- No remedies / who-can / why-not route without its option (each a recipe, an enumeration oracle, or what a policy requires).
- No CORS header without `cors` (a page on another origin reads nothing).
- A production dock: no sandbox and no fault control, no recorder, no trace chip and no `cause` column (each a development tool; withheld by import condition because library code cannot read the build mode).
- A React host gets no pause (the paused page is Effect UI's frozen copy of a root).
- The lens toggle disabled with no gate registry (nothing to pick), off while paused (the copy has no guard), and a guard not locatable (headless, or inside a closed shadow root).
- The prohibitions hold: no deferred item (MCP over HTTP, a view-as server route, server pin storage, a TUI) is documented as available, and `apps/website`'s structure, landing, design and `astro.config.mjs` are unchanged (Task 3's diff check).

## Task Commits

1. Task 1 (tracer): `ffe2f8811` docs: the server preset's every option, with one compiled call. Tracer gate: end-of-phase mode, automated verify only; re-run passed, expanded.
2. Task 2: `9eabc0e61` docs: the client preset and production loading, every fence compiled.
3. Task 3: `a6c80dddf` docs: the island page (tabs, keyboard, lens, four conditions, large feeds).
- `245c2294a` docs: the devtools page names the Guards tab, not the old Questions panel.
- `58089b194` docs: the UI ledger closes L-34.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Stale names on the pages**
- **Found during:** Tasks 2 and 3
- **Issue:** `devtools.md` called the Guards tab "the dock's Questions panel"; `devtools-ui.md` said the erased mark's "title lists what", which owner approval 1 (BEH-QD-1077) removed; the lens Escape behaviour needed BEH-QD-949's order.
- **Fix:** named the Guards tab; described the erased mark's one carrier; wrote Escape as the session does it.
- **Commits:** `245c2294a`, `a6c80dddf`

**2. [Rule 2 - Missing] Two uncompiled `ts` fences on `devtools.md`**
- **Found during:** Task 2
- **Issue:** the must-have says every TypeScript fence on both pages is compiled; two were `ts`.
- **Fix:** both became `typescript` and compile.
- **Commit:** `9eabc0e61`

**Total deviations:** 2 auto-fixed. **Impact:** wording only; no package source changed.

## Notes for later plans

- Plan 35 (spec reconciliation): `spec/overview.md`'s `devtoolsServer` row says "development mounts all four"; with `remedies`, `whoCan` and `whyNot` given, development mounts up to seven (`mountedOf` in `server/DevtoolsServer.ts`). The `DevtoolsServerOptions` row does not name `policy`, `prefix`, `cors`, `reauth` or `services`. Not changed here (no `spec/` text in this plan).
- Plan 29: L-96's website half (the CLI and MCP pages) is the one open ledger row; the devtools pages link nothing to a `cli.md` yet.

## Known Stubs

None.

## Self-Check: PASSED

- FOUND: apps/website/src/content/docs/docs/packages/devtools.md, devtools-ui.md, 128-28-base.sha
- FOUND commits: ffe2f8811, 9eabc0e61, a6c80dddf, 245c2294a, 58089b194 (all ancestors of HEAD)
- Task 3 verify exit 0; the page names every `TAB_ORDER` label and the four conditions.
