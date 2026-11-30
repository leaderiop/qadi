---
phase: QD-98-one-leaf-read-keyed-by-leaf-tag
plan: 01
subsystem: testing
tags: [stryker, mutation, scorer, base-record, core, coverage]

requires:
  - phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
    provides: the two-group scratch-config mutation scorer this one is ported from
provides:
  - "98-mutation.mjs: the phase scorer (core in two groups over nine files, the close rule, EQUIVALENT, the verdict-dependent static pooling, coverage for core and http, check and landed modes, a self-test of 227 planted cases)"
  - "98-mutation-base.json: the mutation base of the nine core files, normal and static, measured on the unchanged tree"
affects: [98-02, 98-03, 98-04, 98-12, 98-14, 98-18, 98-19]

phase_base: 1e791b0316ed1472d651d7ee6d9732e75dd9cf97
plan_head_before: 1e791b0316ed1472d651d7ee6d9732e75dd9cf97
plan_head_after: 91b5875232e660fde54911ac9796ff3e95a6b102
base_record: "91b58752 docs(98-01): record the mutation base"

estimate:
  tokens: 115000
  tasks: 2
actuals:
  tokens: 46600
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["scratch Stryker config spreading the committed config, hashed in EXACT", "static group per file, pooled over PortAccess/Walk/Predicate only when the committed verdict reads lands", "untouched files close equal to their base"]

key-files:
  created:
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-mutation.mjs
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-mutation-base.json
  modified: []

key-decisions:
  - "SURFACE_TOTAL is 951, the surface-diff snapshot's own total, and not gate 13's 946: the snapshot counts the five names @qadi/devtools and @qadi/devtools/react share twice (the same split 97 recorded as 948 against 943)"
  - "verdictOf answers lands, rejected, none or malformed; compare fails on malformed (two verdict commits, or no single verdict line of the pinned form), and pools only on lands"
  - "the static group is compared strictly per file, with no removed-killed-mutant allowance, so a move between files reads as a fall unless the verdict pools them; the normal group keeps the removed-killed allowance"
  - "a mutant on a line naming leafName is never explained by EQUIVALENT, and an entry naming such a line fails on its own"
  - "run refuses to start while another Stryker or vitest bench run is in progress, of any checkout, and says to wait; it never signals that process"
  - "the base files are checked in their stated order, not only as a set"

requirements-completed: []
requirements-addressed: [WX-05]

duration: 20 min
completed: 2026-11-29
status: complete
---

# Phase 98 Plan 01: the mutation base and its scorer Summary

**The phase scorer (`98-mutation.mjs`, core in two groups over nine files, a static comparison pooled only on a committed `verdict: lands`, the untouched-equals-base rule) and the mutation base of the nine core files, measured on the unchanged tree and committed first.**

## Accomplishments

- Ported `97-mutation.mjs`. Deltas: one mutated package (`core`) over D-21's nine files in order; a coverage-only `http` entry (floor 90, no touched file, never mutated); `run <side> <group>` with no package argument; the invocations spelled out literally in `EXACT`; `verdictOf()` reading the `verdict:` line of `98-BENCH.md` at the `docs(98-13)` commit; the static group compared per file, pooled over `PortAccess.ts`, `Walk.ts` and `Predicate.ts` only on `lands`; an untouched file must close equal to its base in both groups; a `leafName` survivor is never equivalent; `RENAMED` empty; the surface base checks `MissingResourceId` under `@qadi/core` and `MissingResourceIdResponse` under `@qadi/http`.
- `stryker.config.mjs` was not edited. The scratch template is byte-identical to 97's core template (`config_sha` `2faea187…85ea6`).
- Measured the base in scratch clones of `phase_base`, one run after the other: normal 1 min 18 s, static 7 min 3 s. No other Stryker or bench process ran during either run (`pgrep` found none before each start, and the scorer checks itself).
- `check base` passed before the commit; `landed base` passes after it. `--self-test` ends `self-test: 227 passed`; oxlint exits 0.
- Smoke test on a throwaway clone, outside the tree: `compare` with a close equal to the base exits 0 (the untouched rule holds, neither `EQUIVALENT` entry is stale, `verdict` answers `none`). The same close with one killed Walk.ts mutant turned Survived exits 1 with the fall, the new mutant and the untouched-file difference.

## base_record

`phase_base` is `1e791b0316ed1472d651d7ee6d9732e75dd9cf97`. It descends from `96e3c47a` with nothing outside `.planning/` changed, and `packages/` equals `f890aa5b`. The branch is `arch-wave-17`. The record is committed as `91b58752 docs(98-01): record the mutation base`, a child of `phase_base`. It holds exactly the scorer and its record, with the one trailer.

