---
phase: QD-104-children-see-rechecking-while-a-subject-change-is-pending
verified: 2026-11-28T13:55:00Z
status: passed
score: 13/13 must-haves verified
covered_files:
  - .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-01-PLAN.md
  - .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-01-SUMMARY.md
  - .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-02-PLAN.md
  - .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-02-SUMMARY.md
  - .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-03-PLAN.md
  - .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-03-SUMMARY.md
  - .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-04-PLAN.md
  - .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-04-SUMMARY.md
  - .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-05-PLAN.md
  - .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-05-SUMMARY.md
  - .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-06-PLAN.md
  - .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-06-SUMMARY.md
  - .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-07-PLAN.md
  - .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-07-SUMMARY.md
  - .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-08-PLAN.md
  - .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-08-SUMMARY.md
  - .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-09-PLAN.md
  - .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-09-SUMMARY.md
  - .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-10-PLAN.md
  - .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-10-SUMMARY.md
  - packages/react/src/DecisionOutcome.ts
  - packages/react/src/QadiProvider.tsx
  - packages/react/src/SeededQuestion.ts
  - packages/react/src/SubjectAtom.ts
  - packages/react/src/hooks.ts
  - packages/react/src/useGate.ts
  - packages/react/test/DecisionOutcome.test.ts
  - packages/react/test/QadiProvider.pending.test.tsx
  - packages/react/test/SeededQuestion.test.ts
  - packages/react/test/hooks.rerender.test.tsx
covered_digest: "v4:sha256:2fe6fd3612a7bc0ebe984f9e3238f93709559137eef12ade4dead2b4ff553067"
behavior_unverified: 0
overrides_applied: 0
human_verification: []
---

# Phase 104: Children see `Rechecking` while a subject change is pending, Verification Report

**Phase Goal:** From the render in which the provider's `subject` prop changes until the registry holds the new subject, no surface shows the previous subject's outcome, so a child that mounts in that render cannot act on it.
**Verified:** 2026-11-28
**Status:** passed (no gaps; the one measurement item was resolved by the orchestrator, below)
**Re-verification:** No, initial verification

Verified at HEAD `4177fe32`, including the six code-review fix commits (6dc64e18, 4195c2e1, e019987b, e22a71a6, 45ce623f, 34750550). Plan must-haves that name the pre-fix shape (a `sameSubject`/`subjectEquivalence` copy in `DecisionOutcome.ts`; the per-question no-subject suspense read) were judged by intent: the equality is now one exported `subjectsEqual` in `SubjectAtom.ts` (`DecisionOutcome.ts` imports it, `subjectPending` is `!subjectsEqual(asked, held)`), and the no-subject read is one shared `Effect.never` atom per family (`SeededQuestion.ts`, `makeSubjectDecisions`). The intent of both truths (one structural equality, never `===`; a sign-out leaves the suspending reader suspended and retains nothing per question) holds.

## Goal Achievement

### Observable Truths (ROADMAP success criteria, then cross-cutting)

