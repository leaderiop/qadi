---
phase: QD-108-a-port-request-key-refuses-a-host-value-it-cannot-walk-withi
reviewed: 2026-11-29T18:30:00Z
depth: deep
files_reviewed: 18
files_reviewed_list:
  - packages/core/src/PortKey.ts
  - packages/core/src/PortDerivation.ts
  - packages/core/src/CustomPredicate.ts
  - packages/core/src/PortDescription.ts
  - packages/core/src/Question.ts
  - packages/devtools/src/model/Capture.ts
  - packages/core/test/PortKey.test.ts
  - packages/core/test/PortKeyAbort.test.ts
  - packages/core/test/portKeyChild.ts
  - packages/core/test/hostileKeys.ts
  - packages/core/test/PortConformance.test.ts
  - packages/core/test/Question.test.ts
  - packages/core/test/DecisionHistory.test.ts
  - packages/core/test/SignatureHistory.test.ts
  - packages/devtools/test/model/Capture.test.ts
  - scripts/check-package-install.mjs
  - .changeset/core-port-request-key-walks-under-a-budget.md
  - apps/website/src/content/docs/docs/reference/upgrading.md
findings:
  critical: 0
  warning: 4
  info: 10
  total: 14
  necessity: 0
status: issues_found
---

# Phase 108: Code Review Report

**Reviewed:** 2026-11-29T18:30:00Z
**Depth:** deep
**Files Reviewed:** 18
**Status:** issues_found

## Summary

Scope: `git diff f630e3a0 HEAD` over the 18 files listed above. For `upgrading.md` I reviewed only the new `## 0.13: a port request key refuses…` entry. I checked them against 108-CONTEXT (D-01..D-12), ADR-QD-221, AGENTS.md and the installed effect 4.1.2 (`Iterable.take` at `Iterable.ts:1020-1037`, `Count.normalize`, and `Equal.ts:240-334`).

Testing:
- The seven test files in scope pass from the repo root: 458 tests, `npx vitest run …`. No vitest or Stryker process was running.
- I ran throwaway probes from the scratchpad against the HEAD source and against the phase-base `packages/core/src` (extracted with `git archive f630e3a0`), both under Node 26 type stripping.

What holds:
- **Abort and hang.** No host value I could build aborts, hangs or throws out of `requestKey` apart from the residuals the ADR names: a fabricated `ownKeys` list and a huge bigint. I tried a proxied length of 2^32 - 1, small-then-huge, `valueOf` and BigInt lengths, an endless `Set` or `Map`, chains of lying containers, a proxy posing as a `Set`, non-pair `Map` entries and a throwing `done` getter. Every host call sits inside `walkKey`'s `Result.try` or the custom key's `readGuarded`.
- **The bounded copy.** `Iterable.take` calls `next()` at most `cap` times and never `return()` on the set's iterator. The endless `Set` takes exactly 262,143 `next()` calls and the endless `Map` 131,072.
- **The size check.** The second check, against the copied count, refuses even when `size` is `NaN`, negative or a string.
- **The slot tally.** It is sound (held ≤ the final text length), and the tally plus the text budget hold live memory to O(limit).
- **Refusal paths and limits.** `TooLarge`'s `path` is the container's own path for a size, copy or tally refusal, includes the key for a key-name refusal, and is the root for the final text check. `limit` is `PORT_KEY_BOUND` for a port key and `QUESTION_KEY_BOUND` for the question key.
- **The child harness cannot pass falsely.** It asserts `signal === null` and `status === 0`; a spawn timeout is a `SIGTERM` and fails. A child that dies on import exits 1. An empty or unknown-case output fails the `outcome` check. `keyedAsExpected` asserts that `text` is defined.

What does not hold:
1. **Refusal cost (WR-01).** "A refusal costs O(limit) reads and allocations" is false in time and in transient allocation. Closing nested multi-member containers is quadratic. A 28,000-deep nest of two-key objects refuses after 2.4 s; honest data with no proxy refuses after 1.3 s.
2. **A trap called twice (WR-02).** The `ownKeys` trap is called twice per object, and the symbol check reads the first answer while the key uses the second. A proxy can hide a symbol key and collide with a plain object.
3. **A token that does not delimit itself (WR-03, pre-existing).** A `Date`'s `getTime()` result is written raw, so a `Date` subclass can forge the token boundaries and collide two requests that `Equal` tells apart.
4. **Two read-count assertions that cannot fail (WR-04).** In the 100,000-member `Set` and `Map` rows the assertion is vacuous.
5. **Texts differ from the base (IN-01).** "A request within the bound keys to the same text as before" holds for every real array, `Set` and `Map`. It does not hold for a proxied array whose `length` is fractional, tiny-positive or a bigint, because `Number(length)` is not `ToLength`.

