# Phase 102: The decision cache is keyed on a snapshot - Pattern Map

**Mapped:** 2026-11-28
**Files analyzed:** 20 (7 src, 4 test/bench, 3 phase instruments, 6 doc/spec families)
**Analogs found:** 19 / 20 (no analog: the bounded generic walker's overflow error, built from `PortKey.ts` itself)

All analog paths are git-tracked (`packages/core/src/*`, `scripts/bench/*`, `.planning/phases/QD-101.1-*/*`; checked with `git ls-files` for the 101.1 files). Line numbers are HEAD `66c52431`.
Phase 101.1 dir below is `P101 = .planning/phases/QD-101.1-not-and-a-composite-matcher-keep-a-deny-row-s-can-t-answer`.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `packages/core/src/PortKey.ts` (bounded generic walker, `canonicalKey` re-expressed over it) | utility | transform | itself, `canonicalKey` `:144-214` | exact |
| `packages/core/src/Question.ts` (`questionKey`, `QuestionKeyRefusal`, `policyKeys`) | utility | transform | `Policy.ts:1360-1383` `policyDepth` + `depthMemo` | role-match |
| `packages/core/src/SharedComputation.ts` (`K extends string`, native `Map`) | service | request-response (single-flight) | itself `:148-169`, `:429-462` | exact |
| `packages/core/src/DecisionCache.ts` (`Map<string, Trace>`, snapshot, refused path) | service | CRUD (cache) | itself `:215-304` | exact |
| `packages/core/bench/DecisionCache.bench.ts` (5 new workloads) | test (bench) | request-response | itself `:63-140` | exact |
| `packages/core/test/{Question,DecisionCache,SharedComputation,PortKey}.test.ts` | test | property + example | `PortKey.test.ts:84-136`, `:386-392` | exact |
| `P102/102-mutation.mjs` | utility (script) | batch | `P101/101.1-mutation.mjs` | exact |
| `P102/102-red-window.mjs` | utility (script) | batch | `P101/101.1-red-window.mjs` | exact |
| `P102/102-BENCH.md`, `P102/bench/{workloads.txt,*.patch,*.sha256,*.meta.txt,analysis.txt}` | record | batch | `P101/101.1-BENCH.md`, `P101/bench/*` | exact |
| Doc comments: `Question.ts`, `AuthSubject.ts`, `QadiAtoms.ts`, `DecisionCache.ts`, bench header, test comments | docs | n/a | see Section 6 | n/a |
| `spec/*` chain + website `advanced.md` | docs | n/a | see Section 5 | n/a |

## 1. Phase 101.1 instruments (copy, rename, change the group)

### `102-mutation.mjs` <- `P101/101.1-mutation.mjs` (95 lines)
Copy whole file. Edits only:
- header invocation `:3` becomes: `pnpm exec stryker run stryker.config.mjs --ignorePatterns .claude --mutate packages/core/src/DecisionCache.ts,packages/core/src/SharedComputation.ts,packages/core/src/Question.ts,packages/core/src/PortKey.ts < /dev/null` (CONTEXT D-18; keep the `--ignorePatterns .claude` explanation `:4-6`; add any further touched `src` file to the group at base).
- `:19-33` `GROUPS[0].files` list becomes `["DecisionCache","SharedComputation","Question","PortKey"].map((n) => \`packages/core/src/${n}.ts\`)`.
- `:38`, `:76`, `:79`, `:80` prefix `101.1-` becomes `102-` (error label, `102-mutation-${which}.json`, base/close read).
- Keep verbatim: `measure` `:42-62` (refuses report with files outside/missing from group), score = detected/(detected+Survived+NoCoverage) `:54-59`, `record base` refuses non-clean `git status --porcelain -- packages` `:67-71` (so base MUST be taken before any `src` edit, with the bench/RED test commits touching only `packages/core/test|bench`... NOTE: that check is over all of `packages/`, so commit the test and bench files first), `compare` exits 1 when close < base `:78-92`.
```js
// :64-77
const [command, which] = process.argv.slice(2);
if (command === "record" && (which === "base" || which === "close")) {
  ...
  if (which === "base") {
    if (execFileSync("git", ["status", "--porcelain", "--", "packages"], { encoding: "utf8" }).trim() !== "") {
      fail("`git status --porcelain -- packages` is not empty: the base is taken on the unchanged tree");
```
Existing record shape: `P101/101.1-mutation-base.json`, `-close.json` (tracked).

### `102-red-window.mjs` <- `P101/101.1-red-window.mjs` (139 lines)
Copy whole file. Edits only:
- `:21-37` `WINDOW`: one entry per RED describe of D-12 (a..g), each `{ file, describe, closedBy }`. `file` = `packages/core/test/DecisionCache.test.ts` (and `Question.test.ts` if used); `describe` = the exact TOP-LEVEL describe title (matched on `test.ancestorTitles[0]` at `:56`, so each RED regression must sit in its own top-level `describe`, with a plain-language title and no phase/plan/CKEY id, AX-08; 101.1 titles carry ADR ids which is allowed, requirement ids are not); `closedBy` = the plan whose `102-0N-SUMMARY.md` closes it (`:121` `existsSync(\`${DIR}/${closedBy}-SUMMARY.md\`)`; suggested plan 03 closes a-g).
- `:114` message label `101-red-window` becomes `102-red-window`.
- Keep: `check` `:43-64` (fails on NO TESTS, on LOAD FAILURE, on any failed test outside an opened describe), `selfTest` `:66-101` (5 cases; adapt the `composite` key names `:67-68`), `spawnSync("pnpm", ["vitest","run",...args,"--reporter=default","--reporter=json","--outputFile.json=..."])` `:129-133`, usage `node <dir>/102-red-window.mjs --open a,b,c <vitest path>...`.

### A/B bench record <- `P101/101.1-BENCH.md` + `P101/bench/` + `scripts/bench/ab.sh` + `scripts/bench/analyze.mjs`
Invocations (101.1-BENCH.md `:27-30`), adapted:
```text
scripts/bench/ab.sh <D>bench/<name>.patch <S>/bench-102 4 head base packages/core/bench/DecisionCache.bench.ts .
node scripts/bench/analyze.mjs <S>/bench-102 base head <D>bench/workloads.txt
node scripts/bench/analyze.mjs --self-test      # must pass before reading the analysis (25 cases in 101.1)
```
- `ab.sh` usage `scripts/bench/ab.sh:2`: `<patch> <outdir> <rounds> <head-label> <patched-label> <bench-file> <test-name-pattern>`. Rounds even and >= 4 (`:36` `rounds_ok`); applies the patch to `packages/`, reverses after; `packages/` must be clean at start and exit; refuses a busy host (exit 6; 101.1 retried every 20 s, 25 refusals). The test-name pattern is a vitest `-t` filter; `.` selects all.
- The patch of record = `git diff HEAD <phase-base> -- packages/core/src` (101.1 `:11`: "reverses the phase's src changes"), so head arm = phase source, patched arm = base, base arm is the analyzer reference (`analyze.mjs base head`, args `<outdir> <reference> <candidate> <workloads>`, `analyze.mjs:1`). Fix the patch in its own commit that holds exactly the patch and its `.sha256` before the run (101.1 `:15-17`), no `packages` edits after.
- Gate (`analyze.mjs:3-12`): median of per-run minima, no workload > +5% (`max_slowdown_pct 5.0`), geometric mean <= +2%; verdict = the last `# gate:` line.
- `bench/workloads.txt` format: one `<test title> :: <bench name>` per line, fixed before any run. Existing 5 `DecisionCache.bench.ts` keys are `DecisionCache.getOrCompute — hit :: repeated lookup, same subject/policy/resource`, `... — hit, realistic tree :: repeated lookup, same subject/tree/resource`, `... — hit, fresh-but-equal subject per lookup :: distinct-but-equal subject object per call`, `... — miss :: distinct policy per call, cache grows across the run`, `... — miss, capacity-bound :: <bench name at bench:140+>`. The 5 new ones (D-15) append lines in the same shape.
- Meta file shape (`P101/bench/determined-path.meta.txt`): `head`, `patch`, `patch_sha256`, `head_label`, `patched_label`, `rounds`, `order`, `bench_file`, `pattern`, `host`, `node`, `cpu`, `start`. `.sha256` file is `<hex>  <name>.patch`.
- BENCH.md sections to copy: "The patch of record" (`:9-17`), "The gate, fixed before the run" (`:19-23`), "Invocations" (`:25-34`), "Meta" verbatim (`:36-52`), host-quiet note (`:54-62`), per-workload table (`:64-107`, columns workload / base min / head min / delta of minima / base spread / verdict), "Analysis summary" with the `#` lines verbatim (`:115-125`), `## Verdict` then `# gate: pass|fail`. Add the D-16 spike figures section (0.5 / 2 / 8 KiB `Map.get`, `canonicalKey` on bench subjects) and the bound's measurement.

## 2. `policyKeys` memo <- `Policy.ts:1360-1383`

```ts
// Policy.ts:1360-1371
export const policyDepth = (self: Policy): number => {
  const known = depthMemo.get(self);
  if (known !== undefined) return known;
  const depth = foldPolicy<number>(self, (node, children) => { ... });
  depthMemo.set(self, depth);
  return depth;
};
// Policy.ts:1373-1383
/**
 * `policyDepth`'s answer per policy object.
 *
 * A policy is an immutable value, and `evaluate` asks its depth before every
 * uncached evaluation (ARCH-02 D-02-e), so the answer is remembered per object
 * rather than re-walked. Weakly held: ... Only the root a caller passed is remembered; subtrees fold
 * within one call.
 */
const depthMemo = new WeakMap<Policy, number>();
```
Copy: `const` `WeakMap` at module scope AFTER its single reader, doc comment in the "what + why immutable + weakly held + root only" shape (also AGENTS.md doc-comment shape). The new one is `const policyKeys = new WeakMap<Policy, Result.Result<string, QuestionKeyRefusal>>()`, with the memo-the-refusal sentence and the "a policy changed in place after it was first asked is out of contract, as `depthMemo` already assumes" sentence (D-03).
`MODULE_STATE_BUDGET` (`scripts/check-house-style.mjs:711`, names `:723`, scan `:733`; AGENTS.md §6 table): counts only `let`/`var` bindings outside any function/class body, read from the TS syntax tree (`scripts/lib/module-state-scan.mjs`); "It counts no `const`, and with it no `const` holding a mutable container (`Policy.ts`'s depth memo, a `Metric`, a lookup table)". Only row today: `packages/react/src/DeveloperSignals.ts` = 1. So `const policyKeys = new WeakMap` is free, `Question.ts` needs no row. Caution: the new `inFlight`/`entries` must be closure-local `const` (inside `makeSharedComputation` / `Effect.sync`), and the old `let inFlight` / `let entries` / `let insertionOrder` go away (they are closure-local anyway, so the budget never counted them).

## 3. `canonicalKey`'s walker (`packages/core/src/PortKey.ts`) and the bounded variant

Current structure (read once):
- `:73-132` frame builders. `:95-102` `objectFrame` takes `Object.getOwnPropertyNames` keys, children `[key, () => Reflect.get(container,key)]`, closes as sorted `"k":v`.
- `:135-136` `unreadable(path, error)` -> `KeyRefusal.Unreadable({ path: [...path], message: thrownMessage(error) })`.
- `:144` `export const canonicalKey = (value: unknown): Result.Result<string, KeyRefusal> => {`
- `:145-148` state: `onPath: Set<object>`, `stack: Array<KeyFrame>`, `path`.
- `:150-151` `unkeyable(kind, brand)` builds `KeyRefusal.Unkeyable`.
- `:154-177` `visit(child)`: returns a leaf token string (`u`,`n`,`t`,`f`,`d..;`,`b..;`,`s"..."`, `D..;`, `R"..."`) or a `KeyFrame` (container) or a refusal. `:163` cycle -> `KeyRefusal.Circular`.
- `:180-208` `walk()`: loop; leaf token pushed into `parent.tokens` `:189`; container pushed `:193-195`; child read `:203-205` (`path.push(segment); next = visit(read())`); on exhaustion `top.close(top.tokens)` `:199-201`.
- `:210-213` `Result.try({ try: walk, catch: (error) => unreadable(path, error) }).pipe(Result.flatMap((walked) => walked))`.

Where a bounded variant branches, without touching `canonicalKey`'s public signature:
1. Extract everything in `:144-214` into a package-private `const walkKey = <E>(value: unknown, budget: Budget<E> | undefined)` (module-private, or exported to `Question.ts` only; it is NOT in the barrel, the gate-13 surface is unchanged) returning `Result.Result<string, KeyRefusal | E>`, where `Budget<E> = { limit: number; overflow: (path: ReadonlyArray<string|number>) => E }`. `canonicalKey = (value) => walkKey<never>(value, undefined)`, so its type is `Result<string, KeyRefusal | never>` = `Result<string, KeyRefusal>` with no `as` (D-04).
2. Counting points, all already single choke points:
   - leaf: in `visit`, at each `Result.succeed(<token>)` (`:155-160`, `:167-168`) add `token.length`; simplest is to count once where `walk` consumes a string `found` (`:186-190`) so one line covers every leaf and every closed container (but a container's close text is only known at `:201`; per D-04 count container minimum 2 at push `:193`, and key name length+1 at the `objectFrame` child step `:99`/`:203`, i.e. when `read()` for an object frame child is about to run).
   - container minimum 2: at `:193` (`onPath.add(found.container)`).
   - key-name cost: `objectFrame`'s `keys` (`:96`) known at frame creation; add `sum(key.length + 1)` there or per child at `:203-205`.
   - the check `if (spent > limit) return Result.fail(budget.overflow([...path]))` goes right after each add, inside `walk` (it already returns `Result` values, `:183`, so no throw is needed and the `Result.try`/`unreadable` path at `:212` is untouched).
   - Work stays O(bound): `Array.from({ length: container.length }, ...)` in `arrayFrame` `:108` and `Array.from(container, ...)` in `setFrame` `:115` allocate children eagerly: a 1,000,000-element array allocates a 1e6 child list BEFORE the budget can refuse (and `mapFrame` `:123` flattens all entries; `objectFrame` `:96` `getOwnPropertyNames` all keys). To make "O(bound)" true for D-13's 1,000,000-element-array row, the planner must either check `container.length`/`size` against the remaining budget (each element costs >= 1 char) before building the frame in `visit` (`:170-172`), or build children lazily. Flag this in the plan.
3. The 101.1-style rule applies: no `as`, no `switch`; `Result.fail` from the walker, dispatch `QuestionKeyRefusal` with `Match.tagsExhaustive` where a message is needed (`describeKeyRefusal` is `PortDescription.ts`, public, unchanged).

`KeyRefusal` (public, closed): `PortDescription.ts:85-89` (`Data.TaggedEnum`; members `Circular`, `Unkeyable`, `Unreadable`, with `UnkeyableKind` imported at `PortKey.ts:58`). Private extension per D-02: a `Data.TaggedEnum` or plain tagged union in `Question.ts` = `KeyRefusal | TooLarge { path, limit }`.

Every caller of `canonicalKey` (all in `packages/core`; none in other packages, features, scripts):
| Caller | Use |
|---|---|
| `packages/core/src/PortDerivation.ts:36` import, `:117` `Result.flatMap(canonicalKey)` | derived port request key (unbounded, unchanged) |
| `packages/core/src/CustomPredicate.ts:30` import, `:269` `canonicalKey([ ... ])` | custom predicate request key (unbounded, unchanged) |
| `packages/core/src/PortDescription.ts:308` | doc comment only |
| `packages/core/test/PortKey.test.ts:15` import; `:21`, `:28` helpers `keyText`; `:84`, `:139`, `:157`, `:320`, `:386` describes | the key law + totality + refusals + format |
| `packages/core/test/PortDescription.test.ts:32`, `:119`, `:516`, `:551` | key equals `canonicalKey` of the wire question |
| `packages/core/test/PortConformance.test.ts:508` | "are canonicalKey over the question each port is asked" |
New `questionKey` property rows (D-01/D-13) copy the `PortKey.test.ts` law at `:84-92` and `:386-392`:
```ts
// PortKey.test.ts:386-391
describe("canonicalKey — the key law over the wider domain (ARCH-65)", () => {
  it("agrees with Equal.equals", () => {
    ... assert.strictEqual(keyText(a) === keyText(b), Equal.equals(a, b), "key equality must be Equal.equals");
```
(Note the new property's oracle is `canonicalKey([policy, subject, resource, action, maxDepth])` equality plus refusal agreement, and `subjectEquivalence` agreement on keyable subjects; generators over `helpers.ts:331` `policyArbitrary`.)

## 4. `SharedComputation`'s key type: every instantiation

Declaration sites to change: `SharedComputation.ts:57` `export interface SharedComputation<K, A, E>` and `:148-150` `export const makeSharedComputation = <K, A, E>(hooks: SharedComputationHooks<K, A, E>): SharedComputation<K, A, E>`. D-09 makes it `<K extends string, A, E>`. Also `SharedComputationHooks<K,A,E>` (declared above `:57`; read it before editing) and `InFlightClaim<A, E>`.

Instantiations (all must satisfy `K extends string`):
| File:line | Current K | After |
|---|---|---|
| `packages/core/src/DecisionCache.ts:253` `makeSharedComputation<Question, Trace, EvaluationError>` | `Question` | `string` (REQUIRED edit) |
| `packages/core/test/SharedComputation.test.ts:29` `<string, number, string>` | string | compiles unchanged |
| `...:190` `<string, number, never>` | string | unchanged |
| `...:269` `<string, number, never>` | string | unchanged |
| `...:322` `<string, number, never>` | string | unchanged |
| `...:641` `<string, number, number>` | string | unchanged |
No other importer (`grep makeSharedComputation|SharedComputation<` over `packages`).
Test harness over native `Map<string, number>` already exists at `SharedComputation.test.ts:25-38` (keep untouched, D-09).

Code to change in `SharedComputation.ts`:
```ts
// :159, :163-169  (forget keeps its identity check)
let inFlight = HashMap.empty<K, InFlightClaim<A, E>>();
const forget = (key: K, entry: InFlightClaim<A, E>): void => {
  const current = HashMap.get(inFlight, key);
  if (Option.isSome(current) && current.value === entry) {
    inFlight = HashMap.remove(inFlight, key);
  }
};
```
becomes `const inFlight = new Map<K, InFlightClaim<A, E>>();` and `if (inFlight.get(key) === entry) inFlight.delete(key);`.
```ts
// :434-447 claim step, one synchronous step, order cached -> inFlight -> claim UNCHANGED
const existing = HashMap.get(inFlight, key);
if (Option.isSome(existing)) { existing.value.waiters += 1; return { _tag: "Joined", entry: existing.value }; }
...
inFlight = HashMap.set(inFlight, key, entry);
// :455-461 reset
HashMap.forEach(inFlight, (entry) => { entry.standing = afterReset[entry.standing]; });
inFlight = HashMap.empty<K, InFlightClaim<A, E>>();
```
becomes `const existing = inFlight.get(key); if (existing !== undefined) {...}`, `inFlight.set(key, entry)`, `for (const entry of inFlight.values()) entry.standing = afterReset[entry.standing]; inFlight.clear();`. Drop the `HashMap` import `:31` (and `Option` only if nothing else uses it: `hooks.cached` still returns `Option`, `:432-433`, so KEEP `Option`). Module doc `:12` "a `HashMap`, so `Equal` semantics" -> "a native `Map` over a string key, so value semantics". Also fix the stale comment at `:422-426` ("appending it to the adapter's insertion order twice") only if it now says something false (the ARCH-45 reasoning moves to "set twice").

## 5. `DecisionCache.ts` re-keying (analog: itself, `:215-304`)

Imports now (`:16-19`): `Chunk`, `Context`, `Effect`, `HashMap`, `Layer`, `Metric`. After: drop `Chunk`, `HashMap` (D-10); add `Result` (`import * as Result from "effect/Result"`, the same namespace form as `PortKey.ts:55`) and `import { questionKey } from "./Question.ts"` (named import beside the existing `import type { EvaluateOptions, Question }` `:25`; keep `import type` for the types, a separate value import for `questionKey`).

Replace `:235-249` with `const entries = new Map<string, Trace>();` (closure-local `const` inside `Effect.sync`, `:225`). `settle` (`:255-281`) becomes:
```ts
cached: (key) => Option.fromNullishOr(entries.get(key)),   // check installed effect/Option name; `cached` keeps its Option return (D-09)
settle: (key, exit) => {
  if (exit._tag === "Success") {
    entries.set(key, exit.value);
    if (options?.capacity === undefined) return;
    for (const oldest of entries.keys()) { if (entries.size <= options.capacity) break; entries.delete(oldest); }
  }
},
```
(deleting during `for…of` over a Map's `keys()` is well-defined; ARCH-114: no `keys().next().done` guard. The `capacity === undefined` early return keeps the unbounded path from iterating.) `getOrCompute` (`:284-288`) becomes `Effect.suspend` (D-05): compute `questionKey(key)` once; `Result.isFailure` -> `Metric.update(decisionCacheLookupsTotal, "miss")` then `walk(key, options?.concurrency)` mapped to `{ trace, outcome: "miss" }`, no `shared.run`; success -> `shared.run(snapshot, walk(key, options?.concurrency))` mapped as now. Copy the existing shape:
```ts
// :284-288 (current)
const getOrCompute: DecisionCacheShape["getOrCompute"] = (key, options) =>
  Effect.map(shared.run(key, walk(key, options?.concurrency)), (found) => ({
    trace: found.value, outcome: found.outcome,
  }));
// :290-302
size: Effect.sync(() => HashMap.size(entries)),   // -> entries.size
clear: Effect.sync(() => { entries = HashMap.empty...; insertionOrder = Chunk.empty(); shared.reset(); }),  // -> entries.clear(); shared.reset();
```
`onOutcome: (outcome) => Metric.update(decisionCacheLookupsTotal, outcome)` (`:282`) stays: the refused path must update the same metric through the same call so the label set stays closed. The metric declaration `EvaluationMetrics.ts:186-189` is not edited. Keep it a plain arrow returning an Effect (D-21; `Effect.suspend`, not `Effect.fn`/`fnUntraced`: UNTRACED_BUDGET unchanged).

Capacity validation `:226-233` stays; rewrite the reasons paragraph `:200-210` (no `Chunk.splitAt`; negative would evict every entry, `NaN` would now evict every entry too because `size <= NaN` is false).

## 6. Doc sentences that become false: file:line

Source (CKEY-05, D-11):
| File:line | Exact claim |
|---|---|
| `packages/core/src/Question.ts:124-126` | "That structural comparison is exported by name as `subjectEquivalence`... decides 'same subject' by the same rule" (rule now agrees only on keyable subjects) |
| `Question.ts:128-130` | "As the cache key it is used in a `HashMap` **directly**, with no serialization step ([INV-QD-030])." |
| `Question.ts:130-141` | "Effect's `Equal`/`Hash` compare plain objects structurally, nested included ... so two equal questions hit however their properties were ordered, and two different ones cannot collide" and the whole `Set`/`Map` `Equal`/`Hash` special-case paragraph through "`pins the actual mechanism`" (`:141-153`); the `JSON.stringify` history `:155-159` stays (D-11) |
| `Question.ts:179-190` `questionOf` | code unchanged; doc "so two questions built by different callers hash alike" (`:177-178`) says "hash alike": reword to "key alike" |
| `packages/core/src/AuthSubject.ts:131-145` | "This is the rule `DecisionCache`'s key already relies on — it holds the whole `AuthSubject` and compares it with `Equal.equals`" (`:137-139`) |
| `packages/react/src/QadiAtoms.ts:206` | "The comparison is `@qadi/core`'s own, the one `DecisionCache`'s key uses" (`:205-207`); QadiAtoms `:257-261` ("keys structurally, a `MutableHashMap`, which compares with `Equal.equals`") is about the QuestionBook and stays TRUE (deferred) |
| `packages/core/src/DecisionCache.ts:154-161` | staleness paragraph: add the in-place rule |
| `DecisionCache.ts:150-152` | "not a leak across subjects, since the key includes the whole subject" (still true, keep) |
| `DecisionCache.ts:194-213` | FIFO paragraphs: "`Chunk.splitAt` rounds that count down ... reads a negative or `NaN` one as zero" and "`entries` is never evicted" ; `:200-210` capacity paragraph |
| `DecisionCache.ts:236-248`, `:264-278` | inline comments naming `insertionOrder`, `Chunk`, "a `HashMap` has no order to walk" (deleted with the code) |
| `packages/core/src/SharedComputation.ts:12` | "generic over its key (a `HashMap`, so `Equal` semantics)" |
| `SharedComputation.ts:148-158` | "A plain, directly-reassigned `HashMap`" comment |
| `packages/core/bench/DecisionCache.bench.ts:4-6` | "ADR-QD-031 built the cache around a structural key — `Equal.equals` walks subject, policy and resource whenever the reference shortcut misses" |
| `bench:19`, `:23` | "every comparison the structural key does"; "the HashMap grows across the run" |
| `bench:53-54` | "`Equal.equals`'s structural walk is exactly as deep as the tree it walks (CO-04)" |
| `bench:94-101` | "`getOrCompute`'s key is the whole subject plus the whole policy ... pays the full structural hash+equals walk every time" and the effect `Hash.js`/`Equal.js` `equalityCache` rc.116 paragraph `:101-110` |
| `bench:124` | "only the cache's own HashMap grows per call" |
| `packages/core/test/DecisionCache.test.ts:316` | comment "cache key is that the installed `effect@4.0.0-rc.116`'s `Equal`/`Hash` ..." (read the surrounding block before rewording) |
| `DecisionCache.test.ts:1054`, `:1078`, `:1222` | `Chunk.splitAt` / `insertionOrder` comments (titles and assertions stay, D-11) |
| `packages/core/test/PortConformance.test.ts:619` | "That the key is `Equal.equals` (an equal request ..." about PORT keys: stays TRUE, do not touch |
| `packages/core/test/Question.test.ts:84-115` | `Equal.equals`/`Hash.hash` assertions on plain objects: stay true, add sibling `questionKey` rows (D-14) |
| `packages/core/test/Lifecycle.test.ts:51` | `Equal.equals(asked.question, keys[0])`: a test of question equality, stays true |

Spec (D-19; exact sentences):
| File:line | Sentence that becomes false / must change |
|---|---|
| `spec/decisions/031-decision-cache.md:69-90` ("The key includes the subject..."), `:85` "The key is built by stringifying", `:141-162` capacity addendum ("oldest-inserted entry", "eviction order is insertion order") | read `:34-140` before amending; the amendment is a dated note, FIFO stays true; mechanism wording ("`entries`", `Chunk`) must not claim `HashMap` |
| `spec/decisions/042-a-projection-is-not-an-identity.md:102-124` "### The cache key is the question itself" | "`keyOf` is **deleted**. `HashMap` and `Chunk` hold `DecisionCacheKey` directly." / "Effect's `Equal`/`Hash` compare plain objects structurally, nested included" / "**Property order now hits.** ... a *real* structural comparison" / "**Distinct questions cannot share a key** (INV-QD-030)". Supersede with a dated note. `:51-73` ("`DecisionCache` stringified the question") is history, keep. |
| `spec/invariants.md:1243-1275` INV-QD-030 | Source: "the `Question` is used as a `HashMap` key directly, with no serialization step. Effect's `Equal`/`Hash` compare plain objects structurally, nested included, so equality of keys is equality of questions." ; Implication "now **hit** ... comparison is now real structural equality" (`:1271-1274`) |
| `spec/invariants.md:1396-1425` INV-QD-033 | Source: "records that `Equal`/`Hash` special-case `self instanceof Set` and fold its elements order-independently, so two subjects ... still compare equal as cache keys. `DecisionCache.test.ts`'s 'equal grants, different Set identity, still a hit' pins this mechanism." (mechanism becomes `canonicalKey`'s sorted multiset) |
| `spec/invariants.md:1003-1030` INV-QD-025 | "**The key is a security boundary** ... The key is `subjectId + policy + resource + action`." (stale on base: it is the 5-tuple including subject and `maxDepth`) |
| `spec/invariants.md:3842` INV-QD-307 | Source line names `DecisionCache.ts` (`clear` calling `shared.reset()`): "Source checked; semantics do not move"; Enforcement says "`stryker.config.mjs` mutates both source files" |
| `spec/invariants.md:4498-4506` INV-QD-379 | "the cache's insertion order holds the key of every completed entry once" ; Source "(`settle`: `Chunk.splitAt` over `insertionOrder`, then `HashMap.removeMany`; `clear`)"; Implication "because `Chunk.splitAt` takes no keys for a count of zero or below" |
| `spec/invariants.md:3716-3722` INV-QD-280 | "`Question` and `DecisionCache` already called two requests the same with `Equal.equals`" (becomes: the question key is `canonicalKey` too; also `spec/decisions/133-a-port-request-is-derived-from-its-wire-question.md:43` "`Question` use `Equal.equals` (Phase 17 verified it)", and `spec/decisions/094-a-port-is-described-once.md:238-259`) |
| `spec/behaviors/21-decision-cache.md:153-209` BEH-QD-166 | "Eviction removes the oldest `size(entries) - capacity` keys in one step, and `Chunk.splitAt` rounds that count down ... reads a negative or `NaN` one as zero. A negative `capacity` would therefore evict every entry ... and a `NaN` one would evict none" (`:163-170`; a `NaN` now evicts every entry); and the "Amended 2026-11-21" note `:172-173`; "appended to the insertion order twice" `:196-200`; "Eviction is FIFO (insertion order)" `:203-206` stays |
| `spec/behaviors/21-decision-cache.md:211-246` BEH-QD-167 | "The key MUST identify the question structurally. Two distinct `Question` values MUST NOT resolve to one entry." (stays as requirement but the mechanism) ; "The key is the `Question` itself, held in the `HashMap` with no serialization step. Effect's `Equal`/`Hash` compare plain objects structurally ... neither requirement above needs anything else to hold." (`:222-225`); "It is now a hit, and safely: the comparison is real structural equality" (`:244-246`) |
| `spec/behaviors/21-decision-cache.md:248-298` BEH-QD-168 | the stale ` ```ts export interface DecisionCacheKey {...}` ` fence `:251-258` (replace by `Question`, D-19); "`AuthSubject` compares structurally, built-in `Set` grants included" (`:284`); the "Corrected in CCR-QD-128" block `:288-295` (`Equal.equals`/`Hash.hash` special-case `Set`) ; "See `DecisionCache.ts`'s own `Question` doc comment" (it is `Question.ts`) |
| `spec/behaviors/21-decision-cache.md:13` | Change History row: add 1.13 |
| `spec/behaviors/25-inspection.md:25-` BEH-QD-189 | `CacheOutcome = "hit" | "coalesced" | "miss"` fence stays byte-identical; add the sentence "a refused question reports `miss`" |
| `spec/traceability.md:227` | INV-QD-030 row: "`Question` is the `HashMap` key itself; Effect's structural `Equal`/`Hash` replace `JSON.stringify`" |
| `spec/traceability.md:230`, `:319`, `:445` (ADR-QD-042 row), `:593` (`Question.test.ts`), `:670` (`DecisionCache.test.ts`), `:672` (`SharedComputation.test.ts`), `:572` (`PortKey.test.ts`) | rows to restate/extend; also add new INV/ADR rows |
| `spec/README.md` (CCR table, last rows ~`:348-359` are 2026-11-10/12 entries; highest on disk is CCR-QD-494) and `spec/decisions/index.yaml` (rows like `:409` ADR-QD-132, `:548`) | new ADR + CCR rows; reserve ids with `node scripts/next-id.mjs` |
| `apps/website/src/content/docs/docs/packages/core/advanced.md:84-93` "## Decision cache" | currently one intro paragraph and one `ts` fence (`decisionCacheLayer({ capacity: 500 })`); add one prose paragraph, no fence (snapshot rule, mutation out of contract, class instances not cached). No sentence there says the key is `Equal`-compared. |
| `apps/website/src/content/docs/docs/reference/upgrading.md:366` | "Two requests now share a key exactly when every argument is `Equal.equals`" — about PORT keys, stays true |

Doc-fence note (AGENTS.md §12): BEH-QD-168's ` ```ts ` fence is non-compiled listing; if the corrected `Question` listing is changed to ` ```typescript ` it must compile. Keep ` ```ts `.

## 7. Other analogs and shared patterns

### Shared: property test shape (`PortKey.test.ts`)
Fast-check law in both directions (`:84-92`), a totality check that never throws (`:139-153`, incl. `deep` nesting), refusals table (`:157`), format pins (`:320`). `questionKey`'s tests copy this: law property, `doesNotThrow` over a throwing getter, `TooLarge` rows with a counting getter/Proxy (D-12 d, D-13). Generators must draw shared refs, class instances, `Set`/`Map`, `undefined` values and over-bound values (INV-QD-018 failure mode, D-13).

### Shared: metric reads
`Metric.value(decisionCacheLookupsTotal)` (never an id literal; `METRIC_ID_LITERAL_BUDGET`), tagged series read as `decisionCacheLookupsTotal.<Outcome>` per AGENTS.md §6. Declaration `EvaluationMetrics.ts:186-189`, description literal never edited (registry key includes the description).

### Shared: house rules every new line obeys
`import * as X from "effect/X"` namespace imports with `.ts` relative extensions; `import type` for type-only; `Match.tagsExhaustive`, never `switch`; no `as`/`!`/`any`/`Record<string, unknown>`; no `Effect.fnUntraced`; no module-scope `let`; no `// Stryker disable`; doc comment = one-line summary then rationale. Errors/refusals are plain tagged values (here `Result` failures), `Data.TaggedError` is only for thrown/Effect-channel errors; a new refusal member does not add a `Schema.TaggedError` so `SCHEMA_ERROR_BUDGET` is untouched.

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| bounded `walkKey<E>` generic overflow error in `PortKey.ts` | utility | transform | Nothing else in the repo threads a generic error type through a stack-based walker; derive from `canonicalKey` itself (Section 3). `JsonHazard.ts` `wireHazard` is the style reference named in `PortKey.ts:50-52` for the iterative walk. |

## Metadata

**Analog search scope:** `packages/core/{src,test,bench}`, `packages/react/src`, `scripts/bench`, `scripts/check-house-style.mjs`, `spec/{decisions,behaviors,invariants.md,traceability.md,README.md}`, `apps/website/src/content/docs`, `.planning/phases/QD-101.1-*`
**Files read:** about 25 (large spec files read by line range only)
**Pattern extraction date:** 2026-11-28
