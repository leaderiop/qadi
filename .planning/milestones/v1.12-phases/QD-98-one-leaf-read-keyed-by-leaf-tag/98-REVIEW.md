---
phase: QD-98-one-leaf-read-keyed-by-leaf-tag
reviewed: 2026-11-29T00:00:00Z
depth: standard
iteration: 3
files_reviewed: 52
files_reviewed_list:
  - .changeset/core-missing-resource-name-stated-once.md
  - .changeset/http-missing-resource-id-relation-optional.md
  - AGENTS.md
  - apps/website/src/content/docs/docs/reference/upgrading.md
  - examples/nextjs-newsroom/README.md
  - examples/nextjs-newsroom/src/domain/subjects.ts
  - features/features/port-calls/port-calls.steps.test.ts
  - packages/audit/src/SignatureCapturePort.ts
  - packages/core/bench/Evaluate.bench.ts
  - packages/core/src/AttributeResolver.ts
  - packages/core/src/CustomPredicate.ts
  - packages/core/src/DecisionHistory.ts
  - packages/core/src/Errors.ts
  - packages/core/src/Policy.ts
  - packages/core/src/PortAccess.ts
  - packages/core/src/PortDescription.ts
  - packages/core/src/Predicate.ts
  - packages/core/src/RelationshipResolver.ts
  - packages/core/src/Resource.ts
  - packages/core/src/ScopedLeaf.ts
  - packages/core/src/Signature.ts
  - packages/core/src/SignatureHistory.ts
  - packages/core/src/Walk.ts
  - packages/core/test/ActedLeafEvent.test.ts
  - packages/core/test/DecisionHistory.test.ts
  - packages/core/test/FixtureJudgementLeaf.test.ts
  - packages/core/test/LeafReadUnion.tst.ts
  - packages/core/test/LeafRowAgreement.test.ts
  - packages/core/test/MissingResourceName.test.ts
  - packages/core/test/PortAccess.test.ts
  - packages/core/test/PortAccess.tst.ts
  - packages/core/test/PortFacts.characterisation.test.ts
  - packages/core/test/PortRemote.test.ts
  - packages/core/test/SignatureHistory.test.ts
  - packages/core/test/SinkCodec.test.ts
  - packages/http/src/QadiHttpError.ts
  - packages/http/test/MissingResourceIdBody.test.ts
  - packages/http/test/QadiHttpError.test.ts
  - packages/http/test/fixtures/httpApiStatus.ts
  - scripts/check-house-style.mjs
  - scripts/check-package-install.mjs
  - spec/README.md
  - spec/behaviors/06-services.md
  - spec/behaviors/23-http.md
  - spec/behaviors/30-port-calls.md
  - spec/decisions/109-a-ports-span-is-projected-once-and-every-read-is-one-body.md
  - spec/decisions/134-a-resource-scoped-port-read-is-one-read.md
  - spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md
  - spec/decisions/203-the-remaining-per-port-facts-live-on-the-port-description.md
  - spec/decisions/211-one-leaf-read-keyed-by-leaf-tag.md
  - spec/decisions/index.yaml
  - spec/invariants.md
  - spec/traceability.md
findings:
  critical: 0
  warning: 0
  info: 2
  total: 2
  necessity: 0
status: issues_found
---

# Phase 98: Code Review Report (iteration 3)

**Reviewed:** 2026-11-29
**Depth:** standard
**Files Reviewed:** 52
**Status:** issues_found

## Summary

This pass checks the iteration 2 fixes (`b1bd7a37` .. `7aacc2d5`) and then the whole listed scope again. Findings are numbered
from 01 again. They are not the iteration 2 IDs.

The necessity reference was not loaded for this pass. No finding is a necessity finding, so `necessity: 0`.

**Fixes that hold.**
- WR-01 (`b1bd7a37`): `AdmittedBy<L>` is now `Exclude<Interpreter, RefusedByTag<L["_tag"]>>`, and `RefusedByTag` distributes
  over the tag (`PortAccess.ts:524-529`). Three cases are now refused for the translator: a plain union of leaves, one object type
  whose `_tag` is a union, and the whole `PortLeaf` union. A lone attribute or acted leaf still admits both interpreters.
  `LeafReadUnion.tst.ts` has the negative pin and its positive twin. The budget is 2 in `check-house-style.mjs` and 2 in the
  AGENTS.md §6 row, so they agree. `LeafReadError` and the answer type still index by `L["_tag"]`, which widens to the union and is
  sound.
- IN-01, IN-02 and IN-03: the `readLeaf` listings in BEH-QD-828 and ADR-QD-211 show `AdmittedBy<L>`. BEH-QD-828's Pinned-by list
  names all five `LeafReadUnion.tst.ts` titles. The "each entry is an `Effect.fn`" wording is corrected in `PortAccess.ts`'s
  section comment, in `leafRead`'s doc and in `check-house-style.mjs`. `MissingResourceIdBody.test.ts`, `ActedLeafEvent.test.ts`
  and `FixtureJudgementLeaf.test.ts` each have a traceability row.
