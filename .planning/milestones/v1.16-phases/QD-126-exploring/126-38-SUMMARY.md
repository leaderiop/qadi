---
phase: QD-126-exploring
plan: 38
subsystem: devtools-ui
tags: [port-faults, development-only, e2e, playwright, spec, gap-closure]
requires:
  - phase: QD-126-exploring
    provides: "plan 37's FaultArming on the run's sandbox controller (Armable from the live module, Refused from the off one)"
provides:
  - "Each example's production e2e opens its dock, visits every tab and finds no fault control, each absence read after a control the same tab draws"
  - "The Effect UI newsroom's development e2e arms a fault from the Access tab, reads the run as measured under it, resets it from the strip and finds the grid stale"
  - "BEH-QD-1032, BEH-QD-1033, BEH-QD-1040, INV-QD-501 and ADR-QD-248 state port faults as development-only, with CCR-QD-571 and the traceability rows"
affects: [126-VERIFICATION.md truth 6 (can be re-verified as met), plan 36 final gate]
actuals:
  tokens: 141000
  tasks: 3
  commits: 3
plan_head_before: 1f106b5ea000b258dcc6d7f57d2233271906b305
plan_head_after: e8648f69d7c03e012150bee1999d5b9c288a050d
tech-stack:
  added: []
  patterns: ["a production absence is read after a control the same tab does draw, and the tablist is walked tab by tab with aria-selected awaited"]
key-files:
  created: []
  modified:
    - examples/plain-page/e2e/production.spec.ts
    - examples/plain-page/e2e/access.spec.ts
    - examples/effect-ui-newsroom/e2e/devtools.spec.ts
    - examples/effect-ui-newsroom/e2e/dev/exploring.spec.ts
    - examples/nextjs-newsroom/e2e/production.spec.ts
    - spec/behaviors/40-devtools-exploring.md
    - spec/invariants.md
    - spec/decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md
    - spec/traceability.md
    - spec/README.md
    - AGENTS.md
key-decisions:
  - "The plain page, which has only a production build, stops arming a fault in its access spec; the browser proof of the Access fault list moves to the Effect UI newsroom's development spec"
  - "Reserved CCR-QD-571 for the change; it lists every file plans 37 and 38 changed and records the decision as autonomous, not an owner approval"
requirements-completed: [DVEXR-04]
coverage:
  - id: D1
    description: "Plain page: the production dock draws no fault control on any tab, and its matrix and who-can specs still pass"
    requirement: DVEXR-04
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/production.spec.ts#a production build arms no port fault; pnpm exec playwright test --project chromium (45 passed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Effect UI newsroom: production dock draws no fault control on any tab; development dock arms a fault from the Access tab, says so in the plan and the run, and Reset faults clears it and marks the grid stale; the sandbox spec still arms from the Sandbox tab"
    requirement: DVEXR-04
    verification:
      - kind: e2e
        ref: "examples/effect-ui-newsroom/e2e/devtools.spec.ts (14 passed), e2e/dev/exploring.spec.ts and e2e/dev/sandbox.spec.ts (9 passed)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Next newsroom: production dock draws no fault control on any tab (run from the throwaway 3299/3298 config, deleted)"
    requirement: DVEXR-04
    verification:
      - kind: e2e
        ref: "examples/nextjs-newsroom/e2e/production.spec.ts (8 passed)"
        status: pass
    human_judgment: false
  - id: D4
    description: "BEH-QD-1032/1033/1040, INV-QD-501, ADR-QD-248, traceability, AGENTS.md 13b and CCR-QD-571 state port faults as development-only and name what holds it"
    requirement: DVEXR-04
    verification:
      - kind: other
        ref: "pnpm spec:verify:strict, spec:examples, spec:claims, spec:gates, spec:api, spec-revise --check, check-house-style: all exit 0"
        status: pass
    human_judgment: false
duration: 16min
completed: 2026-12-10
status: complete
---

# Phase 126 Plan 38: Port faults development-only, proven in a browser and recorded in the spec Summary

