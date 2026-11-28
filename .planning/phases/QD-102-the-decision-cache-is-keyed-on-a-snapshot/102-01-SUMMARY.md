---
phase: QD-102-the-decision-cache-is-keyed-on-a-snapshot
plan: 01
subsystem: testing
tags: [mutation-base, bench-workloads, key-cost-spike, decision-cache, id-reservation]
requires: []
provides:
  - "the seven spec ids the phase uses, reserved with scripts/next-id.mjs"
  - "the mutation base of DecisionCache, SharedComputation, Question and PortKey at phase_base (all four at 100)"
  - "ten bench workloads for the A/B gate (five new), committed and run on the base, with bench/workloads.txt"
  - "QUESTION_KEY_BOUND 65536 and the two-level storage shape, chosen from a measured spike"
affects: [102-02, 102-03, 102-04, 102-05, 102-06, 102-07, 102-08, 102-09, 102-10, 102-11]
tech-stack:
  added: []
  patterns:
    - "setup assertions in each bench block (allowed and keyable by canonicalKey), so a workload the new key refuses cannot pass for a hit"
key-files:
  created:
    - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-mutation.mjs
    - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-mutation-base.json
    - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/bench/workloads.txt
    - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-BENCH.md
  modified:
    - packages/core/bench/DecisionCache.bench.ts
key-decisions:
  - "the base was taken on the unchanged tree before any test, bench or source change, and committed alone"
  - "QUESTION_KEY_BOUND is 65536: ten times the larger of 348 (largest cached test question) and 4689 (the 64-row bench policy) is 46890, whose next power of two is the 65536 ceiling"
  - "storage shape is two-level, by the fixed rule: Ccomp(L3) - Ctwo is 436.9 ns against a 429.2 ns line (5% of T3 = 8583 ns); the margin is inside the bench timer's resolution and is stated as such"
requirements-completed: [CKEY-04, AX-02, AX-05]
phase_base: 2a13f6b00c58a7a3fa5304130cc64dc171240b37
plan_head_before: 2a13f6b00c58a7a3fa5304130cc64dc171240b37
plan_head_after: 5389c17b735604a3546acaca015fb6dccbe0dec7
commits: 3
ids: ADR-QD-216, CCR-QD-495, INV-QD-447, INV-QD-448, BEH-QD-842, BEH-QD-843, BEH-QD-844
QUESTION_KEY_BOUND: 65536
Storage shape: two-level
status: complete
actuals:
  tokens: 7056
  tasks: 3
  commits: 3
duration: 16min
completed: 2026-11-28
---

# Phase 102 Plan 01: Instruments Summary

**The phase's ids, the mutation base of the four key-path files, five new decision-cache bench workloads run on the base, a key-cost spike, `QUESTION_KEY_BOUND` 65536 and the two-level storage shape, all fixed before any `packages/*/src` edit.**

phase_base: `2a13f6b00c58a7a3fa5304130cc64dc171240b37`

ids: ADR-QD-216, CCR-QD-495, INV-QD-447, INV-QD-448, BEH-QD-842, BEH-QD-843, BEH-QD-844

The ids by position, as the later plans read them: A = ADR-QD-216 (the ADR), C = CCR-QD-495 (the CCR row), I1 = INV-QD-447 (a
cached answer is for the question as it stood at its lookup), I2 = INV-QD-448 (a lookup costs one bounded key walk and one
native probe; a refused question is walked unshared and reported a miss), B1 = BEH-QD-842 (the snapshot rule), B2 = BEH-QD-843
(the refusal path), B3 = BEH-QD-844 (the bound). Each is one past the highest the script reported (215, 494, 446, 841 on disk).

QUESTION_KEY_BOUND: 65536

Storage shape: two-level

## Accomplishments

- Ids reserved with `node scripts/next-id.mjs`, one kind per call in the plan's order (one ADR, one CCR, two INV, three BEH).
- Mutation base (Stryker, one invocation over the four files, exit 0, 291 mutants, 1 min 24 s): `DecisionCache.ts` 100,
  `SharedComputation.ts` 100, `Question.ts` 100, `PortKey.ts` 100, no open mutant. Recorded by `102-mutation.mjs record base` on a
  clean `packages` tree and committed alone, the first commit of the phase.
- Five `hit` workloads added to `DecisionCache.bench.ts` (an eight-attribute subject, an eight-field resource, a 64-row `rules`
  policy, a fresh-but-equal policy per lookup, a hit among 1,024 colliding resource ids). The five existing blocks and every
  existing line are unchanged (the diff has no removed line). Each new block asserts at setup that its question is allowed and has
  a `canonicalKey`; the colliding one that its 1,024 ids are distinct and its resources share one `Hash.hash`. `bench/workloads.txt`
  holds the ten keys. On the base the colliding workload costs 455 µs per lookup against 7.6 µs for a plain hit: the flooding
  defect, measured.
