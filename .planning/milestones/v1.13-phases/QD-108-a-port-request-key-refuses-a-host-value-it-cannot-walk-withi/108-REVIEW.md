---
phase: QD-108-a-port-request-key-refuses-a-host-value-it-cannot-walk-withi
reviewed: 2026-11-29T19:36:43Z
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
  warning: 2
  info: 1
  total: 3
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

## Iteration 2

**Reviewed:** 2026-11-29T18:26:50Z
**Depth:** deep
**Scope:** `git diff 15830306 HEAD` (HEAD `c3e110c4`) over `packages/core/src/PortKey.ts`; `packages/core/test/PortKey.test.ts`, `Question.test.ts`, `PortConformance.test.ts`, `SignatureHistory.test.ts`, `PortKeyAbort.test.ts`, `portKeyChild.ts`; `packages/devtools/test/model/Capture.test.ts`; the changeset; and the `## 0.13: a port request key refuses…` entry of `upgrading.md`. I traced into `Question.ts` (its encoder), `PortDescription.ts` (`describeKeyRefusal`) and effect 4.1.2's `Equal.ts:239-249` and `Hash.ts:118-126`.
**Status:** issues_found

### Summary

Testing:
- The six in-scope test files pass: 450 tests, `npx vitest run …`. Before the run, two checks 3 s apart showed no vitest or Stryker process.
- I ran probes from the scratchpad (`r2/`) against three trees, under Node 26 type stripping: HEAD, iteration 1's tree (`git archive 15830306`) and the phase base.

Iteration 1's findings:

| Finding | Iteration 2 verdict |
| ------- | ------------------- |
| WR-01 | **Fixed for arrays and objects.** The 28,000-deep `{"\u0000": child, "\u0001": 1}` nest refuses in 14 ms. The `Set`/`Map` residual is stated honestly. The name/token pairing is sound: `names[i]` is pushed when child `i` is yielded, and its token is pushed before the next `next()`; a refusal in between ends the walk. The prefix-free argument also holds. A JSON string ends at its first unescaped quote, and both strings share the backslash parity of a common prefix, so no name is a proper prefix of another. Keys are distinct because a proxy's `ownKeys` result is checked for duplicates, and `JSON.stringify` is injective on strings, lone surrogates included. A probe over `""`, `"`, `\`, U+001F, `a\0`, a lone high and a lone low surrogate, U+FFFF and U+1F600 keys gives the base's text. `joined` gives `join(",")`'s text for 0, 1 and n tokens. The 100,000-deep array nest's rope text flattens and hashes as a `Map` key. **But the key-name spend opened a new defect: WR-05.** |
| WR-02 | **The double read is fixed; the collision it proved is not, and it is not named as a residual** (IN-11). |
| WR-03 | **The string half is fixed; a numeric `getTime` lie still collides** (WR-07). |
| WR-04 | Fixed. Both new rows fail with the copy cap removed: 2.6 M `next()` calls against a bound of 262,144. |
| IN-01 | **Not fixed for its own table's third row.** A `5n` length still keys as `[u,u,u,u,u]`, where the base refused it (WR-06). The `2.5` and `1e-9` rows now match the base. |
| IN-02 | Fixed. A length past 2^32 - 1 is `Unreadable` only where no budget refuses it first. Under `requestKey` it is always `TooLarge`, as before, so the new path is reached only by `canonicalKey` or a budget of 2^32 or more, which is what the two new describes and the child rows drive. |
| IN-03, IN-04, IN-06, IN-07, IN-09, IN-10 | Fixed as described. |
| IN-05 | Fixed. The new row fails with destructuring restored: the entry's iterator is called once. Its non-array half fails at iteration 1 on the message. |
| IN-08 | Fixed. The second row's title still says "four times", which the row above now pins alone; harmless. |

`toLength` is right for every number. `NaN`, `-0`, `±Infinity`, fractions and negatives all give what `ToLength` gives. `Math.floor` and truncation differ only below zero, where the clamp makes both 0. The hole is the coercion before it, `Number(…)` (WR-06). The single `Reflect.ownKeys` loop gives the base's text and refusal for every real object, because a real object lists its strings before its symbols. Removing `hold`'s `slots > 0` guard is safe: every count passed to it is now a non-negative integer.

