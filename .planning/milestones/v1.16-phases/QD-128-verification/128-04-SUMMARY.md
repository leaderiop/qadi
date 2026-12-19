---
phase: QD-128-verification
plan: 04
subsystem: testing
tags: [house-style, e2e, playwright, typescript-ast, budget]

requires:
  - phase: QD-128-verification
    provides: "plan 03's wait migration: every example's e2e waits through e2e/support/Waits.ts, one quietFor each"
provides:
  - "the e2e-waits house-style rule over examples/*/e2e and examples/*/playwright*.config.ts"
  - "E2E_QUIET_BUDGET and E2E_QUIET_BUDGET_NAMES, with AGENTS.md section 6's E2E quiet window table"
  - "scripts/lib/e2e-waits-scan.mjs, the syntax-tree reading"
affects: [128 journey plans, 128 benchmark plan (playwright.bench.config.ts is read by the rule), 128-37, 128-38]

actuals:
  tokens: 5536
  tasks: 3
  commits: 3
plan_head_before: b7ac78bc5fe65a0b4643c52f532b0bdd16126bc1
plan_head_after: 9a70289aaf0e62069978dac20bcab6930530f460

tech-stack:
  added: []
  patterns:
    - "a syntax-tree house-style rule over the examples, built on the policy-walk block's shape (scan child, budget, names, plants, table)"

key-files:
  created:
    - scripts/lib/e2e-waits-scan.mjs
    - .planning/phases/QD-128-verification/128-04-base.sha
  modified:
    - scripts/check-house-style.mjs
    - AGENTS.md

key-decisions:
  - "E2E_WAITS_PREFIXES is derived from every examples/*/e2e directory, not a fixed list of three, so a new example's e2e is read without an edit to the rule"
  - "waitForTimeout is counted as any identifier of that name (property access, destructured binding) or string-literal element index, a superset of a property access, so an alias cannot dodge the rule"
  - "The retries rule applies alike to e2e files and Playwright configs: a top retries must be the literal 0, a project's or a describe.configure's retries is refused whatever its value"
  - "The walk takes .ts and .tsx (listEffectUiFiles as is), a superset of the plan's .ts"

patterns-established:
  - "e2e-waits is the one house-style rule that reads examples/*; no other rule widens to them"

requirements-completed: [DVVER-01]

coverage:
  - id: D1
    description: "e2e-waits refuses networkidle in any string or template part and waitForTimeout outside quietFor in every examples/*/e2e file, read from the syntax tree"
    requirement: DVVER-01
    verification:
      - kind: other
        ref: "node scripts/check-house-style.mjs (planted examples/plain-page/e2e/planted-networkidle.spec.ts refused, exit 1; tree exit 0)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Playwright configs: retries other than the literal 0, per-project retries and test.describe.configure retries are refused"
    requirement: DVVER-01
    verification:
      - kind: other
        ref: "node scripts/check-house-style.mjs ([e2e-waits-self-check]: 12 refused plants, 3 controls)"
        status: pass
    human_judgment: false
  - id: D3
    description: "E2E_QUIET_BUDGET checked both directions, its names checked, and AGENTS.md section 6's table held equal to it"
    requirement: DVVER-01
    verification:
      - kind: other
        ref: "node scripts/check-house-style.mjs with a scratch AGENTS.md count edit ([e2e-waits-table] exit 1), then the true copy (exit 0)"
        status: pass
      - kind: other
        ref: "pnpm lint"
        status: pass
    human_judgment: false

duration: 5min
completed: 2026-12-14
status: complete
---

# Phase 128 Plan 04: The e2e wait rule Summary

**`e2e-waits`, a syntax-tree house-style rule that refuses `networkidle`, any `waitForTimeout` outside each example's one `quietFor`, and any `retries` but the literal `0` across the three examples' e2e trees and Playwright configs, with `E2E_QUIET_BUDGET` held equal to a new AGENTS.md section 6 table.**

## Performance

- **Duration:** 5 min (measured from the start stamp; the reading and design before it are not counted)
- **Started:** 2026-12-14T02:26:20Z
- **Completed:** 2026-12-14T02:31:22Z
- **Tasks:** 3
- **Files modified:** 4

## Accomplishments

- `scripts/lib/e2e-waits-scan.mjs`: one JSON line per file, `{ file, networkidle, stray, quiet, declared, retries }`, through `typescript/unstable/sync` as `policy-walk-scan.mjs` does. `networkidle` and `stray` are line lists (so a failure names the line), `quiet` a count, `retries` a list of `{ line, kind, zero }`.
- `e2e-waits` in `scripts/check-house-style.mjs`, after the policy-walk table check: `E2E_WAITS_PREFIXES` (derived), `E2E_WAITS_CONFIGS`, `E2E_QUIET_BUDGET` (the three `support/Waits.ts` at 1), `E2E_QUIET_BUDGET_NAMES`, 15 plants (12 refused forms, 3 controls), the walk-empty and scan-failure errors naming the TypeScript version, `[e2e-waits]`, `[e2e-waits-names]`, `[e2e-waits-self-check]`, `[e2e-waits-scan]`, `[e2e-waits-table]`.
- AGENTS.md section 6: the paragraph stating the rule and the `| E2E quiet window | Count | Why |` table; the house-style doc comment now names `e2e-waits` as the one rule that reads `examples/*`, and why.

## Seen failing (D-31)

