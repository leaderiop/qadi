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
  warning: 0
  info: 0
  total: 0
  necessity: 0
status: clean
---

# Phase QD-92: Code Review Report

**Reviewed:** 2026-11-27
**Depth:** standard
**Files Reviewed:** 27
**Status:** clean

## Summary

This is iteration 2. I checked the four prior findings against the current files and reviewed the five fix commits
(`bec99a42`, `301bfc16`, `9acde650`, `82380447`, `b040bbb3`) for new defects. All four are resolved and I found nothing new.

**Prior findings**

- **WR-01 (supplied-wins decided in `joinQuestions`, not the fold): resolved.** `Gates.ts` `joinQuestions` branches on
  `sources.supplied === undefined`, and every record now says so. ADR-QD-205 ("The fold", "The precedence", Consequences),
  INV-QD-430 (body, Source, Implication), the INV-QD-358 amendment, BEH-QD-797 and the INV-QD-430 traceability row all name
  `joinQuestions`' own branch as the first clause and the fold as the thing that fixes the flag for key stability. The
  ordered five-step list is gone. INV-QD-430 keeps its "stated once" title and anchor on purpose, and its body now says
  "each clause has one home", so title and body do not disagree about the code.
- **WR-02 ("cannot be written" overclaim for `RegistryRead.Failed`): resolved.** ADR-QD-205 ("The input", "What enforces it",
  Consequences), INV-QD-429 (body, Implication, Enforcement), the ADR-QD-162 and ADR-QD-169 notes, BEH-QD-796 and the
  traceability rows now claim a refusal of a fresh literal only, and name the runtime row for a forged value. The new row in
  `Gates.test.ts` ("a failed registry read forged to carry guards still lists none and makes no claim in any row") tests what
  its title says. It builds `forged` as a non-fresh variable, so there is no cast and no excess-property check. It asserts the
  read really carries `instances`, then asserts the `Failed` gates view with its reason, `instances` equal to `[]` and every
  row's `asking` `undefined`, which matches the `fromRegistry` `Failed` arm. `vitest` over `Gates*` passes (4 files, 78 tests).
- **IN-01 (stale titles): resolved.** The two rows are renamed to "a failed registry read leaves the questions view alone"
  and "supplied questions win over a thunk's failure, which is then not stated", and each body matches its title.
- **IN-02 (`JoinSources` comment ordered exclusive variants): resolved.** The comment now says a failure is stated whether
  or not the poll has sampled and rows or the lack of a source are withheld until it has, which is `fromAsked`'s own
  statement. It also correctly places supplied-wins in `joinQuestions`.

**Fix commits' own changes.** The only source-file change is a comment. The test edit adds one row and two renames, and the
`Gates.tst.ts` change is a header comment, so the pin count and the `NOT_CALLABLE_PIN_BUDGET` and AGENTS.md §6 rows are
unaffected. A grep of ADR-QD-205, INV-QD-429/430, BEH-QD-796/797, the amended 162/169/185/198 notes and the traceability
rows for the old phrases ("three places", "first clause" attributed to the fold, "cannot be written", "unwritable",
"does not compile" without the fresh-literal qualifier) finds only history sections (ADR-QD-205 "Context", INV-QD-430
Implication describing the old drift) that are correct as history. House rules hold in the new test and source: no `as`,
`!`, `any` or `switch`, and effect imports are submodule namespaces.

Nothing remains from this phase's diff. The remaining files are unchanged since the previous review, which traced the old
and new join chains for every combination of the two reads, the supplied list and the poll's flag and found no behavioural
difference.

All reviewed files meet quality standards. No issues found.

---

_Reviewed: 2026-11-27_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
