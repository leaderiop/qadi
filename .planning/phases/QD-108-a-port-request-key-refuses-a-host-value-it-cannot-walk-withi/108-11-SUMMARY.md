---
phase: QD-108-a-port-request-key-refuses-a-host-value-it-cannot-walk-withi
plan: 11
subsystem: mutation
tags: [stryker, mutation-close, port-key, question-key]
requires: ["108-09", "108-10"]
provides:
  - "all six touched files close at 100, equal to their base; compare and fresh exit 0"
  - "five killing rows for the review fixes' arithmetic, comparator, length and listing"
affects: [108-12]
key-files:
  created:
    - .planning/phases/QD-108-a-port-request-key-refuses-a-host-value-it-cannot-walk-withi/108-mutation-close.json
    - .planning/phases/QD-108-a-port-request-key-refuses-a-host-value-it-cannot-walk-withi/108-mutation-fresh.json
  modified:
    - packages/core/src/PortKey.ts
    - packages/core/test/PortKey.test.ts
    - packages/core/test/Question.test.ts
key-decisions:
  - "Orchestrator decision (autonomous run): change-code, for the three mutants no input could tell from the code"
  - "toLength keeps a NaN branch-free floor as `Math.floor(claimed) || 0`, because a bare NaN length would poison the slot tally"
requirements-completed: []
duration: 55 min
completed: 2026-11-29
status: complete
commits: 4
plan_head_before: 66c7fb81
plan_head_after: 08fba8b56a6b0afedd4b3a4c78c053f7b1f837bc
actuals:
  tokens: 6000
  tasks: 3
  commits: 4
---

# Phase 108 Plan 11: The mutation close Summary

Every touched file closes at 100, equal to its base, and `compare` and `fresh` both exit 0 with no argued equivalent and no
re-baseline.

## Scores

| File | Base | First close | Final close |
| ---- | ---- | ----------- | ----------- |
| `PortKey.ts` | 100 | 95.60 (14 open) | 100 |
| `PortDerivation.ts` | 100 | 100 | 100 |
| `CustomPredicate.ts` | 100 | 100 | 100 |
| `PortDescription.ts` | 100 | 100 | 100 |
| `Question.ts` | 100 | 99.54 (1 open) | 100 |
| `Capture.ts` | 100 | 100 | 100 |

`fresh`: no open mutant on an added line (PortKey.ts 162 mutants on 223 added lines). `close_head` is `475bfa16`. The
base file, both Stryker configs and every source file carry no re-baseline and no `Stryker disable`. Each Stryker run
was one of the scorer header's two invocations, run alone with `ps` clear on two checks 3 s apart.

## Commits

- `723de879` test(108-11): the walk's count refusals, its name order and a part's single key listing
- `3e6b503f` docs(108-11): the mutation close, with three argued equivalents holding PortKey.ts below its base
- `475bfa16` refactor(108-11): the walk lists an object's keys in one loop and takes a length without a branch
- `08fba8b5` docs(108-11): the mutation close holds every touched file at its base

## Killing tests (new rows, no existing row edited)

`packages/core/test/PortKey.test.ts`, three describes at the end:
- an array or an object whose slots pass the limit is refused at the container with path `[]` (kills `2 - length`,
  `2 - keys.length` and the `refused !== undefined` mutants; the earlier 2^32 - 1 row read the same path either way);
- a claimed length of 2^32 is `Unreadable` with "Invalid array length", at any limit, and 2^32 - 1 is walked on to its
  first element (kills `> MAX_ARRAY_LENGTH` as `false` and `>=`, and the message literal that had no coverage);
- the object frame's comparator, captured by a spy on `Array.prototype.toSorted`, answers -1, 1 and 0 (kills the five
  `byCodeUnit` mutants).

`packages/core/test/Question.test.ts`, one describe at the end: a Date among a subject's and a resource's values leaves
each part listed exactly once through `Reflect.ownKeys` (kills the `walked` block mutant at `Question.ts:263`).

## Orchestrator decision (autonomous run): change-code

After the killing tests, three mutants in `PortKey.ts` survived and were argued equivalent in a first
`108-mutation-equivalent.json`: `toLength`'s `claimed >= 0` (only -0 against 0), and `.filter` / its predicate on the
object's own keys (the symbol check had already refused any non-string). `compare` counted them as open, so it exited 1
with PortKey.ts at 99.06 against 100, and the plan's owner checkpoint was returned. The orchestrator then decided
`change-code` autonomously (this is not an owner answer). Applied:

- The `some` + `filter` pair is one loop over the single `Reflect.ownKeys(child)` listing: it refuses with
  `unkeyable("symbol-key", brandOf(child))` at the first non-string and otherwise pushes the key. Listing and order are
  unchanged.
- `toLength` is `Math.max(0, Math.min(Math.floor(claimed) || 0, Number.MAX_SAFE_INTEGER))`.
- `108-mutation-equivalent.json` was removed (`git rm`) because none of its entries matched a mutant any more.

### Deviations from Plan

**1. [Rule 1 - Bug] `toLength` keeps a `|| 0` floor for NaN**
- **Found during:** the change-code step.
- **Issue:** the decision wrote `Math.max(0, Math.min(Math.floor(claimed), MAX_SAFE_INTEGER))` with no NaN handling, on the
  premise that `hold` skips non-positive slots. It does not: `hold` does `held += slots`, so a NaN length makes `held`
  NaN and the slot tally never refuses again. The existing row `a length that coerces to NaN leaves the slot tally
  counting` failed on that form (`expected { _tag: 'Over', path: [ 1, 9 ] } to deeply equal …`).
- **Fix:** `Math.floor(claimed) || 0` maps NaN and -0 to 0 before the clamp. No existing assertion moved; the -0 mutant
  and the NaN mutant no longer exist, and a `||` to `&&` or `Math.max` to `Math.min` mutant is killed by any positive
  length.
- **Files modified:** `packages/core/src/PortKey.ts`
- **Commit:** `475bfa16`

### Output equality check

A fast-check comparison of the walk at commit `3e6b503f` against the working tree: 20,000 plain runs and 20,000 wide
runs (7,496 and 7,510 refusals), 0 differences. A targeted script over lying lengths (NaN, -0, 0, -1, 2.5, 3,
Infinity, -Infinity, 2^32 - 1, 2^32, 2^53, `"3"`, `"x"`, `undefined`, `null`, `true`, 1e-9), symbol-keyed and proxied
objects, each with ten limits: 1,044 runs, 0 differences. After the change: `pnpm vitest run packages/core` 92 files /
3,572 tests passed, `pnpm typecheck` and `pnpm lint` clean (the only warning, an unused `FILES` in the phase scorer, is
not in shipped code).

## Finding for the milestone audit

Three rows in `packages/core/test/Question.test.ts` (the ones that spy `Object.getOwnPropertyNames` and assert no call
on the subject or resource: "writes a subject and a resource that are plain without the walk's own listing of their
keys", "hands a Date in the subject's attributes to the plain walk alone, and writes the rest itself", and the limit
row's `getOwnPropertyNames` count) no longer see any call, because the plain walk now lists with `Reflect.ownKeys`, so
they pass whatever the encoder does. They are left unedited. The new row above covers that path. This is why the
`walked` mutant at `Question.ts:263` survived until it was added.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `108-mutation-close.json` and `108-mutation-fresh.json` exist; `108-mutation-equivalent.json` is deleted.
- Commits `723de879`, `3e6b503f`, `475bfa16` and `08fba8b5` are ancestors of HEAD.