A planted file placed in a real e2e directory (`examples/plain-page/e2e/planted-networkidle.spec.ts`, removed in the same command), exit 1:

```
examples/plain-page/e2e/planted-networkidle.spec.ts:3  [e2e-waits] `networkidle` names a wait.
    An e2e wait is a named state from the example's e2e/support/Waits.ts, and an absence window its one `quietFor` (ADR-QD-251, AGENTS.md section 6).
examples/plain-page/e2e/planted-networkidle.spec.ts:4  [e2e-waits] `waitForTimeout` outside `quietFor`.
    An e2e wait is a named state from the example's e2e/support/Waits.ts, and an absence window its one `quietFor` (ADR-QD-251, AGENTS.md section 6).
```

(The wording gained "and a run is never retried" in task 2.) A scratch copy of AGENTS.md with the plain page's row at 2, read through a scratch copy of the script, exit 1, and exit 0 again on the true copy:

```
AGENTS.md  [e2e-waits-table] section 6 lists examples/plain-page/e2e/support/Waits.ts (2), which E2E_QUIET_BUDGET does not match.
```

A scratch copy of the script with the Next row's name changed to `quietWindow`:

```
examples/nextjs-newsroom/e2e/support/Waits.ts  [e2e-waits-names] E2E_QUIET_BUDGET's reason names `quietWindow`, but the file declares no such top-level binding any more: renamed without updating the budget's names.
```

A scratch copy with the `retries: 1` plant's expectation flipped to "pass" showed the self-check reading it:

```
"export default defineConfig({ retries: 1 });\n"  [e2e-waits-self-check] the syntax-tree reading found ["retries"] and 0 quiet window(s) in a planted config with `retries: 1`, expected [] and 0.
```

## Task Commits

1. **Task 1: the scan and the rule end to end (tracer)** - `5204924c0` (feat). Tracer gate: auto mode, the `<verify>` re-run passed (exit 0, no `[e2e-waits]` line), so the plan expanded.
2. **Task 2: every planted form and control, and the config `retries` reading** - `f733ab965` (feat)
3. **Task 3: AGENTS.md's table, the names check and the doc comment** - `9a70289aa` (docs)

## Files Created/Modified

- `scripts/lib/e2e-waits-scan.mjs` - the syntax-tree reading of e2e files and Playwright configs
- `scripts/check-house-style.mjs` - the `e2e-waits` rule, its budget, names, plants and table check; the doc comment sentence
- `AGENTS.md` - section 6's paragraph and `E2E quiet window` table
- `.planning/phases/QD-128-verification/128-04-base.sha` - the plan's base commit

## Decisions Made

See `key-decisions`. In short: the prefixes are derived from every `examples/*/e2e` directory, `waitForTimeout` is read as any identifier or string index of that name, and the `retries` rule is the same in a spec and a config.

## Deviations from Plan

### Widened, within the plan's intent

**1. [Rule 2 - Missing critical] The walk reads every example's e2e tree, not three named ones**
- **Found during:** Task 1
- **Issue:** A fixed list of three prefixes would leave a fourth example's e2e unread, with no failure.
- **Fix:** `E2E_WAITS_PREFIXES` is derived from `examples/*/e2e`; today it is exactly the three the plan names (`http-advanced` has no e2e). A new example with a `quietFor` needs a budget row, which the both-direction check asks for.
- **Committed in:** `5204924c0`

**2. [Rule 2 - Missing critical] Two extra refused forms planted**
- **Found during:** Task 2
- **Issue:** The plan lists a template literal; the scan reads a no-substitution template and a template head separately, and also a string element index (`page["waitForTimeout"]`).
- **Fix:** A plant for each (`networkidle` in a template part, `waitForTimeout` as a string-literal element access), so 12 refused forms where the plan asks for at least 9.
- **Committed in:** `f733ab965`

---

**Total deviations:** 2 (both widen coverage, Rule 2). **Impact:** no scope creep; no other rule scans `examples/*`, and there is no allowance outside `E2E_QUIET_BUDGET`.

## Issues Encountered

None. `pnpm typecheck` and `pnpm test:tstyche` were not run: this plan changed no TypeScript (two `.mjs` scripts, which no tsconfig includes, and AGENTS.md).

## Not read by the rule (for the reviewer)

- A sleep that is not `waitForTimeout`: `await new Promise((r) => setTimeout(r, 300))` or `page.clock` passes. The plan's rule names `waitForTimeout` only.
- A `retries` that reaches a config through a spread (`...base`) or an imported object, and a `test.describe.configure` called through an element access.
- `networkidle` built at run time (`"network" + "idle"`).

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plan 128-05 onward: a journey spec may wait only through its example's `Waits.ts` or a web-first `expect`; a second absence window is a `quietFor` call, never a new `waitForTimeout`.
- The benchmark plan's `playwright.bench.config.ts` under `examples/plain-page/` is read by this rule: its `retries` must be the literal `0`, and it may not set `retries` per project.

## Self-Check: PASSED

- FOUND: scripts/lib/e2e-waits-scan.mjs, .planning/phases/QD-128-verification/128-04-base.sha
- FOUND commits: 5204924c0, f733ab965, 9a70289aa
- `node scripts/check-house-style.mjs` exit 0 and `pnpm lint` exit 0 on the tree; the table header is present; `node scripts/check-dod-table.mjs` passes.

---
*Phase: QD-128-verification*
*Completed: 2026-12-14*