- `102-BENCH.md`: the base bench, the spike (every workload's `canonicalKey` cost and base key-path cost; composing and probing
  at 0.5, 2 and 8 KiB and at workload 8's length; the two-level probe), the bound and the storage shape, each with its rule.

## Task Commits

1. **Task 1: Reserve the ids and record the mutation base** - `55e3b831` (docs)
2. **Task 2: Add the five workloads, fix the workload list, run the bench on the base** - `a8d664e1` (test)
3. **Task 3: Run the key-cost spike, fix the bound and choose the storage shape** - `5389c17b` (docs)

**Plan metadata:** the commit that adds this file (docs: complete plan).

## Files Created/Modified

- `.planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-mutation.mjs` - `record base|close` and `compare` over the four files, copied from 101.1's with the group and the names changed
- `.planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-mutation-base.json` - the base at `phase_base`
- `.planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/bench/workloads.txt` - the ten keys the A/B gate reads
- `.planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-BENCH.md` - the base bench, the spike, the bound, the shape
- `packages/core/bench/DecisionCache.bench.ts` - five new workloads, a header paragraph for them, and an `assertKeyable` helper

## Decisions Made

- `QUESTION_KEY_BOUND` is 65536, by the plan's rule. The largest question key is 4,689 in the bench and 348 in every cached test
  question (1,289 lookups over the whole suite and the BDD suite, none refused).
- The storage shape is two-level, by the plan's rule, decided autonomously. The rule's margin (7.7 ns) is smaller than the bench
  timer's 41.7 ns resolution, which `102-BENCH.md` states; the difference exceeded the line in each of the spike's six runs.

## Findings for the plans that follow

- **The remainder's key walk has a floor above the base's key path.** `canonicalKey` of the four non-policy parts is about
  2.2 µs for the smallest subject (the base's hash and compare is 1.0 to 1.7 µs), and 4.7 to 5.0 µs for the eight-attribute
  subject and the eight-field resource (the base: 1.7 µs). Against whole lookups of 7.6 to 9.3 µs that is 7% to 12% over on the
  small workloads and about 40% over on those two, before any composed-key hashing. The A/B gate (plan 102-06) is likely to need
  CONTEXT's first remedy (a specialised encoder for the two fixed outer shapes, pinned equal to `canonicalKey`), and it has to be
  cheap on a subject's attributes and a resource's fields. A prediction from a spike, not a result.
- **The policy's key must be memoised, not just cheap.** `canonicalKey` of the 5-tuple on the 64-row policy is 68.9 µs against a
  whole base lookup of 8.6 µs. Workload 9 (a fresh policy per lookup) pays the policy's walk every time on both the base and the
  snapshot key (about 10.2 µs against 10.7 µs).
- No existing test expectation moved and none is expected: the instrumented full run found no cached test question the key refuses.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The plan's bench verify command prints no figures, and the plan's test command finds no test**
- **Found during:** Task 2 (and Task 3)
- **Issue:** `pnpm exec vitest bench --run <file>` ran and passed 10 of 10 but its default reporter prints no timings, so Task 3's
  per-workload minimum and p50 had no source. `pnpm vitest run packages` (Task 3's instrumented run) treats `packages` as a file
  filter and reports "No test files found".
- **Fix:** ran the bench file a second time with `--reporter=json --outputFile=<scratch>` (the way `ab.sh` reads a run) for the
  figures, and ran the whole suite with `pnpm exec vitest run`. Both are recorded in `102-BENCH.md`.
- **Files modified:** none beyond the plan's
- **Commit:** `5389c17b`

**2. [Rule 3 - Blocking] The scratch instrumentation had to reach the built `lib/` too**
- **Found during:** Task 3
- **Issue:** the other packages and the BDD suite load `@qadi/core` through `lib/index.js`, so a patch to `src/DecisionCache.ts`
  alone would not see their cached questions.
- **Fix:** patched `lib/DecisionCache.js` (gitignored build output) with the same probe, then restored it from a copy and
  checked `cmp` equal; `src/DecisionCache.ts` was restored with `git checkout -- <that file>`. `git status --porcelain -- packages` is empty.
- **Files modified:** none (both patches reversed)
- **Commit:** `5389c17b`

**Total deviations:** 2 auto-fixed (both Rule 3, tooling). **Impact:** none on the phase's design; the plan's two commands do not
do what its criteria assumed, and 102-BENCH.md says what was run instead.

## Issues Encountered

- The spike's minima come from a shared host with a load average of 9.8 to 24.8 (other sessions' `rustc` builds). The figures
  are minima over six runs and `102-BENCH.md` says so.
- The plan's second bench-run wording ("run once on the base") was run twice on the same unchanged tree, the first for the pass,
  the second for the figures; both are on the base.

## Known Stubs

None. No source file under `packages/*/src` was edited.

## Threat Flags

None. No network endpoint, auth path, file access or schema change.

## Self-Check: PASSED

- `102-mutation.mjs`, `102-mutation-base.json`, `bench/workloads.txt`, `102-BENCH.md`, `packages/core/bench/DecisionCache.bench.ts`: all FOUND.
- Commits `55e3b831`, `a8d664e1`, `5389c17b`: all FOUND (ancestors of HEAD).
- Task 1 criteria: the verify one-liner printed `2a13f6b0... 4`; the invocation line is in the script once; `phase_base` equals the parent of the commit; `git diff --stat "$PHASE_BASE" -- packages` is empty.
- Task 2 criteria: 10 `test("DecisionCache.getOrCompute` blocks (base 5); `workloads.txt` has 10 lines and every half is in the bench file (0 missing); 0 removed lines against the base; no requirement, decision, plan or phase id in the bench file; `git diff --stat "$PHASE_BASE"..HEAD -- packages/core/src` is empty; tsc over `tsconfig.test.json`, oxlint and `check-house-style.mjs` pass.
- Task 3 criteria: the verify one-liner printed `bench note ok 65536`; `git status --porcelain -- packages` is empty; no tracked file in the phase directory names the spike.