## Narrative Findings (AI reviewer)

## Warnings

### WR-01: Closing nested multi-member containers is quadratic, so a refusal of honest data takes seconds, not O(limit)

**File:** `packages/core/src/PortKey.ts:131-136` (objectFrame close), `:148-153` (setFrame close), `:156-171` (mapFrame close), `:339` (key spend), claim at `:79`; ADR-QD-221 "Complexity"
**Issue:**
- **Cause.** Each close builds its token with `toSorted()` over child tokens. A child token is the previous level's template-literal string, which V8 holds as a rope. Comparing ropes flattens them, so every level of a nest copies the whole sub-text below it again. Total work is O(depth × text), up to O(limit²).
- **Why the budget does not stop it.** The walk only checks the real text length at the root (`:318`). It also counts a key name as `segment.length + 1` (`:339`), while the text writes `JSON.stringify(key)`, which is up to six times longer for a control character. So the walk builds a text several times the limit before it refuses.
- **Measured at HEAD** (requestKey, plain objects and Sets, no proxy):
  - `{a: child, b: 1}` nested 10k deep keys in 117 ms; 20k deep refuses in 668 ms; 28k deep refuses in 1.33 s.
  - `{"\u0000": child, "\u0001": 1}` nested 10k deep keys in 327 ms; 28k deep refuses in 2.38 s.
  - `Set{child, 1}` nested 40k deep refuses in 914 ms.
  - Control: single-key `{"\u0000": child}` nested 40k deep refuses in 28 ms. That is linear, which confirms the sort comparison as the cause.
- **Impact.** The same shape costs 228 ms on the question key at 7,000 levels, so quadrupling the bound made this case about 10 to 16 times worse. In devtools capture this is a synchronous multi-second stall per request. It contradicts the module comment ("A refusal costs O(limit) reads and allocations"), BEH-QD-847 and INV-QD-450 ("refuses in time proportional to the bound").
- **Not a regression.** Closing was not changed in this phase, and the base was unbounded.

**Fix:** For objects, sort the keys rather than the `"k":v` tokens. A JSON-quoted key is prefix-free and keys are unique, so the order is the same and no rope is compared. Also spend the encoded key length, so the running count tracks the real text:
```ts
// objectFrame: order children by their encoded name; the close then only joins.
const names = keys.map((key) => JSON.stringify(key));
const order = keys.map((_, i) => i).toSorted((a, b) => (names[a] < names[b] ? -1 : names[a] > names[b] ? 1 : 0));
// children in `order`; close: tokens.map((t, i) => `${names[order[i]]}:${t}`).join(",")
// walk(): spend(JSON.stringify(segment).length + 1) for a string segment
```
For `Set` and `Map`, the members' tokens must be sorted, so either flatten each closed token once before pushing it (`found = found.concat()` does not flatten; a one-time `found.charCodeAt(0)` read does), or name the residual in the ADR with its measurement. Add a timing-free row that counts closes or code units copied, or at least a measured note in ADR-QD-221's Consequences.

### WR-02: The `ownKeys` trap is read twice, and the symbol check uses a different answer from the key

**File:** `packages/core/src/PortKey.ts:295-296`
**Issue:**
- **The two reads.** `Object.getOwnPropertySymbols(child)` and `Object.getOwnPropertyNames(child)` each run `[[OwnPropertyKeys]]`, so a proxy's `ownKeys` trap is called twice per visited object. The "no symbol key" decision comes from the first answer, while the key is built from the second.
- **Proven.** A proxy over `{ a: 1, [sym]: 2 }` whose trap returns `["a"]` on its first call and the full list after it keys as `{"a":d1;}`, with 2 trap calls. That is the same key as a plain `{ a: 1 }`, which `Equal` (`compareRecords` over `getAllObjectKeys`) does not treat as the same value.
- **Rule.** This is the read-then-reuse pattern this phase removed for `length`. ADR-QD-221 says "an object getter, an array index, a `Set`'s or `Map`'s `size` and its iterator are each read once", but it does not list the key listing.
- **Cost.** It also doubles the accepted residual: a fabricated list of `L` keys is materialised twice.

**Fix:** List once and partition. The text is unchanged for every real object:
```ts
const own = Reflect.ownKeys(child);
if (own.some((key) => typeof key === "symbol")) return unkeyable("symbol-key", brandOf(child));
const keys = own.filter((key): key is string => typeof key === "string");
return exceeds(2 + keys.length) ?? hold(keys.length) ?? Result.succeed(objectFrame(child, keys));
```

