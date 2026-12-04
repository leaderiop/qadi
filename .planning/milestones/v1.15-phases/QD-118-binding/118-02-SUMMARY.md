---
phase: QD-118-binding
plan: 02
subsystem: gate
tags: [effect-ui, house-style, import-rule, syntax-tree, planted-self-test]

requires:
  - phase: QD-118
    provides: plan 01's BEH-QD-889, ADR-QD-230, AGENTS.md 13a and CCR-QD-511 (the rule named there did not exist yet)
provides:
  - "effect-ui-imports house-style rule: every module reach read from the syntax tree, with 28 planted cases"
  - "effect-ui-no-run-sync house-style rule with five line plants"
  - BEH-QD-889 "Pinned by" paragraph, its traceability row and the CCR-QD-511 row extended
affects: [QD-118 plan 03 onward (the package scaffold is covered from its first line)]

actuals:
  tokens: 36826
  tasks: 3
  commits: 3
plan_head_before: 372e44c9043c9203e577fb85a5278020f12a30fc
plan_head_after: a78d8b377bf4e01734902fe8869fd3851b764894

tech-stack:
  added: []
  patterns: ["a gate rule that reads imports through scripts/lib/signature-leaf-scan.mjs with a planted self-test in a scratch project"]

key-files:
  created: []
  modified:
    - scripts/check-house-style.mjs
    - spec/behaviors/35-effect-ui.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "Reused signature-leaf-scan.mjs unchanged and the engine's existing under prefix form: no new scanner, no engine change"
  - "A specifier is compared whole (effect/ui or effect/ui/...), so effect/uikit is a different module, planted as accepted"
  - "The rule also lists .tst.ts files under the six roots (the shared collect() skips them), so a type test cannot reach effect/ui/internal unseen"
  - "effect-ui test files get the same non-literal-specifier refusal as src ('the same set')"
  - "Two plants beyond the plan's list (require, reference types, and html/testing in a test outside test/hydration/) so the plan's own rise-by-14 criterion holds and the allowance's negative is pinned"

requirements-completed: [EUI-03]

coverage:
  - id: D1
    description: "effect-ui-imports reads every module reach in core, http, react, testing src and effect-ui src and tests from the syntax tree and refuses effect/ui* outside the binding"
    requirement: EUI-03
    verification:
      - kind: other
        ref: "node scripts/check-house-style.mjs (exit 0, [effect-ui-imports-self-test] plants all agree); temporary packages/react/src plant refused with [effect-ui-imports]"
        status: pass
    human_judgment: false
  - id: D2
    description: "effect-ui-no-run-sync refuses runSync under packages/effect-ui/src/ with its own plants"
    requirement: EUI-03
    verification:
      - kind: other
        ref: "node scripts/check-house-style.mjs ([effect-ui-no-run-sync-self-test]); temporary packages/effect-ui/src plant refused"
        status: pass
    human_judgment: false
  - id: D3
    description: "BEH-QD-889 Pinned by, traceability row, CCR-QD-511 row; merge gate green"
    requirement: EUI-03
    verification:
      - kind: other
        ref: "bash spec/scripts/verify-traceability.sh --strict (PASS 21, FAIL 0); node scripts/spec-revise.mjs --check; pnpm check:pr (exit 0)"
        status: pass
    human_judgment: false

duration: 13min
completed: 2026-12-03
status: complete
---

# Phase QD-118 Plan 02: The effect-ui import rule Summary

**`effect-ui-imports` (syntax-tree reach reader over core, http, react, testing and effect-ui, 28 plants) and `effect-ui-no-run-sync` are in `scripts/check-house-style.mjs` before the package exists.**

## Performance

- **Duration:** 13 min
- **Started:** 2026-12-03T09:50:49Z
- **Completed:** 2026-12-03T10:03:58Z
- **Tasks:** 3
- **Files modified:** 4

## Accomplishments

- `effectUiImportRefusal` (a pure verdict), `listEffectUiFiles`, `effectUiImportPlants` and the scratch-project run through `runTypescriptChild(SIGNATURE_LEAF_SCAN, …)`; messages `[effect-ui-imports]`, `[effect-ui-imports-self-test]`, `[effect-ui-imports-scan]`. A header-doc paragraph states what it reads, where, and the `test/hydration/` allowance.
- `effect-ui-no-run-sync` as a `RULES` entry scoped by `under: "packages/effect-ui/src/"`, with `[effect-ui-no-run-sync-self-test]` line plants (3 refused, 2 accepted).
- BEH-QD-889 "Pinned by" paragraph, a filled traceability row, the CCR-QD-511 row extended; three documents revised.

