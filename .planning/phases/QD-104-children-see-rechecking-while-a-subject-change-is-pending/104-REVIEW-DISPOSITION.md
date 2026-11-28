# Phase 104: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | fixed | 104-REVIEW.iter1.md. `useGates` memoises the marked record on `[results, pending]`; a re-render test pins identity while pending (4195c2e1). |
| WR-02 | warning | fixed | 104-REVIEW.iter1.md. One exported `subjectsEqual` in `SubjectAtom.ts`, shared by the atom, `subjectPending` and the provider's asked-subject ref (6dc64e18). |
| WR-03 | warning | fixed | 104-REVIEW.iter1.md. An atom-set swap row in `QadiProvider.pending.test.tsx`: the suspending reader evaluates in the new set's services (e019987b). The old set's resolver is asked once more on the way out, from its own mounted nodes; no child reads it (ADR-QD-217's commit writes every carried set, pre-existing). |
| WR-04 | warning | fixed | 104-REVIEW.iter1.md. No subject reads one shared never-settling atom per family, so a sign-out retains nothing per question; ADR-QD-218 1.3 (e22a71a6). Mutation re-measured: 100, 9 killed, 0 open; fresh 41 lines, 3 mutants, 0 open (45ce623f). |
| IN-01 | info | fixed | 104-REVIEW.iter1.md. The provider calls `!subjectsEqual(...)` directly (6dc64e18). |
| IN-02 | info | fixed | 104-REVIEW.iter1.md. `held` is a named const; `useDecisionSuspense` keeps its own pending read, accepted: React's tearing check keeps the two consistent (4195c2e1). |
| WR-01 (iter 2) | warning | fixed | 104-REVIEW.md. ADR-QD-218 and the CCR-QD-497 row name `SubjectAtom.ts`'s exported equality (34750550). |
| IN-01 (iter 2) | info | fixed | 104-REVIEW.md. `makeSubjectDecisions`' doc: only keyed atoms carry the decision key's reactivity (34750550). |
| IN-02 (iter 2) | info | fixed | 104-REVIEW.md. ADR-QD-218 states one shared no-subject atom per atom set, one retained node per swap, never per question; bounded, no code change (34750550). |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
