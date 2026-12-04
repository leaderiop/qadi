---
phase: QD-118-binding
reviewed: 2026-12-03T00:00:00Z
depth: standard
iteration: 2
files_reviewed: 9
files_reviewed_list:
  - packages/core/src/ClientDecisionWire.ts
  - packages/core/src/DecisionsWire.ts
  - packages/core/src/PolicyCatalog.ts
  - packages/effect-ui/src/Asking.ts
  - packages/effect-ui/src/DecisionBatcher.ts
  - packages/effect-ui/src/DecisionLayer.ts
  - packages/effect-ui/src/Gates.ts
  - packages/effect-ui/src/PageState.ts
  - packages/effect-ui/src/Recheck.ts
findings:
  critical: 0
  warning: 1
  info: 6
  total: 7
  necessity: 0
status: issues_found
---

# Phase QD-118: Code Review Report (iteration 2)

**Reviewed:** 2026-12-03
**Depth:** standard
**Files Reviewed:** 9
**Status:** issues_found

## Summary

I re-read the fix diff `47fdee5b..HEAD` for `packages/` (source and the tests that pin it), `scripts/check-house-style.mjs` and `AGENTS.md`, and checked each of WR-01 to WR-05 against the code, not against the fix report. I did not run `pnpm check` (it is running separately), so type-level claims below come from reading the types and the pins.

Verification per iteration-1 warning:

| ID | Verified fixed | Note |
| -- | -------------- | ---- |
| WR-01 | Yes | Brands are minted by one generic `Brand.nominal` each, with no overload and no cast. The phantom field is type-only. |
| WR-02 | Yes | Four non-generic arms. Keyless `Encoded` has no `subjectKey`. Decoded only through `untrustedDecoder`. |
| WR-03 | Yes | 10 s bound covers the request and the body read, and a timeout fails every entry as `Evaluation`. |
| WR-04 | **No, partly** | The marker is required, but its args key is never checked, so the suppression still works. See WR-01 below. |
| WR-05 | Yes | The callback is contained and the evaluated decision is the entry's value. |

One new warning (the incomplete WR-04 fix) and one new info item. The five iteration-1 info items are carried forward unchanged except IN-02, which loses its mention of a thrown callback.

### WR-01 (iteration 1): brands

- The phantom `[policyName]?: (name: N) => N` and `[projectedFor]?: (name: N) => N` are declared with `declare const ... : unique symbol` and optional `readonly` properties of a function type. Nothing in `PolicyCatalog.ts` or `Asking.ts` ever writes them. `refFor<N>()` and `projectedForPolicy<N>()` are `Brand.nominal<...>()`, which is the identity at runtime. The phantom therefore cannot reach the wire, the encoded JSON of a ref, page state or a query key.
- A plain object cannot satisfy `PolicyRefOf<N>` or `ProjectedResource<Ref>`. The phantom is optional, but the brand next to it is not: `Brand.Brand<"NamedPolicyRef">` and `Brand.Brand<"Projected">` carry a required `[BrandTypeId]` key, which a plain `PolicyRefWire` or `ResourceWire` lacks. The new `.tst.ts` pins check both directions with twins.
- Invariance holds under `strictFunctionTypes` because the phantom is a property of function type, not a method. `PolicyRefOf<"a">` is assignable to neither `PolicyRefOf<"b">` nor `PolicyRefOf<string>`.
- Residual: anything that is already `X & Brand<"NamedPolicyRef">` with no phantom is assignable to every `PolicyRefOf<N>`. Only a deliberate second `Brand.nominal` over that type can make one, which is the same trust level as `brandPolicyRef`.
- The gate prop is now the plain `ResourceWire`, so decoding no longer mints a brand. The iteration-1 hole is closed.

### WR-02: keyed vs keyless

- `ClientDecisionWire` is `Union([allowArmKeyed, denyArmKeyed])` and `ClientDecisionWireKeyless` is `Union([allowArmKeyless, denyArmKeyless])`. They share `allowFields`, `denyFields`, `decodeAllow` and `decodeDeny`, so decode cannot drift.
- The keyless `subjectKey` is `optionalKey(Schema.Never)`, so a row carrying a key of any value fails decode as `Malformed`. The `Encoded` type has no usable key (pinned as `undefined` in `ClientDecisionWire.tst.ts`, with a keyed twin).
- Encoding a keyed seed through a keyless arm fails (`REFUSED_KEY`). `answerOf` is the only server caller and now goes through `encodeKeylessDecision`.
- `DecisionsAnswer` rows use `ClientDecisionWireKeyless` and are read by `decodeDecisionsAnswer = untrustedDecoder(DecisionsAnswer, ...)`. A grep of `packages/*/src` finds no `Schema.decode*`, `JSON.parse` or `onExcessProperty` outside the budgeted files. The four `decodeTo` tokens match the budget row, and `AGENTS.md` section 7a and the script agree.

### WR-03: timeout

- `Effect.timeout("10 seconds")` sits after `response.json` and before the `catchCause`, so it covers `client.execute` and the body read. A `TimeoutError` falls into `catchCause`, becomes `unread`, and `completionOf(unread)` is `failAll`, which fails every entry as `DecisionUnavailable("Evaluation")`. Nothing on that path can produce an allow.
- Interruption of the timed-out inner effect aborts the HTTP request through the client's own fiber handling, so no fiber stays suspended. The test checks the 9 s and 11 s edges with `TestClock` and a client that never replies. I did not verify connection release against a real `fetch` client.

### WR-05: callback

- `Effect.try(() => options.onSeedSuperseded?.(...)).pipe(Effect.ignore)` turns a throw into a failure and drops it. The `return server ? keyedFor(seed, ...) : seed` line is unchanged, so the evaluated decision is still the entry's value. The metrics are updated before the callback, so counters and entry agree. The test drives the real hydration harness with a throwing callback.