Within the bound, real values key as before. The text matched the base for every real value I probed. The new spend counts at most what the text writes: a name's length less 1, against `name:` written. So no value within the bound is newly refused.

Necessity, per the rubric: no finding. Every guard the fixes added sits on the host-value trust boundary.

### Warnings

#### WR-05: A key's JSON name is built before the budget sees it, so one long key allocates what its size chooses and can turn `TooLarge` into `Unreadable`

**File:** `packages/core/src/PortKey.ts:162-168` (`keyedChildren`), `:413-415` (the spend after the yield)
**Issue:**
- **Cause.** `keyedChildren` runs `JSON.stringify(key)` when the key's turn comes, and only then does the walk `spend(written)`. Iteration 1 spent `segment.length + 1` first, with no allocation. Nothing before the yield bounds a key's own length: `exceeds(2 + keys.length)` counts keys, not their lengths.
- **Measured: refusal kind.** For a plain object `{ [k]: 1 }` with `k = "\u0000".repeat(90_000_000)`, HEAD returns `Unreadable` ("Invalid string length", path `[]`) after 428 ms. `JSON.stringify` passed V8's maximum string length and the walk's `Result.try` caught the `RangeError`. Iteration 1 returned `TooLarge` at `[k]` in 0 ms.
- **Measured: allocation.** For `k = "a".repeat(200_000_000)`, both refuse `TooLarge`. HEAD's RSS grows 602 MB and iteration 1's 202 MB: HEAD makes a 400 MB transient copy before it refuses.
- **What this contradicts.**
  - The module comment: "a refusal costs O(limit) reads, allocations and time".
  - The fix note: "no name is built for a key the budget has not reached". The key the budget does reach is built in full, however long it is.
  - The string-value path (`:317`) and the question encoder's `recordToken` (`Question.ts`, `key.length + 5 > limit - used` before its `JSON.stringify`) both check the raw length first.
- **Introduced by the WR-01 fix** (`c8186b38`).

**Fix:** Spend the raw length before writing the name, then spend the escape surplus. A name over the limit is then refused at its key, as in iteration 1, with nothing built:
```ts
// Child gains a fourth element, the escapes its name writes, computed only once the raw length is spent.
function* keyedChildren(container: object, keys: ReadonlyArray<string>, names: Array<string>): Generator<Child> {
  for (const key of keys) {
    yield [key, () => Reflect.get(container, key), key.length + 1, () => {
      const name = JSON.stringify(key);
      names.push(name);
      return name.length - 2 - key.length;
    }];
  }
}
// walk(): next = spend(written) ?? spend(escapes()) ?? visit(read());   (escapes is () => 0 for an index or a member)
```
Add a row with a 300,000-code-unit plain key that asserts `TooLarge` at `[key]` and counts `JSON.stringify` calls, for example through a spy that sees no call for that key.

#### WR-06: `Number(length)` converts a BigInt, where `ToLength` throws, so IN-01's `5n` row still keys, and collides

**File:** `packages/core/src/PortKey.ts:339`; ADR-QD-221 decision 9 ("as `Array.from({ length })` took it before"); `.changeset/core-port-request-key-walks-under-a-budget.md:8`; `upgrading.md:1670`
**Issue:**
- **Cause.** `Number(x)` is not `ToNumber(x)`. It runs `ToNumeric` and then converts a BigInt to a Number. `ToLength`, which `Array.from({ length })` applied at the base, throws on a BigInt.
- **Measured at HEAD.**
  - A proxy over `[]` whose `length` is `5n` keys as `[u,u,u,u,u]`.
  - A proxy whose `length` is an object with `[Symbol.toPrimitive]: () => 3n` keys as `[u,u,u]`.
  - The base refuses both as `Unreadable` ("Cannot mix BigInt and other types…").
- **Collision.** `requestKey(Array.from({ length: 5 }))` is also `[u,u,u,u,u]`. `Equal.equals` cannot treat the two as equal: on the proxy it throws `TypeError: Cannot convert a BigInt value to a number` (from `Hash.array`). So the key claims an equality `Equal` never grants. This is the collision class IN-01 named.
- **The record is wrong.** The disposition marks IN-01 "fixed, verified by the orchestrator". The new row ("a length is taken as an array's own would be…") has no BigInt case, so it passes.

