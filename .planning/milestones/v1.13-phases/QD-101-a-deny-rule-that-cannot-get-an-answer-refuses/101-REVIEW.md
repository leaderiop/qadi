---
phase: QD-101-a-deny-rule-that-cannot-get-an-answer-refuses
reviewed: 2026-11-27T15:08:13Z
depth: standard
files_reviewed: 19
files_reviewed_list:
  - packages/core/src/LeafNeeds.ts
  - packages/core/src/Decision.ts
  - packages/core/src/Walk.ts
  - packages/core/src/Predicate.ts
  - packages/core/src/Explanation.ts
  - packages/core/src/TraceDiff.ts
  - packages/core/src/SinkWire.ts
  - packages/core/src/SinkCodec.ts
  - packages/core/src/index.ts
  - packages/devtools/src/model/Inspect.ts
  - packages/devtools/src/react/PolicyTree.tsx
  - packages/devtools/src/react/WhatIfTable.tsx
  - packages/react/src/HydrationEngine.ts
  - packages/audit/src/AuditEntry.ts
  - packages/audit/src/AuditArchive.ts
  - scripts/check-package-install.mjs
  - examples/nextjs-newsroom/src/server/emptyPayload.ts
  - packages/core/test/UndeterminedDeny.test.ts
  - packages/core/test/TraceOracle.ts
findings:
  critical: 0
  warning: 3
  info: 7
  total: 10
  necessity: 0
status: issues_found
---

# Phase 101: Code Review Report

**Reviewed:** 2026-11-27T15:08:13Z
**Depth:** standard
**Files Reviewed:** 19
**Status:** issues_found

## Summary

I reviewed the diff from `9a3743ce` to HEAD for the 19 files in scope, against ADR-QD-214 and the phase context, and checked them against the house rules in AGENTS.md.

**What I checked by hand:**

- **The walk.** `Walk.ts`: `step`, the deciding-row selection, `denyFor`, `denyOver`, `denyMarked`, and the marks on `AllOf`, `AnyOf`, `Labeled` and `Obliged`.
- **The translation.** `Predicate.ts`: `columnJudged`, `run`, and `formulaFor` for all three combining algorithms.

I traced each formula row by row against the walk. Two invariants hold:

- **No overlap.** `cannot ⇒ ¬holds` holds at every node kind: leaf, column, `Conjunction`, `Disjunction` and `RuleTable`.
- **Same mark as the walk.** For each combining algorithm, the `cannot` formula gives exactly the mark the walk sets, including under pruning.

So `toPredicate` agrees with `evaluate` (INV-QD-018) on every shape I could construct. The wire move is consistent: version 3 is written, versions 2 and 3 are read, and the hydration payload moves to version 3. An `Allow` claim over a marked root is refused.

**No Critical issue.** Away from `Not`, I found no path where an open question now allows, and the Kleene soundness property in `UndeterminedDeny.test.ts` is not vacuous (it requires at least 200 open draws).

**The three Warnings:**

- **WR-01.** The phase adds one way for a request that used to be refused to be allowed (`not(rules(...))`). The breaking-change notes leave it out, and nothing tests how far it reaches.
- **WR-02.** A composite matcher (`fieldMatch`, `someMatch`, `everyMatch`, `size`) still hides an undetermined inner answer, so the original fail-open survives one level down. That gap is recorded neither in the ADR's Consequences nor in the changeset.
- **WR-03.** The decoded trace schema accepts the mark on an allowing node, and the readers then disagree about what such a trace means.

The Info items are documentation drift, duplicated wording, and one imprecision that refuses more than necessary (the safe direction).

The necessity rubric was read from the worktree copy (`.claude/gsd-core/references/necessity-review.md`). No finding met it: the guards I looked at all sit on decoded, untrusted traces.

## Warnings

### WR-01: `not(rules(...))` now allows where it used to refuse, and the breaking-change notes leave it out

**Fix status:** fixed (docs + test; `Not` behaviour unchanged) in 9a92f5f7. The owner acknowledgement of the new allow path (fix step 3) stays open.

**File:** `packages/core/src/Walk.ts:442-452` (the `Not` arm), with `packages/core/src/Walk.ts:889-891`, `packages/core/src/Predicate.ts:726-729` and `.changeset/core-undetermined-deny-refuses.md`

