---
phase: QD-92-the-gates-join-reads-the-feed-s-closed-unions
reviewed: 2026-11-27T00:00:00Z
depth: standard
files_reviewed: 27
files_reviewed_list:
  - .changeset/devtools-gates-join-reads-the-feed.md
  - AGENTS.md
  - packages/devtools/src/index.ts
  - packages/devtools/src/model/DockModel.ts
  - packages/devtools/src/model/Gates.ts
  - packages/devtools/src/model/GatesFeed.ts
  - packages/devtools/test/model/ConfigureRule.test.ts
  - packages/devtools/test/model/DockModel.test.ts
  - packages/devtools/test/model/Gates.join.characterisation.test.ts
  - packages/devtools/test/model/Gates.join.mutation.test.ts
  - packages/devtools/test/model/Gates.test.ts
  - packages/devtools/test/model/Gates.tst.ts
  - packages/devtools/test/react/Lens.adapter.test.tsx
  - packages/devtools/test/react/Lens.questions.characterisation.test.tsx
  - packages/devtools/test/surface.tst.ts
  - scripts/check-house-style.mjs
  - spec/README.md
  - spec/behaviors/28-devtools-screens.md
  - spec/decisions/162-gates-are-the-dock-models-eighth-store-and-their-states-are-stated-once.md
  - spec/decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md
  - spec/decisions/185-the-dock-models-computed-stores-are-derived-stores.md
  - spec/decisions/198-the-hydration-block-is-a-model-row.md
  - spec/decisions/205-the-gates-join-reads-the-feeds-closed-unions.md
  - spec/decisions/index.yaml
  - spec/invariants.md
  - spec/overview.md
  - spec/traceability.md
findings:
  critical: 0
  warning: 2
  info: 2
  total: 4
  necessity: 0
status: issues_found
---

# Phase QD-92: Code Review Report

**Reviewed:** 2026-11-27
**Depth:** standard
**Files Reviewed:** 27
**Status:** issues_found

## Summary

The source change is correct. I traced the old `joinInputOf` / `questionsViewOf` / `gatesViewOf` chain against the new
`joinSourcesOf` / `fromAsked` / `fromRegistry` chain for every combination of the two reads, the supplied list and the
poll's flag, and found no behavioural difference. Two things back that up:

- The golden's expected table is byte-identical to the one in its first commit (`90421ebe`). Only the import block and
  the adapter changed.
- `vitest` over `Gates*` and `DockModel.test.ts` passes (146 tests), and `check-api-surface` still reports 943 exports.

House rules hold: the matchers are `Match.type` at module scope with `tagsExhaustive`, there is no `as`, `!` or `any`,
and the imports are submodule namespaces. The derived-store key keeps the same three fields, so `sameFields` compares as
before. `index.ts` groups are in module-path and name order, `Gates.tst.ts` has bare pins with positive twins whose subject
text matches, and the `NOT_CALLABLE_PIN_BUDGET` row agrees with the AGENTS.md table (2 callable, 0 constructable). The
`spec/README` revision numbers agree with the files they name.

No source defects were found. The findings are about the spec records: they say more than the code and types deliver
(two warnings), plus two minor items.

## Warnings

### WR-01: The spec says the fold is the precedence's first clause and that the rule is stated in three places; the code decides "supplied wins" in `joinQuestions`

**File:** `packages/devtools/src/model/Gates.ts:452-463` (against `spec/decisions/205-the-gates-join-reads-the-feeds-closed-unions.md:100,178`, `spec/invariants.md` INV-QD-430 and the amended INV-QD-358 note near `:4253`, `spec/behaviors/28-devtools-screens.md:4638`)

**Issue:** `joinSourcesOf` does one thing: it fixes the `unsampled` flag at `false` when a list is supplied, which keeps the store's key stable. The rule that supplied questions win is decided by the ternary in `joinQuestions`
(`sources.supplied === undefined ? fromAsked(...)(...) : rowsView(sources.supplied, rowOf)`). The records disagree about this:

- ADR-QD-205 ("The fold", "Consequences") says "the fold is its first clause".
- INV-QD-430 says the rule lives in `joinSourcesOf`, `fromAsked` and `fromRegistry` "and nowhere else", and its title is "stated once".
- The amended INV-QD-358 says "first clause in `joinSourcesOf`".
- BEH-QD-797 says "the first clause is the join's own branch on the supplied list".

BEH-QD-797 matches the code and the other three do not. Counting the `JoinSources` doc comment and the `joinQuestions` branch, the rule is stated in four or five places, not three. The ADR's precedence list (supplied, thunk read, thunk failure, unsampled, absent) also gives steps 2 and 3 an order they cannot need, because `Read` and `Failed` are exclusive variants of one read. A reader who trusts INV-QD-430 would look for the supplied-wins clause in the fold, and a future edit that moves the `supplied === undefined` branch would break no invariant the spec names.

**Fix:** Make the records match the code. State that the join's own branch on `sources.supplied` is the first clause (as BEH-QD-797 does) and that the fold only fixes the flag so the key does not move. Say "stated in four places", or retitle INV-QD-430 away from "once". Collapse the precedence list to "supplied, else the thunk's read (rows, `Empty`, `Failed`, `Unsampled` or `Absent`)". Apply the change in ADR-QD-205, INV-QD-430, the INV-QD-358 amendment, and the `JoinSources` doc comment's "The whole rule is here once."

### WR-02: "Cannot be written / does not compile" is stronger than the type pin delivers for `RegistryRead.Failed`

**File:** `packages/devtools/test/model/Gates.tst.ts:19-24` (claimed in INV-QD-429, the ADR-QD-162 note, the ADR-QD-169 note and ADR-QD-205 "The input")

**Issue:** The records say a `Failed` read carrying `instances` "cannot be written" and "does not compile", and use that to justify deleting the runtime row that pinned the old rule. The pin only proves that a fresh object literal with an extra `instances` property is refused (excess-property check). `const forged = { reason: "x", instances }; RegistryRead.Failed(forged)` is structurally assignable and compiles. So does a `Failed` value built elsewhere and widened.

Runtime behaviour is still safe: the `Failed` arm of `fromRegistry` destructures `reason` alone and ignores any extra field, so it fails closed as before. What is wrong is the invariant text: INV-QD-429 asserts an unwritable state, and the removed runtime row would have been the only check of the forged case. The `JoinSources` half of the claim does hold, because both members are required-field and non-fresh values cannot satisfy the first member with `unsampled: true`.

**Fix:** Restate the registry half as "a fresh literal carrying both is refused, and the join reads `reason` alone, so a forged value still fails closed". Or keep one runtime row that feeds `fromRegistry` a `Failed` read forged with an `instances` field and asserts `Failed` and `asking: undefined`.

## Info

### IN-01: A test title no longer describes its body

**File:** `packages/devtools/test/model/Gates.test.ts:391`

**Issue:** "questions read win over a thunk's failure" now exercises `sourcesWith({ asked, supplied: [] })`. That is supplied questions beating a failed thunk, which is BEH-QD-797's second requirement. The case the title names, thunk questions beside a thunk failure, is no longer representable because `AskedRead` is one variant. The title at `:373`, "a failed read keeps the questions view as it is", is also ambiguous between the registry's failure and the thunk's.

**Fix:** Rename to "supplied questions win over a thunk's failure, which is then not stated" and "a failed registry read leaves the questions view alone".

### IN-02: The `JoinSources` doc comment lists a precedence between two cases that cannot coexist

**File:** `packages/devtools/src/model/Gates.ts:342-351`

**Issue:** The comment says the thunk's read decides "its questions ... then its failure, stated whether or not unsampled, then unsampled, then absent". `Read`, `Failed` and `Unhanded` are mutually exclusive, so the ordered list reads as a dynamic precedence that the matcher does not have. `fromAsked`'s own doc is the clearer statement: a failure is stated regardless of the sample, and the other two are withheld until sampled.

**Fix:** Replace the ordered sentence with `fromAsked`'s three-line form, and keep the "supplied wins; the poll's flag matters only with nothing supplied" lead.

---

_Reviewed: 2026-11-27_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