**Fix:** Coerce with unary plus. It is `ToNumber`: one `valueOf` read (measured), and it throws on a BigInt inside the walk's `Result.try`, so the result is `Unreadable`, as at the base:
```ts
const length = toLength(+child.length);
```
Add `claiming(5n)` (typed through a `Proxy<Array<unknown>>` getter, as the existing rows are) with `assert.strictEqual(tagOf(requestKey(…)), "Unreadable")`.

#### WR-07: A `Date` whose own `getTime` answers another number keys as that time, while `Equal` hashes its `toISOString` (pre-existing, on the line WR-03's fix touched)

**File:** `packages/core/src/PortKey.ts:325-329`
**Issue:**
- **The check is too narrow.** The fix refuses a non-number `getTime`. A number is still taken from whatever the instance's own `getTime` answers.
- **How `Equal` reads a `Date`.** `Equal.compareStructure` compares `Hash.hash` first, and `Hash` hashes a valid `Date` by `toISOString()` (`Hash.ts:120-124`). Only after that does it compare `getTime()`.
- **Proven at HEAD.**
  - `const lying = new Date(0); Object.defineProperty(lying, "getTime", { value: () => 5 })`.
  - `requestKey(lying)` and `requestKey(new Date(5))` are both `D5;`.
  - `Equal.equals(lying, new Date(5))` is `false`.
  - So a replay or a fixture answers one with the other's capture. This is WR-03's impact by a different value, and ADR-QD-221 decision 9's title is "writes nothing a host can forge".

**Fix:** Refuse a `Date` that answers its time through anything but the intrinsics `Equal` and `Hash` reach. Then read the time intrinsically. A refusal is always sound, and every real `Date` and every subclass that does not override them keeps its text:
```ts
if (child instanceof Date) {
  if (Reflect.get(child, "getTime") !== Date.prototype.getTime || Reflect.get(child, "toISOString") !== Date.prototype.toISOString) {
    return unkeyable("instance", brandOf(child));
  }
  return Result.succeed(`D${String(Date.prototype.getTime.call(child))};`);
}
```
Extend the WR-03 row with the numeric lie.

### Info

#### IN-11: WR-02's collision remains, and neither the module comment nor the ADR says so

**File:** `packages/core/src/PortKey.ts:368-373`, `:75-76`; ADR-QD-221 decision 9 ("An object's own keys are listed once"); `packages/core/test/PortKey.test.ts` row "an object's own keys are listed once…"
**Issue:**
- **Still proven.** The proof case iteration 1 gave still keys as `{"a":d1;}`, the same as a plain `{ a: 1 }`: a proxy over `{ a: 1, [sym]: 2 }` whose `ownKeys` answers `["a"]` first and the full list after.
- **Equal disagrees.** It makes its own listing after the key's, sees the symbol, and answers `false` (probed).
- **The new row pins the collision as the expected text.** The disposition explains why no RED outcome was possible, but the ADR's sentence ("Two listings let a proxy answer the symbol check without its symbol…") reads as though one listing closes the hole. It cannot: a proxy whose listing changes between calls can always make any key disagree with a later `Equal`.

**Fix:** Name it as a residual beside the `ownKeys` one: "a proxy whose `ownKeys` answers differently on each call is keyed by the walk's one answer, which `Equal`'s own listing need not repeat".

#### IN-12: "A request within the bound keys to the same text as before" lists the `Date` change but not the other host-lie changes

**File:** `.changeset/core-port-request-key-walks-under-a-budget.md:8`; `upgrading.md:1670`
**Issue:** Probed against the phase base:
- A `Map` whose iterator yields the string `"ab"` keyed as `M{s"a"=s"b"}` and is now `Unreadable`.
- The proxy whose second `ownKeys` answer is `[sym]` keyed as `{}` and now keys as `{"a":d1;}`.
- A `5n` length was refused and now keys; that one is WR-06.

Each of these is a lying host object, as the `Date` is, and the guide names only the `Date`.
**Fix:** Qualify the sentence as "every value that is not a host object lying about its contents", or list the `Map` entry change too.

#### IN-13: A key-name refusal now often carries the whole over-bound key into its sentence