**Every example's production dock is shown, in a real browser, to draw no fault control on any tab; the Effect UI newsroom's development dock still arms and resets a fault from the Access tab; and BEH-QD-1032, BEH-QD-1033, BEH-QD-1040, INV-QD-501 and ADR-QD-248 now say port faults are armed under `development` only (CCR-QD-571).**

## Performance

- **Duration:** 16 min
- **Started:** 2026-12-10T20:55:49Z
- **Completed:** 2026-12-10T21:11Z
- **Tasks:** 3 (task 1 is the tracer, run as an auto task)
- **Files modified:** 11 (no file created)

## Accomplishments

- A describe "a production build arms no port fault (ADR-QD-248, INV-QD-501, DVEXR-04)" in the plain page's `production.spec.ts`, the Effect UI newsroom's `devtools.spec.ts` and the Next newsroom's `production.spec.ts`. One test each: open the dock, the Simulator tab with `qadi-simulator-policy` visible and then no fault control, the Access tab with `qadi-access-toolbar` visible and then none, then every tab of the tablist (count required above one), each clicked with `aria-selected` awaited and none drawing a fault control. "No fault control" is the testids `qadi-faults-toggle`, `qadi-faults-summary`, `qadi-faults`, `qadi-fault-row`, `qadi-strip-reset-faults` and no button named for port faults, each `toHaveCount(0)`.
- The plain page's `access.spec.ts` no longer arms a fault: the "port faults on the matrix" describe, its `faultRow` helper and the header's fault sentences are gone; its matrix and who-can tests are unchanged.
- The Effect UI newsroom's `e2e/dev/exploring.spec.ts` gains the browser proof the plain page lost: a fault armed from the Access tab (`1 port fault`, `Under faults: AttributeResolver fails.` in the plan line), the matrix summary still `5 cells: 1 allowed, 4 denied.` with exactly one `qadi-matrix-line` carrying the faults statement, `Reset faults` clearing it (`no faults`, `data-armed="false"`, the matrix tag `stale`), and the Simulator tab drawing `qadi-faults-toggle`.
- The spec: BEH-QD-1033 gains the development-only arming requirement, a Must-not and its tests; BEH-QD-1032 one sentence; BEH-QD-1040's fence comment, third requirement and Tests; INV-QD-501's body, Source, Specified in and Enforcement; ADR-QD-248's section j. (the autonomous decision), As built and What enforces it; traceability rows (including a new section 4 row for `FaultsAbsent.test.ts`); AGENTS.md 13b's one sentence; CCR-QD-571 in `spec/README.md`. Headings unchanged; five revision entries via `spec-revise`.

## Task Commits

1. **Task 1: plain page production absence, access spec stops arming** - `24307654e` (test)
2. **Task 2: Effect UI newsroom (production absence, development proof) and Next newsroom (production absence)** - `8a9ebaf48` (test)
3. **Task 3: the spec states it as built, CCR-QD-571** - `e8648f69d` (docs)

**Plan metadata:** the commit that carries this SUMMARY, STATE.md and ROADMAP.md (docs).

## Runs and exits

Reserved id: **CCR-QD-571** (`node scripts/next-id.mjs CCR`).

