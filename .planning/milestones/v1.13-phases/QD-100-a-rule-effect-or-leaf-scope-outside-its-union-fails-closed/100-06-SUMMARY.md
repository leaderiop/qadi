---
phase: QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed
plan: 06
subsystem: verification
tags: [mutation, structural-scan, merge-gate, closed-union]

requires:
  - phase: QD-100 plans 01 to 05
    provides: the base mutation record, the normalisers, the readers, the devtools remedies, the spec
provides:
  - 100-mutation-close.json, compared with the base at exit 0
  - the structural scan of the rule effect and leaf scope readers, classified
  - a green pnpm check:pr on the phase's last code commit
affects: []

phase_base: f97ff6cee1d2fc80df133f2ca5ffb7d14e91d083
plan_head_before: e50bdd25
plan_head_after: d0aef718bd5753934035316c2c3e8fd87f2c4a03

estimate:
  tokens: 120000
  tasks: 2
actuals:
  tokens: 3000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns:
    - "a closing plan measures with the base's exact invocations and fixes a scan miss in the file's own scope as fix(NNN-06)"

key-files:
  created:
    - .planning/phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-mutation-close.json
  modified:
    - packages/core/src/Explanation.ts

key-decisions:
  - "effectText reads effectiveEffect's result in both arms, so the plan's literal `effect.toLowerCase` count is 0 (rejected: leaving the guarded lower-casing and explaining the 1 hit away; the plan's verify command is a hard grep)."
  - "Check 6's grep was re-run with a PCRE lookbehind after BSD grep false-positived on `ADR-QD-213` titles (rejected: renaming eight titles that name no requirement, decision, plan or phase)."

requirements-completed: [AX-01, AX-04, AX-05, AX-08, EFFX-02]

duration: 12min
completed: 2026-11-27
status: complete
---

# Phase 100 Plan 06: Mutation close and merge gate Summary

**Every touched file's mutation score is at or above its base, the structural scan shows one normaliser per fact with no raw policy-effect or scope reader left outside evaluated plan rows, and `pnpm check:pr` exits 0.**

## Accomplishments

- Recorded `100-mutation-close.json` with the base's two invocations (`--ignorePatterns .claude` included), one at a time. `100-mutation.mjs compare` exits 0 and no test had to be added.
- Ran the eight scan checks; all hold (outputs below).
- `pnpm check:pr < /dev/null` exits 0: 18 of 19 steps (`pnpm mutation` is skipped on non-release PRs by design).

## Mutation compare (Task 1)

| File | Base | Close | Open at base | Open at close |
| ---- | ---- | ----- | ------------ | ------------- |
| `packages/core/src/Policy.ts` | 98.65 | 98.75 | 2 | 2 |
| `packages/core/src/ScopedLeaf.ts` | 100 | 100 | 0 | 0 |
| `packages/core/src/Walk.ts` | 95.24 | 95.24 | 13 | 13 |
| `packages/core/src/Predicate.ts` | 100 | 100 | 0 | 0 |
| `packages/core/src/Explanation.ts` | 98.7 | 99.13 | 3 | 2 |
| `packages/devtools/src/model/Remedies.ts` | 100 | 100 | 0 | 0 |

`compare` exit status 0. Both Stryker runs exited 0 (core 98.23 overall, devtools 100). `git diff --stat f97ff6ce..HEAD -- stryker.config.mjs stryker.devtools.mjs` is empty.

## Scan (Task 2)

`PHASE_BASE` = `f97ff6cee1d2fc80df133f2ca5ffb7d14e91d083`.

**1a.** `grep -rnE '(===|!==) "(Permit|Deny)"' packages/core/src packages/devtools/src` (comments removed): seven lines, the expected count.

| Hit | Classification |
| --- | -------------- |
| `Walk.ts:834` `effectiveEffect(decidingRule.rule.effect) === "Deny"` | the deciding branch, on the normaliser's result |
| `Lifecycle.ts:173` `decision._tag === "Deny"` | a decision's `_tag`, not a rule effect |
| `Predicate.ts:527`, `:530`, `:541` in `formulaFor` | plan rows: `compileTree` wrote their effect through `effectiveEffect`, the one constructor of a plan rule row |
| `Policy.ts:137` `effect === "Permit" ? "Permit" : "Deny"` | the normaliser itself |
| `Remedies.ts:396` `effectiveEffect(rule.effect) === "Permit"` | on the normaliser's result |

