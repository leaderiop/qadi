---
phase: QD-123-presets-and-production
plan: 03
subsystem: house-style
tags: [house-style, syntax-tree-scan, globals, symbol-for, threat-mitigation]
status: complete

requires:
  - phase: QD-123-presets-and-production
    provides: "ADR-QD-245 and INV-QD-483 (plan 01's ledger)"
provides:
  - "`no-global-write`: a house-style rule refusing a write to a property of a global object and any `Symbol.for` call in `packages/*/src`, with no budget"
  - "`scripts/lib/global-write-scan.mjs`: the syntax-tree reading, run as a child under a timeout"
affects: [123-04 to 123-21]

actuals:
  tokens: 9000
  tasks: 2
  commits: 2
plan_head_before: 83ace9c7adcf0d710b72c8c7ecfdf28426b35aa3
plan_head_after: aba83b577a9eff1f83fa0f98d2afd92b189f8eeb

tech-stack:
  added: []
  patterns:
    - "A scope-aware syntax scan without the checker: a stack of declared-name sets, pushed per source file, block, function, catch clause, loop and named class expression"

key-files:
  created:
    - scripts/lib/global-write-scan.mjs
  modified:
    - scripts/check-house-style.mjs

key-decisions:
  - "`++`, `--`, destructuring targets, `for...in`/`for...of` variables and `Reflect.deleteProperty` are refused beside the forms the plan names, because each is a write to a global's property by another syntax (decided autonomously)"
  - "`document`, `Object`, `Reflect` and `Symbol` are not checked for shadowing; only `globalThis`, `window`, `self` and `global` are (decided autonomously)"

requirements-completed: [DVPRE-03]

coverage:
  - id: D1
    description: "A write to a property of a global object, and any `Symbol.for` call, in package source fails the house-style gate; the real tree passes with no budget"
    requirement: DVPRE-03
    verification:
      - kind: other
        ref: "bash -c 'node scripts/check-house-style.mjs' < /dev/null (877 files clean; temporary `globalThis.__x = 1;`, `Object.assign(window, {});` and `Symbol.for(\"a\")` lines in packages/devtools-ui/src/ToggleKey.ts each printed a [no-global-write] line, then were reverted)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The rule proves it can see each form every run, and a shadowed binding passes"
    requirement: DVPRE-03
    verification:
      - kind: other
        ref: "45 plants in `globalWritePlants`: 34 forms and 11 controls; changing one expectation printed [no-global-write-self-test] for it"
        status: pass
    human_judgment: false
---

# Phase 123 Plan 03: The no-global-write house-style rule Summary

**`no-global-write` reads every `packages/*/src` file through TypeScript's own parse and refuses a write to a property of `globalThis`, `window`, `self`, `global` or `document.defaultView` (assignments of every operator, `++`/`--`, `delete`, destructuring and loop targets, six object-writing calls) and any `Symbol.for` call, with 45 plants and controls proved on every run and no budget.**

Duration: about 25 min. 2 tasks, 2 commits, 2 files (1 created, 1 modified). No file under `packages/` changed.

## Tasks

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 (tracer) | 4d99a88df | `global-write-scan.mjs` reading `globalThis` property assignments; the `no-global-write` block with its plant, `[no-global-write-self-test]` and `[no-global-write-scan]` lines |
| 2 | aba83b577 | every form and target, `Symbol.for`, scope-aware shadowing, 34 form plants and 11 controls |

The tracer gate: `<verify>` passed end to end (877 files clean) and the proof edit (`globalThis.__x = 1;` appended to `packages/devtools-ui/src/ToggleKey.ts`) printed `ToggleKey.ts:59  [no-global-write]`, then was reverted before the commit. Task 2's proof did the same for `Object.assign(window, {})` and `Symbol.for("a")`.

## What the rule does

- Walk: `collect` over `packages/*/src` (not `features/step-definitions`, not tests); a walk that finds no file fails with `[no-global-write-scan]`, as does a scan that cannot run.
- Targets: free identifiers `globalThis`, `window`, `self`, `global`, and `document.defaultView` (dotted or element access, at any depth; `window.a.b = 1` is refused).
- Free means no enclosing scope declares the name: parameters, `var` (hoisted to its function), `let`/`const`, function, class, enum, namespace and import names, a function expression's own name, `catch` bindings and loop variables. `self` is a parameter name across `packages/core/src`, and the real tree passes.
- Not read, stated in the scan's header: an alias of a global, a computed key or method, a `declare`d global, anything only the checker can find.

## Deviations from Plan

**1. [Rule 2 - Missing critical functionality] Extra write forms refused.** Found during Task 2. The plan names assignment, `delete` and five calls. `globalThis.x++`, `--window.x`, `[globalThis.a] = [1]`, `({ k: window.b } = o)`, `for (globalThis.k of ks)` and `Reflect.deleteProperty(globalThis, "x")` write a global's property by other syntax and would walk past the rule, so each is refused and has a plant. Files: `scripts/lib/global-write-scan.mjs`, `scripts/check-house-style.mjs`. Commit aba83b577.

**2. [Process] The `git diff --stat <123-01-base.sha> -- packages` criterion of Task 2 is not empty.** Plan 02, which ran before this one, changed four files under `packages/` after that base. Measured from this plan's own start (`83ace9c7a`), the diff of `packages` is empty, which is what the criterion means.

**Total deviations:** 1 auto-added (Rule 2), 1 criterion read against this plan's own base. **Impact:** none on later plans.

## Owner-approved expectation changes

None. No existing test, RED, characterization or value-pin expectation was touched.

## Known Stubs

None.

## Threat Flags

None. T-123-08 is mitigated (every write form and `Symbol.for` refused, a plant per form each run). T-123-16: the empty walk, a failed scan and a plant not found each print a failure line and exit 1, shown by changing two expectations and seeing both self-test lines. T-123-SC: nothing installed.

## Self-Check: PASSED

- Files exist: `scripts/lib/global-write-scan.mjs`, this SUMMARY.
- Commits 4d99a88df and aba83b577 are ancestors of HEAD; `git rev-list --count 83ace9c7a..HEAD` was 2 before this SUMMARY.
- `bash -c 'node scripts/check-house-style.mjs' < /dev/null` exits 0: 877 files clean, no `[no-global-write]`, `[no-global-write-self-test]` or `[no-global-write-scan]` line.
- `git status --short packages` prints nothing; `grep -c "no-global-write" scripts/check-house-style.mjs` is well above three.
