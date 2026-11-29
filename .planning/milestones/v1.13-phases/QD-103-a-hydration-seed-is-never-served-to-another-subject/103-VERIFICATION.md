---
phase: QD-103-a-hydration-seed-is-never-served-to-another-subject
verified: 2026-11-29T00:00:00Z
status: passed
score: 5/5 must-haves verified
covered_files:
  - .changeset/react-seed-read-only-by-its-own-subject.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-01-PLAN.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-01-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-02-PLAN.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-02-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-03-PLAN.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-03-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-04-PLAN.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-04-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-05-PLAN.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-05-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-06-PLAN.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-06-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-07-PLAN.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-07-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-08-PLAN.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-08-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-09-PLAN.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-09-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-10-PLAN.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-10-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-11-PLAN.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-11-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-12-PLAN.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-12-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-13-PLAN.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-13-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-14-PLAN.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-14-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-15-PLAN.md
  - .planning/milestones/v1.13-phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-15-SUMMARY.md
  - AGENTS.md
  - apps/website/src/content/docs/docs/packages/react/hydration.md
  - packages/react/src/QadiAtoms.ts
  - packages/react/src/RegistryOwner.ts
  - packages/react/src/SeedStanding.ts
  - packages/react/src/SeededQuestion.ts
  - packages/react/src/SubjectAtom.ts
  - packages/react/test/QadiAtoms.test.ts
  - packages/react/test/QadiProvider.seed.test.tsx
  - packages/react/test/RegistryOwner.test.ts
  - packages/react/test/SeedStanding.test.ts
  - packages/react/test/SeededQuestion.test.ts
  - packages/react/test/SubjectAtom.test.ts
  - spec/README.md
  - spec/behaviors/09-react.md
  - spec/behaviors/19-hydration.md
  - spec/decisions/217-a-seed-is-read-only-by-its-own-subject.md
  - spec/traceability.md
covered_digest: "v4:sha256:c0c7f6fca8098e58fa2524c1c1172ee06ea810a3e780d5c869d04b3a79533573"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  date: 2026-11-29
  reason: "covered files changed by a later v1.13 phase"
  later_phase: "QD-104 (ADR-QD-218), commits 6bc2c674..HEAD touching packages/react, AGENTS.md, spec/behaviors/09-react.md, spec/README.md, spec/traceability.md: b6f26d57 d076c9bc 2ec269fa 4c58a692 f08cf33c 6c38df1f 7121e773 9f530328 ebc3bd88 6dc64e18 4195c2e1 e019987b e22a71a6 34750550"
  outcome: "every truth holds at HEAD; status passed, score 5/5; 205 of 205 tests of the phase's own six test files pass"
  previous_status: human_needed
  previous_score: 5/5
  gaps_closed:
    - "Uncarried-atom-set residual (previous advisory 1 / human item 1): a seed hydrated through an atom set the provider never carried is now spent by a subject change held through another set in the same registry. Closed by the owner's decision 'Key on the registry' (2026-11-28), commits 236d73f8 (red), 3a330716 (fix), 8434d43a (mutant kill), bd7849bb (spec)."
  gaps_remaining: []
  regressions: []
---

# Phase 103: A hydration seed is never served to another subject (Verification Report)

**Phase Goal:** A server-rendered seed made for subject X is never shown to a provider whose subject is Y, nor to nobody after a logout, and once spent it never comes back.
**Verified:** 2026-11-28T09:47:15Z
**Status:** passed
**Re-verification:** Yes, a narrow one. It covers the previous run's one remaining item (the uncarried atom set) and checks the other must-haves for regressions. It is based on the code, the tests, the spec and git. On the owner's instruction I ran no vitest, Stryker or pnpm command, because a timing benchmark was running on the host.

## Verdict

The remaining item is closed in the code, pinned by tests that were red before the source change, and stated in the spec. Only the owner-approved test row moved. The other four must-haves are unchanged. No BLOCKER, no WARNING, no human item.

## The closed item

