# Phase 103: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | fixed | 103-REVIEW.md. The standing steps only when the question's reader is built, so a change made and undone while nothing reads the question (X → Y → X, or a sign-out and back) is not seen and X's own seed may cover X's first frames again; no other subject can ever read it. Decided autonomously 2026-11-28: state the rule precisely ("a spend is what a read of the question sees") in the changeset, website, BEH-QD-845, BEH-QD-517, ADR-QD-217 (dated note) and the CCR-QD-496 row, and pin both orders with tests (31a9b862); no runtime machinery, because the gap cannot reach another subject. The unreachable late-grant half needs no change. |
| WR-02 | warning | fixed | 103-REVIEW.md. Added a provider sign-out row, two StrictMode rows and a recycle row (spend, `reset`, re-grant, still not read) (2170d40e). The metric-delta read is kept: the counter is written off fiber into the default registry, so a delta is the documented pattern. |
| IN-01 | info | fixed | 103-REVIEW.md. Nested ternary rewritten as `if`s, line wrapped; floor re-measured, 30/30 killed (fc8ac4bc). |
| IN-02 | info | fixed | 103-REVIEW.md. `stryker.react.mjs` header names the seed standing in its scope sentence (7262624a). |
| IN-03 | info | fixed | 103-REVIEW.md. `SeedState` comment describes the three-valued standing (82383a17). |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