## Warnings

### WR-01: The server-marker check never looks at the marker's args key, so a forged payload can still opt out of the re-check

**File:** `packages/effect-ui/src/PageState.ts:154-161` (reads at `packages/effect-ui/src/Recheck.ts:64-70`)

**Issue:** `markedByServer` accepts the marker entry when it is exactly one tuple with tag `0` and value `"server"`. It ignores `entry[0]`, the entry's args key. `RecheckOnAdoption` reads the marker with `HydrationMarker.peek({})`, which finds only the entry stored under the canonical key for `{}` (`"{}"` in `PageState.test.ts:208`). A forged payload can therefore ship its forged `qadi/Decision` seeds, plus a decoy marker `[["x", 0, "server", 0]]` under any other key.

- `readPageState` adopts it: the marker is present, single, settled and says `"server"`.
- On the client, the real marker entry is absent, `servedByServer` reads false, and `StartupRecheck` never invalidates.
- The forged allow then stays until its `staleTime` runs out. This is the exact suppression WR-04 was meant to close.
- The decoy entry costs `effect/ui` at most a skipped hydration of one unknown entry (the file's own header says undecodable entries are skipped), not a refusal of the seeds.

The new tests do not exercise this. Every refused case reuses `first[0]` as the key, and the adopted control is the shipped marker.

**Fix:** Require the entry's key to be the one `peek({})` reads. Derive it, do not copy a literal into a second place:

```ts
// PageState.ts: the key the marker is read under, from the same Query the Command peeks.
const MARKER_ARGS_KEY = "{}"; // pin against the shipped state in a test, below
...
return entry !== undefined && more.length === 0 && entry[0] === MARKER_ARGS_KEY && entry[1] === 0 && entry[2] === "server";
```

Add a test to `PageState.test.ts` that asserts the shipped marker's key equals `MARKER_ARGS_KEY` (so a change in `effect/ui`'s key format fails loudly), and a refusal case for `[["x", 0, "server", first[3]]]` expecting `Malformed:2`.

## Info

### IN-01: `visibleOf`/`isVisible` read an obligated allow as visible (carried forward)

**File:** `packages/effect-ui/src/Reading.ts:134-162`
**Issue:** The two readers return an allowed decision's `visibleFields` even when the allow carries a binding obligation, while `gate` and `isAllowed` refuse it. This matches BEH-QD-893, so it is not a code defect. It is a trap for a caller who gates a field on `isVisible` and a button on `isAllowed`.
**Fix:** None required. One doc line on `isVisible` stating that an obligated allow is visible but not allowed.

### IN-02: Defect in the client role is fail-closed and never re-polled (carried forward, narrowed)

**File:** `packages/effect-ui/src/DecisionQuery.ts:61-70`, `packages/effect-ui/src/Evaluation.ts:68-77`
**Issue:** A typed outage retries in 5 seconds, but a defect (for example `Effect.die` in a resolver) leaves the entry `Failure` with no typed error, so `decisionRefetchInterval` returns `undefined` and it is not re-polled while mounted. It reads `Failed`, never an allow. A throwing `onSeedSuperseded` was the other way into this state and no longer is (WR-05).
**Fix:** None required. If an app wants availability over strictness, map defects in `localEvaluation` to `DecisionUnavailable("Evaluation")`.

### IN-03: The grouped-resolver key is ambiguous, and completion does not re-check each entry's subject (carried forward)

**File:** `packages/effect-ui/src/DecisionBatcher.ts:144-146,95`
**Issue:** The group key is `` `${subject}|${policy}` `` and a subject key or policy name may contain `|`. The batch's subject is `entries[0]`'s, and the reply is compared with that one only. The window is the 5 ms batch delay around a subject switch.
**Fix:** Key by `JSON.stringify([subject, policy])` and compare `reply.subject` against each entry's own `request.args.subject`, interrupting mismatches.

### IN-04: `projectFor` ships the whole resource for a `Whole` projection (carried forward)

**File:** `packages/effect-ui/src/Asking.ts:62-75`, `packages/core/src/ResourceProjection.ts:104-130`
**Issue:** For a policy with `HasCustom` or a root `ResourceRef`, `resourceKeyProjection` is `Whole` and `projectResource` returns the resource itself. The whole resource then goes into `args`, page state and the POST body, bounded only by the wire's node and row bounds. The module doc reads as an unconditional guarantee.
**Fix:** State the `Whole` exception in the `projectFor` and module docs. Consider a refusal variant for a `Whole` policy.

### IN-05: Stale Stryker header and a wrong BEH reference (carried forward)

**File:** `stryker.effect-ui.mjs:20-24,13`
**Issue:** The header says the three files "are created after this config", but all three exist. The batcher is described with BEH-QD-892 (asking), while its behaviour is BEH-QD-891. The fix commits did not touch this file.
**Fix:** Delete the stale paragraph and change the batcher's reference to BEH-QD-891.

### IN-06: A throwing `onSeedSuperseded` is now swallowed with no trace

**File:** `packages/effect-ui/src/DecisionLayer.ts:144-146`
**Issue:** `Effect.try(...).pipe(Effect.ignore)` contains the throw, as WR-05 asked, and leaves nothing behind: no log line, no metric. A host whose callback is broken never learns it. This is a judgement item and not a defect, since the decision is the safe part.
**Fix:** Log the failure at debug level (`Effect.tapError((e) => Effect.logDebug("onSeedSuperseded threw", e))` before `Effect.ignore`), or document that a throw is dropped silently.

---

_Reviewed: 2026-12-03_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
_Iteration: 2_
