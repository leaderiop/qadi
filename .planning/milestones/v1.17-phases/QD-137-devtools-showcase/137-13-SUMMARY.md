---
phase: QD-137-devtools-showcase
plan: 13
subsystem: devtools
status: complete
tags: [bug-fix, why-not, remedies, soundness, cli, mcp]
requires: [137-12]
provides:
  - "RemedyResult.RestsOnUnsupplied { verdict, fields }"
  - "restsOn in WhyNotSupply.ts, package-private"
  - "a custom predicate under Live or Snapshot needs roles, permissions and subject attributes"
  - "ExplainAnswer remedy result RestsOnUnsupplied"
affects: [137-14, 137-15]
key-files:
  created:
    - packages/devtools/test/model/WhyNotRemedySound.test.ts
    - packages/cli/test/ExplainUncertain.test.ts
  modified:
    - packages/devtools/src/model/WhyNotSupply.ts
    - packages/devtools/src/model/WhyNotRun.ts
    - packages/devtools/src/model/WhyNotText.ts
    - packages/devtools/src/model/ReplaySeed.ts
    - packages/devtools-ui/src/state/WhyNotView.ts
    - packages/cli/src/Explain.ts
    - packages/cli/src/ExplainLayout.ts
    - packages/cli/src/mcp/Answers.ts
    - examples/effect-ui-newsroom/e2e/remedyStrings.ts
decisions:
  - "Evaluate-all keeps its rule that every evaluated requirement is supplied, because its whole tree is read back node by node"
  - "The record's answer stands for a requirement only while the edit leaves what it reads alone"
  - "Beneath a not, and in a deny row's condition, a remedy rests on every evaluated requirement"
metrics:
  tasks: 3
  commits: 7
actuals:
  tokens: 10881
  tasks: 3
  commits: 7
commits: 7
plan_head_before: 36f1daefbbfca412e18fddadb794b090820a0c7f
plan_head_after: 8294360be
completed: 2026-12-23
---

# Phase 137 Plan 13: A remedy is certain only when it knows Summary

A remedy reads "verified" or "does not suffice" only when its answer rests on nothing the record lacks; otherwise every surface
says "not certain" and names the fields.

`BASE` = `36f1daefbbfca412e18fddadb794b090820a0c7f`.

## Commits

- `dc2b180a9` test(137-13): a remedy is certain only when it rests on what is known (failing)
- `97e6532d7` fix(137-13): a remedy is certain only when its answer rests on what is known
- `5a1ecc103` fix(137-13): beneath a not, a remedy also rests on whether a denial was established
- `81c7fb842` fix(137-13): name the remedy run's decision entry apart from core's Decision
- `77aa24a08` fix(137-13): the dock warns an uncertain remedy and the announcement counts it
- `25ac6a101` test(137-13): type the new remedy tests
- `8294360be` fix(137-13): qadi explain, its JSON and the MCP answer say when a remedy is not certain

Red first: task 1, 13 devtools cases failed, the property with `AnyOf([AllOf([HasRole editor, Not(HasPermission doc:read)])])`,
real subject holding `doc:read`: "with role editor" read verified and the real subject is refused. Tasks 2 and 3 were run red
before their code and committed with it.

## The review's cases, before and after

| Case (real subject) | Before | After |
|---------------------|--------|-------|
| banned, granted the permission | verified | not certain: would allow if nothing in roles refuses |
| editor, granted the permission | does not suffice | not certain: still Deny, roles not carried |
| suspended, granted the permission | verified | not certain, subject and resolver attributes |
| live custom predicate reading roles | does not suffice / verified | not certain, roles, permissions, subject attributes |
| the whole fix for the editor | verified | verified |

`review/probe.mjs` on a build of this tree shows no "verified" for the banned subject and no "does not suffice" for the permission
of the real editor (`13-probe.log`).

## Two holes the prototype had

Both gave a certain answer that was wrong about the real subject.

- A resource or action edit kept the record's answer for a requirement that reads the request (a custom predicate, a matcher
  against the resource or action). Now only roles and permissions survive such an edit.
