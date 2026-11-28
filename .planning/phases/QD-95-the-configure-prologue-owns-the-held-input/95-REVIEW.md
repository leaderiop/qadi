---
phase: QD-95-the-configure-prologue-owns-the-held-input
reviewed: 2026-11-28T00:00:00Z
depth: standard
files_reviewed: 22
files_reviewed_list:
  - .changeset/devtools-configure-prologue-owns-held-input.md
  - packages/devtools/src/model/ConfigurePrologue.ts
  - packages/devtools/src/model/DiagnosticsFeed.ts
  - packages/devtools/src/model/ExternalStore.ts
  - packages/devtools/src/model/GatesFeed.ts
  - packages/devtools/src/model/TimelineFeed.ts
  - packages/devtools/test/model/ConfigureHeld.characterisation.test.ts
  - packages/devtools/test/model/ConfigurePrologue.test.ts
  - packages/devtools/test/model/ConfigurePrologue.tst.ts
  - packages/devtools/test/model/ExternalStore.pairWriter.test.ts
  - packages/devtools/test/model/ExternalStore.tst.ts
  - packages/devtools/test/model/GatesFeed.failures.test.ts
  - spec/README.md
  - spec/behaviors/28-devtools-screens.md
  - spec/decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md
  - spec/decisions/192-feeds-and-the-dock-model-take-inputs-only-through-configure.md
  - spec/decisions/196-the-diagnostics-feed-folds-its-reading-as-a-value.md
  - spec/decisions/200-one-scoped-run-that-states-its-stop.md
  - spec/decisions/208-the-configure-prologue-owns-the-held-input.md
  - spec/decisions/index.yaml
  - spec/invariants.md
  - spec/traceability.md
findings:
  critical: 0
  warning: 2
  info: 3
  total: 5
  necessity: 1
status: issues_found
---

# Phase QD-95: Code Review Report

**Reviewed:** 2026-11-28
**Depth:** standard
**Files Reviewed:** 22
**Status:** issues_found

## Summary

The prologue move itself is sound. `makeConfigure` keeps the closed guard, then the normaliser, then the gate, then the write, then the steps. The cell is closure-local, and all three feeds read it through `held()`. `makePairWriter` is equivalent to the two hand comparisons it replaced. The diagnostics feed, the timeline feed and the pair writer have no behaviour change that I could find. The 29 tests in the four new or retargeted test files pass.

The gates feed memo refactor is not behaviour-preserving, which is a problem because ADR-QD-208 states "No behaviour moved". The refactor evaluates the host call (`instances()` or the questions thunk) before the memo reads and clears its key. A read that re-enters the feed from inside host code therefore compares against the nested read's key. I reproduced this on HEAD and showed the base is correct (WR-01).

The retargeted prologue tests also cannot see a write on the sameness-gated path, although BEH-QD-811 and ADR-QD-208 claim they do (WR-02).

I ran two experiments in scratch git worktrees, now removed. Nothing in the repo was modified.
- A one-test reentrancy scratch test (the WR-01 repro) fails on HEAD and passes on the base.
- With the `key = undefined;` line deleted from `makeFailureMemo` on HEAD, all 2113 devtools tests still pass (see IN-01).

I did not run the rest of `pnpm check`, so the gates, type tests and mutation run are unverified.

## Warnings

### WR-01: `makeFailureMemo` reads and clears its key after the host call has run, so a re-entrant read publishes a stale Failed

**File:** `packages/devtools/src/model/GatesFeed.ts:123-132`, called at `:204-212`

**Issue:**
- Base `readRegistry` and `readAsked` captured `previous` and `previousKey` and cleared the key before calling host code (`instances()` or the thunk).
- Now `registryFailures(previous, registryOutcome(previous))` evaluates the outcome as an argument first. The host code runs there, and the memo's `const previousKey = key; key = undefined;` runs only afterwards.
- If the host code re-enters the feed, a nested read sets `key` and publishes a new `Failed`. The outer read then sees the nested read's key as its "previous key". It pairs that key with the stale `previous` it captured earlier, finds the keys equal, and returns the stale `previous`. It then overwrites the nested read's correct `Failed` in the store.

Reproduction on HEAD. The feed first holds `Failed` for "down". Then:

```ts
const C = () => { throw new Error("up"); };
const B = (): never => { feed.configure({ questions: C }); throw new Error("up"); };
feed.configure({ questions: B });
// snapshot.asked is Failed whose reason is "Error: down ..."; the held thunk (C) fails with "up".
```

- The same test passes on the base (e32704f0), where the reason contains "up".
- A thunk that calls `configure`, or a registry whose `instances()` triggers a notification that reads, is exotic but legal host code. The feed's contract is that host code never breaks it.
- Existing tests only nest from listeners (CH1 to CH3), never from inside the host call.
- The invariant text is also wrong: INV-QD-436 says the memo's closure "forgets it at the top of every call", and ADR-QD-208 says "Every read forgets the key first". Neither is true of the code as written.

**Fix:** Have the memo own the order, so the capture and the clear happen before the host code runs.

```ts
const makeFailureMemo = <R>(isFailed: (read: R) => boolean, failedOf: (reason: string) => R) => {
  let key: string | undefined;
  return (previous: R, read: () => Result.Result<R, Stated>): R => {
    const previousKey = key;
    key = undefined;               // before host code, as the base did
    const outcome = read();
    if (Result.isSuccess(outcome)) return outcome.success;
    key = outcome.failure.key;
    return isFailed(previous) && previousKey === key ? previous : failedOf(outcome.failure.reason);
  };
};
// registryFailures(previous, () => registryOutcome(previous))
```