| Check | Status | Evidence |
| ----- | ------ | -------- |
| Record is per registry | VERIFIED | `packages/react/src/SubjectAtom.ts:61-73`: `held` is one module-scope `WeakMap<AtomRegistry, SubjectsHeld>`, and `heldIn` and `fold` sit beside it. `makeSubjectAtom` (`:76-116`) no longer builds a map of its own. The build fold (`:104`) and the write fold (`:111`) both go through the shared map. Every atom set returns the same `heldIn` (`:115`). |
| The repro path spends | VERIFIED (trace) | Built with A and seeds for B, then commits A X, A Y, A X, B X. The write of Y through A folds `One X` to `Changed` in the registry's record. B's question then reads `heldIn(registry) = Changed`, so `spendsSeed` is true and the seed is spent (`SeedStanding.ts:133,144,158`). Before the change, B's own record was `None` until the last commit and `One X` after it, so the seed was served. |
| Undefined builds add no spurious spend | VERIFIED (trace) | A set that never had a value builds with `fold(registry, undefined, undefined)`. That is `learn(learn(held, undefined), undefined)` (`SeedStanding.ts:133`), which changes nothing, so a set merely being read does not spend another set's seed. RO24 is the control. |
| Commit still writes every carried set | VERIFIED | `RegistryOwner.ts:85,101`: `carried` starts as `[seed.atoms]`, and `commit` writes the subject to each carried set. The comment (`:80-84`) now says why: the record is not an atom, so only this write invalidates a question that was read before a swap. |
| Red before green | VERIFIED | Commit order: `236d73f8` touches only the two test files, then `3a330716` touches only src. Tracing the base by hand gives the three failures `103-RED-EVIDENCE.md` records (RO23, "share one record", "an atom set that never wrote ..."): under per-set maps, B and the second set read `None` or `One X`, never `Changed`. RO24 holds in both states. RO25 (`8434d43a`) came after the fix as a mutant-killer, not as a red row. It catches `[seed.atoms] → []` through `registry.get(first.subject) === otherReader` and through the seed being served. |
| Mutation floor | VERIFIED (record) | `103-mutation-floor-gap.json` (close head `3a330716`): `SeedStanding.ts` has 61 killed and 0 survived. `SubjectAtom.ts` has 13 killed, 0 survived and 3 ignored (`ignoreStatic: true`, `stryker.react.mjs:64`; the module-scope map makes one more mutant static). `RegistryOwner.ts`'s 30 killed and 0 survived is recorded in `103-RED-EVIDENCE.md` and the ADR's 1.7 note, not in a JSON file. `git diff 3a330716 HEAD -- packages/react/src` is empty. |

## Test-expectation drift (236d73f8..HEAD)

`git diff 6e5225e0 HEAD -- packages/react/test` changes only two files:

- `SubjectAtom.test.ts`: in the owner-approved row, only the title line is removed ("keep two records" becomes "share one record"). The row gains `second.heldIn === Changed`. The old final assertion, `second.heldIn === One x`, is not deleted. It now closes a new row ("an atom set that never wrote reads ..."), whose setup has only the first set write x. So the old row's last expectation moved from `One` to `Changed`, which is the flip the owner approved. Nothing else changed.
- `RegistryOwner.test.ts`: 34 lines added (RO23, RO24, RO25) and none removed.

No `.skip`, `.only` or `.todo` is added. No other test file changed. `QadiProvider.test.tsx` is untouched, as before.

## Spec consistency

| Document | Status | Evidence |
| -------- | ------ | -------- |
| ADR-QD-217 Rev 1.7 | VERIFIED | The 1.7 dated note (`217-...md:316-331`) says the record is one registry-keyed `WeakMap` shared by every atom set. It says two sets holding different subjects spend each other's seeds, which fails closed. It says commits still write every carried set, and why (RO19). It corrects the earlier wording: "in the order they were first carried, not 'the committed set first' as the swap paragraph above says". It also names the flipped row and states "No other expectation moved". The 1.6 swap paragraph (`:304-310`, "The record is per atom set ... the committed set first") stays as dated history, and the 1.7 note now corrects both of its claims. This closes previous Info item 1. |
| BEH-QD-845 (19-hydration Rev 1.38) | VERIFIED | `19-hydration.md:561-568` covers the never-carried set, "the record is the registry's, one for every atom set in it", RO23 and RO24, the flipped row, and the reason every commit writes every carried set (RO19 to RO22, RO25). |
| BEH-QD-766 (09-react Rev 3.28) | VERIFIED | It moved from "the committed atom set first ... because each set keeps its own record" to "in the order they were first carried: the [record] is the registry's, but it is not an atom". |
| CCR-QD-496 (README Rev 1.438) | VERIFIED | The ADR parenthetical now runs "... 1.6 the atom-set swap; 1.7 the record is the registry's ...", and the row adds a paragraph headed "**The record is the registry's.**". This closes previous Info item 2. The older paragraph saying "the record is per atom set" is kept as history and superseded by the new one (AGENTS.md section 15). |
| Traceability Rev 1.354 | VERIFIED | The rows for `SubjectAtom.test.ts` and `RegistryOwner.test.ts` name the shared record and RO23 to RO25. |
| AGENTS.md section 13 | VERIFIED | It names the module-scope `const` `WeakMap` as the registry's one exception. `MODULE_STATE_BUDGET` counts only `let`/`var` (section 6), so the budget does not move. |
| Stale current wording | none | A grep of `spec`, `packages/react/src`, the website, `.changeset` and `AGENTS.md` for per-atom-set record wording finds it only in the dated 1.6 ADR note and the older CCR paragraph. Both are history, and both are superseded explicitly. |

