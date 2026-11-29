# Phase 102 RED evidence (the regressions on the unchanged source)

phase_base: 2a13f6b00c58a7a3fa5304130cc64dc171240b37

`git diff "$PHASE_BASE" -- packages/core/src` is empty (checked before the run and again after it), so every failure below is
the base failing, not a fix half-applied. The regressions are the file's last three top-level describes, appended after the
existing `DecisionCache` describe; no existing line of the file was removed or edited (the diff against the base has no
removed line; one import, `effect/Hash`, was added).

Command (stdin closed, whole file, unfiltered):

    pnpm vitest run packages/core/test/DecisionCache.test.ts < /dev/null

Result: 49 tests, **7 failed, 42 passed**. Each failure is an assertion on the expected answer or count. There is no load,
import, type or fixture failure (the red window below reports none either). `tsc -p tsconfig.test.json --noEmit`, `oxlint`
and `scripts/check-house-style.mjs` are clean on the file.

semanticAssessment: each failing case executed and failed on the assertion the case names. In the three in-place cases the
second lookup is a hit on the first state's entry (the stored question holds the same object reference, so equality and the
cached hash see no change). The boxed-number resources are equal on the base (a boxed number has no own keys), so the second
ask is a hit; the two concurrent refused asks coalesce into one walk. The collision case reads the id one lookup compares,
and the base compares every stored question in the bucket. No case that was meant to be RED passes on the base.

Reading instrument chosen for the collision case: a counting getter. Each resource is an object literal whose `id` is a
`get id()` that increments a shared counter and returns the string, so `Equal.equals` and `Hash.hash` (which read the
property) are counted, and `canonicalKey` (which reads each own enumerable property through the same getter) will be too. A
`Proxy` was not used: the getter needs no trap and no `as`. The count, not a clock, is asserted.

## an object changed in place is a new question at the next lookup (ADR-QD-216)

3 failing.

- `a resource changed in place after an allow is checked again`
  policy `hasResourceAttribute("ownerId", eq(subjectId()))`, subject `u-1`, `doc = { id: "d1", ownerId: <u-1> }` changed to
  `"u-2"` between two lookups with one cache.
  Expected the second decision to be a denial; actual an allow (the stale entry was served).

      AssertionError: expected true to be false
      - Expected: false
      + Received: true
      ❯ test/DecisionCache.test.ts:1668:14   assert.isFalse(isAllowed(after));

- `a reused subject whose attributes object changes in place is checked again`
  a hand-built `AuthSubject` whose `attributes` is a held `{ tier: string }`, policy `hasAttribute("tier", eq(literal("gold")))`,
  `tier` set from `"gold"` to `"silver"` between two lookups.
  Expected a denial; actual an allow.

      AssertionError: expected true to be false
      ❯ test/DecisionCache.test.ts:1685:14   assert.isFalse(isAllowed(after));

- `a subject whose roles set gains a role in place is checked again`
  a hand-built subject whose `roles` `Set` is empty, policy `hasRole("admin")`, `admin` added to the same `Set` between two
  lookups.
  Expected an allow; actual a denial (the first answer was served).

      AssertionError: expected false to be true
      - Expected: true
      + Received: false
      ❯ test/DecisionCache.test.ts:1702:14   assert.isTrue(isAllowed(after));

## colliding keys do not make a lookup compare stored questions (ADR-QD-216)

1 failing.

- `the reads one further colliding lookup makes do not grow with the stored questions`
  The fixture's own checks pass on the base: 128 distinct ids (7 blocks of `aA`/`FF`) and one `Hash.hash({ id })` across all
  of them, and `cache.size` equals the number stored. One further colliding lookup then read the id this many times:

  | Stored questions (N) | Reads of `id` by one further lookup |
  | -------------------- | ----------------------------------- |
  | 16 | 33 |
  | 64 | 129 |

  Expected the count at 64 to equal the count at 16; actual it grew (about two reads per stored question plus one).

      AssertionError: one lookup read the id 33 times beside 16 stored questions and 129 beside 64: expected 129 to equal 33
      - Expected: 33
      + Received: 129
      ❯ test/DecisionCache.test.ts:1752:14   assert.strictEqual(large, small, ...)

## a question the key cannot read is walked unshared and reported as a miss (ADR-QD-216)

3 failing.

- `two resources holding different boxed numbers are two questions`
  `needsLookup` with the counting resolver, resource `{ n: new Number(1) }` then `{ n: new Number(2) }`.
  Expected two resolver calls; actual one (the second ask was a hit on the first).

      AssertionError: expected [ 'u-1:clearance' ] to deeply equal [ 'u-1:clearance', 'u-1:clearance' ]
      ❯ test/DecisionCache.test.ts:1785:14

- `a refused question asked twice at once is walked twice, each reported as a miss`
  two forks of `DecisionCache.getOrCompute(question)` for one question holding `{ n: new Number(1) }`, the first walk held
  open on a `Deferred` the resolver awaits, then released.
  Expected two resolver invocations and outcomes `["miss", "miss"]`; actual one invocation (the second ask coalesced onto the
  first). The assertion on the invocation count stops the test, so the outcomes are not reached.

      AssertionError: expected 1 to equal 2
      ❯ test/DecisionCache.test.ts:1816:14   assert.strictEqual(yield* Ref.get(invocations), 2);

- `a refused question asked twice reports two misses and no hit`
  two sequential asks of one question under `isolatedMetrics`, read with `Metric.value(decisionCacheLookupsTotal)`.
  Expected `miss` 2; actual 1 (the second ask was counted a hit).

      AssertionError: expected 1 to equal 2
      ❯ test/DecisionCache.test.ts:1835:14   assert.strictEqual(lookups.occurrences.get("miss"), 2);

## Kept pins that pass on the base

The 42 other tests in the file pass, among them (each by its existing title) the pins CONTEXT names as the kept list:

- equal but distinct subjects hit: `equal grants held in different Set objects still hit — not a HashSet, but Effect treats
  built-in Set structurally`, and `the same subject still hits, so the cache still caches`
- a reordered resource hits: `a resource whose keys differ in order is the SAME question`
- a `Date` beside its ISO string misses: `TWO DIFFERENT QUESTIONS NEVER SHARE A KEY`
- `undefined` is not absent: `an undefined-valued property is not an absent one`
- the `CountingRoles` subject hits: `a cache hit never runs evaluateNode at all, not even the leaf-level synchronous work`
- FIFO and `capacity: 0`: `evicts the oldest completed entry once exceeded, insertion order (FIFO)` and `capacity: 0 is a
  legal, degenerate cache that retains nothing`
- the race pin: `a joiner racing its owner's completion never recomputes the key, and FIFO stays exact`
- the clear-mid-compute pins: `a clear mid-compute is not undone by that compute finishing last, with the stale answer` and
  `a third ask made while the post-clear compute is still in flight coalesces onto it, not a third compute — the stale
  finalizer's inFlight removal is identity-checked`

## The red window on the base

`102-red-window.mjs` self-test: `self-test: 5 cases checked`, every case `ok`.

Command (stdin closed):

    node .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-red-window.mjs --open inplace,flood,refused packages/core/test/DecisionCache.test.ts < /dev/null

Exit 0. The report reads `Tests  7 failed | 42 passed (49)`, lists each of the seven failures under its key, none under
`OUTSIDE`, no `NO TESTS` and no `LOAD FAILURE` line, and ends:

    open: inplace :: 3 failing
    open: flood :: 1 failing
    open: refused :: 3 failing

Each key is closed by `102-05`: when `102-05-SUMMARY.md` exists in this directory the window stops opening it.