### WR-03: A `Date` subclass forges token boundaries through `getTime()`, colliding requests `Equal` tells apart (pre-existing)

**File:** `packages/core/src/PortKey.ts:264`
**Issue:**
- **Cause.** The module comment promises that every token delimits itself (`:45-48`). But `D${String(child.getTime())};` writes whatever the instance's own `getTime` returns, unescaped.
- **Proven at HEAD.** With `class D2 extends Date { getTime() { return "1;,d2" } }`:
  - `requestKey([new D2(0)])` is `[D1;,d2;]`;
  - `requestKey([new Date(1), 2])` is the same `[D1;,d2;]`.
- **Impact.** `Equal` says the two are different (the arrays differ in length). So a fixture, a `replyTable` or a devtools replay answers one request with the other's capture, which is the ARCH-65 defect this key exists to prevent.
- **Not introduced here.** This line did not change in this phase, but it sits on the hostile-host boundary this phase hardens, and the review brief names custom `valueOf`/`toString` hosts.

**Fix:** Refuse a time that is not a number. Real `Date`s, including invalid ones (`NaN`), keep their text:
```ts
if (child instanceof Date) {
  const time: unknown = child.getTime();
  return typeof time === "number" ? Result.succeed(`D${String(time)};`) : unkeyable("instance", brandOf(child));
}
```

### WR-04: Two read-count assertions cannot fail

**File:** `packages/core/test/PortKey.test.ts:673-680`, `:685-692`
**Issue:**
- **Vacuous checks.** The rows titled "…is refused after reading at most the bound of its members/entries" build `lyingSet(100_000, 100_000)` and `lyingMap(100_000, 100_000)`. That iterator ends after 100,000 `next()` calls, so `assert.isAtMost(counts.nexts, PORT_KEY_BOUND)` (262,144) holds for any walk, including the unbudgeted base that iterates everything.
- **Not covered by the rest.** Only the `outcome` assertion can fail, so the "at most the bound of reads" half of the title is never tested. An implementation that copied the whole `Set` before refusing would pass both rows.

**Fix:** Give the iterator more members than the bound, so the read count separates a bounded copy from a full one. For example, `lyingSet(100_000, 10 * PORT_KEY_BOUND)` with `assert.isAtMost(counts.nexts, PORT_KEY_BOUND)`. Or assert the exact count the copy makes: `PORT_KEY_BOUND - spent - 1`.

## Info

### IN-01: `Number(length)` is not `ToLength`, so a proxied array's text differs from the base

**File:** `packages/core/src/PortKey.ts:139-141`, `:274`; `.changeset/core-port-request-key-walks-under-a-budget.md:8`; `upgrading.md:1670`
**Issue:** The base allocated `Array.from({ length })`, which applies `ToLength`. HEAD loops `index < Number(length)`. Probed against the phase base:

| Proxied `length` | HEAD | Base |
| ---------------- | ---- | ---- |
| 2.5 | `[s"a",s"b",s"c"]` | `[s"a",s"b"]` |
| 1e-9 | `[s"a"]` | `[]` |
| `5n` | `[u,u,u,u,u]` | `Unreadable` |

Real arrays are unaffected. Still, the changeset and the guide state "a request within the bound keys to the same text as before" without qualification. A fractional length also collides with a real array of the next integer length, which `Equal` (`self.length !== that.length`) tells apart.
**Fix:** Refuse a length that no real array can have, so the domain stays honest: `if (!Number.isSafeInteger(length) || length < 0) return unkeyable("instance", brandOf(child));`. Or qualify the sentence to "every value that is not a proxy lying about its length".

### IN-02: Unbudgeted `canonicalKey` now hangs where the base refused

**File:** `packages/core/src/PortKey.ts:139-141`, `:243`
**Issue:** With no budget, `indices` loops to `Number(length)`, and `copyCap` is `Infinity`. A proxy claiming `Infinity`, or more than 2^32 elements, now hangs and allocates `u` tokens until it runs out of memory; the base threw a `RangeError` and refused it as `Unreadable`. An endless `Set` hangs as before. There is no src caller (only tests and `bench/DecisionCache.bench.ts:182`), so no host reaches it, but the docstring still says "Never throws and never overflows the stack" without "may not terminate".
**Fix:** Say in `canonicalKey`'s doc that it is not total on lying containers, or apply IN-01's integer check, which also closes the `Infinity` case.

### IN-03: The ADR says arrays are not counted in the slot tally; the code counts them

