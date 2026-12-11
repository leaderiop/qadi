---
phase: QD-127-beyond-the-browser
plan: 09
subsystem: infra
tags: [house-style, cli, imports, budget, policy-walk, agents-md]

requires:
  - phase: QD-127-beyond-the-browser
    provides: "127-08's @qadi/cli skeleton (src/Program.ts, bin/qadi.ts, test/) whose reaches the rule reads"
provides:
  - "`cli-imports`: a closed import row per directory of packages/cli (src, bin, test), read from the syntax tree, with a planted violation per row and form every run"
  - "`CLI_BIN_BUDGET` (empty) with `[cli-bin-budget]`, `[cli-bin-budget-names]` and `[cli-bin-budget-table]`"
  - "`packages/cli/src/` in `POLICY_WALK_PREFIXES` with no budget row, planted in `[policy-walk-self-check]`"
  - "AGENTS.md section 13c, and CCR-QD-574's row extended (spec/README.md Rev 1.640)"
affects: [127-17, 127-18, 127-21, 127-35, qadi devtools, qadi mcp]

actuals:
  tokens: 26700
  tasks: 3
  commits: 3
plan_head_before: 2b4cc80f51dcd5fa8f7c8e2d3d9768f223aa91fd
plan_head_after: a44f38f0cc5171e088de68debe0d135f0001c5c4

tech-stack:
  added: []
  patterns:
    - "A closed allow-list row per directory (`CLI_ROWS`): a reach is refused unless the row names it, so a runtime, a framework or a Node built-in is refused by default"
    - "A budget row for a runtime reach is read from the same reaches the import rule reads, checked in both directions, with a pure mismatch function that has its own planted cases"

key-files:
  created: []
  modified:
    - scripts/check-house-style.mjs
    - AGENTS.md
    - spec/README.md

key-decisions:
  - "`cli-imports` allows rather than forbids: `src/` stands on `effect/*` namespaces (never `effect/ui*`), `@qadi/core`, `@qadi/http`, `@qadi/devtools` by root, and relative `.ts` paths landing inside `src/`; a deep path such as `@qadi/devtools/server` is refused until a plan that needs it adds it"
  - "A `node:*` reach in the bin stands only where `CLI_BIN_BUDGET` has a row for that file; an unbudgeted one is `[cli-imports]`'s refusal with its line, a count that disagrees with a row is `[cli-bin-budget]`'s"
  - "`[cli-bin-budget-names]` also fails a budget row with no `CLI_BIN_BUDGET_NAMES` entry, so a row cannot escape the rename guard"
  - "The CLI policy-walk plant is checked to lie under a prefix of `POLICY_WALK_PREFIXES`, so removing the prefix fails the self-check instead of leaving a plant that proves nothing"

requirements-completed: [DVCLI-04]

coverage:
  - id: D1
    description: "`cli-imports` reads every reach of packages/cli/{src,bin,test} from the syntax tree, passes on the tree and refuses a planted node:fs reach in src, a root-barrel reach and an unbudgeted node:http reach in the bin, an effect/ui reach, a react reach and a computed specifier"
    requirement: DVCLI-04
    verification:
      - kind: automated_ui
        ref: "node scripts/check-house-style.mjs (clean tree, 0 self-test lines); the task 1 and task 2 verify commands, which append a node:fs reach to src/Program.ts and a node:http reach to bin/qadi.ts and require [cli-imports]"
        status: pass
    human_judgment: false
  - id: D2
    description: "CLI_BIN_BUDGET counts the bin's node:* reaches per file in both directions, with a names guard and a check against AGENTS.md section 13c's table"
    requirement: DVCLI-04
    verification:
      - kind: other
        ref: "temporary mutations of the budget (a row of 1 over a bin with none) reported [cli-bin-budget], [cli-bin-budget-names] and [cli-bin-budget-table]; node scripts/check-house-style.mjs clean on the tree"
        status: pass
    human_judgment: false
  - id: D3
    description: "POLICY_WALK_PREFIXES covers packages/cli/src/ with no budget row, so the CLI cannot walk a policy"
    requirement: DVCLI-04
    verification:
      - kind: other
        ref: "removing the prefix reported [policy-walk-self-check] for both planted CLI walks; node scripts/check-house-style.mjs clean on the tree"
        status: pass
    human_judgment: false
  - id: D4
    description: "AGENTS.md section 13c states the import rows, the budget and its table, the application exception for effect, the no-evaluator rule and the mcp stdout rule"
    requirement: DVCLI-04
    verification:
      - kind: other
        ref: "bash -c 'node scripts/check-house-style.mjs && grep -q \"^## 13c\\. \" AGENTS.md && node scripts/spec-revise.mjs --check && pnpm spec:gates'"
        status: pass
    human_judgment: true
    rationale: "The wording of a convention section is a reading judgment; the gates check the table and the headings, not whether the prose is right."