**1b.** `grep -rnE '\.effect (===|!==)' ...` (comments removed): two lines, as expected. `Predicate.ts:632` (`rule.effect === decisive`, the `RuleTable` run arm comparing a plan row already evaluated) and `PolicyTree.tsx:65` (`node.effect === undefined`, an `undefined` test).

**2.** `grep -c 'effect\.toLowerCase' packages/core/src/Explanation.ts` prints 0 after the fix below (it printed 1 before: see Deviations).

**3.** `grep -rnE '(===|!==) "(Resource|Any)"' ...` (comments removed): five lines, as expected.

| Hit | Classification |
| --- | -------------- |
| `ScopedLeaf.ts:46` `leaf.scope !== "Any"` | the one scope test (`isResourceScoped`) |
| `LeafNeeds.ts:227` `need.own === "Resource"` | a port need's own row, not a leaf scope |
| `PortAccess.ts:484` `isAnyActedLeaf` | pinned to `!isResourceScoped`; file unedited |
| `Catalogue.ts:65` `node.kind === "Any"` | an inspect node's kind |
| `PortReading.ts:67` `call.scope === "Any"` | the span literal; file unedited |

**4.** Non-comment `effectiveEffect(` counts: `Walk.ts` 2, `Predicate.ts` 1, `Explanation.ts` 2, `Remedies.ts` 1. `export const effectiveEffect` once (`Policy.ts:136`); `export const isResourceScoped` once (`ScopedLeaf.ts:46`).

**5.** `git diff --quiet f97ff6ce..HEAD -- packages/core/src/PortAccess.ts packages/devtools/src/model/PortReading.ts` exits 0.

**6.** Titles: no added test title names `EFFX-`, `AX-0`, a CONTEXT `D-nn`, `Phase 100` or a `100-0n` plan id. The plan's literal grep false-positives on the eight added titles ending `(ADR-QD-213)` (macOS BSD `grep -E` treats the `^` alternative inside `(^|[^A-Za-z])` as matching mid-line, so `D-2` of `QD-213` matched). Re-run with a PCRE lookbehind (`(?<![A-Za-z])D-[0-9]`) and again with the caret alternative dropped, it prints nothing (exit 1 both times). ADR-QD-213 is a decision record id the plan does not forbid.

**7.** `git log --format=%s f97ff6ce..HEAD | grep -iE 'version packages|chore\(release\)'` prints nothing (exit 1).

**8.** `pnpm check:pr < /dev/null`: exit status 0 on `d0aef718`. Last lines:

```
[run-check 18/18] pnpm surface:self-test
surface-diff self-test: 25 passed
run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit 0
```

Coverage: 7241 tests passed, statements 99.68%, branches 98.78%, functions 99.61%, lines 99.84%; BDD 568 passed; `spec:verify:strict` PASS 21 FAIL 0 SKIP 0.

## Deviations from Plan

**1. [Rule 1 - Bug] Core rendering still held one `effect.toLowerCase`**
- **Found during:** Task 2 scan, before the mutation run.
- **Issue:** `Explanation.ts` `effectText` lower-cased the raw effect after its `isRuleEffect` guard. The value is a closed-union member there, so it is not a wrong read, but the plan's verify command (`effect\.toLowerCase` count 0) and criterion 2 require no raw lower-casing.
- **Fix:** read `effectiveEffect(effect)` first and lower-case its result in both arms; output is identical for an in-union value. The Explanation suite (62 tests) passes. The Stryker run begun before the edit was killed and the core group re-run on the edited tree, so the close measures the final code.
- **Files modified:** `packages/core/src/Explanation.ts`
- **Commit:** `986d2bef`

**2. [Verification instrument] Check 6's grep false-positive** (see check 6 above). No code change.

Otherwise the plan ran as written. No test was needed: no file fell below its base.

## Decisions Made

- Autonomous: fix the one raw lower-casing in the file rather than explain it, because the plan's verify is a literal count and the change is output-neutral.
- EFFX-02 (flagged assumption, taken as stated by the plan): "one normaliser per fact" is structural; checks 1 to 4 stand in for it. Both normalisers are declared once and every named reader goes through them. A reader added later outside the scanned paths (`packages/core/src`, `packages/devtools/src`) would escape it.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `100-mutation-close.json` FOUND; `compare` exit 0.
- Commits `986d2bef` (fix) and `d0aef718` (close record) are ancestors of HEAD.
- `PortAccess.ts` and `PortReading.ts` unedited since `f97ff6ce`.