## Plants

- `effectUiImportPlants`: 17 refused (effect-ui src: html, html/testing, kit export-from, type-only internal/x, Query deep path, `import(name)`, `from` then specifier on the next line, `await import(` with the specifier on the next line, `import("effect/ui/Query")` type, `require`, `/// <reference types>`; effect-ui tests: html outside `test/hydration/`, html/testing outside `test/hydration/`; `effect/ui` in each of core, http, react (`.tsx`) and testing src) and 11 accepted (`effect/ui`, `effect/ui/testing`, `effect/Effect`, `effect/http/HttpClient`, the four together, `@qadi/core`, html/testing under `test/hydration/`, `effect/ui` in a test, `effect/Effect` in core, `effect/uikit`, a comment and a string naming `effect/ui/html`).
- `grep -c "refused: true"`: 22 at the plan's base `372e44c9`, 24 at Task 2's base `a559c2aa`, 39 after Task 2 (rise of 15 over the task base, plan asked for at least 14).
- `grep -c "effect-ui-imports"` 6 (baseline 0); `grep -c "effect-ui-no-run-sync"` 5 (baseline 0).

## Real-file proof (temporary, deleted before commit)

`packages/react/src/EffectUiPlant.ts` holding `import { Query } from "effect/ui";` made `node scripts/check-house-style.mjs` exit 1 with:

```
packages/react/src/EffectUiPlant.ts:1  [effect-ui-imports] import of `effect/ui`: no effect/ui import outside @qadi/effect-ui (BEH-QD-889, AGENTS.md section 13a).
```

(`[no-named-effect-submodule-import]` fired on the same file too, as expected for that text.) Afterwards `git status --porcelain packages/react/src` printed nothing and `test -e` failed. A temporary `packages/effect-ui/src/Tmp.ts` with `Effect.runSync(program)` printed `[effect-ui-no-run-sync]` and was removed with its directory.

Mutation check (reverted): changing the accepted `effect/ui` plant to `effect/ui/html` printed
`"import { Query } from \"effect/ui/html\";\n"  [effect-ui-imports-self-test] the syntax-tree reading refused a planted `effect/ui` import in effect-ui src.`

## Task Commits

1. **Task 1: tracer, the import rule reads the real sources** - `a559c2aa` (feat)
2. **Task 2: full plants and runSync refusal** - `3153f1f0` (feat)
3. **Task 3: records** - `a78d8b37` (docs)

## Merge gate (`reports/118-02-check-pr.log`, last lines)

```
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

## Decisions Made

See `key-decisions` above. No existing budget, rule, plant or table was changed; only additions (one header paragraph, one rule entry, two plant blocks, one rule block).

## Deviations from Plan

**1. [Rule 2 - scope] Plant count raised above the plan's list**
- **Found during:** Task 2 (acceptance criterion: `refused: true` rises by at least 14)
- **Issue:** the plan's refused list yields 12 new lines over the two Task 1 plants already counted, short of 14.
- **Fix:** added a `require` plant, a `/// <reference types>` plant and an html/testing-in-a-test-outside-`test/hydration/` plant (the allowance's negative).
- **Files modified:** `scripts/check-house-style.mjs`
- **Committed in:** `3153f1f0`

**2. Reach-listing includes `.tst.ts`** (the shared `collect()` excludes them by design for cast rules); a small local lister is used, recorded in key-decisions. No existing code changed.

**Total deviations:** 2 (1 Rule 2, 1 note). **Impact:** none on the plan's contract; stricter coverage only.

## Issues Encountered

- `verify-traceability.sh --strict` takes about three minutes; it ran in the background once, its output was read when it finished.
- `actuals.tokens` is chars/4 over the added diff lines and is inflated by `spec-revise` rewriting long Change History rows.

## Known Stubs

None.

## Next Phase Readiness

- The package scaffold can start: any `effect/ui*` import outside the allowed set, in effect-ui or a sibling, fails `pnpm check` from its first commit; `runSync` in effect-ui src too.
- Note for the scaffold: once `packages/effect-ui/src` exists, `[module-state-scan]` needs it in a `packages/*/tsconfig.src.json` (seen with the temporary plant).

## Self-Check: PASSED

Modified files exist; commits `a559c2aa`, `3153f1f0`, `a78d8b37` are ancestors of HEAD; `pnpm check:pr` exit 0; `spec-revise --check` and `verify-traceability --strict` pass.

---
*Phase: QD-118-binding*
*Completed: 2026-12-03*