- IN-05 (`57f07230`): both judgements now read every leaf member through its own `readGuarded(["leaf", …])` before the site. They
  build a plain copy (`read`) and pass that copy to `asks`, `requireResourceId`, `leafName` and `signatureOutcomeOf`. The copy
  drops `fields`, which none of those reads. An absent `signerRole` becomes an own `signerRole: undefined`. That is harmless:
  `signatureMatches` tests `=== undefined`, and the query and failure builders read the value, not the key. `leafName(read)` in the
  acted site refusal is now unguarded, but it reads a plain object and cannot throw. I re-ran `FixtureJudgementLeaf`,
  `ActedLeafEvent`, `MissingResourceName`, `DecisionHistory` and `SignatureHistory`: 415 tests pass.
- IN-06: the one `httpApiStatusOf` lives in `packages/http/test/fixtures/httpApiStatus.ts`, and both test files import it.
- IN-07: the unread `tag` field is gone, and the doc now says "one row per port".
- IN-04: the duplicate signature/acted pin is now a pin on the leaf's own tag as a string. The four other loose-string pins still
  each check that a string is not a `PortLeaf`. The fix chose to keep them, so this is not raised again.
- Not raised again, as instructed: iteration 1's IN-02, which was skipped with a reason that still holds; the "keep both refusals"
  half of iteration 2's IN-05, which is pinned by its row; and the `HasNotActed` defect row.

**Checked and correct across the scope.**
- No `as` (apart from `as const`), `!`, `any`, `switch` or `node:*` import was added in shipped source.
- No phase-relative wording or id was added in source, comments or titles. The one "as before" in `SignatureHistory.ts:288` is
  older than this phase (`e0365e0d`); the phase only re-indented it.
- `UNTRACED_BUDGET` did not change.
- `NOT_CALLABLE_PIN_BUDGET` agrees with its AGENTS.md table: `PortAccess.tst.ts` 9, `LeafReadUnion.tst.ts` 2.
- The `readLeaf` callers in `Walk.ts` and `Predicate.ts` pass narrowed leaves.

What is left is two Info items. Both are about tests and documents that `57f07230` made stale or that overstate what they cover.

## Info

### IN-01: `ActedLeafEvent.test.ts`, its traceability row and INV-QD-442 still describe the read order from before `57f07230`

**File:** `packages/core/test/ActedLeafEvent.test.ts:1-9`; `spec/traceability.md:691`; `spec/invariants.md:5315`
**Issue:** Since `57f07230`, the acted judgement reads `leaf.event` once, guarded, before it builds the request, and the refusal does
not read the leaf again. Three texts still describe the old order:
- The test's header says: "Building the request reads the event, so the judgement refuses it, and the refusal reads the event again
  for the error it builds. That read is guarded too".
- The traceability row says: "the acted judgement's refusal reads the leaf's name guarded".
- INV-QD-442's Enforcement says: "holds the acted judgement's refusal, which reads the leaf's name".

The assertions are still right. Only the mechanism these texts describe is gone, and BEH-QD-410's amended block and
`DecisionHistory.ts:428-437` already state the new order.

**Fix:** reword all three to the order the code has now. For example: "The judgement reads the leaf's members first, each guarded,
so an `event` getter that throws fails as `DecisionHistoryUnavailable` naming `leaf.event`, with no `event` of its own, before the
site is read."

### IN-02: `ActedLeafEvent.test.ts`'s "at every scope and site" covers 5 of the 8 scope and site pairs

**File:** `packages/core/test/ActedLeafEvent.test.ts:21-27, 30`; `packages/core/test/FixtureJudgementLeaf.test.ts:67-71`
**Issue:**
- `ROWS` has no `withNonStringId` site at either scope, and no `Any`/`withoutId`. Yet the title says "at every scope and site", and
  the traceability row and INV-QD-442 repeat that claim.
- `FixtureJudgementLeaf.test.ts` does loop over all 8 pairs (`SCOPES` × `SITE_NAMES`), but its acted case only throws from
  `scope`. Its signature case covers all three members.

So a throwing `event` at the three missing pairs is pinned nowhere. Today the leaf is read before the site, so the result cannot
depend on the site. But the title claims coverage that the test does not have.

**Fix:** use the product in `ActedLeafEvent.test.ts`, for example
`for (const scope of ["Resource", "Any"] as const) for (const site of Object.keys(SITES))`. Or loop the acted case in
`FixtureJudgementLeaf.test.ts` over `["event", "scope"]`, as its signature case does, and expect `leaf.${field}`. Either way the
title then holds. If the change adds a test title, update 98-ROWS.md in the same change.

---

_Reviewed: 2026-11-29_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