- Add a prologue-independent row to `GatesFeed.failures.test.ts` for each source. It should be a throw from inside the host call after a nested `configure`, asserting the new reason is published.
- With this fix the `key = undefined;` line becomes load-bearing for re-entrancy (see IN-01).
- Correct the ADR-QD-208 "No behaviour moved" sentence for this case until the fix lands.

### WR-02: The retargeted CP rows cannot detect a write on the sameness-gated path, though BEH-QD-811 and ADR-QD-208 say they do

**File:** `packages/devtools/test/model/ConfigurePrologue.test.ts:41-48, 91-107`; claims at `spec/behaviors/28-devtools-screens.md` (BEH-QD-811 "CP3 ... leaves `held()` as it was") and `spec/decisions/208-...md` ("the comparison before the write ... held by CP1 to CP4 together")

**Issue:**
- The base CP3 and CP8 caught a hold before or without the gate through the call log. The retargeted CP3 uses only the default `same` (`a === b`) over equal numbers. Writing `held = wanted` before the gate, or on the "same" path, leaves `held()` unchanged and so passes every row.
- The `same` override in `Options` (`:22`, `:46`) is never used by any row, so it is dead test scaffolding.
- Moving the write above `if (rule.same(before, wanted)) return;` is therefore an undetected mutant. `before` is captured earlier, and CP6 and CP5 still see the same arguments.
- For the shipped feeds the mutant is nearly equivalent, because `sameFields` and `sameFieldsOrAbsent` imply equal fields. That is why no feed test catches it. INV-QD-435 states "an input the gate called the same never reaches the cell" for the prologue as a module, though, and no row pins it.

On observation 2, I checked which mutants the retargeted rows still catch. CP1 still catches a closed guard moved after the normaliser, or dropped (the `closed: true, refuse: 9` row asserts no throw and no `same` or step calls). CP4, CP5 and CP7 catch a write after the steps. CP2 and CP8 added nothing for the guard, but the guard coverage was not lost. What was lost is "write only when the gate says changed".

**Fix:** Add one row that uses the existing `same` option, and update the BEH-QD-811 and ADR-QD-208 prose to match the rows that now hold the claim.

```ts
it("CP9 an input the gate calls the same, though different, runs no step and leaves held() as it was", () => {
  const run = counting({ initial: 4, same: () => true });
  run.configure(9);
  assert.strictEqual(run.stepped(), 0);
  assert.strictEqual(run.held(), 4);
});
```

## Info

### IN-01: `key = undefined;` in `makeFailureMemo` is behaviourally redundant today; keep it and fix WR-01 rather than deleting it

**File:** `packages/devtools/src/model/GatesFeed.ts:127`, doc sentence at `:119-121`
**Category:** necessity

**Issue:** This checks observation 1.
- With the line deleted on HEAD, all 2113 devtools tests pass.
- Every outcome the memo returns for a success is a `Read`, `Unwatched` or `Unhanded`, never a `Failed`. `registryOutcome` and `askedOutcome` return `previous` only when `$is("Read")(previous)`.
- Every value in the store's registry and asked slots is the memo's own last output, or the initial `Unwatched` or `Unhanded`. After a success `previous` is therefore not `Failed`, and `isFailed(previous)` is false whatever the stale key says.
- A stale key could only be consulted if a success outcome were computed and never stored, or if `previous` were a `Failed` the memo did not produce. Neither is reachable in the current control flow.
- The ADR itself records that the line is test-undetectable.
- The doc sentence "the memo never outlives the read that set it" is also loose. The key is deliberately consumed by the next read.

**Fix:** Do not delete it yet. Once WR-01 moves the capture and clear before the host call, the line is what makes a nested read see a cleared key, as the base did. At that point add the re-entrant row from WR-01 so the line has a test. If WR-01 is deferred, the line is dead and the sentence should say so.

### IN-02: INV-QD-436 asserts "no public `Failed` carries a key" with nothing pinning it

**File:** `spec/invariants.md:5192` (Enforcement paragraph)

**Issue:** This confirms observation 3. The invariant itself states that no test pins it, and `Gates.ts` is unchanged. `Gates.tst.ts` pins only that `RegistryRead.Failed` refuses `instances` beside `reason`. A `key` field added to `Failed` would be accepted by a fresh-literal pin and would make `Equal` and structural comparison of snapshots depend on it, with no red row. This is a stated gap, not a regression.

**Fix:** Add a `.tst.ts` golden `expect<...>().type.toBe<{ readonly reason: string }>()` for the `Failed` payloads, or leave the invariant as an honestly recorded gap.

### IN-03: Pre-existing items observed, none caused by this phase

**Files:** `spec/decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md:9`, `spec/traceability.md:70`, `packages/devtools/src/model/GatesFeed.ts:86`

**Issue:** This confirms the three items in observation 4.
- ADR-QD-169's document Status line lacks the "amended 2026-11-19 (ADR-QD-173: makeGatesFeed is exported from the root)" clause that `spec/decisions/index.yaml:528` carries. The phase added only the 2026-11-28 clause.
- The Devtools Screens document-list line in `spec/traceability.md:70` lists BEH-QD-776–780 and BEH-QD-811–814 but omits BEH-QD-796–800, a gap from CCR-QD-484.
- `UNREADABLE_KEY = "unreadable"` is compared only with itself, so GF4 and GF8 pass for any string value. A static mutant of the literal survives. The line is unchanged since the base, and the key is never shown.

**Fix:** Sync the ADR-169 Status line with `index.yaml`, add 796–800 to the traceability list line, and optionally pin the key by asserting that an unreadable throw and a plain-string throw whose reason is "unreadable" do not keep each other's `Failed`.

---

_Reviewed: 2026-11-28_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