| Run | Exit / result |
| --- | --- |
| Plain page, planted failing run of the new test (the locator pointed at `qadi-access-toolbar`, which the production dock does draw) | failed as intended: `no fault control on the Access tab ... Expected: 0, Received: 1` (1 failed); the real locator restored (grep confirms) |
| Plain page, the same test with the real locators, as part of the whole suite | `pnpm exec playwright test --project chromium`: 45 passed (exit 0) |
| Plain page `pnpm typecheck`, `pnpm build`, `node ../../scripts/check-bundle-sentinel.mjs dist` | exit 0; sentinel: "holds the renderer only behind a dynamic import and no qadi-sandbox-live" |
| Root `pnpm build` | exit 0 |
| Effect UI newsroom `pnpm typecheck`, `build:e2e`, `build:dev`, `check-bundle-sentinel.mjs dist-e2e/client` | exit 0; sentinel clean |
| Effect UI newsroom `e2e/devtools.spec.ts` (chromium) | 14 passed (exit 0), the new test among them |
| Effect UI newsroom `e2e/dev/exploring.spec.ts` and `e2e/dev/sandbox.spec.ts` (development) | 9 passed (exit 0), the new test among them |
| Next newsroom `pnpm typecheck`, `pnpm build`, throwaway `playwright.3299.config.ts` (3299/3298), `e2e/production.spec.ts` | 8 passed, `NEXT-RC=0`; the throwaway config deleted in the same command; no listener left on 3299 or 3298; 3211 and 3212 never touched |
| `pnpm spec:verify:strict` | exit 0 (PASS 21, FAIL 0, SKIP 0) |
| `pnpm spec:examples` / `spec:claims` / `spec:gates` / `spec:api` | exit 0 each (177 blocks compile; 9 claims; 33 steps and 258 references; 1367 exports documented) |
| `node scripts/spec-revise.mjs --check`, `node scripts/check-house-style.mjs`, `node scripts/check-dod-table.mjs` | exit 0 each |
| **`pnpm typecheck`** (end of plan, whole repo: `tsc -b tsconfig.json && tsc -p tsconfig.test.json`) | **exit 0** |
| **`pnpm vitest run --project devtools-ui --maxWorkers=6`** (whole project, first full run since plan 37's last fix) | **exit 0: 160 files, 2209 tests passed** |

## No surface change

Only e2e files and spec text changed in this plan, and plan 37 moved no exported name (`FaultArming` is in no barrel); `pnpm spec:api` is green, so `126-surface-expected.txt` needs no re-baseline.

## Decisions Made

- The plain page keeps no fault proof (it has only a production build, where faults are refused); the Access fault list's browser proof lives in the Effect UI newsroom's development spec, which the plan assigned.
- CCR-QD-571 records the decision as autonomous (the owner's standing instruction), not an owner approval, in the README row and ADR-QD-248 section j.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The plan's `<automated>` playwright commands pass a file path after `--project chromium`**
- **Found during:** Task 1 and Task 2 verification
- **Issue:** `--project` is variadic, so Playwright read `e2e/production.spec.ts` (and `e2e/devtools.spec.ts`) as a second project name and exited with `Project(s) "..." not found`.
- **Fix:** ran the same commands with the file first and `--project=<name>` (`playwright test e2e/devtools.spec.ts --project=chromium`), otherwise as written.
- **Files modified:** none
- **Verification:** the runs above.

**2. [Plan-directed update of tests written in this phase]** `examples/plain-page/e2e/access.spec.ts` (created in `89a4e8231`) lost its port-faults describe, and `examples/effect-ui-newsroom/e2e/dev/exploring.spec.ts` (created in `bb3a7f2f5`) gained a test, both as the plan directs. The three production spec files existed at the phase base `183bb8d9f` and received additions only (the acceptance diffs show zero removed lines, the `./dock.ts` import line apart, which did not need to change).

---

**Total deviations:** 1 auto-fixed (Rule 3), 1 plan-directed test update.
**Impact on plan:** none; no scope change.

## Owner-approved expectation changes

None needed. No existing expectation at the phase base was changed or removed.

## Issues Encountered

None. The acceptance criterion that `grep -cE "CCR-QD-NEXT|..." spec/README.md` prints 0 reads 2: both are in older change-history rows that quote the placeholder (exempt by AGENTS.md 11, and 2 at the parent commit too); this plan added none.

## Known Stubs

None.

## Next Phase Readiness

Truth 6 of `126-VERIFICATION.md` can be re-verified as met: every host's production dock draws no fault control (browser specs) and the whole dock over the off controller draws none in process (`FaultsAbsent.test.ts`, plan 37), while the development dock still arms and resets. Plan 36 reads no new surface or count from this plan. Carry note: gate 14 (`node scripts/check-package-install.mjs`) was not re-run here (nothing it reads changed after plan 37's passing run).

## Self-Check: PASSED

- Commits `24307654e`, `8a9ebaf48`, `e8648f69d` are ancestors of HEAD.
- The five e2e files and the six spec files exist and carry the changes; `git status` shows no `playwright.3299.config.ts`.
