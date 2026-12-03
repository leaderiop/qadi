---
phase: QD-118-binding
reviewed: 2026-12-03T00:00:00Z
depth: standard
files_reviewed: 23
files_reviewed_list:
  - packages/core/src/ClientDecisionWire.ts
  - packages/core/src/DecisionsWire.ts
  - packages/core/src/PolicyCatalog.ts
  - packages/core/src/ResourceWire.ts
  - packages/core/src/index.ts
  - packages/effect-ui/src/Asking.ts
  - packages/effect-ui/src/BindingMetrics.ts
  - packages/effect-ui/src/DecisionBatcher.ts
  - packages/effect-ui/src/DecisionLayer.ts
  - packages/effect-ui/src/DecisionQuery.ts
  - packages/effect-ui/src/Evaluation.ts
  - packages/effect-ui/src/Gates.ts
  - packages/effect-ui/src/PageState.ts
  - packages/effect-ui/src/Reading.ts
  - packages/effect-ui/src/Recheck.ts
  - packages/effect-ui/src/Subject.ts
  - packages/effect-ui/src/index.ts
  - packages/testing/src/SeededFixtures.ts
  - packages/effect-ui/package.json
  - scripts/check-house-style.mjs
  - scripts/check-package-install.mjs
  - stryker.effect-ui.mjs
  - pnpm-lock.yaml
findings:
  critical: 0
  warning: 5
  info: 5
  total: 10
  necessity: 0
status: issues_found
---

# Phase QD-118: Code Review Report

**Reviewed:** 2026-12-03
**Depth:** standard
**Files Reviewed:** 23
**Status:** issues_found

## Summary

I read all of `packages/effect-ui/src` whole, the diffs of the core and testing changes and the diffs of the scripts and Stryker config. The lockfile diff adds only workspace links to `@qadi/effect-ui`, the `packages/effect-ui` importer block that resolves to versions already in the lockfile, and the `ws` 8.22.1 to 8.23.1 dedupe. No new third-party package appears.

No critical defect found. I checked the following paths and found them closed:
- **Subject switch.** The fetcher guards on the registry's current key before costing anything. Every reader goes through `outcomeOf(result, subject.key)`, and an `undefined` subject reads `Pending`. `Reading.play.test.ts` checks that no frame after `SetSubject(B)` shows A's allow.
- **Fail-open.** Local evaluation maps every typed error to `DecisionUnavailable`. The server role turns every cause into an interrupt. A reply for another subject interrupts the whole batch. `Exit` completion is idempotent (`completed` flag in `internal/request.ts`), so the final `ensuring` cannot override an earlier completion.
- **Row matching.** Rows are matched by id, so a reply that reorders, drops or repeats rows still answers each entry correctly.
- **Depth bound.** `RESOURCE_WIRE_MAX_DEPTH = MAX_DECODE_DEPTH - 3` is exact. A resource sits at depth 3 in a request and the guard refuses `depth > max`.
- **Subject leak.** The subject is Redacted in the shared atom and in `SetSubject`'s args. Page state carries only the key and the policy ref. Metrics carry only a refusal tag.

The remaining defects are availability and integrity-of-defence issues (WR-01 to WR-05) and a few type-level and documentation points.

### Answers to the executors' questions