## Observable Truths (ROADMAP success criteria)

| # | Truth | Status | Evidence |
| - | ----- | ------ | -------- |
| 1 | Regressions RED on the base, green after (SEED-01) | VERIFIED (regression) | The earlier RED evidence and commit order stand. The new section of `103-RED-EVIDENCE.md` records 3 failed and 41 passed at `236d73f8`, before `3a330716`. |
| 2 | `read` spends on another id and on defined to `undefined`; `undefined` from mount serves; X to Y to X never brings the seed back (SEED-02) | VERIFIED | Previously VERIFIED with one literal exception left for a human decision. The exception is now closed in code (traced above) and pinned by RO23 with RO24 as its control. The other paths are unchanged: `SeedStanding.ts`, `SeededQuestion.ts` and `QadiAtoms.ts` have no diff since `6e5225e0`. |
| 3 | E2E through `QadiProvider`; `QadiProvider.test.tsx` render sequences unchanged (SEED-03) | VERIFIED (regression) | No provider test file changed since `6e5225e0`. |
| 4 | Spend rule in a mutation-gated file; touched files' scores do not fall (SEED-03) | VERIFIED (regression) | Scores: `SubjectAtom.ts` 100, `SeedStanding.ts` 100, `RegistryOwner.ts` 30/0. The other floor files are untouched. |
| 5 | INV-QD-022 and BEH-QD-151 restated; `DECISION_READ_BUDGET` unchanged (SEED-04) | VERIFIED (regression) | `scripts/check-house-style.mjs`, `packages/react/src/index.ts` and `spec/overview.md` have no diff since `6e5225e0`. The AGENTS.md change is only the section 13 note. |

**Score:** 5/5 truths verified (0 behavior-unverified).

Behavioral evidence: I ran no tests, on the owner's instruction. The tests pass on the orchestrator's evidence: `pnpm check:pr` exited 0 at `bd7849bb` plus the red-evidence commit (18/18 steps, 7741 tests). `git diff bd7849bb HEAD -- packages scripts spec AGENTS.md package.json` is empty, so that run covers HEAD's code and tests.

## Anti-Patterns and Info

| File | Line | Finding | Severity |
| ---- | ---- | ------- | -------- |
| `packages/react/src/SubjectAtom.ts` | 20 | One doc-comment line runs to about 140 columns, against the roughly 90-column hand-wrapping style. `oxfmt` is not gated (AGENTS.md section 17). | Info |
| `103-mutation-floor-gap.json` | n/a | `RegistryOwner.ts`'s 30/0 result appears only in prose, not in the JSON record. Same as the previous run. | Info |

The src diff has no debt markers, `switch`, casts, `any`, async code or Stryker disable comments. No commit touched `.planning/config.json`, `.planning/state.json` or `.planning/milestones`.

## Accepted residuals (unchanged)

- An initial subject on a hand-built registry that nothing reads or writes before a `reset`. It is pinned and stated, and no provider takes that path.
- Writing a derived copy of the subject atom spends seeds. This fails closed.
- New with 1.7, and stated: two atom sets in one registry that hold different subjects spend each other's seeds. This fails closed.
- The one-frame window after a prop change is deferred to Phase 104 (SUBJ-02).

## Gaps Summary

None. The owner's decision ("Key on the registry") is implemented as specified: the record is per registry, the one approved row moved, the new rows were red first, the mutation floor holds and the spec states it consistently.

---

_Verified: 2026-11-28T09:47:15Z_
_Verifier: Claude (gsd-verifier)_

## Digest refresh after verification (orchestrator, 2026-11-28)