**Issue:**

- **What changed.** `not(rules([denyWhen(U), permitWhen(P)], { combining: "DenyOverrides" }))` used to refuse: the table allowed through its `Permit` row, and `Not` inverted that. Now the table refuses with the mark, and `Not` reads only `allowed`, so the policy **allows** while the question it rests on (`U`) is still unanswered. In three-valued (Kleene) logic, `not(unknown)` is unknown, so this is an allow on an open question. This phase introduced it.
- **`toPredicate` agrees.** `Negation` reads `holds` alone, so the translation admits the same rows and the change reaches SQL as well.
- **It is recorded, but only in the ADR.** ADR-QD-214's Consequences has it ("The change is not monotone under `Not`"). The core changeset, the document an upgrader actually reads, presents the release purely as a tightening. It lists only what now refuses and says nothing about what now allows.
- **Nothing tests how far it reaches.** The soundness property in `UndeterminedDeny.test.ts` filters out every policy containing `Not` (`outsideReference`). So neither the extent of the new allow path nor the claim that it stays confined to `Not` is tested.
- **Who decided.** The choice was made autonomously (CONTEXT D-23). An authorization library is the place for an explicit owner sign-off on any new allow path.

**Fix:**

1. Add a bullet to `.changeset/core-undetermined-deny-refuses.md` and to the upgrade guide:
   ```md
   **One shape now allows where it refused.** `not(rules([denyWhen(U), permitWhen(P)]))`
   used to deny (the table permitted through `P`); the table now refuses because `U` cannot
   be established, and `not` inverts that refusal into an allow. Audit every `not(...)` whose
   child is a rule table with a `Deny` row; rewrite it as a table of its own (for example,
   `rules([permitWhen(U), denyWhen(P)])`) if an open question must not permit.
   ```
2. Add a pinned test enumerating `not(rules(...))` under each combining algorithm, so the extent is recorded.
3. Get one explicit owner acknowledgement that this direction is intended.

### WR-02: A composite matcher still flattens an undetermined inner answer, so a Deny row over it still fails open

**Fix status:** fixed by recording the gap (ADR-QD-214 Rev 1.2, the core changeset, the upgrade guide) in ee7e3671; carrying the inner verdict out of the composite stays deferred (D-08-b).