| File | Group | Killed | Survived | NoCoverage | Timeout | Ignored | Valid |
| ---- | ----- | -----: | -------: | ---------: | ------: | ------: | ----: |
| PortAccess.ts | normal | 51 | 0 | 0 | 0 | 24 | 51 |
| ScopedLeaf.ts | normal | 11 | 0 | 0 | 0 | 2 | 11 |
| PortDescription.ts | normal | 16 | 0 | 0 | 0 | 11 | 16 |
| Errors.ts | normal | 1 | 0 | 0 | 0 | 35 | 1 |
| DecisionHistory.ts | normal | 74 | 0 | 0 | 0 | 48 | 74 |
| SignatureHistory.ts | normal | 109 | 1 | 0 | 0 | 37 | 110 |
| RelationshipResolver.ts | normal | 29 | 0 | 0 | 0 | 38 | 29 |
| Walk.ts | normal | 260 | 11 | 2 | 0 | 27 | 273 |
| Predicate.ts | normal | 282 | 0 | 0 | 0 | 22 | 282 |
| PortAccess.ts | static | 74 | 1 | 0 | 0 | 0 | 75 |
| ScopedLeaf.ts | static | 13 | 0 | 0 | 0 | 0 | 13 |
| PortDescription.ts | static | 27 | 0 | 0 | 0 | 0 | 27 |
| Errors.ts | static | 36 | 0 | 0 | 0 | 0 | 36 |
| DecisionHistory.ts | static | 119 | 0 | 0 | 0 | 0 | 119 |
| SignatureHistory.ts | static | 143 | 1 | 0 | 0 | 0 | 144 |
| RelationshipResolver.ts | static | 63 | 1 | 0 | 0 | 0 | 64 |
| Walk.ts | static | 287 | 11 | 2 | 0 | 0 | 300 |
| Predicate.ts | static | 304 | 0 | 0 | 0 | 0 | 304 |

All files are under `packages/core/src/`. `Valid` counts Killed, Timeout, Survived and NoCoverage. Neither group has a Timeout mutant; 97's static base had ten.

Open mutants, by line text and mutator:

- Both groups: `SignatureHistory.ts:409` `row.resourceId === undefined ? undefined : makeResourceId(row.resourceId),` ConditionalExpression -> `false` (Survived). This is 97's first `EQUIVALENT` entry, present at the base.
- Both groups, `Walk.ts`. NoCoverage: `:432` `: deny("Obliged", child.reason ?? "the obliged policy denied", [child]),` StringLiteral -> `""`, and `:484` `return deny("AllOf", trace.reason ?? "a required policy denied", fold.children);` StringLiteral -> `""`. Survived, ArithmeticOperator `depth + 1` -> `depth - 1` on nine lines (`:405`, `:420`, `:438`, `:554`, `:574`, `:688`, `:702`, `:783`, `:806`): `evaluateNode(policy.policy, request, depth + 1),` (three lines), `yield* evaluateNode(child, request, depth + 1),` (two), `(child) => Effect.exit(evaluateNode(child, request, depth + 1)),` (two), `const trace = yield* evaluateNode(rule.condition, request, depth + 1);` and `evaluateNode(rule.condition, request, depth + 1),`. Survived, ObjectLiteral -> `{}` on two lines (`:703`, `:810`): `{ concurrency: request.concurrency },`.
- Static only: `PortAccess.ts:315` `need: "Always",` StringLiteral -> `""` (Survived; 97 measured it as Timeout). This is 97's second `EQUIVALENT` entry, present at the base.
- Static only: `RelationshipResolver.ts:130` `>()("qadi/RelationshipResolver") {` StringLiteral -> `""` (Survived).

`static_survivors` lists exactly the static rows above: `PortAccess.ts:315`, `SignatureHistory.ts:409`, `RelationshipResolver.ts:130` and Walk.ts's thirteen.

`close_clean` is `ScopedLeaf.ts`, `PortDescription.ts`, `Errors.ts`, `DecisionHistory.ts` and `Predicate.ts`. `PortAccess.ts`, `SignatureHistory.ts`, `RelationshipResolver.ts` and `Walk.ts` hold an open mutant at the base, so they are not close-clean.

Ignored mutants of the normal group, by file, as mutator kinds:

| File | Ignored | Mutators |
| ---- | ------: | -------- |
| `PortAccess.ts` | 24 | ArrowFunction, StringLiteral, ObjectLiteral |
| `ScopedLeaf.ts` | 2 | ArrowFunction |
| `PortDescription.ts` | 11 | ArrowFunction, ObjectLiteral |
| `Errors.ts` | 35 | StringLiteral, ObjectLiteral, ArrowFunction |
| `DecisionHistory.ts` | 48 | ArrayDeclaration, StringLiteral, BlockStatement, ObjectLiteral, ArrowFunction |
| `SignatureHistory.ts` | 37 | StringLiteral, ArrowFunction, ArrayDeclaration, ObjectLiteral |
| `RelationshipResolver.ts` | 38 | ArrayDeclaration, StringLiteral, ArrowFunction, ObjectLiteral |
| `Walk.ts` | 27 | ArrayDeclaration, ArrowFunction, ObjectLiteral |
| `Predicate.ts` | 22 | ObjectLiteral, StringLiteral, ArrowFunction |