**File:** `packages/core/src/PortKey.ts:413-415`; `packages/core/src/PortDescription.ts:98` (`where` is `path.join(".")`)
**Issue:**
- **What moved.** WR-01's escape count moved the refusal of an escaped key from the root to the key. `{ ["\u0000".repeat(50_000)]: "x" }` now refuses at `[name]`; iteration 1 refused it at `[]`.
- **The sentence.** `describeKeyRefusal` writes the path raw, so this refusal's sentence is 50,043 code units of control characters. A 300,000-code-unit plain key gives a sentence longer than the bound itself. It was already so at iteration 1, so that part is pre-existing.
- **Where it goes.** The sentence travels in the port's typed error.
- **What it contradicts.** The row title "the refusal sentence names where and the limit, never the value" holds only for the root-path case it tests.

**Fix:** Have `where` name a segment longer than some small bound by its length, for example `<key of 50000 code units>`. Alternatively, refuse a key-name overflow at the object's path.

#### IN-14: The name-order row tests an unreachable comparator arm through a global prototype spy

**File:** `packages/core/test/PortKey.test.ts` describe "the object frame's order of names"
**Issue:**
- **How it reads the comparator.** It spies on `Array.prototype.toSorted` and takes the first comparator any call passed. It then asserts the comparator's `0` arm.
- **The arm cannot be reached.** An object's names are distinct, so no input reaches it. The row exists to kill a mutant, and it pins the implementation's shape: any close that orders the names without `toSorted(fn)` fails it with "sorted with no comparator", even when its text is right.

**Fix:** Keep the less and greater assertions only through observable text, such as `{ b: 1, a: 2 }` against `{"a":d2;,"b":d1;}` and a pair whose order differs between code-unit and locale order. Argue the `0` arm as an equivalent mutant rather than pinning it.

### Iteration 2 counts

| Severity | Count |
| -------- | ----- |
| Critical | 0 |
| Warning | 3 (WR-05, WR-06, WR-07) |
| Info | 4 (IN-11, IN-12, IN-13, IN-14) |
| Total | 7 |
| Necessity | 0 |

_Reviewed: 2026-11-29T18:26:50Z_
_Reviewer: Claude (gsd-code-reviewer), iteration 2_
_Depth: deep_

## Iteration 2 fix disposition

Fixed 2026-11-29 in the main checkout (`workflow.use_worktrees` is `false`), commits `f56268c4..a837a058`. The RED text of each
new row and the equivalence run are in `108-RED-EVIDENCE.md` under `## Review fixes, iteration 2`. No existing assertion moved.

| Finding | Status | Commit | Note |
| ------- | ------ | ------ | ---- |
| WR-05 | fixed | `f56268c4`; spec `a837a058` | A key spends `key.length + 1` first; only after that passes is `JSON.stringify(key)` written, kept for the close, and its surplus `name.length - 2 - key.length` spent. The total per key is unchanged. The `Child` tuple gains `escapes`, `() => 0` for an index or a member. The RED row uses 90,000,000 `U+0000`s, not 300,000: at 300,000 HEAD already refused `TooLarge` at the key. |
| WR-06 | fixed | `61523708`; spec `a837a058` | `toLength(+child.length)`: a `5n` length, or one whose `toPrimitive` gives `3n`, is `Unreadable`. Read once, as before. `Question.ts`'s own array fast path still coerces with `Number(...)`; it was not in this finding and was not changed. |
| WR-07 | fixed | `2db487db`; spec `a837a058` | The intrinsic time, then the instance's `getTime` (`Object.is`, so `NaN` equals `NaN`), then for a valid time the instance's and the intrinsic `toISOString`; any disagreement is `Unkeyable` (`instance`). A new row, the WR-03 row unchanged. |
| IN-11 | fixed | `14b66735`; spec `a837a058` | The module comment, ADR-QD-221 decision 9 and its residuals, and INV-QD-450's residuals name it. The existing row is unchanged but for a comment saying it pins the named residual. |
| IN-12 | fixed | `7e143fe8` | Within the bound, plain data keys as before; a `Date` whose `getTime` or `toISOString` disagrees with its time, an array whose `length` is a bigint, a `Map` entry that is not a pair and a proxy whose key listing changes may key or refuse differently. |
| IN-13 | deferred, pre-existing, carried to the milestone audit | none | An over-long or control-character key reaching `describeKeyRefusal`'s sentence predates this phase and affects every refusal kind; escaping or truncating a segment in `where` would move existing sentence assertions. |
| IN-14 | fixed | `192dcfa8` | `byCodeUnit` is exported from `PortKey.ts` (not the barrel; `index.ts` unchanged) and asserted directly; the spy row, added by plan 108-11 and not a RED regression, is replaced, and a reverse-ordered object's text is asserted. |