- A `not` over a table of deny rows: the bare subject's denial is established, the real subject's is not, so the negation
  answers the other way. The 2,000 run missed it; the 200,000 run found it after 24,059 questions.

## The property

`WhyNotRemedySound.test.ts`, 2,000 questions, seed 12517, about 1 s alone: verified 263, does not suffice 110, still Deny but
not certain 141, would allow but not certain 34, could not verify 9. It covers remedies and evaluate-all, with matchers that
compare against the request and the subject.

- 200,000 questions at seeds 99137 and 4242: passed (99 s and 112 s, `13-sound-200k-*.log`).
- 100,000 questions under a live source with a custom predicate reading roles, permissions and the resource (scratch, not
  committed): passed (`13-sound-live.log`).

## How often a certain result is hedged

800 denials, each uncertain remedy compared against every subject in the vocabulary that reproduces the record (scratch,
`13-hedge.log`):

- 666 remedies, 62 not certain (9%).
- 24 of the 62 (39%) had the run's verdict for every possible subject: 3.6% of all remedies. Without custom predicates,
  8 of 41 (20%).
- All 24 were "still Deny". No "would allow" was hedged needlessly.

## The eight approved expectations

`WhyNotRemedies.test.ts`, seven lines:

- `:117`, `:161`, `:243`, `:244`: `"DoesNotSuffice"` to `"RestsOnUnsupplied"`.
- `:247`, `:248`: `"VerifiedAllow"` to `"RestsOnUnsupplied"`.
- `:123`: `[undefined, "Deny", "Deny"]` to `[undefined, undefined, "Deny"]`.

`surface.tst.ts:1226-1227`:

```diff
-test("a remedy's result is a verified allow, a verdict that does not suffice, or a run that failed (DVEXP-01, ADR-QD-246)", () => {
-  expect<RemedyResult["_tag"]>().type.toBe<"VerifiedAllow" | "DoesNotSuffice" | "CouldNotVerify">();
+test("a remedy's result is a verified allow, a verdict that rests on what the record does not carry, one that does not suffice, or a run that failed (DVEXP-01, ADR-QD-246)", () => {
+  expect<RemedyResult["_tag"]>().type.toBe<"VerifiedAllow" | "RestsOnUnsupplied" | "DoesNotSuffice" | "CouldNotVerify">();
 });
```

No other expectation from before this phase broke. `agreement/runners.ts` gained its arm.

## Acceptance

- core 4,426; devtools and cli 4,452; devtools-ui passed with devtools; tstyche 114 files. `pnpm typecheck`, `pnpm circular`,
  house style, and gates 11 (`node scripts/check-dod-table.mjs`), 12 (`node scripts/check-devtools-claims.mjs`) and
  13 (`node scripts/check-api-surface.mjs`) pass.
- e2e, because the new rule could have turned a "verified" into "not certain": the Next newsroom's `dev/showcase` and
  `dev/remedies` (7 passed, throwaway 3299/3298 config) and the Effect UI newsroom's `dev/explaining` (2 passed).
- `packages/devtools-ui/test/dock` and the old CLI tests: no diff.

Not run: gate 14 (`node scripts/check-package-install.mjs`), coverage, Stryker.

## Deviations from Plan

- [Rule 1] The two holes above, fixed with a test each.
- `unsuppliedBy` keeps its own rule (and `leavesWhere`) rather than being `restsOn` with no edit: the precise rule would let a
  guessed deny row inside a measured part be listed as a blocker.
- The live-source `verdict` check the plan puts in `WhyNotRemedies.test.ts` is in `WhyNotRemedySound.test.ts`, so the old file
  changes only the approved lines.

## Notes for later plans

- Plan 15: BEH-QD-976 and ADR-QD-246 list three result members; so do `packages/devtools/README.md` and
  `packages/devtools.mdx` (near line 699). The changeset for the fourth member is not written.
- Plan 14: the "erased" probe case still reads "not in the same way" (D-27).

## Self-Check: PASSED

The two created test files exist and the seven commits are ancestors of HEAD.
