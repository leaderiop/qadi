---
phase: QD-123-presets-and-production
plan: 19
subsystem: spec
tags: [spec, behaviours, invariants, traceability, devtools-spec, gate-12, agents-md, ccr-claims]
status: complete

requires:
  - phase: QD-123-presets-and-production
    provides: "The preset, the on-demand mount, the sentinel, the global-write rule and the example e2e that plans 02 to 18 built, and the id ledger of plan 01 (BEH-QD-959 to 971, INV-QD-481 to 484, CCR-QD-551 to 554)"
provides:
  - "`spec/behaviors/37-devtools-presets.md`: BEH-QD-959 to BEH-QD-971, each with its decision, requirement, invariant and the tests that pin it; one compiled `typescript` server fence and one `tsx` client fence"
  - "INV-QD-481 to INV-QD-484 in `spec/invariants.md`, each naming its enforcement"
  - "`spec/traceability.md`: the file 37 row, thirteen BEH rows, four INV rows, sixteen new test and script rows, and the phase's additions on the extended rows of the files it changed"
  - "`spec/behaviors/36-devtools-island.md` Rev 1.4: BEH-QD-933, 955 and 956 no longer state what the phase made false"
  - "CCR-QD-552, 553 and 554 registered in `spec/README.md`, so `verify-traceability.sh --strict` is 21 PASS"
  - "The devtools-spec 'Built' paragraph, shell and overview corrected with the old text kept as blockquotes; gate 12 is green with no new absence claim"
  - "AGENTS.md sections 6, 9, 13, 13b and 16 describe the house as the presets left it"
affects: [123-20, 123-21]

actuals:
  tokens: 144000
  tasks: 2
  commits: 2
plan_head_before: 02aa2abbe0469226daa9cd28eaa1b01ae49bb1ba
plan_head_after: 13e6ce18a1fcf7d8c7a881ac30d7aa59c35d0d98

tech-stack:
  added: []
  patterns:
    - "A behaviour document written from the code and the plan summaries, not from the plans, with each REQUIREMENT naming the test titles and scripts that pin it"
    - "A superseded devtools-spec claim kept as a `>` blockquote under its correction, so gate 12 needs no row"
    - "Every `gate 14` reference in spec text names `scripts/check-package-install.mjs` on the same line, as gate 11 requires"

key-files:
  created:
    - spec/behaviors/37-devtools-presets.md
  modified:
    - spec/behaviors/index.yaml
    - spec/behaviors/36-devtools-island.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/README.md
    - spec/devtools-spec/README.md
    - spec/devtools-spec/00-overview.md
    - spec/devtools-spec/01-shell.md
    - spec/devtools-spec/02-screens.md
    - AGENTS.md
    - scripts/lib/extract-code-fences.mjs
    - packages/devtools-ui/README.md

key-decisions:
  - "`@qadi/http` is documented in AGENTS.md section 16 as an optional peer of `@qadi/devtools` and a regular `workspace:^` dependency of `@qadi/devtools-ui`, because `packages/devtools-ui/package.json` declares it so; the plan said optional peer of both. Decided autonomously from the manifest"
  - "The `@qadi/devtools/server` fence path is added to `PACKAGE_PATHS` so a spec fence can import the server preset; the alternative of a `ts` (uncompiled) fence would have left the first call of the two uncompiled"
  - "The devtools-spec README has no Revision header, so it takes no bump; the CCR-QD-553 row names the three documents that do (00-overview 0.11, 01-shell 0.9, 02-screens 0.24)"
  - "The one INV-QD-481 enforcement clause names `decision-backlog.spec.ts` for the unnamed route, because the Next production e2e only measures the refused reader's 403; the backlog route's absence in production is read on the development server and the production 404 is pinned in `DevtoolsServer.test.ts`"

requirements-completed: [DVPRE-01, DVPRE-02, DVPRE-03, DVPRE-04, DVPRE-05]

duration: not measured (the session was compacted once)
completed: 2026-12-07