## Iteration 3

**Reviewed:** 2026-11-29T19:36:43Z
**Depth:** standard
**Scope:** `git diff 8d355819..HEAD -- packages` (HEAD `28e998ea`): `packages/core/src/PortKey.ts` and `packages/core/test/PortKey.test.ts`. I also read `packages/core/src/Question.ts`'s `questionEncoder`, `restKeyOf` and `questionKey`, and effect 4.1.2's `Equal.ts:239-290` and `Hash.ts:109-126`.
**Status:** issues_found

### Summary

Testing:
- `PortKey.test.ts` and `Question.test.ts` pass: 228 tests, `npx vitest run …`. Before the run, two checks 3 s apart showed no vitest or Stryker process.
- I ran probes from the scratchpad (`r3/fastpath.ts`, `r3/fixes.ts`) under Node 26 type stripping, against three trees: HEAD, iteration 2's tree (`git archive 8d355819`) and the phase base (`f630e3a0`).

Iteration 2's findings:

| Finding | Iteration 3 verdict |
| ------- | ------------------- |
| WR-05 | **Fixed.** A 90,000,000 `U+0000` key and a 200,000,000 `a` key both refuse `TooLarge` at the key in under 1 ms, with no `JSON.stringify` call and no RSS growth. A 60,000 `U+0000` key, whose raw length fits but whose escapes do not, refuses at the key after one 360,002-unit name. That is at most six times the limit, so still O(limit). A 40,000 `U+0000` key fits. The name and token pairing still holds: `escapes()` runs only when `spend(written)` has passed, `??` short-circuits on a refusal, and with no budget every key's `escapes()` runs, so `canonicalKey`'s close still has every name. `requestKey` equals `canonicalKey` for keys `""`, `"`, `\`, U+001F, `a\0`, a lone high and a lone low surrogate, U+FFFF, U+1F600, `B` and `a`. |
| WR-06 | **Fixed in the walk; the question key's fast path still converts the bigint** (WR-08). In the walk, a length of `5n`, a `valueOf` giving `3n` or a symbol is `Unreadable`. `"3"`, `true`, a `valueOf` giving 3 and `-0` key as they did. Each is read once. |
| WR-07 | **Fixed.** Measured: a real, an invalid and a year-275760 `Date` key as before. So does a subclass whose overrides are faithful, and so does an own `getTime` that is the intrinsic. An own `getTime` answering 5 is refused (`Equal` false against `new Date(5)`). An own `toISOString` that throws, `Object.create(Date.prototype)` and a proxy over a `Date` are `Unreadable`, and `Equal` throws on all three. An invalid `Date` whose own `toISOString` lies keys `DNaN;`, which is right, because `Hash` does not call `toISOString` for `NaN`. One over-refusal: an own `getTime` that answers `-0` on `new Date(0)` is refused, though `Equal` grants equality. A refusal is sound, so this is not a finding. |
| IN-11 | Fixed as described. |
| IN-12 | Fixed as described. |
| IN-14 | Fixed. `byCodeUnit` is asserted directly, the spy is gone, and the `{ c, b, a }` row asserts observable text. `byCodeUnit` is exported from `PortKey.ts` only; `index.ts` does not name it, and nothing in `pnpm check` lists unused module exports. |

**The bigint-length question, measured.** The fixer's belief holds. A proxy over the real array `[1, 2, 3, 4, 5]` whose `length` trap answers `5n` passes every fast-path check: `Number(5n)` is 5, `Reflect.ownKeys` lists 6 keys and each index is own. So `encoder.value` writes `[d1;,d2;,d3;,d4;,d5;]` with 0 plain-walk calls. The plain walk, `requestKey` and `canonicalKey` of the tuple all refuse it, `Unreadable` ("Cannot convert a BigInt value to a number"). A proxy over `[]` with the same trap fails the `ownKeys` check, so it goes to the plain walk and agrees. The three trees:

| Tree | `encoder.value` | plain walk | `questionKey` |
| ---- | --------------- | ---------- | ------------- |
| phase base `f630e3a0` | threw ("Cannot mix BigInt…"), so `restKeyOf` fell back | `Unreadable` | `Unreadable` |
| iteration 2 `8d355819` | `[d1;,…,d5;]` | `[d1;,…,d5;]` | keyed, agrees |
| HEAD | `[d1;,…,d5;]` | `Unreadable` | **keyed, disagrees** |

Searching for other disagreements, I found one more shape, the `Set` whose `size` lies (WR-09, pre-existing). I also checked these shapes, and none of them disagrees:
- A `Date`, a `Map` and a `RegExp` all go to the plain walk.
- A record with a symbol key, or with a key the fast path cannot fit, returns `undefined`, so the whole rest is written by the plain walk.
- An array `length` that is a string, a boolean, a `valueOf` object, a symbol or `-0` coerces the same under `Number(…)` and unary plus. `Number(x)` and `+x` differ only on a bigint.

Necessity, per the rubric: no finding. Both fixes proposed below sit on the host-value trust boundary.

### Warnings

#### WR-08: The question key's array fast path still converts a bigint `length`, so `questionKey` keys what `canonicalKey` refuses, and collides with a real array

**File:** `packages/core/src/Question.ts:383` (`arrayToken`); the contracts at `Question.ts:333` ("the text is the same whichever writes it") and `:486` ("whatever `canonicalKey` refuses it refuses")
**Issue:**
- **Cause.** WR-06 changed the walk to `toLength(+child.length)`, which throws on a bigint. `arrayToken` still reads `Number(array.length)`, which converts one. The disposition row notes this and leaves it.
- **Measured at HEAD** (`r3/fastpath.ts`). Take a proxy over `[1, 2, 3, 4, 5]` whose `length` trap answers `5n`, placed in a resource or in a subject attribute:
  - `questionKey` keys it, and its text is **identical** to the key of the same question holding the real `[1, 2, 3, 4, 5]`.
  - `canonicalKey` of the tuple is `Unreadable`.
  - `Equal.equals(proxy, real)` throws, because `Hash.array` iterates and `ToLength(5n)` throws. Its `length` comparison would also have said `false`.
  - A `length` whose `Symbol.toPrimitive` gives `3n`, over `[1, 2, 3]`, behaves the same way.
- **Impact.** The decision cache keys the question under the real array's text, so it can serve the real array's verdict for a value whose own evaluation reads a bigint `length`. That is the collision class WR-06 closed for the port key, reopened on the question key.
- **Regression.** At the phase base this question was refused, because the fast path threw and the walk refused it. At iteration 2 both paths keyed it alike. Only HEAD disagrees, so the WR-06 fix (`61523708`) introduced it.

**Fix:** Coerce as the walk does. The value is read once, and a bigint throws inside `restKeyOf`'s `Result.try`, so the plain walk runs and refuses it:
```ts
const length = +array.length;
```
Add a `Question.test.ts` row: for a question holding `claiming([1, 2, 3, 4, 5], 5n)`, assert that `questionKey` is `Unreadable` and deep-equals `canonicalKey` of the tuple. Add one for `encoder.value` too, so the seam test names the writer.

#### WR-09: The fast path's `Set` never reads `size`, so a `Set` whose `size` throws, is a bigint or is a symbol keys there and is refused by the walk (pre-existing)

**File:** `packages/core/src/Question.ts:343-355` (`setToken`); `packages/core/src/PortKey.ts:372` (the walk's `exceeds(2 + child.size)`)
**Issue:**
- **Cause.** `setToken` checks the prototype and own keys, then iterates. It never reads `size`. The walk reads `size` first, and `2 + size` throws for a bigint or a symbol, so the walk refuses it `Unreadable`. A `size` getter that throws is refused the same way.
- **Measured at HEAD.** Take a proxy over the real `Set {1, 2}` that binds the target's methods and answers `size` as `2n`, as a symbol, or by throwing:
  - `encoder.value` writes `S{d1;,d2;}` with 0 plain-walk calls.
  - `questionKey` keys the question with the same text as the real `Set {1, 2}`'s question.
  - `canonicalKey` of the tuple is `Unreadable`.
  - `Equal.equals(proxy, real)` is `false` for `2n` and for the symbol, because `self.size !== that.size`. It throws for the throwing getter.
- **Pre-existing.** The same result holds at the phase base and at iteration 2. This is the same contract as WR-08: the question key keys what `canonicalKey` refuses.

**Fix:** Read `size` once, as the walk does, and hand anything a real `Set` cannot have to the plain walk. A throw lands in `restKeyOf`'s catch, which is also the plain walk:
```ts
const size: unknown = set.size;
if (typeof size !== "number") return plain(set, limit);
```
Add a row beside WR-08's for the `2n` and the throwing `size`.

### Info

#### IN-15: "succeeds exactly when the text is at most `budget.limit`" is false for a container that claims more than it holds, so who writes the question key changes its answer

**File:** `packages/core/src/PortKey.ts:275-276` (`walkKey`'s doc); `packages/core/src/Question.ts:333`
**Issue:**
- **Measured.** Take a proxy `Set {1, 2}` whose `size` is `1e9`. `canonicalKey` keys it `S{d1;,d2;}`, and so does the fast path. The budgeted walk refuses it `TooLarge` at the size pre-check, though the text is 10 code units.
- **Two answers for one value.** Whether `questionKey` keys such a question depends on which path writes the rest. A shallow position is keyed by the fast path. Below `ENCODED_DEPTH`, or when any sibling part sends the whole rest to the plain walk, it is refused.
- **Pre-existing and sound.** The behaviour dates from iteration 1's size check, and a refusal is sound. Only the two sentences overclaim.

**Fix:** Qualify `walkKey`'s doc: "…succeeds when the text is at most `budget.limit`, unless a container claims more children than that before it is read". Qualify `questionEncoder`'s sentence the same way, or have `setToken` refuse (`undefined`) when `2 + size` is over its limit, as the walk does. A numeric `size` then answers alike on both paths.

### Iteration 3 counts

| Severity | Count |
| -------- | ----- |
| Critical | 0 |
| Warning | 2 (WR-08, WR-09) |
| Info | 1 (IN-15) |
| Total | 3 |
| Necessity | 0 |

_Reviewed: 2026-11-29T19:36:43Z_
_Reviewer: Claude (gsd-code-reviewer), iteration 3_
_Depth: standard_

## Iteration 3 fix disposition

Fixed 2026-11-29 in the main checkout (`workflow.use_worktrees` is `false`), commits `9b91a240..17ea905c`. The RED text of each new row
and the equivalence run are in `108-RED-EVIDENCE.md` under `## Review fixes, iteration 3`. No existing assertion moved.