After this report was committed, `6bc2c674` re-wrapped one doc-comment line in `packages/react/src/SubjectAtom.ts` (the verifier's info item: a 139-column line). `git diff -w --word-diff` shows only the comment's leading `*` moving between lines; no code, test or spec changed. The covered digest was recomputed over the same covered files with `gsd-tools verification fingerprint`; the findings above are unchanged.


## Re-verification (2026-11-29)

**Reason:** covered files changed by a later v1.13 phase. Phase 104 (ADR-QD-218, a pending subject change reads as a re-check) edited `packages/react/src/SeededQuestion.ts`, `SubjectAtom.ts`, `packages/react/test/SeededQuestion.test.ts`, `AGENTS.md`, `spec/README.md`, `spec/behaviors/09-react.md` and `spec/traceability.md`. Base of the diff: `6bc2c674` (this phase's last commit). Commits read are the ones listed in the frontmatter `re_verification.later_phase`.

**Outcome:** passed, 5/5, no regression. Phase 104's edits to the covered files are additive or neutral for the seed rule.

### What 104 changed in the covered files

- `SeededQuestion.ts`: adds `makeSubjectDecisions` (a new export, one `Atom.family` per runtime keyed by policy, resource and subject, carrying no seed) and an `AskedQuestion` type import. `makeSeededQuestion` has no diff.
- `SubjectAtom.ts`: hoists the equality to an exported `subjectsEqual` (same `Equivalence.mapInput(Option.makeEquivalence(subjectEquivalence), Option.fromUndefinedOr)` body, now shared with `subjectPending` in `DecisionOutcome.ts`). The `WeakMap`, `heldIn`, `fold` and the build and write folds have no diff.
- `SeededQuestion.test.ts`: adds a `makeSubjectDecisions` describe block (four rows). No existing row changed. `QadiProvider.test.tsx` changes one comment only (not a covered file).
- `SeedStanding.ts`, `RegistryOwner.ts`, `QadiAtoms.ts`, `SeedStanding.test.ts`, `SubjectAtom.test.ts`, `RegistryOwner.test.ts`, `QadiAtoms.test.ts`, `QadiProvider.seed.test.tsx` and ADR-QD-217: no diff since `6bc2c674`.
- `AGENTS.md`: section 13's decision-read sentence gains the `awaitingSubject` clause, and a section 6 table row for `AuditPortReply.tst.ts` (phase 106). The WeakMap sentence is unchanged.
- `spec/README.md`, `spec/traceability.md`, `spec/behaviors/09-react.md`: change history and rows for 104, 106 to 108. BEH-QD-766 still reads "in the order they were first carried" (`09-react.md:1316`) and the 3.28 entry is intact.

### The four checks asked for

| Check | Status | HEAD evidence |
| ----- | ------ | ------------- |
| `read` spends a seed once its registry held another id or a defined subject left, and never revives it | HOLDS | `SeededQuestion.ts:224` reads `heldIn(get.registry)` after `get(subject)` and before the answer; `:238` runs `stepSeedIn(held, state.standing, ...)`; `:261` serves the seed only while `step.next !== "Spent"`. `SeedStanding.ts:136-147` `spendsSeed` (None false, One `held.id !== seededFor`, Changed true) and `stepSeedIn` (spends silently when the record spends) are unchanged; `Spent: () => spentSilently` (`:84`) revives nothing; `Changed` stays `Changed` (`:139`, `Changed: () => (): boolean => true` for the spend, `learned`'s `Changed` arm for the record). `makeSeededQuestion` has no diff since `6bc2c674`. |
| `SeedStanding.ts`'s `Unclaimed \| Held \| Spent` and the `None \| One \| Changed` record intact | HOLDS | `SeedStanding.ts:39` `"Unclaimed" \| "Held" \| "Spent"`; `:98-101` the three `SubjectsHeld` tags; `holdSubject` departure rule (`:128-133`). File has no diff since `6bc2c674`. |
| `const WeakMap` keyed by the registry written at every write and build of the subject atom | HOLDS | `SubjectAtom.ts:63` `const held = new WeakMap<AtomRegistry, SubjectsHeld>()`; build fold at `:114` (`fold(get.registry, undefined, own?.id)`); write fold at `:121` (`fold(registry, ctx.get(atom)?.id ?? heldId(heldIn(registry)), next?.id)`); `:125` returns `{ atom, heldIn }` and `QadiAtoms.ts:211,253` hands that `heldIn` to the seeded question. Hoisting `subjectsEqual` to module scope (`:97`) did not touch the folds, and `Atom.withEquality(subjectsEqual)` is still applied (`:124`). |
| AGENTS.md section 13 wording on the WeakMap still matches | HOLDS | `AGENTS.md:869-873`: "the record of the subjects a registry has held is a module-scope `const` `WeakMap` keyed by the registry (`SubjectAtom.ts`, ADR-QD-217), because a seed's rule is what its registry held, through any atom set." Matches `SubjectAtom.ts:63`. The `let`/`var` `MODULE_STATE_BUDGET` is unaffected (a `const`). |

### Truths

| # | Truth | Status at HEAD | Evidence |
| - | ----- | -------------- | -------- |
| 1 | Regressions RED on the base, green after (SEED-01) | VERIFIED (regression) | The commit order and `103-RED-EVIDENCE.md` are history and do not move. The pinning tests still run green at HEAD: `SeededQuestion.test.ts`, `SubjectAtom.test.ts`, `RegistryOwner.test.ts` (RO23 to RO25 at `:550,563,573`), `QadiProvider.seed.test.tsx`. |
| 2 | `read` spends on another id and on defined to `undefined`; `undefined` from mount serves; X to Y to X never brings the seed back (SEED-02) | VERIFIED | As in the four checks above. `SeedStanding.test.ts` (the standing and record tables) and `SeededQuestion.test.ts` pass at HEAD, with the one added describe block (`makeSubjectDecisions`) not touching any seed row. |
| 3 | E2E through `QadiProvider`; `QadiProvider.test.tsx` render sequences unchanged (SEED-03) | VERIFIED (regression) | `QadiProvider.seed.test.tsx` has no diff and passes. `QadiProvider.test.tsx` changed by one comment (a pointer to `QadiProvider.pending.test.tsx`) and by no assertion, in 104-08. |
| 4 | Spend rule in a mutation-gated file; touched files' scores do not fall (SEED-03) | VERIFIED (regression) | The spend rule is in `SeedStanding.ts`, no diff, so the mutation records for it (`103-mutation-floor-gap.json`: 61 killed, 0 survived) still describe it. `SubjectAtom.ts` changed by moving one expression to a named export and adding its doc comment; the folds the 13 killed mutants sit on have no diff. No mutation run was made now (not allowed here), so the `SubjectAtom.ts` 100 score is carried from the record, not re-measured. |
| 5 | INV-QD-022 and BEH-QD-151 restated; `DECISION_READ_BUDGET` unchanged (SEED-04) | VERIFIED, with a note | Phase 103 left the budget alone, and the seed's file row is still `"packages/react/src/SeededQuestion.ts": 2` (`scripts/check-house-style.mjs:653`) with `makeSeededQuestion` its one named function. Phase 104 (`2ec269fa`) later raised a different row, `DecisionOutcome.ts` 2 to 3 (`:646`, for `awaitingSubject`), and named `awaitingSubject` in `DECISION_READ_BUDGET_NAMES`. That is 104's own change to a file this phase never touched, not a weakening of 103's truth. `makeSubjectDecisions` adds no counted read (its docstring says so, and the row is unchanged at 2). `AGENTS.md:843` still says the seed precedence chooses what the atom holds and is not a read. |

**Score:** 5/5 truths verified (0 behavior-unverified). No override, no gap, no human item.

### Tests run (2026-11-29)

Two quiet process checks 3 s apart first. Then, from the repo root, with `pnpm vitest run` and `< /dev/null`:

`packages/react/test/SeedStanding.test.ts`, `SeededQuestion.test.ts`, `SubjectAtom.test.ts`, `RegistryOwner.test.ts`, `QadiAtoms.test.ts` and `QadiProvider.seed.test.tsx`: **6 files passed, 205 of 205 tests passed.** The full suite and Stryker were not run.

### Digest

`covered_digest` was recomputed with `gsd-tools verification fingerprint` over the frontmatter's `covered_files`, now `v4:sha256:c0c7f6fca8098e58fa2524c1c1172ee06ea810a3e780d5c869d04b3a79533573`. Rewritten: the 30 plan and summary paths `.planning/phases/QD-103-.../103-NN-{PLAN,SUMMARY}.md` became `.planning/milestones/v1.13-phases/QD-103-.../103-NN-{PLAN,SUMMARY}.md` (the milestone close moved them); the tool also lists them itself. The source, test, spec, changeset, website and AGENTS.md paths are as before.

_Re-verified: 2026-11-29 (Claude, gsd-verifier)_