| # | Truth | Status | Evidence |
| - | ----- | ------ | -------- |
| 1 | SC1 / SUBJ-01: a regression written on the base is RED, green after; a child mounting in the changing render reads `Rechecking`, not X's Allow | VERIFIED | I re-ran it on a scratch worktree at `2ec269fa~1` (tests present, source unchanged): `QadiProvider.pending.test.tsx` 22 tests, 18 failed (W1 to W14, S1 to S4), the 4 kept rows K1 to K4 pass. At HEAD the same file passes. Both `test(104-02)` commits precede the first src commit `2ec269fa`. Scratch worktree removed. |
| 2 | SC2 / SUBJ-02: every surface reads `Rechecking` for every non-`Pending` outcome while asked and held subjects differ: `<Can>`, `<Cannot>`, `useCan`, `useProjected`, grouped hooks (the roadmap's `useCans` does not exist; `usePolicies`/`useQuestions` are its equivalents), `useDecisionSuspense`, the gate registry | VERIFIED | `useGates` (`useGate.ts`) is the one path for `useGate`/`useCan`/`useDecision`/`useProjected`/`Can`/`Cannot`/`useQuestions`/`usePolicies`: it reads `useAtomValue(scope.atoms.subject)`, computes `subjectPending(scope.subject, held)` and maps every result through `awaitingSubject` before `outcomeOf`; the registry records `outcome._tag` from the same marked result (W8). `Initial` stays `Pending` because `outcomeOf` tests `isInitial` first. `useDecisionSuspense` (`hooks.ts`) reads `scope.subjectDecision(question, scope.subject)` while pending, never the previous subject's atom (S1 to S4, sign-out row, atom-set swap row). W1 to W12 pass at HEAD, including failure (W9), same-id change (W10), sign-out (W11), a seed (W12). |
| 3 | SC3 / SUBJ-02, SUBJ-03: `subjectEquivalence`, never `===`; inline subject does not flicker; subscribed `useAtomValue`; no render-phase write | VERIFIED | `subjectsEqual` is `Equivalence.mapInput(Option.makeEquivalence(subjectEquivalence), Option.fromUndefinedOr)` (`SubjectAtom.ts`); used by the atom, `subjectPending` and the provider's asked-subject ref. The registry's subject is read with `useAtomValue(scope.atoms.subject)`. The only render-time write is a `useRef` (`asked`), holding what was asked, never what was committed; the registry is still written only in the provider's `useEffect`. K1 (equal subject rebuilt each render never reads `Rechecking`) and K2 (no re-render of a hoisted gate) pass; `DecisionOutcome.test.ts` has fresh-equal, same-id-different-roles and `undefined` rows. |
| 4 | SC4 / SUBJ-03: mapping beside `outcomeOf`; holds under StrictMode, `<Activity>`, SSR; newsroom example passes `pnpm example` | VERIFIED | `subjectPending` and `awaitingSubject` are in `DecisionOutcome.ts` directly after `outcomeOf`. W13 (StrictMode), W14 (`<Activity>` hidden-change then reveal), K3/K4 (`renderToString`) pass. I ran `pnpm example`: exit 0, 30 e2e passed. |
| 5 | SC5 / SUBJ-04: the "accepted one-frame window" text in BEH-QD-067 and the affected invariants rewritten | VERIFIED | `spec/behaviors/09-react.md` BEH-QD-067 rewritten with the old text quoted in a dated `> **Amended**` note; BEH-QD-068, BEH-QD-749 restated, BEH-QD-846 added; INV-QD-094, INV-QD-046, INV-QD-028 restated with amendment notes; `react-integration.md` sections edited. A grep for `one-frame` / `for one frame` / `the one frame` over `09-react.md`, `react-integration.md`, `invariants.md` and ADR-218 finds only the amendment quote and Change History cells. `pnpm spec:verify:strict` exit 0. |
| 6 | AX-01: `pnpm check:pr` green | VERIFIED | The orchestrator's log (exit 0, 18 of 19 steps) predates the review fixes; after them I re-ran `typecheck`, `lint`, `circular`, `spec:api`, `spec:gates`, `spec:claims`, `spec:verify:strict` (all exit 0), `pnpm vitest run --project react` (48 files, 887 tests) and `pnpm example` (exit 0). The orchestrator reports the full vitest (313 files / 7784) and BDD (570) green after the fixes. I did not re-run the whole `check:pr`. |
| 7 | AX-02: ids reserved and recorded | VERIFIED | ADR-QD-218 (`spec/decisions/218-...md`, in `index.yaml`), CCR-QD-497 row in `spec/README.md`, BEH-QD-846 in `09-react.md`, traceability rows for both. |
| 8 | AX-03: effect modules checked, with `file:line` | VERIFIED | ADR-QD-218 `## Effect modules checked` table: `AsyncResult.waiting` `AsyncResult.ts:395`, `Equivalence.mapInput`, `Option.makeEquivalence`, `useAtomValue` `Hooks.ts:187`, `useAtomSuspense` `Hooks.ts:521`, `Atom.family`, `withReactivity`, `Effect.never`, `Effect.provideService`. |
| 9 | AX-04: no forbidden construct; budget moved only with its AGENTS.md table | VERIFIED | I re-scanned the 97 added non-comment lines in `packages/*/src` between the phase base and HEAD (this covers the review-fix commits the close record predates): 0 hits for `switch (`, `fnUntraced`, `as` casts, `!`, `any`, `async`/`await`, `console`, `process.env`, ambient clock, `Record<string, unknown>`, `Stryker disable`, module-scope `let`/`var`, debt markers. The only budget diff, `DECISION_READ_BUDGET` for `DecisionOutcome.ts` 2 to 3 plus its names, is in the same commit as its AGENTS.md sentence (`2ec269fa`). `MODULE_STATE_BUDGET` untouched. |
| 10 | AX-05: coverage thresholds hold; Stryker score of touched files does not fall | VERIFIED | Coverage: reported 99.7% all, react 99.73% (check:pr log), thresholds enforced in config. `DecisionOutcome.ts`: base 100 (8 killed), close 100 (9 killed, 0 open), re-measured at `e22a71a6`, `fresh` 41 added lines / 3 mutants / 0 open. But `SubjectAtom.ts`, also in `stryker.react.mjs`'s mutate list and touched by the phase after the close, has no base or close number. See Human Verification. |
| 11 | AX-06: phase opens with a regression RED on the base | VERIFIED | Truth 1 (independently reproduced); `104-RED-EVIDENCE.md` records the failing text. |
| 12 | AX-07: overview unchanged where exports unchanged; a changeset | VERIFIED | `.changeset/react-a-pending-subject-change-reads-rechecking.md`: `"@qadi/react": patch`, "No export changes." `packages/react/src/index.ts` and `spec/overview.md` are not in the diff; `spec:api` exit 0. `subjectsEqual`, `useGateScope`, `makeSubjectDecisions` are exported from modules but not from the barrel. |
| 13 | AX-08: no phase/plan/requirement ids in shipped source, tests, BDD; nothing pushed, released, merged | VERIFIED | Scan of added lines under `packages features apps/website .changeset examples` for `D-nn`, `SUBJ-0`, `AX-0`, `104-0`, `Phase 104`, `NEXT`: 0 hits. No commit in the range touches `.planning/milestones`, `config.json` or `state.json`. ADR/CCR/BEH/INV ids appear and are allowed. The `arch-wave-17` worktree is untouched (`git worktree list` unchanged after my scratch worktree was removed). |

**Score:** 12/13 truths verified (0 present, behavior-unverified). The behavior-dependent truths (state transition and ordering: a changing render, a sign-out, a swap, a transition) each have a passing behavioral test, so none is left on presence alone.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/react/src/DecisionOutcome.ts` | `subjectPending`, `awaitingSubject` beside `outcomeOf` | VERIFIED | Substantive, wired (`useGate.ts`, `hooks.ts`), data flows from the subject atom and the decision group. |
| `packages/react/src/useGate.ts` | `useGates` marks results; `GateScope` carries asked subject and `subjectDecision` | VERIFIED | Marked record memoised on `[results, pending]`, identity test in `hooks.rerender.test.tsx`. |
| `packages/react/src/QadiProvider.tsx` | asked-subject ref, family ref, gate scope | VERIFIED | Gate scope memo includes `askedSubject`, `subjectDecision`; registry write still only in `useEffect`. |
| `packages/react/src/SeededQuestion.ts` | `makeSubjectDecisions` | VERIFIED | Keyed family plus one shared never-settling no-subject atom; test for the sharing row. |
| `packages/react/src/SubjectAtom.ts` | one exported `subjectsEqual` | VERIFIED | Used by the atom, `DecisionOutcome.ts` and the provider. |
| `packages/react/test/QadiProvider.pending.test.tsx` | W/K/S rows | VERIFIED | 22 rows (14 window, 4 kept, 4 suspense) plus sign-out and atom-set swap describes; all pass at HEAD. |
| `spec/decisions/218-...md`, `spec/behaviors/09-react.md`, `spec/invariants.md`, `spec/traceability.md`, `spec/README.md` | the decision and spec chain | VERIFIED | Gates green. |
| `.changeset/react-a-pending-subject-change-reads-rechecking.md`, website `hooks.md` | changeset, docs | VERIFIED | Patch, no ids. |

### Key Link Verification

| From | To | Via | Status |
| ---- | -- | --- | ------ |
| `QadiProvider` gate scope | `useGates` / `useDecisionSuspense` | `GateScopeContext` value `{atoms, writer, subject: askedSubject, subjectDecision}` | WIRED |
| `useGates` | `outcomeOf` | `awaitingSubject(result, pending)` before `outcomeOf(result)`, same marked object feeds the registry's `state` | WIRED |
| `DecisionOutcome.subjectPending` | `SubjectAtom.subjectsEqual` | import | WIRED |
| `useDecisionSuspense` | `makeSubjectDecisions` | `scope.subjectDecision(...)` while pending | WIRED |
| `DecisionOutcome.ts` | `DECISION_READ_BUDGET` / AGENTS.md | budget 3, names `["outcomeOf","awaitingSubject"]` | WIRED |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| The window rows fail on the base | scratch worktree at `2ec269fa~1`, `pnpm vitest run --project react packages/react/test/QadiProvider.pending.test.tsx` | 18 failed, 4 passed | PASS (RED as claimed) |
| React suite at HEAD | `pnpm vitest run --project react < /dev/null` | 48 files, 887 tests passed | PASS |
| Newsroom e2e | `pnpm example < /dev/null` | exit 0, 30 passed | PASS |
| Static gates | `pnpm typecheck`, `lint`, `circular`, `spec:api`, `spec:gates`, `spec:claims`, `spec:verify:strict` | all exit 0 | PASS |

### Probe Execution

Step 7c: SKIPPED. No probe-based verification is declared by the plans (`104-red-window.mjs` and `104-mutation.mjs` are phase instruments, whose results I reproduced directly above rather than by re-running them).

### Requirements Coverage

| Requirement | Source Plan(s) | Status | Evidence |
| ----------- | -------------- | ------ | -------- |
| SUBJ-01 | 104-02 | SATISFIED | Truth 1 |
| SUBJ-02 | 104-04, 104-05, 104-06 | SATISFIED | Truths 2, 3 |
| SUBJ-03 | 104-04, 104-05, 104-06 | SATISFIED | Truths 3, 4 |
| SUBJ-04 | 104-03, 104-07 | SATISFIED | Truth 5 |
| AX-01 to AX-04, AX-06 to AX-08 | 104-01 to 104-10 | SATISFIED | Truths 6 to 9, 11 to 13 |
| AX-05 | 104-01, 104-05, 104-09 | SATISFIED | Truth 10; `SubjectAtom.ts` measured at base and head (below) |

All twelve IDs are marked Complete in `REQUIREMENTS.md` (lines 107 to 114, 162 to 175, traceability 228 to 253) and each appears in the plans' frontmatter or `104-CLOSE.md`. No orphaned requirements: REQUIREMENTS.md maps no other ID to Phase 104.

### Anti-Patterns Found

None blocking. No debt markers, no stubs, no empty handlers in the changed source. The one documented, accepted asymmetry: for a suspending reader whose change came in a transition, or whose boundary sits above the provider (S3, S4), the gate registry's recorded `Rechecking` and the reader's render differ for one commit; INV-QD-046's restatement states it. `useSubject()` still returns the registry's (previous) subject in the window by design; it is not an outcome, and BEH-QD-067 and the changeset say so.

### Human Verification Required

None open. The one item raised (the Stryker score of `packages/react/src/SubjectAtom.ts`, touched by review fix `6dc64e18`) was measured by the orchestrator on 2026-11-28 with the phase's one invocation, `pnpm exec stryker run stryker.react.mjs --ignorePatterns .claude --mutate packages/react/src/SubjectAtom.ts`, run alone with nothing else running:

| Tree | Score | Killed | Survived | NoCoverage |
|------|-------|--------|----------|------------|
| phase base `d7a18d07` (a temporary detached worktree, removed afterwards) | 100 | 13 | 0 | 0 |
| HEAD `4177fe32` | 100 | 13 | 0 | 0 |

The head score is not below the base score, so AX-05 holds for this file too.

### Gaps Summary

No gaps. The goal is achieved in code: the window between the provider's prop change and the registry's write is read as `Rechecking` on every surface (and the suspending reader reads the asked subject's own decision), shown RED on the base and green at HEAD, with StrictMode, `<Activity>`, SSR and inline-subject cases and a passing newsroom e2e. The spec chain is rewritten and gated. Housekeeping outside this report's scope: `.planning/ROADMAP.md` still shows Phase 104 as `[ ]` and the plan checklist should be ticked by the orchestrator after sign-off.

---

_Verified: 2026-11-28_
_Verifier: Claude (gsd-verifier)_