| Finding | Status | Commit | Note |
| ------- | ------ | ------ | ---- |
| WR-08 | fixed | `9b91a240`; spec `17ea905c` | `arrayToken` reads `+array.length`, once, as the walk does, so a bigint (or a `Symbol.toPrimitive` answering one) throws inside `restKeyOf`'s `Result.try` and the plain walk refuses it `Unreadable`. Three new rows in `Question.test.ts`. The `-array.length` mutant is killed by the existing seam row "writes an array itself" (see the close in `108-CLOSE.md`). |
| WR-09 | fixed | `da9bd261`; spec `17ea905c` | `setToken` reads `size` once, after the prototype and own-key checks and before the members, as the walk does. A `size` that throws is `restKeyOf`'s catch; one that is not a number, or for which 2 plus the size is over the limit, is handed to the plain walk, not answered `undefined`, so a real `Set` that does not fit reaches the same writer as before (see the RED evidence). Seven new rows. |
| IN-15 | fixed | `82fa6e62`; spec `17ea905c` | `walkKey`'s doc, the module comment, `questionEncoder`'s doc and `questionKey`'s doc say the walk succeeds only when the text fits and may refuse a container whose claimed length or size is over the limit; ADR-QD-221 (1.6), BEH-QD-847 and INV-QD-450 say it too. |
| `getTime` answering `-0` on `new Date(0)` (reviewer's note) | accepted: over-refusal, safe | none | The Date is refused `Unkeyable` though `Equal` grants the equality; a refusal fails closed. |