duration: 9min
completed: 2026-12-11
status: complete
---

# Phase 127 Plan 09: The CLI's house rules Summary

**`cli-imports` holds `packages/cli/{src,bin,test}` to a closed import row per directory and plants a violation per row and form every run, `CLI_BIN_BUDGET` counts the bin's `node:*` reaches in both directions, the CLI joins `POLICY_WALK_PREFIXES` with no budget row, and AGENTS.md section 13c states all of it.**

## Performance

- **Duration:** 9 min
- **Started:** 2026-12-11T00:57:15Z
- **Completed:** 2026-12-11T01:07:00Z
- **Tasks:** 3
- **Files modified:** 3

## Accomplishments

- `cli-imports` (`scripts/check-house-style.mjs`) reads each file's reaches through `signature-leaf-scan.mjs`, the reader `devtools-ui-imports` uses, and judges them against `CLI_ROWS`: `src/` reaches `effect/*` namespaces (no `effect/ui*`), `@qadi/core`, `@qadi/http`, `@qadi/devtools` and relative `.ts` paths inside `src/`; `bin/` reaches `@effect/platform-node/<Subpath>` (never the root barrel), `effect/*`, relative paths into `src/`, `../package.json` and a `node:*` module only in a budgeted file; `test/` adds `@effect/vitest`, `vitest` and `node:*`. A non-literal specifier is refused in every row, and a walk that finds no file in `src/` or a scan that cannot run fails (`[cli-imports-scan]`).
- 42 planted import cases and 5 planted budget-count cases run every time (`[cli-imports-self-test]`): a `node:fs` reach in `src/` in each of seven forms (import, `import type`, `export … from`, `import()`, `require()`, `import("…")` type, `/// <reference types>`), a platform-node root-barrel reach in `bin/` and in a test, an unbudgeted `node:http` reach in `bin/` in three forms, a budgeted one accepted (and refused in another bin file and as a bare `http`), `effect/ui`, `react`, `@qadi/react`, `@qadi/devtools-ui`, `@qadi/devtools/server`, a relative `.js` path and a computed specifier, each beside the reaches that must stand.
- `CLI_BIN_BUDGET` is `{}` with `CLI_BIN_BUDGET_NAMES`; `[cli-bin-budget]` compares each row's count with the bin file's `node:*` reaches (above, below, and a row whose file has none, each planted), `[cli-bin-budget-names]` checks the bound name exists in the file's code, and `[cli-bin-budget-table]` checks the AGENTS.md table against the rows.
- `packages/cli/src/` is in `POLICY_WALK_PREFIXES` with no `POLICY_WALK_BUDGET` row, two planted CLI walks join `[policy-walk-self-check]`, and each plant is checked to lie under a listed prefix.
- AGENTS.md section 13c: the application exception for `effect` (`~4.2.0` dependency, ADR-QD-250), the import rows, the budget and its empty table, that the CLI decides nothing an evaluator decides, and the `qadi mcp` stdout rule with its holder (INV-QD-511, `Stdout.test.ts`). Section 6's policy-walk paragraph names `packages/cli/src`.

## Task Commits

1. **Task 1: cli-imports end to end (tracer)** - `1e69453d8` (feat)
2. **Task 2: CLI_BIN_BUDGET, the plants for every row and the policy-walk prefix** - `57f794d0e` (feat)
3. **Task 3: AGENTS.md section 13c and the CCR row** - `a44f38f0c` (docs)

**Plan metadata:** the commit that carries this file (docs: complete plan), then the state and roadmap commit.

Tracer gate result: `<verify>` re-run end to end (gate clean on the tree, planted `node:fs` reach in `src/Program.ts` reported under `[cli-imports]`, gate clean after the restore), verified, continued.

## Files Created/Modified

- `scripts/check-house-style.mjs` - `cli-imports`, `CLI_ROWS`, `CLI_BIN_BUDGET` with its names, mismatch function and three checks, the CLI policy-walk prefix and plants, header paragraphs
- `AGENTS.md` - section 13c (new) and the policy-walk paragraph of section 6
- `spec/README.md` - CCR-QD-574's row extended with the CLI house rules, Rev 1.640

## Decisions Made