1. **`PolicyRefOf`/`ProjectedResource` branded through an overload: confirmed, it is an unchecked cast and there is an Effect-native route.** See WR-01. The executors' claim that `Brand.nominal` cannot be made generic over the policy is wrong. I compiled a generic wrapper in a scratch project against the installed `effect@4.2.0`: `const brandFor = <N extends string>() => Brand.nominal<P<N>>()`, with `P<N>` an intersection of a wire record type and `Brand.Brand<\`For:${N}\`>`. It typechecks, and a `P<"edit">` is not assignable to `P<"other">`.
2. **`ClientDecisionWireKeyless` static type still lists `subjectKey`: confirmed, a type hole worth closing.** See WR-02.
3. **A defect in the client role is never re-polled: confirmed and mostly intended, with a sharper edge than the comment admits.** See IN-02. It reads `Failed`, fail-closed, so there is no safety defect.
4. **`remoteEvaluation` POST has no timeout: a defect against the module's own stated guarantee.** See WR-03. Fail-closed, but permanent while mounted.
5. **`visibleOf`/`isVisible` read an obligated allow as visible: the code matches BEH-QD-893.** See IN-01, info only.
6. **`HydrationMarker` forged or stale: a client-forged `"client"` marker suppresses the re-check.** See WR-04. A forced `"server"` marker is harmless.
7. **`[no-named-effect-submodule-import]` exemption: dismissed.** It is scoped exactly. The path test is `rel.startsWith("packages/effect-ui/")`, with the trailing slash, so `packages/effect-ui-foo/` is not covered. The specifier test is exact set membership of `effect/ui` and `effect/ui/testing`, so `effect/ui/Query`, `effect/uikit` and `effect/Effect` are still refused. Five planted self-tests pin both edges. The regex change only adds a capture group.

## Warnings

### WR-01: Brand minted by an overload cast, and the gate prop schema mints the brand on decode

**File:** `packages/effect-ui/src/Asking.ts:48-51`, `packages/effect-ui/src/Gates.ts:39-42`, `packages/core/src/PolicyCatalog.ts:51-52`

**Issue:** `projected`, `projectedResourceSchema` and `nameRef` each state a branded return type in an overload and return the unbranded value in the implementation. TypeScript only checks that the two signatures are loosely compatible, so the overload hides an unchecked assertion from the reader and from the `no as` gate. The comments' reason ("`Brand.nominal` cannot make one generic over the policy") does not hold. A generic wrapper works, which I verified by compiling it:

```ts
const projectedFor = <N extends string>() =>
  Brand.nominal<ProjectedResource<PolicyRefOf<N>>>();
// projectFor: Result.map(..., (wire) => projectedFor<N>()(wire))

const refFor = <N extends string>() => Brand.nominal<PolicyRefOf<N>>();
// definePolicies.ref: refFor<N>()(brandPolicyRef(...))
```

`Gates.ts` is worse than the other two. `projectedResourceSchema()` makes the codec's decoded type `ProjectedResource<PolicyRefWire>` for any `ResourceWire`. Any wire resource that goes through the gate's `props` schema therefore carries the "projected for a policy" brand with nothing behind it, so the brand is minted by decoding. Gate props are the one place the brand claims something about data that may arrive from page state (`~props`).

**Fix:** Replace the three overloads with the generic `Brand.nominal` wrapper. For the gate props, either decode `resource` as plain `ResourceWire` and let the `Can`/`Cannot` types take `ResourceWire` (the package doc already says the compile-time tie "does not reach a component's props"), or build the schema with `Schema.fromBrand` over a nominal constructor so the brand is declared once, visibly, and not by a cast in disguise.

### WR-02: `ClientDecisionWireKeyless`'s static `Encoded` type still admits a `subjectKey`

**File:** `packages/core/src/ClientDecisionWire.ts:74-124`

**Issue:** `allowArmWith` and `denyArmWith` take `subjectKey: KeyField`, where `KeyField` is a union of two schema types. The returned `TaggedStruct`'s `subjectKey` field is therefore typed as that union, and `Encoded` keeps `subjectKey?: SubjectKey` for the keyless arms. Because `DecisionsAnswer`'s rows use these arms, TypeScript accepts a reply row that carries a key, and only the runtime `Schema.Never` refuses it. INV-QD-463 depends on keyless rows. A row built in a typed server handler therefore fails at encode time, not at compile time. The owner's rule is that a closed type is preferred to a runtime check.

**Fix:** Make the builders generic in the field, so each arm keeps its own field type:

```ts
const allowArmWith = <K extends KeyField>(subjectKey: K) =>
  Schema.TaggedStruct("Allow", { ...Struct.pick(DecisionWireAllow.fields, ALLOW_CARRIED), disclosure: AllowDisclosure, subjectKey })
    .pipe(Schema.decodeTo(...));
```