**File:** `packages/core/src/Walk.ts:366-398` (the leaf arms read the composite's verdict), with `packages/core/src/Matcher.ts:695-727` (`heldOrNot`) and `packages/core/src/LeafNeeds.ts:405-418`

**Issue:**

- **How it happens.** `FieldMatch`, `SomeMatch`, `EveryMatch` and `Size` collapse their inner verdict through `heldOrNot`. An inner `ReferenceAbsent` or `Incomparable` becomes `NotHeld`, which `isUndetermined` reads as established.
- **Example:**
  ```ts
  rules([
    denyWhen(hasResourceAttribute("meta", fieldMatch("ownerId", eq(subject("managerId"))))),
    permitWhen(hasRole("member")),
  ], { combining: "DenyOverrides" })
  ```
  For a member whose subject has no `managerId`, the Deny row reads "does not apply" and the member is **allowed**. The unwrapped form, `hasResourceAttribute("ownerId", eq(subject("managerId")))`, refuses.
- **More of the same.** `fieldMatch("level", gte(3))` over `level: "high"` is likewise established-`NotHeld`, where bare `gte(3)` is `Incomparable`.
- **`toPredicate` agrees.** It translates a subject-side composite through `AskAttribute`'s `answered(...)` and refuses a resource-side one, so the two readers agree. They agree on the fail-open reading.
- **Where it is recorded.** The CONTEXT defers it (D-08-b), and the ADR's Decision (a) states the composite rule in neutral words. Neither the ADR's Consequences nor the changeset tells an author that wrapping a comparison in a composite matcher brings back exactly the defect this release says it removes. INV-QD-446's "in every reader" wording invites the opposite reading.

**Fix:** Either carry the inner verdict out of the composite, or record the gap. The first is the real fix; the second is the minimum.

- **Carry the verdict.** For example, `EveryMatch` returns the first non-`Held` element's verdict when that verdict is undetermined, and `SomeMatch` returns `Incomparable` when no element held and any element was undetermined. Doing this means amending D-08-b and adding agreement tests.
- **Record the gap.** Add a Consequences bullet to ADR-QD-214 and a changeset line, for example:
  ```md
  - **A composite matcher answers for itself.** `fieldMatch`, `someMatch`, `everyMatch` and
    `size` report `NotHeld` when their inner comparison could not be established, so a
    `Deny` row over one still reads "does not apply". Compare the field directly where an
    open question must refuse.
  ```
  Track the real fix as a follow-up requirement.

### WR-03: The trace schema accepts the mark on an allowing node, and the readers then disagree

**Fix status:** fixed: requires human verification. 30f86bc7 (`diffTraces` and the frozen oracle read the mark only on a denying node) and 5d920223 (`TraceSchema` refuses a marked allowing node, a typed Malformed through `decodeSinkRecord`).

**File:** `packages/core/src/Decision.ts:94`, `packages/core/src/TraceDiff.ts:262`

**Issue:**

- **What the schema accepts.** `Trace.undetermined` is documented as "present, and `true`, only on a denying node". `TraceSchema` decodes `undetermined: true` beside `allowed: true` on any node. The trace comes from untrusted input: a sink record, an audit row, a hydration payload, or a devtools paste.
- **What is already guarded.** `claimDisagreement` refuses a marked **root** under an `Allow` claim. A nested allowing node carrying the mark is still accepted silently.
- **How the readers then split.**
  - `renderTrace` (`Decision.ts:568`) and `inspect` (`Inspect.ts:128`) ignore the mark on an allowing node.
  - `diffTraces` checks only `a.allowed === b.allowed`, so it reports an `UndeterminedChanged` for an allowing node.
- **The result.** The What-If table and a replay check then show a "difference" that the inspector and `renderTrace` render identically. A malformed record is accepted rather than refused, and the readers no longer agree on what a decoded trace means.

**Fix:** Do both of these.

1. Make `diffTraces` read the mark the way the other readers do:
   ```ts
   const markOf = (t: Trace): boolean => !t.allowed && t.undetermined === true;
   if (a.allowed === b.allowed && markOf(a) !== markOf(b)) {
     out.push({ _tag: "UndeterminedChanged", path: here(), policyTag: b.policyTag,
       before: markOf(a), after: markOf(b) });
   }
   ```
   Mirror the change in `TraceOracle.ts`.
2. Refuse the impossible state at the boundary, either with a `Schema.check` on `TraceSchema`'s struct (`undetermined` present implies `allowed === false`) or in `decisionDisagreement`'s trace walk. That way an allowing node with the mark is `Malformed`/`DecisionDisagreement`, not data every reader has to second-guess.

## Info

### IN-01: Under `PermitOverrides` the table is marked even when a determined Deny row also applies

**Fix status:** not fixed, by design (it refuses more, never less).

**File:** `packages/core/src/Walk.ts:880-891`, `packages/core/src/Predicate.ts:637-640`

**Issue:**

- **What happens.** `decidingRule = firstApplying` picks the lowest-index applying row. For `[denyWhen(U), denyWhen(D)]` under `PermitOverrides`, with `D` held, that row is the undetermined one, so the table is marked and the reason says "could not be established".
- **Why the mark is spurious.** In three-valued (Kleene) logic the refusal is determined: `D` applies and no `Permit` can apply.
- **The consequence one level up.** Nested in an outer `denyWhen(...)`, the spurious mark makes the outer Deny row apply where it determinately should not.
- **Direction.** It errs in the safe direction (over-refusal), and `formulaFor` mirrors it, so the two readers still agree. The ADR records the reason wording but not that the mark itself spreads into nested tables.

**Fix:** Either prefer a determined applying Deny row as the deciding row under `PermitOverrides`, or add this nested consequence to ADR-QD-214's Consequences so it is a recorded choice.

### IN-02: Stale "version 2 only" comments in `SinkCodec.ts`

**Fix status:** fixed in 9b435309.

**File:** `packages/core/src/SinkCodec.ts:449`, `packages/core/src/SinkCodec.ts:460`

**Issue:**

- **Line 460** still says "`version: 2` is read". Both 2 and 3 are read now.
- **Line 449** justifies `Schema.is` by "Stryker's `.some`-to-`.every` mutant is indistinguishable over a one-element set". The read set now has two elements, so that rationale no longer holds.

**Fix:** Reword to "a version in `WIRE_VERSIONS` (2 or 3) is read", and drop or restate the one-element-set rationale.

### IN-03: A marked `Rules` node shows "could not be established" twice

**Fix status:** not fixed, by design (the two surfaces render independently).

**File:** `packages/devtools/src/react/PolicyTree.tsx:79-86`, `packages/core/src/Decision.ts:565-569`

**Issue:** The `Rules` reason is already `rules[i] could not be established`, and both readers add their own marker beside it:

- `PolicyTree` renders `— rules[0] could not be established could not be established`.
- `renderTrace` renders `✗ Rules (could not be established) — rules[0] could not be established`.

**Fix:** In `PolicyTree`, use a distinct glyph or label (for example, a badge `open`), or suppress the marker when the reason already states it. The second option reads the reason text, which INV-QD-040 forbids, so prefer the badge.

### IN-04: `isUndetermined` is a lookup table but named like a type guard

**Fix status:** fixed in bf3d6e5b (renamed `LEAF_UNDETERMINED`).

**File:** `packages/core/src/LeafNeeds.ts:405`

**Issue:** AGENTS.md §8 reserves `is…` for type guards. `isUndetermined` is a `Record<LeafOutcome, boolean>`, read as `isUndetermined[outcome]` right beside the function `isHeld(outcome)`, which makes it easy to misread or to call as a function.

**Fix:** Rename it to `UNDETERMINED_OUTCOMES` or `undeterminedOf`, matching `LEAF_VERDICTS`.

### IN-05: `DecisionWire` and `encodeDecision` gain the mark without a version, and the changeset does not say so

**Fix status:** fixed in 2197c471.

**File:** `packages/core/src/Decision.ts:94`, `packages/core/src/DecisionWire.ts:30` (public), `.changeset/core-undetermined-deny-refuses.md`

**Issue:**

- **The unversioned codecs.** The ADR bumps the sink wire because a strict older reader would refuse the new key as an excess property. The same argument applies to the public, unversioned `DecisionWire`, `encodeDecision` and `decodeDecision`, which embed `TraceSchema` directly. A consumer shipping a `DecisionWire` on its own channel will see strict old readers refuse marked traces with an excess-key error.
- **What the changeset covers.** It mentions the `AccessDenied` class schema but not `DecisionWire`.

**Fix:** Add one sentence to the changeset: "`DecisionWire` and `encodeDecision` carry the optional `undetermined` field; a reader decoding them strictly must upgrade before a writer."

### IN-06: ADR-QD-214 (g) names only Prisma for the `NullOnNonNullableColumn` refusal

**Fix status:** fixed in ee7e3671 (verified in `RenderablePredicate.ts` and `@qadi/predicate-sql`'s `nullable` option).

**File:** `packages/core/src/Predicate.ts:330-333` (`presentWith(column, null)`), with `packages/core/src/RenderablePredicate.ts:420-424`

**Issue:** The absent-reference presence test is `Compare(col, Eq|Neq, null)`. The refusal of a null comparison on a NOT NULL column lives in core's shared `RenderablePredicate.ts`, so `@qadi/predicate-sql` refuses that shape too whenever the caller passes `nullable`. The ADR says "A Prisma query …", which understates the scope.

**Fix:** Reword ADR-QD-214 (g) to "either renderer, when the column is declared NOT NULL".

### IN-07: Redundant `as const` in the rewritten `Labeled` arm

**Fix status:** fixed in d3730c89 (not load-bearing; the `Trace` annotation narrows the literal).

**File:** `packages/core/src/Walk.ts:472`

**Issue:** The object is now annotated `const labeled: Trace = { policyTag: "Labeled" as const, … }`. The `Trace` annotation already narrows the literal, so the `as const` does nothing. AGENTS.md §6 bans `as`, and this block was rewritten in this phase.

**Fix:** `policyTag: "Labeled",`

---

_Reviewed: 2026-11-27T15:08:13Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