See `key-decisions`. In short: the rule allows what a row names rather than forbidding what it fears, so a new runtime is refused by default; the budget's two reporters do not overlap (an unbudgeted reach is `[cli-imports]`'s, a moved count is `[cli-bin-budget]`'s); and the names guard also refuses a row with no names entry.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] AGENTS.md section 13c opens in task 2, with the empty table, not in task 3**
- **Found during:** Task 2 (CLI_BIN_BUDGET)
- **Issue:** `[cli-bin-budget-table]` fails when the `| Bin runtime reach | Count | Why |` table is missing, and task 2's `<verify>` runs the whole gate and must pass before commit; the table only exists in task 3.
- **Fix:** Task 2's commit adds the section heading, one sentence and the empty table; task 3 replaces it with the full section.
- **Files modified:** AGENTS.md
- **Verification:** `node scripts/check-house-style.mjs` clean at the task 2 commit
- **Committed in:** `57f794d0e`

**2. [Rule 1 - Plan drift] The `ccr-server` row already existed**
- **Found during:** Task 3
- **Issue:** The plan says to add a `ccr-server` row, but plan 03 registered `ccr-server` as CCR-QD-574, and plans 04 to 06 extended it.
- **Fix:** Extended CCR-QD-574's row (its files column named `AGENTS.md (no change…)`, now section 13c and `scripts/check-house-style.mjs`) and bumped `spec/README.md` to Rev 1.640 with `scripts/spec-revise.mjs`.
- **Files modified:** spec/README.md
- **Verification:** `node scripts/spec-revise.mjs --check`, `pnpm spec:gates`
- **Committed in:** `a44f38f0c`

---

**Total deviations:** 2 auto-fixed (1 blocking, 1 plan drift)
**Impact on plan:** None on scope; both keep each commit green and the change history truthful.

## Issues Encountered

- BSD `sed` rejected the substitution commands used for the mutation checks, so they were redone with a small Python replace; the script was restored from a copy each time and `diff` confirmed it before the commit.

No existing test, characterization or value-pin expectation was changed, and no existing budget (`UNTRUSTED_DECODE_BUDGET`, `SINK_DELIVER_BUDGET`, `MODULE_STATE_BUDGET`, `SCHEMA_ERROR_BUDGET`, `METRIC_ID_LITERAL_BUDGET`, `SPAN_KEY_LITERAL_BUDGET`) or rule allowlist (`no-node-builtin-import`) moved.

## Next Phase Readiness

For later plans, who must act:

- **Plan 18** (the loopback listener): set `CLI_BIN_BUDGET` to `{ "packages/cli/bin/qadi.ts": 1 }` **and** add `CLI_BIN_BUDGET_NAMES["packages/cli/bin/qadi.ts"] = ["createServer"]` (a budget row with no names entry fails `[cli-bin-budget-names]`), and add the row to AGENTS.md section 13c's table. Plan 18's text names only the budget and the table.
- **Plan 17** (the island): add an `island/` row to `CLI_ROWS` (a `{ prefix, description, allows }` object), add its directory to the roots list in the `cli-imports` block (`[CLI_SRC, CLI_BIN, CLI_TEST]`) and its planted violations to `cliImportPlants`.
- **Any plan whose `src/` or tests need `@qadi/devtools/server`, `@qadi/testing`, `@qadi/audit` or another Qadi path:** the `src/` and `test/` rows allow only the three roots; the refusal names the row, and widening it is a reviewed edit to `CLI_QADI_ROOTS` and section 13c together. Plant `@qadi/devtools/server` in `src/` currently expects a refusal and must flip with it.
- **Plan 10:** unchanged by this plan; the carry notes (the `whyNotRoute` probe, `DEVTOOLS_RUNTIME_PROBES`, the `lib/package.json` copy) stand.
- The bin is outside `packages/*/src`, so `no-node-builtin-import` never read it; `cli-imports` is the only rule that does.

## Self-Check: PASSED

- `scripts/check-house-style.mjs`, `AGENTS.md`, `spec/README.md` exist; `1e69453d8`, `57f794d0e` and `a44f38f0c` are ancestors of HEAD.
- Acceptance criteria: `grep -n "\[cli-imports\]" scripts/check-house-style.mjs` prints the rule; the `POLICY_WALK_PREFIXES` line holds `"packages/cli/src/"`; the gate prints no `-self-test` line on the clean tree; section 13c names `cli-imports`, `CLI_BIN_BUDGET` and `POLICY_WALK_PREFIXES`.
- Plan verification re-run: `node scripts/check-house-style.mjs` (1226 files clean), the task 1 and task 2 plant-and-restore commands, `node scripts/spec-revise.mjs --check` and `pnpm spec:gates` (33 steps match, 310 references resolve) all pass.