Do the same for `denyArmWith`. Add a `.tst.ts` pin that `ClientDecisionWireKeyless["Encoded"]` has `subjectKey?: never`. `Reading.tst.ts`-style pins need a positive twin per the house rule.

### WR-03: A hung decisions POST leaves entries pending forever, against the batcher's own guarantee

**File:** `packages/effect-ui/src/DecisionBatcher.ts:125-135`

**Issue:** The module doc says "No entry is ever left waiting", and lists a transport failure as completing every entry. `client.execute` has no deadline. A connection that accepts the request and never answers keeps `runBatch` suspended. Every entry in the batch stays `Initial` or `waiting`, which reads `Pending`, so gates render nothing. The query's refetch rule only fires after a result settles, so nothing ever re-asks. A user behind a stalled proxy sees empty gates until a reload. The 5-second `Evaluation` retry exists for exactly this class of failure, but is unreachable here. No test covers a never-resolving client (`DecisionBatcher.test.ts` and `RemoteEvaluation.test.ts` have no hang case). Fail-closed holds, so this is availability and not safety.

**Fix:** Bound the call inside the pipeline, before `catchCause`, so a timeout becomes `unread` and `failAll` completes every entry as `Evaluation`, which then retries at 5 seconds:

```ts
Effect.flatMap((request) => client.execute(request)),
Effect.flatMap((response) => response.json),
Effect.timeout("10 seconds"),
```

Add a `TestClock` test with a never-completing client.

### WR-04: The re-check of hydrated seeds is gated on a marker the page payload controls

**File:** `packages/effect-ui/src/Recheck.ts:163-168,194-200,215-217`, `packages/effect-ui/src/PageState.ts:21-24`

**Issue:** `StartupRecheck` invalidates only when the `qadi/HydrationMarker` entry in page state reads `"server"`. `readPageState` accepts that entry "as it is" and validates only the `qadi/Decision` entries. The module doc says page state "may have been altered by a cache, a proxy or an attacker". The re-check is the only thing that corrects a tampered or poisoned `Allow` seed, because `readPageState` checks keys and shape but not verdicts. An actor who can change a seed can set the marker to `"client"` in the same payload, and the forged allow then stays until its 5-minute `staleTime` runs out, with no re-check issued. The reverse direction is harmless: a forced `"server"` marker only causes a refetch. The marker therefore adds a way to opt out of the integrity defence that is controlled by the party the defence is for. A presentation-only allow is the stated trust level, but this is the one defence the design relies on to bound it.

**Fix:** Do not let the payload decide. In `readPageState`, when the decision list is non-empty, require the marker entry to be present and to decode as `"server"`, else refuse `Malformed`. This is a small addition beside the existing entry checks and closes the suppression. Alternatively derive "hydrated" from the client's own knowledge, for example `heldSeed`-style detection of any keyed seed in the cache, and drop the payload marker.

### WR-05: A throwing `onSeedSuperseded` callback turns a successful evaluation into a defect

**File:** `packages/effect-ui/src/DecisionLayer.ts:139-147`

**Issue:** The host callback runs inside `Effect.sync` in the fetcher, after `evaluate` succeeded. A throw there is a defect that fails the whole fetch. In the client role the entry is stored as `Failure` with a defect cause. `decisionRefetchInterval` finds no typed error, so it returns `undefined` (never re-polled). The user's decision is lost because of a host logging bug, and the gate reads `Failed` for as long as the entry stays mounted. The metrics for the re-check were already updated, so the counters and the entry disagree.

**Fix:** Contain the callback:

```ts
yield* Effect.try(() => options.onSeedSuperseded?.({ ... })).pipe(Effect.ignore);
```

`Effect.ignore` on a failed `Effect.try` swallows the throw, and the decision is returned. Add a test where the callback throws.

## Info

### IN-01: `visibleOf`/`isVisible` read an obligated allow as visible (question 5)

