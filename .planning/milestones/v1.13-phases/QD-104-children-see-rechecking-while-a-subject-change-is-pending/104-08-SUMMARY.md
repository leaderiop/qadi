---
phase: QD-104-children-see-rechecking-while-a-subject-change-is-pending
plan: 08
subsystem: docs
tags: [website, changeset, react, subject-change]
status: complete

requires:
  - phase: QD-104 plan 06
    provides: mechanism asked-subject-evaluation
provides:
  - the hooks page paragraph stating a pending subject change reads as a re-check
  - the @qadi/react patch changeset
  - the provider test's closing comment pointing at the file that pins the window

key-files:
  created:
    - .changeset/react-a-pending-subject-change-reads-rechecking.md
  modified:
    - apps/website/src/content/docs/docs/packages/react/hooks.md
    - packages/react/test/QadiProvider.test.tsx

mechanism: asked-subject-evaluation

actuals:
  tokens: 2500
  tasks: 2
  commits: 2
plan_head_before: 17c82c056599255c7310df07dc30633ed8ccec29
plan_head_after: ebc3bd8892da5b886fee8cde6fcce23312e42c26
commits: 2

duration: 8min
completed: 2026-11-28
---

# Phase QD-104 Plan 08: Say it where users read it Summary

The hooks page, a `@qadi/react` patch changeset and the provider test's comment now say that a pending subject change reads as `Rechecking` on every surface and that `useDecisionSuspense` never returns the outgoing subject's decision.

## Commits

- `cdd16c65` docs(104-08): the website and the changeset say a pending subject change reads as a re-check
- `ebc3bd88` test(104-08): the provider test's ticket 34 note names where the window is pinned

## What changed

- `hooks.md`: one prose paragraph under the outcome table (no fence added; fence count 12 before and after) covering `<Can>`/`<Cannot>`, `useCan`, `useProjected`, `useDecision`/`useQuestions`/`usePolicies`, the devtools panel, equal-subject non-change, `useSubject`, and the suspending reader.
- Changeset: `"@qadi/react": patch` only, ends with `No export changes.`
- `QadiProvider.test.tsx`: the last two comment lines only; verified by diff that every changed line is a `//` comment.

## Gates

- `pnpm spec:website-examples`: exit 0 (83 blocks compile)
- `pnpm website`: exit 0 (45 pages)
- `node scripts/check-house-style.mjs`: exit 0
- `pnpm vitest run packages/react/test/QadiProvider.test.tsx`: 19 passed
- `git diff <phase_base>..HEAD -- spec/overview.md packages/react/src/index.ts`: empty
- no decision, plan, phase or requirement id in the three files (grep 0)
- `git status packages/`: clean

## Deviations from Plan

None - plan executed exactly as written. The SUBJ-04 requirement was already marked complete by plan 07 and was not touched.

## Known Stubs

None.

## Self-Check: PASSED

- FOUND: .changeset/react-a-pending-subject-change-reads-rechecking.md
- FOUND commits cdd16c65, ebc3bd88