**File:** `spec/decisions/221-a-port-request-key-walks-under-a-budget.md:112-113`; `packages/core/src/PortKey.ts:275`
**Issue:** ADR decision 7 says the tally covers "sets, maps and objects (an array's lazy children are not counted)". The code calls `hold(length)` for arrays, the module comment (`:76-78`) says "every container", and `PortKey.test.ts` ("the walk refuses one child slot past its threshold") pins the array count.
**Fix:** Correct the ADR sentence to "every container, arrays included".

### IN-04: `copyCap`'s premise "the cap is at least 1" is false for a `NaN` or negative `size`

**File:** `packages/core/src/PortKey.ts:237-243`; ADR-QD-221 "Effect modules checked" row
**Issue:**
- **The premise.** `exceeds(2 + NaN)` and `exceeds(2 + negative)` do not refuse when `spent + 2 > limit`, so the cap can be ≤ 0.
- **Still safe.** `Count.normalize` maps it to 0, and the following `exceeds(2 + 0)` refuses.
- **Wrong reasoning.** The comment and the ADR ("so it is at least 1 and that case is not reached") justify skipping the clamp with a claim that is not true.
**Fix:** Reword: "a cap at or below zero takes none (`Count.normalize`), and the check after the copy refuses."

### IN-05: A `Map` entry's destructuring calls a host iterator's `return()`

**File:** `packages/core/src/PortKey.ts:162`; ADR-QD-221:135
**Issue:** `entries.flatMap(([key, value], …) => …)` destructures each yielded entry with its own iterator, and array destructuring closes that iterator. Probed: an entry whose iterator has a `return()` records 1 call. ADR-QD-221 states "A host `return()` is never called". This is harmless, but the claim is false.
**Fix:** Read the entry with `Reflect.get(entry, 0)` and `Reflect.get(entry, 1)`, which give the same text for real entries. Or narrow the ADR's claim to the `Set` and `Map` iterators.

### IN-06: "never an abort, a hang" overstates what the walk guarantees

**File:** `packages/core/src/PortKey.ts:84-87`; `.changeset/…:8`; `upgrading.md:1665`
**Issue:** The module comment ends "never an abort, a hang or an allocation the value's own size chooses". Six lines earlier, and in ADR-QD-221's residuals, it names exceptions:
- an `ownKeys` trap fabricating 10^6 keys aborts at a 64 MB heap;
- a 2^30-bit bigint stalls for 114 s.

The guide and the changeset read as though no host value can abort the process anymore.
**Fix:** End the sentence with "…apart from the residuals named above", and add one line to the guide naming the `ownKeys` exception.

### IN-07: `PORT_KEY_BOUND`'s doc and ADR decision 6 give different rationales

**File:** `packages/core/src/PortKey.ts:362-370`; ADR-QD-221:94
**Issue:** The constant's doc says a request "keys within about twice `QUESTION_KEY_BOUND` plus a constant; four times gives a margin of two". The ADR, after measurement, says it "keys at most as long as the question key … the bound is four times that for margin".
**Fix:** Align the doc with the measured rule.

### IN-08: Two tests assert the same equality

**File:** `packages/core/test/PortKey.test.ts:998-1006`
**Issue:** "the shipped bounds are 262,144…" and "the port bound is four times the question key's, so at least twice it" both assert `PORT_KEY_BOUND === 4 * QUESTION_KEY_BOUND`. The second's `isAtLeast` follows from its own `strictEqual`.
**Fix:** Keep one. If D-06's relation should stay robust to a different multiple, keep only `isAtLeast(PORT_KEY_BOUND, 2 * QUESTION_KEY_BOUND)`.

### IN-09: The all-positions conformance row lists its ports by hand

**File:** `packages/core/test/PortConformance.test.ts:843-849`
**Issue:**
- **What the compiler forces.** `POSITIONS` is a mapped type over `PortName`, so a sixth port must get an entry.
- **What it does not.** The row then calls `check(...)` five times by hand. A sixth entry compiles and is never checked at every position. The `doubleFails` visitor covers it, but only at its first position.
**Fix:** Iterate the registry, e.g. `for (const name of PORT_NAMES) check(name, POSITIONS[name])`, using a generic helper if the types need it.

### IN-10: The 2^32 - 1 capture row does not check that the live answer was served

**File:** `packages/devtools/test/model/Capture.test.ts:1078`
**Issue:** It asserts `Exit.isSuccess(captured)` only. Its title says "served live", but a capture that answered from a default would pass too.
**Fix:** `assert.deepStrictEqual(captured, Exit.succeed(true))`, as the sibling row at `:1024` does.


