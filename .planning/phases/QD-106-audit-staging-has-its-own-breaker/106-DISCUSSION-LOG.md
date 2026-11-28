# Phase 106: Discussion Log

**Date:** 2026-11-28
**Mode:** `--auto` (autonomous). Every question took the recommended option, with one exception: the owner answered
the Phase 105 test amendment (D-12), because changing a RED regression's expectation is the owner's call. The log is
for audit only.

[--auto] Selected all gray areas: the staging breaker, the commit leg, probe bounds, options, the second metric, the
outcome variants, the Phase 105 tests, tests and evidence, spec and release, and the v1.12 ordering.

- [auto] **The staging breaker.** Q: "What guards staging?"
  - **Selected:** a second `makeCircuitBreaker` instance, built only when staging is wired. It uses the same
    transition function and `withPermit`.
  - **Why:** it reuses Phase 105's fixed machine, and release on every exit comes free.
  - **Rejected:** a bulkhead (`withPermitsIfAvailable`), which has no Open state; and skipping stage while the
    trail breaker is open, since staging is the recovery path then.
- [auto] **The commit leg.** Q: "Is commit under the staging breaker, and in which permit?"
  - **Selected:** its own staging permit, separate from stage's. A commit failure counts against the staging
    breaker, and a shed commit is `CommitShed`.
  - **Why:** it is the same store, and the roadmap's defect names the commit wait.
  - **Rejected:** holding one staging permit across stage, write and commit, which would tie the staging probe to
    the trail's latency; and leaving commit unguarded, which leaves half the defect.
- [auto] **Probe bounds.** Q: "Where does each bound come from?"
  - **Selected:** each permit covers one call, so both bounds are `storeCallTimeout`, stated once in the sink.
    `probeBoundOf` is deleted.
  - **Why:** there is no longer a choice to derive.
- [auto] **Options.** Q: "Per-breaker settings?"
  - **Selected:** none. The three existing options apply to each breaker.
  - **Why:** nobody asks for more, and adding them later is an additive change.
- [auto] **The second metric.** Q: "How does the staging breaker report transitions?"
  - **Selected:** a required metric parameter on `makeCircuitBreaker`. Two module-scope declarations with distinct
    ids and descriptions. The trail id is unchanged, and the exports are renamed by breaker.
  - **Why:** the metric is declared once and read through its export. Existing dashboards keep working.
  - **Rejected:** a label on the existing metric (the roadmap rejected it); and the same id with another
    description, which reads zero.
- [auto] **Outcome variants.** Q: "What do the unions gain?"
  - **Selected:** `StageShed` on both staging unions and `CommitShed` on `WrittenStaging`, plus the `shed` lost
    word and the staging words `stage_shed` and `commit_shed`. Existing log wording is unchanged.
  - **Why:** these are the full closed unions; a missing arm is a compile error.
- [owner] **The Phase 105 tests.** Q: "How should Phase 106 amend the two sink tests the new shape contradicts (the
  live-probe regression and the two-deadline pin)?"
  - **Selected:** "New reply, keep claim". A public `AuditPortReply` variant answers `Ok` at a point the test
    controls. The regression keeps its claim word for word, and the two-deadline pin becomes one deadline.
  - **Not chosen:** "Amend to one call, narrower", which drops the sink-level "its success closes the breaker".
- [auto] **Tests and evidence.** Q: "What opens and closes the phase?"
  - **Selected:** a `TestClock` regression RED on the base, for the stage leg and the commit leg. Then a breaker-state
    matrix and the never-silent property. Mutation is taken at base and close for the five touched files.
- [auto] **Spec.** Q: "New ADR or amendments?"
  - **Selected:** one new ADR for the staging breaker, with amendments to ADR-QD-056, 126, 158 and 161. BEH and INV
    entries are restated, and the CCR row comes from `next-id`.
  - **Why:** the decision is a new architectural element (a second breaker and its metric), not a correction of an
    old one.
- [auto] **v1.12 ordering.** Q: "Wait for v1.12 Phase 94?"
  - **Selected:** proceed now and accept the rebase.
  - **Why:** the milestone continues, and the closed unions keep the rebase mechanical.

## Claude's Discretion
- Names for the new reply variant and the bound's binding.
- Log-clause wording beyond D-10 and D-11.
- The split of matrix rows across files.
- Where in the layer the staging breaker is built.

## Deferred Ideas
- Per-breaker options.
- A staging bulkhead.
- A current-state gauge or span attribute per breaker.