coverage:
  - id: D1
    description: "The thirteen behaviours and four invariants of the presets are specified, and every cited id resolves"
    requirement: DVPRE-05
    verification:
      - kind: command
        ref: "bash spec/scripts/verify-traceability.sh --strict"
        status: pass
    human_judgment: false
  - id: D2
    description: "Every compiled fence in spec/, AGENTS.md and the READMEs type-checks, including the new server and tsx fences"
    requirement: DVPRE-05
    verification:
      - kind: command
        ref: "pnpm spec:examples"
        status: pass
    human_judgment: false
  - id: D3
    description: "The devtools-spec claims the presets made false are corrected, and gate 12 registers no new absence"
    requirement: DVPRE-05
    verification:
      - kind: command
        ref: "pnpm spec:claims"
        status: pass
    human_judgment: false
  - id: D4
    description: "Gate 11 resolves every gate reference, gate 13 documents every export, every revision matches its newest history entry, and the house-style tables are clean"
    requirement: DVPRE-05
    verification:
      - kind: command
        ref: "pnpm spec:gates && pnpm spec:api && node scripts/spec-revise.mjs --check && node scripts/check-house-style.mjs"
        status: pass
    human_judgment: false
  - id: D5
    description: "AGENTS.md says three `@qadi/devtools` barrels with the server entry point, no longer says 'its two barrels' or 'The wrappers only forward', names `no-global-write`, and cites no planning decision id"
    requirement: DVPRE-05
    verification:
      - kind: command
        ref: "the plan's three AGENTS.md acceptance greps"
        status: pass
    human_judgment: false
---

# Phase 123 Plan 19: The presets are specified as built and the house rules say so Summary

**`spec/behaviors/37-devtools-presets.md` states BEH-QD-959 to 971 from the code, INV-QD-481 to 484 name what holds them, the island document and the devtools-spec lose the claims the phase made false, and AGENTS.md describes the presets, the `#mount` condition and the `no-global-write` rule; strict traceability is 21 PASS.**

## Performance

- **Duration:** not measured (the session was compacted once)
- **Tasks:** 2 (one tracer, one auto)
- **Files modified:** 12 (one created)

## Accomplishments

