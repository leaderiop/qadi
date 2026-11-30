---
phase: QD-95-the-configure-prologue-owns-the-held-input
reviewed: 2026-11-28T00:00:00Z
depth: standard
files_reviewed: 23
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
  - packages/devtools/test/model/GatesFeed.reentry.test.ts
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
  warning: 1
  info: 2
  total: 3
  necessity: 0
status: issues_found
---

# Phase QD-95: Code Review Report

**Reviewed:** 2026-11-28
**Depth:** standard (iteration 3, the last)
**Files Reviewed:** 23
**Status:** issues_found

## Summary

The last fix (6c5f9a06) does what it says. `makeFailureMemo` no longer clears `key`. It takes `previousKey` before `read()` runs and sets `key` only on a failure. I traced RE4 and RE5 by hand and both hold:

- A nested read under the held failure's key returns the held `Failed`, and the outer read does the same. Nothing is published.
- With the old clear-at-top, the nested read finds no key. It builds a new `Failed` and notifies, and the outer read then restores the held one and notifies again. So RE4 and RE5 fail on the old form, and GF3 and GF7 (failure, success, same failure) still pass on the new one.
- The success path leaving `key` stale is harmless. The key is consulted only when the stored part is a `Failed`, and a stored `Failed` is always the product of a published failure read.

BEH-QD-814, INV-QD-436, ADR-QD-208 (decision text, "What enforces it", Consequences), ADR-QD-169's note, `spec/traceability.md` and the code agree on the memo: a thunk, a key taken before the host code, not cleared, RE1 to RE5, and `reason` alone on `Failed`. No remaining spec text says the key is cleared, other than the history that names the base. The unchanged-pair writer and the prologue cell match their statements. The timeline, diagnostics and gates call sites read `held()` only when a step runs, and `inputs` is never reached before it is assigned.

I found no new bug in the diff. One pre-existing defect sits in the code the phase restructured, and two spec statements are inaccurate.

## Warnings

### WR-01: A read that re-enters `configure` publishes its stale result over the nested configure's snapshot

**File:** `packages/devtools/src/model/GatesFeed.ts:175-189, 206-209, 277-288`

**Issue:** The configure step reads, then publishes:

```ts
publish(readRegistry(), asked)
```

`readRegistry()` calls the registry's `instances()`, which is host code. If that code calls `feed.configure({ gates: other })`, the nested call wins on inputs: `registryNow`, the subscription and `held()` all follow `other`, and it publishes `other`'s `Read`. The outer read then returns the stale registry's answer, and the outer `publish` overwrites the store with it.

I confirmed this with a scratch test, since deleted. A feed was configured with a registry whose `instances()` configures the feed with a registry holding one instance and returns `[]`. The feed finished watching the one-instance registry, but `getSnapshot().registry` was a `Read` of 0 instances.

The snapshot then shows a registry the feed no longer watches, and stays stale until that registry notifies. The same applies to `readAsked` from a thunk. Worse, the memo key then belongs to the nested source while the stored `Failed` belongs to the outer one. The next failing read of the new source with that key keeps the outer source's `Failed` and its reason.

This predates the phase: the base had the same read-then-publish shape. The phase moves the key to a closure and adds the thunk form to handle nesting, and BEH-QD-812 says "the feed MUST hold the inner call's inputs". RE1 and RE2 cover only a nested read that throws the same message as the outer one. A nested read that succeeds, or an outer read that returns normally, has no pin. ADR-QD-208 claims no behaviour moved but the one recorded exception, so this is not a regression and is not blocking. It is the one remaining way the nested-configure guarantee is false for the published snapshot.

**Fix:** Make the outer publish drop a result a nested configure has superseded. The step is the right place to do it:

```ts
const generation = ++configured;               // closure counter, bumped at the top of the steps
const registry = readRegistry();
if (generation === configured) publish(registry, asked);
```

Give the same guard to `onRegistry` and `tick`, or accept the limit and record it in ADR-QD-208 as a stated exception. Either way, add a row to `GatesFeed.reentry.test.ts` where the nested read succeeds and the outer one returns normally.

## Info

### IN-01: ADR-QD-208 says "Five code commits" and "each of the five commits"

**File:** `spec/decisions/208-the-configure-prologue-owns-the-held-input.md:42, 212, 221`

**Issue:** `git log e32704f0..HEAD -- packages/devtools/src` shows four refactor commits: 950e3356 (pair writer), a615307a (prologue move), ebcb4ef1 (gates publish) and 602bd22d (memo). It also shows two review-fix commits, 51bbc54d and 6c5f9a06, so six commits touch src in all. "Five" matches neither count, and the `pnpm circular` verdict "after each of the five commits" names no fifth commit. Line 283's "One commit for all five changes" is a separate count and may be right.

**Fix:** Say "four code commits, then the review fixes", or list the commits by subject.

### IN-02: ADR-QD-208 describes the edited test files and the amended ADRs inconsistently

**File:** `spec/decisions/208-the-configure-prologue-owns-the-held-input.md:10, 168-169, 244`

**Issue:**

1. Line 168 says two base test files changed: `ConfigurePrologue.test.ts` and `ExternalStore.tst.ts`. Line 244 says "every existing devtools test except the prologue's own contract file passes unedited". `ExternalStore.tst.ts` is edited too. It only gains tests, but the two statements disagree.
2. The Status line says "notes ADR-QD-169" and does not mention ADR-QD-196. ADR-QD-169, ADR-QD-196, ADR-QD-192 and ADR-QD-200 each carry an "amended 2026-11-28 (ADR-QD-208 …)" status and a dated note. The word is "notes" in one place and "amended" in the other.

**Fix:** Change line 244 to "except the prologue's contract file and the additions to `ExternalStore.tst.ts`". Make the Status line match the others: "amends ADR-QD-192 and ADR-QD-200; notes ADR-QD-169 and ADR-QD-196", or word the other four as "noted".

---

_Reviewed: 2026-11-28_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
