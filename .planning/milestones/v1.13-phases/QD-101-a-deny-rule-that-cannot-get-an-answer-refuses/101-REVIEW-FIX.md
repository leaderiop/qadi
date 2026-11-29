---
phase: QD-101-a-deny-rule-that-cannot-get-an-answer-refuses
fixed_at: 2026-11-27T16:20:00Z
review_path: .planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-REVIEW.md
iteration: 1
findings_in_scope: 8
fixed: 8
skipped: 0
status: all_fixed
---

# Phase 101: Code Review Fix Report

**Fixed at:** 2026-11-27T16:20:00Z
**Source review:** .planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 8 (the orchestrator's triage: WR-01, WR-02, WR-03, IN-02, IN-04, IN-05, IN-06, IN-07)
- Fixed: 8
- Skipped: 0
- Out of scope, by design: IN-01 (it refuses more, never less) and IN-03 (the two surfaces render independently)

## Fixed Issues

### WR-01: `not(rules(...))` now allows where it used to refuse

**Files modified:** `.changeset/core-undetermined-deny-refuses.md`, `packages/core/test/UndeterminedDeny.test.ts`
**Commit:** 9a92f5f7
**Applied fix:** The changeset now names the one new allow path, in `evaluate` and `toPredicate` alike, because `not` reads a denial as established (ADR-QD-020). A new test in the describe "what an established answer already meant is kept" pins it under all three combining algorithms. It runs through `evaluate`, `toPredicate` and `evaluatePredicate`, over a history leaf and over a column leaf across five rows. The behaviour of `Not` is unchanged. The upgrade guide already had this consequence. The owner acknowledgement (the review's fix step 3) is not something a fixer can give.

### WR-02: A composite matcher still flattens an undetermined inner answer

**Files modified:** `spec/decisions/214-a-deny-rule-that-cannot-get-an-answer-refuses.md` (Rev 1.2), `.changeset/core-undetermined-deny-refuses.md`, `apps/website/src/content/docs/docs/reference/upgrading.md`, `spec/README.md` (Rev 1.423, CCR-QD-493 row)
**Commit:** ee7e3671
**Applied fix:** The gap is recorded, and this release leaves the behaviour unchanged. The ADR's Consequences, the changeset and the upgrade guide now say three things. A composite matcher reports an inner reference that is absent, or an inner value that is not comparable, as "does not hold". So a Deny row over one is established. Carrying the inner verdict out of the composite is deferred (D-08-b).

### WR-03: The trace schema accepts the mark on an allowing node

**Files modified:** `packages/core/src/TraceDiff.ts`, `packages/core/test/TraceOracle.ts`, `packages/core/test/TraceDiff.test.ts`, `packages/core/src/Decision.ts`, `packages/core/test/SinkCodec.test.ts`
**Commits:** 30f86bc7, 5d920223
**Status:** fixed: requires human verification
**Applied fix:**
- **`diffTraces`.** It reads the mark through `markOf` (`!allowed && undetermined === true`). The frozen oracle mirrors it under a new dated header.
- **`TraceSchema`.** It gains a `Schema.makeFilter` check, so an allowing node that carries the mark is refused at any depth. Through the sink this is a typed `Malformed` refusal, never a defect.
- **Tests.** A stray mark on an allowing node is now no difference (`diffTraces`, the oracle and `renderTrace` agree). `decodeSinkRecord` refuses a nested stray mark as `Malformed`, and `decodeSinkRecordString` refuses a root one. I confirmed the decode test fails without the check.
- **Docs.** ADR-QD-214 (b) records the refusal in Rev 1.2. The changeset and the upgrade guide mention it too (commit 2197c471).

### IN-02: Stale "version 2 only" comments in `SinkCodec.ts`

**Files modified:** `packages/core/src/SinkCodec.ts`
**Commit:** 9b435309
**Applied fix:** `checkVersion`'s doc now says versions 2 and 3 are read. I dropped the one-element-set Stryker rationale from `isReadVersion`.

### IN-04: `isUndetermined` is a lookup table but named like a type guard

**Files modified:** `packages/core/src/LeafNeeds.ts`, `packages/core/src/Walk.ts`, `packages/core/src/Predicate.ts`, `packages/core/test/UndeterminedDeny.test.ts`, `packages/core/test/LeafNeeds.test.ts`, `spec/invariants.md`, `spec/traceability.md`
**Commit:** bf3d6e5b
**Applied fix:** Renamed it to `LEAF_UNDETERMINED`, with import lists kept sorted. I changed the current-tense spec prose without a revision bump: it renames a package-private identifier. I left the planning history (PLANs, RESEARCH, CONTEXT, research/, ROADMAP) and the bench patch alone.

### IN-05: `DecisionWire` and `encodeDecision` gain the mark without a version

**Files modified:** `.changeset/core-undetermined-deny-refuses.md`, `apps/website/src/content/docs/docs/reference/upgrading.md`
**Commit:** 2197c471
**Applied fix:** Both now say the public `DecisionWire` and `encodeDecision` carry the optional `undetermined` field with no version of their own, so a strict reader upgrades before a writer.

### IN-06: ADR-QD-214 (g) names only Prisma for the `NullOnNonNullableColumn` refusal

**Files modified:** `spec/decisions/214-a-deny-rule-that-cannot-get-an-answer-refuses.md`, `apps/website/src/content/docs/docs/reference/upgrading.md`
**Commit:** ee7e3671 (same revision as WR-02)
**Applied fix:** I checked the source first. `RenderablePredicate.ts` refuses a null comparison on a required column (`isRequired`), and `compileSql` passes `{ _tag: "Declared" }` nullability when `nullable` is given. (g) now names the shared guard and both renderers, and so does the upgrade guide.

### IN-07: Redundant `as const` in the rewritten `Labeled` arm

**Files modified:** `packages/core/src/Walk.ts`
**Commit:** d3730c89
**Applied fix:** Removed it. It is not load-bearing, because the `Trace` annotation narrows the literal, and the change typechecks.

## Verification

All gates ran in the main checkout (`workflow.use_worktrees` is `false`), from the project root with `< /dev/null`. Every one passed:

- `pnpm typecheck`
- `pnpm lint` (house-style: 651 files clean)
- `pnpm vitest run packages/core packages/devtools packages/react packages/audit packages/http` (297 files, 7116 tests)
- `pnpm build`, then `pnpm --filter @qadi/features test` (34 files, 570 tests)
- `pnpm spec:verify:strict` (21 pass, 0 fail)
- `pnpm spec:examples`
- `pnpm spec:api`
- `node scripts/spec-revise.mjs --check`
- `pnpm spec:package`

---

_Fixed: 2026-11-27T16:20:00Z_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