- File 37 holds the thirteen behaviours of the ledger in order: the server preset and its refusals, the log identity on the wire, `fetchDiagnostics`, the client preset's fourteen options, the subject-keyed rebuild, the React and Effect UI wrappers, the on-demand mount with its closed `DevtoolsLoad`, the `#mount` condition, the global-write rule, the sentinel and the strict-CSP cases. Each states what the code does today, including the production route order and the options validated at the call.
- INV-QD-481 to 484 follow the INV-QD-476 to 480 format (Source, Implication, Enforcement, Related) with the anchors file 37 links to.
- `traceability.md`: a file row, thirteen BEH rows, four INV rows, sixteen test and script rows (the server tests, `RemoteDiagnostics`, `Preset`, `RoleGraph`, `SubjectRebuild`, `OnDemand`, `OnDemand.subject`, `Sentinel`, the three examples' production specs, the Next backlog and lens specs, the two route tests, `check-bundle-sentinel.mjs`), and the phase's ids added to the fifteen existing rows it extended.
- File 36 (Rev 1.4): the options block and the no-branch sentence of BEH-QD-933, the host-only reading of who decides the mount, BEH-QD-955's props-only wrapper and BEH-QD-956's `{ options }` call with its two known gaps are corrected; the BEH-QD-956 fence is now a compiled `typescript` fence of the flat-args call.
- devtools-spec: the 'Built' paragraph names the island and the two calls (old sentence as a blockquote), the shell says the mount is on demand in every build but `development`, the overview says one call now wires what an author provided, and the port-call card notes the preset's layer. No row was added to the claims table, because none of the corrections states a new absence.
- AGENTS.md: section 6 gains the `no-global-write` row; section 9 names `@qadi/devtools`' three barrels and `@qadi/devtools/server`; section 13 the provider's non-throwing feed read (`useProvidedDevtoolsFeed`); section 13b the `@qadi/react` import rows, the `#mount` condition, and the wrappers that read their framework's own values; section 16 the optional host peers. No `D-NN` id was added.
- `spec/README.md`: CCR-QD-552 (the overview rows each plan cited), 553 and 554, with the revision history.

## Task Commits

1. **Task 1 (tracer): file 37, the invariants, the traceability rows, the island corrections and the strict check** - `88448f67a` (docs)
2. **Task 2: the devtools-spec claims and AGENTS.md** - `13e6ce18a` (docs)

## Tracer gate

Auto mode: Task 1's verify was re-run end to end after the commit's content settled: `pnpm spec:examples` (134 blocks compile), `node scripts/spec-revise.mjs --check` and `bash spec/scripts/verify-traceability.sh --strict` (it first failed on CCR-QD-552 as expected and then only on the not yet written CCR-QD-553 that Task 2's claims edits cite; both rows are now registered, 21 PASS, 0 FAIL). Expanding was safe.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `@qadi/devtools/server` was not in the fence path map**
- **Found during:** Task 1 (`pnpm spec:examples`)
- **Issue:** File 37's server fence failed with TS2307, because `PACKAGE_PATHS` listed every other entry point but the server one.
- **Fix:** One line in `scripts/lib/extract-code-fences.mjs`.
- **Files modified:** `scripts/lib/extract-code-fences.mjs`
- **Commit:** `88448f67a`

**2. [Rule 3 - Blocking] The `@qadi/devtools-ui` README fence used the removed `{ options }` argument**
- **Found during:** Task 1 (`pnpm spec:examples`)
- **Issue:** `packages/devtools-ui/README.md`'s `devtoolsMount({ options })` fence stopped compiling when plan 11 made the args flat; the checker compiles READMEs, so the plan's own verify failed on it. Plan 20 owns the README rewrite.
- **Fix:** The minimal edit (the fence passes `{ shell: { placement: "bottom" } }` flat); the rest of the README is left for plan 20.
- **Files modified:** `packages/devtools-ui/README.md`
- **Commit:** `88448f67a`

**3. [Rule 1 - Bug] Five `gate 14` references in file 37 named no script**
- **Found during:** Task 2 (`pnpm spec:gates`)
- **Fix:** Each now names `scripts/check-package-install.mjs` on the same line, as gate 11 requires.
- **Files modified:** `spec/behaviors/37-devtools-presets.md`
- **Commit:** `13e6ce18a`

### Plan wording not followed

- Section 16 says `@qadi/http` is an optional peer of `@qadi/devtools-ui`; the manifest makes it a regular `workspace:^` dependency, so AGENTS.md says that (key-decisions).
- The plan's claims-table step expected claims of absence to register; none of the corrections is a new absence, so the table is unchanged (8 claims, gate 12 green).

**Owner-approved expectation changes:** none. No RED, characterization or value-pin test changed.

## Known Stubs

None.

## Threat Flags

None. Documentation only; the one script edit adds a path to a checker's compile map.

## Issues Encountered

- The first strict traceability run failed on CCR-QD-552 (cited by nine overview revisions, never registered); the row is written in this plan.
- Two scripted edits asserted on text that did not match because of line wraps; nothing was written before the assert and the edits were redone on the exact text.

## Not checked

- The mutation runs and the full `pnpm check` were not run; only the spec gates the plan names plus `pnpm spec:api`, `spec:claims`, `spec:examples`, `spec:gates`, the house-style check and `spec-revise --check`.
- `spec/devtools-spec/02-screens.md` still says the Decision log is built "in `@qadi/devtools/react`" (stale since CCR-QD-546, before this phase); left as out of scope.

## Self-Check: PASSED

- `spec/behaviors/37-devtools-presets.md`: FOUND
- `88448f67a`, `13e6ce18a`: both ancestors of HEAD