**File:** `packages/effect-ui/src/Reading.ts:134-162`

**Issue:** The two readers read `Allowed` through `$match`, so an allow carrying a binding obligation returns its `visibleFields`, while `gate` and `isAllowed` refuse it. This matches BEH-QD-893 ("`visibleOf` MUST return an allowed decision's `visibleFields`") and `@qadi/react`'s `useProjected`. It is not a code defect. It is a trap for a caller: a view that gates a field on `isVisible` and a button on `isAllowed` shows the field for a decision it will not act on.

**Fix:** None required. Consider one doc line on `isVisible` saying that an obligated allow is visible but not allowed.

### IN-02: Defect in the client role: fail-closed and not re-polled (question 3)

**File:** `packages/effect-ui/src/DecisionQuery.ts:61-70`, `packages/effect-ui/src/Evaluation.ts:68-77`

**Issue:** `localEvaluation` maps typed `decide` errors with `mapError`, so only defects (`Effect.die` in a resolver, a thrown callback per WR-05) reach the fetcher as defects. Such an entry is `Failure` with no typed error, `decisionRefetchInterval` returns `undefined`, and the gate reads `Failed`, which is a denial or `failed` arm. It is never an allow. It is inconsistent in one respect: a typed outage retries in 5 seconds and a defect from the same attribute store never does while the entry is watched. A transient `die` therefore locks the gate for as long as it stays mounted. The comment calls this deliberate ("nothing here can tell it heals"), which is a reasonable choice and not a defect. I confirm it is intended and fail-closed.

**Fix:** None required. If an app wants availability over strictness, map defects in `localEvaluation` with `Effect.catchCause` to `DecisionUnavailable("Evaluation")`, at the cost of hiding the bug from tracing.

### IN-03: The grouped-resolver key is ambiguous, and completion does not re-check each entry's subject

**File:** `packages/effect-ui/src/DecisionBatcher.ts:138-141,90-91`

**Issue:** The group key is `` `${subject}|${policy}` ``. A subject id may contain `|` and a policy ref's name may too, so two different (subject, policy) pairs can produce one key. The batch's subject is `entries[0]`'s, and the reply's `subject` is compared with that one only. In a contrived collision an entry of subject S2 would be completed from a reply for S1. The window is the 5 ms batch window around a subject switch, and ids come from the app's own session, so I rate this low. A cheap defence in depth removes it.

**Fix:** Key by an unambiguous tuple (`JSON.stringify([subject, policy])`), and in the `Answered` arm compare `reply.subject` against each entry's own `request.args.subject`, interrupting the mismatches.

### IN-04: `projectFor` ships the whole resource for a `Whole` projection

**File:** `packages/effect-ui/src/Asking.ts:62-75`, `packages/core/src/ResourceProjection.ts:104-130`

**Issue:** The module doc says the projection keeps "a whole resource out of the query's keys and the page's state". For a policy with `HasCustom` or a root `ResourceRef`, `resourceKeyProjection` is `Whole` and `projectResource` returns the resource itself. The whole resource then goes into `args`, into page state and into the POST body. It is bounded only by `RESOURCE_WIRE_NODE_BOUND` (262144 nodes) per row and 100 rows per request. This is the documented "when unsure, Whole" rule in core, but the doc in `Asking.ts` reads as an unconditional guarantee.

**Fix:** State the `Whole` exception in the `projectFor` and module docs. Consider a refusal variant of `ResourceWireRefusal` for a `Whole` policy so an app has to ask for it knowingly.

### IN-05: Stale Stryker header and a wrong BEH reference

**File:** `stryker.effect-ui.mjs:20-24,13`

**Issue:** The header says the three files "are created after this config" and that until then `check:pr` is what runs. All three exist now, so the paragraph is stale. The batcher is described with BEH-QD-892 (asking), while its behaviour is BEH-QD-891.

**Fix:** Delete the stale paragraph and change the batcher's reference to BEH-QD-891.

---

_Reviewed: 2026-12-03_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