The line text of each is in `98-mutation-base.json` under `packages.core.groups.normal.files.<file>.ignoredMutants`.

Unmeasured by this scorer (recorded in `unmeasured_why`, which names no source file): `packages/http/src` (not touched; `stryker.http.mjs` is the committed gate's), `packages/core/test`, `packages/http/test`, `features`, `packages/core/bench/Evaluate.bench.ts`, `scripts`, `stryker.config.mjs`, `AGENTS.md`, `spec`, `.changeset` and the upgrade guide.

No Stryker process from another checkout (`qadi-audit-fixes`) was running during either run.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The surface base total is the snapshot's 951, not 946**
- **Found during:** Task 2, while writing `surfaceReasons`.
- **Issue:** the plan states the surface record's total as 946. That is gate 13's figure (`check-api-surface.mjs`: "946 export(s) documented across 9 package(s)"). `surface-diff.mjs snapshot` of the current build totals 951, because it counts the five names `@qadi/devtools` and `@qadi/devtools/react` share once per entry point. 97 hit the same split (948 snapshot against 943 for gate 13). A `landed surface-base` pinned at 946 would fail plan 02's correct record.
- **Fix:** `SURFACE_TOTAL = 951`, with a comment naming both figures. The snapshot ran read-only against the built `lib/` on the unchanged tree, and its output was written under the scratch root and deleted.
- **Files modified:** `98-mutation.mjs` (before its commit)
- **Commit:** 91b58752

**2. [Rule 2 - Missing] The base files are checked in their stated order**
- **Found during:** Task 1.
- **Issue:** the plan states the nine files in a fixed order. 97 compared the record's file keys as a sorted set.
- **Fix:** `baseRecordReasons` compares the keys in order. This is self-tested.
- **Commit:** 91b58752

**Total deviations:** 2 auto-fixed, both inside the scorer before its commit. **Impact:** none on the base record. Plan 02 must expect 951 as the surface snapshot's total; 946 stays gate 13's figure.

### Plan wording kept as written, noted for later plans

- Task 1 and Task 2 share one commit by the plan's own design. The Task 2 modes were written with Task 1's, before any Stryker run, so the template and `EXACT` the base was measured under are the committed ones. Nothing was re-measured or edited after the base.
- The orchestrator said to run Stryker in the foreground. Each run was started detached under `nohup` with stdin closed, then waited on in the foreground by a bounded `pgrep` loop. Each call stayed under the 10-minute tool limit, nothing else ran, and the scorer itself refuses an overlapping start.
- The static group is compared strictly, per file or per pool, with no allowance for removed killed mutants. The planted case in the plan needs this: a move between `PortAccess.ts` and `Walk.ts` must fail per file under `rejected`. On a rejection, a slice commit that deletes killed static mutants from a file that also holds an open one (`PortAccess.ts`, `SignatureHistory.ts`, `RelationshipResolver.ts`) reads as a fall, unless the open one is named in `EQUIVALENT`. The pooled valid count already drops a named survivor.

## Effect-native module check

Not applicable. The scorer is a `.planning/` Node script outside `packages/*/src`, like 97's.

## Threat Flags

None. No network, auth or file-access surface outside scratch directories under `$TMPDIR/qd98`.

## Known Stubs

None.

## Heads-up for plans 12, 14 and 18

- `RelationshipResolver.ts:130`'s static survivor (the `qadi/RelationshipResolver` tag string) is on a line the slice is not expected to change. If plan 12 rewrites that class header, the survivor sits on a changed line and fails the close. It would then need a test that kills it, or an `EQUIVALENT` entry with a reason.
- Walk.ts holds thirteen open mutants in both groups at the base. They stay allowed only while their lines are unchanged. On a pass, plan 14 edits `Walk.ts`, and a `depth + 1` call it rewrites moves onto a changed line, where it fails unless killed.
- `close_clean` holds `ScopedLeaf.ts`, `PortDescription.ts` and `Errors.ts`, which the slice edits. Any open mutant there at the close fails, including a Timeout.

## Self-Check: PASSED

- `98-mutation.mjs` and `98-mutation-base.json` exist. `91b58752` is an ancestor of HEAD and the first plan commit after `phase_base`.
- `node 98-mutation.mjs check base` and `landed base` exit 0. `--self-test` ends `self-test: 227 passed`. oxlint exits 0.
- `stryker.config.mjs` is byte-identical to HEAD. No `.stryker-tmp/` or `.vitest/` is left, and no scratch file is in the repository. The clean-tree status prints nothing.
