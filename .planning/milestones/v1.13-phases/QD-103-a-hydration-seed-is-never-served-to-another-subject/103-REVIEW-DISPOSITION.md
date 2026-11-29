# Phase 103: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | fixed | 103-REVIEW.md. The standing steps only when the question's reader is built, so a change made and undone while nothing reads the question (X → Y → X, or a sign-out and back) is not seen and X's own seed may cover X's first frames again; no other subject can ever read it. Decided autonomously 2026-11-28: state the rule precisely ("a spend is what a read of the question sees") in the changeset, website, BEH-QD-845, BEH-QD-517, ADR-QD-217 (dated note) and the CCR-QD-496 row, and pin both orders with tests (31a9b862); no runtime machinery, because the gap cannot reach another subject. The unreachable late-grant half needs no change. |
| WR-02 | warning | fixed | 103-REVIEW.md. Added a provider sign-out row, two StrictMode rows and a recycle row (spend, `reset`, re-grant, still not read) (2170d40e). The metric-delta read is kept: the counter is written off fiber into the default registry, so a delta is the documented pattern. |
| IN-01 | info | fixed | 103-REVIEW.md. Nested ternary rewritten as `if`s, line wrapped; floor re-measured, 30/30 killed (fc8ac4bc). |
| IN-02 | info | fixed | 103-REVIEW.md. `stryker.react.mjs` header names the seed standing in its scope sentence (7262624a). |
| IN-03 | info | fixed | 103-REVIEW.md. `SeedState` comment describes the three-valued standing (82383a17). |
| WR-01 (gap) | warning | fixed | 103-REVIEW-GAP.md. The record of subjects held is per atom set, so a change made while another set was the provider's went unseen. A commit now writes the subject to every set the registry has carried; a recycle still writes back only the latest (19fdeadb, b9c12de2; RO19 to RO22; RegistryOwner 30/30 killed). No existing expectation moved. |
| WR-02 (gap) | warning | fixed | 103-REVIEW-GAP.md. The owner seeds the subject atom with exactly one initial value, the host's last entry winning, so the build that records always runs (103-REVIEW-GAP-FIX.md). |
| IN-01 (gap) | info | fixed | 103-REVIEW-GAP.md. A sign-out written into a node a reset emptied takes the record's One(id) as its previous subject (103-REVIEW-GAP-FIX.md). |
| IN-02 (gap) | info | fixed | 103-REVIEW-GAP.md. Accepted and stated in ADR-QD-217 1.5: writing a derived copy of the subject atom folds the record, which fails closed (8fd6bd98). |
| IN-03 (gap) | info | fixed | 103-REVIEW-GAP.md. The ADR names the pinned residual and its pins (8fd6bd98). |
| IN-04 (gap) | info | fixed | 103-REVIEW-GAP.md. `update`, `modify` and `Atom.batch` rows in `SubjectAtom.test.ts`. |
| IN-05 (gap) | info | fixed | 103-REVIEW-GAP.md. The long line in `SeededQuestion.ts` is wrapped. |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
