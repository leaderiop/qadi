---
phase: QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them
plan: 02
subsystem: testing
tags: [hydration, red-test, premise-check, question-book]

requires:
  - phase: QD-112 plan 01
    provides: the phase base 2f411048 and the structure counter
provides:
  - the recorded check that a subjectless registry serves a hydrated seed through a real atom set
  - the base-first RED test that planning a hydration payload opens and holds nothing
affects: [QD-112 plans 03 through 11]

phase_base: 2f4110485f49d0d5493d19a3f66889867a4a753a
plan_head_before: d406cf4159e6851d1003a3293dbb5de235cfaa04
plan_head_after: bbc9fcf9c6e95473b9b50e5b221fa74974ce598b

actuals:
  tokens: 6500
  tasks: 2
  commits: 2

key-files:
  created:
    - packages/react/test/HydrationPlanHasNoEffect.test.ts
  modified:
    - .planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-RED-EVIDENCE.md

key-decisions:
  - "The fourth test is titled for what it checks (hydrateDecisions opens each verified entry's question in its atom set, in payload order), not 'only hydrateWith opens ...', because atoms.decision also opens questions"

requirements-completed: []

duration: 10min
completed: 2026-12-02
status: complete
---

# Phase QD-112 Plan 02: The premise and the RED test Summary

**The D-18 premise holds on the base (reads p1, p3, p4 through a real atom set with no subject), and a four-test file pins that planning twice opens and holds nothing, red on the base for exactly that test.**

## Accomplishments

- Premise: a scratch probe (never staged, deleted) built a real `makeQadiAtoms(EvaluationServicesNone)` and `hydrateDecisions`, a registry from `[atoms.subject, undefined]` plus the returned pairs, and read `"p1"` (one entry), `"p3"` (two entries for one question, the later grant; one question asked) and `"p4"` (an entry with resource `{ id: "d1" }`, read under it). The file-local fallback is not needed.
- `HydrationPlanHasNoEffect.test.ts` holds a real `makeQuestionBook` whose handle's seed slot records each hold, and an adapter between `// ---- adapter ----` and `// ---- end adapter ----` with `lookupOf(book)` (as `QadiAtoms.hydrate` writes it) and `planOf(book, payload)`.
- On the base: 1 failed, 3 passed. The failure is `planning one payload twice opens no question and holds no seed`, by its first assertion: received `asked: [{ policyTag: "HasRole" }]` and `held: ["e1", "e1"]` where `{ asked: [], held: [] }` was expected. The failing text is in `112-RED-EVIDENCE.md`.
- The JSON-reporter check printed `red-as-stated`; `pnpm typecheck` clean; house-style 683 files clean; structure counter `tokens` for the new file `as`, `async`, `await` all 0; adapter markers one each.
- `git diff 2f411048 -- packages/react/src` is empty: no source file changed.

## Task Commits

1. Task 1, premise evidence: `5f058113`
2. Task 2, RED test and evidence: `bbc9fcf9` (amended once to record its own first hash `2ae85366` in the evidence section)

## Deviations from Plan

None - plan executed exactly as written. The probe used `as const` and a non-null assertion in a throwaway file that was deleted before any commit.

## Known Stubs

None.

## Threat Flags

None. No package was installed and `pnpm-lock.yaml` is unchanged.

## Self-Check: PASSED

- The test file and `112-RED-EVIDENCE.md` exist; both commits are ancestors of HEAD; each carries one `Co-Authored-By` trailer.
- `git status --porcelain -- packages` is empty after the commits.