## Fix disposition

Fixed 2026-11-29 in the main checkout (`workflow.use_worktrees` is `false`), commits `728d41af..4cff6c98`. The RED text of
each new row, the timing tables and the equivalence run are in `108-RED-EVIDENCE.md` under `## Review fixes`. No existing
assertion moved.

| Finding | Status | Commit | Note |
| ------- | ------ | ------ | ---- |
| WR-01 | fixed, verified by the orchestrator | `c8186b38`; docs `28d58ec3`, `4cff6c98` | Objects sort by JSON name and every close concatenates, so arrays and objects close in linear time (28,000-deep two-key nest: 1.14 s to 24 ms). A key spends its JSON name **less its two quotes**, plus 1, not `JSON.stringify(key).length + 1`: the full count moved `budgeted({ abcde: 1 }, 12, [7])` from `over([7])` to `over([7, "abcde"])`, so it was not kept. The names are sorted at close, from the names computed as each key is visited, so no name is built for a key the budget has not reached. `Set`/`Map` nests stay O(limit × depth), worst measured 2.4 s at 65,000 deep, stated in the module comment, ADR-QD-221, BEH-QD-847 and INV-QD-450. |
| WR-02 | fixed, verified by the orchestrator | `228c3eaf` | One `Reflect.ownKeys` listing. The planned RED outcome ("refuses `symbol-key` after the fix") cannot happen: the trap's first answer, `["a"]`, is the only one the fixed walk reads, so it keys `{"a":d1;}` with 1 call. The row asserts that, plus a proxy whose second answer is `[sym]`, which keyed as `{}` at HEAD. |
| WR-03 | fixed | `e8a6a014` | A non-number `getTime` is `Unkeyable` (`instance`). The row overrides `getTime` on an instance with `Object.defineProperty` rather than a subclass, since a subclass returning a string needs a cast. |
| WR-04 | fixed | `5ce6c2f2` | Two new rows (`Set` and `Map`, ten times the bound); both fail with the copy cap removed; the two existing rows are unchanged. |
| IN-01 | fixed, verified by the orchestrator | `701b5908` | `ToLength` of one `Number(...)` coercion. |
| IN-02 | fixed | `701b5908` | A length past 2^32 - 1 is `Unreadable` ("Invalid array length") at its path, returned rather than thrown; `canonicalKey`'s doc says it is not total on a lying container. Child rows for `Infinity` and 2^33. |
| IN-03 | fixed | `4cff6c98` | Decision 7 names arrays in the slot tally. |
| IN-04 | fixed | `28d58ec3`, `4cff6c98` | `copyCap`'s comment and the `Iterable.take` row. |
| IN-05 | fixed, verified by the orchestrator | `72278f79` | `entry[0]`/`entry[1]`, read when the frame is built, as destructuring read them. A non-array entry is `Unreadable` rather than `M{u=u}`, which index reads alone would have keyed. |
| IN-06 | fixed | `28d58ec3`, `4cff6c98` | Module comment, `requestKey`'s doc, changeset and guide name the residuals; changeset and guide gain the `Date` clause. |
| IN-07 | fixed | `28d58ec3` | `PORT_KEY_BOUND`'s doc gives the ADR's rule. |
| IN-08 | fixed | `1206ccc6` | Both rows came from this phase's 108-06 plan and neither is a RED regression. The second now asserts only `isAtLeast(PORT_KEY_BOUND, 2 * QUESTION_KEY_BOUND)`. |
| IN-09 | fixed | `5c1a2f2a` | `for (const name of PORT_NAMES) checkPort(name)`. |
| IN-10 | fixed | `d1999d77` | `assert.deepStrictEqual(captured, Exit.succeed(true))`. |
| (extra) | fixed | `728d41af` | `SignatureHistory.test.ts`'s comment says an over-bound typed id is refused. |

---

_Reviewed: 2026-11-29T18:30:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: deep_

**Orchestrator verification (2026-11-29).** The orchestrator read WR-01, WR-02, IN-01 and IN-05 at HEAD (`PortKey.ts`). Each fix is correct:
- An object's names are matched to its tokens by visit index, and the sort by JSON name is sound because JSON names are prefix-free.
- Every close concatenates its tokens.
- Each key spends its written name less the two quotes.
- Own keys are listed once, through `Reflect.ownKeys`.
- `toLength` takes one coercion; `|| 0` came in with plan 108-11's change-code.
- `Map` entries are read by index.

After the fix, plan 108-11 measured `compare` and `fresh` at 100 for all six files, and `pnpm check:pr` exited 0 at `7aa45d61`.
