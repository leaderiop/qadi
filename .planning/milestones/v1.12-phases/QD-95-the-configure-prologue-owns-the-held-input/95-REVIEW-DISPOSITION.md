---
phase: 95
review: 95-REVIEW.md
findings:
  - id: WR-01
    iteration: 1
    severity: warning
    disposition: fixed
    title: "makeFailureMemo read and cleared its key after the host call had run, so a re-entrant read published a stale Failed"
  - id: WR-02
    iteration: 1
    severity: warning
    disposition: fixed
    title: "The retargeted CP rows could not detect a write on the sameness-gated path"
  - id: IN-01
    iteration: 1
    severity: info
    disposition: fixed
    title: "key = undefined; in makeFailureMemo was behaviourally redundant"
  - id: IN-02
    iteration: 1
    severity: info
    disposition: fixed
    title: "INV-QD-436 asserted that no public Failed carries a key with nothing pinning it"
  - id: IN-03
    iteration: 1
    severity: info
    disposition: fixed
    title: "Pre-existing items observed, none caused by this phase"
  - id: WR-01
    iteration: 2
    severity: warning
    disposition: fixed
    title: "key = undefined; guarded nothing and published a transient Failed on a nested same-key read"
  - id: WR-01
    iteration: 3
    severity: warning
    disposition: fixed
    title: "A read that re-enters configure published its stale result over the nested configure's snapshot"
  - id: IN-01
    iteration: 3
    severity: info
    disposition: fixed
    title: "ADR-QD-208 said five code commits"
  - id: IN-02
    iteration: 3
    severity: info
    disposition: fixed
    title: "ADR-QD-208 described the edited test files and the amended ADRs inconsistently"
open: 0
---

# Phase 95 — Review disposition

Three review passes under `--fix --all --auto`, the loop's cap. Iteration 1 found 0 critical, 2 warning, 3 info;
iteration 2 found 0/1/0; iteration 3 found 0/1/2. The earlier passes are kept as `95-REVIEW.iter2.md` and
`95-REVIEW.iter3.md` (and their `REVIEW-FIX` twins) until cleanup. The loop reached its cap with every finding fixed, so
there is no fourth, clean pass; the orchestrator read the last fix's diff itself, re-ran Stryker over it, and the
regression gate and the verifier follow. All decided autonomously 2026-11-28 under the owner's rule (the most complete
and clean fix, not the simplest), so `--all` put the info findings in scope.

| Iter | Finding | Severity | Disposition | Source |
|------|---------|----------|-------------|--------|
| 1 | WR-01 | warning | fixed | `51bbc54d`: the memo takes the read as a thunk and captures the previous key before the host code runs; `GatesFeed.reentry.test.ts` RE1/RE2 seen red first. |
| 1 | WR-02 | warning | fixed | `8a4dab90`: CP9 pins that an input `same` calls equal runs no step and leaves `held()` unchanged. |
| 1 | IN-01 | info | fixed | `51bbc54d` kept the line as the finding advised; iteration 2 then showed it redundant and harmful, and `6c5f9a06` removed it. |
| 1 | IN-02 | info | fixed | `51bbc54d`: RE3 pins that a public `Failed` has the own keys `_tag` and `reason` only. |
| 1 | IN-03 | info | fixed | `7f161640`: ADR-QD-169's status line and the Devtools Screens document list agree. |
| 2 | WR-01 | warning | fixed | `6c5f9a06`: the memo no longer clears its key, so a nested read under the held failure's key notifies nothing; RE4/RE5 seen red first; ADR-QD-208 states the one behaviour that moved. |
| 3 | WR-01 | warning | fixed | `752840e9`: a token checked before and after each read (the configure steps, `onRegistry`, `tick`) so an overtaken read publishes nothing, and a `WeakMap` in the memo associating each `Failed` with its deciding key; RE6–RE10 seen red first (RE8 alone red with only the guard). `11172d4f`, after the loop: the token is a fresh object compared by identity, not a counter, because Stryker found `++generation` → `--generation` an equivalent survivor. |
| 3 | IN-01 | info | fixed | `76dc0a25`: ADR-QD-208 says four code changes, a fifth commit that changed tests only, and the three review fixes. `b675eb5f`, after the verifier's advisory: eight source commits once `11172d4f` landed, and each code-touching review fix judged acyclic from a clone of its own sha (`06500e6c`). |
| 3 | IN-02 | info | fixed | `76dc0a25`: the test-files half. `4b8b48ad`, after the loop, a table commit: the status names under "amends" all four decisions the phase notes (ADR-QD-169, 192, 196, 200), as ADR-QD-205 and ADR-QD-207 do, with the judge's `ADR208_STATUS` and the earlier-checks row count moved in the same commit. |

Spec edits in the fix rounds were made in place within this phase's unreleased revisions (CCR-QD-487); no revision was
bumped twice and INV-QD-419 is untouched. After the loop: Stryker over the five model files gave 100% on
`ConfigurePrologue.ts`, `DiagnosticsFeed.ts`, `ExternalStore.ts` (one timeout) and `TimelineFeed.ts`, and `GatesFeed.ts`
alone gave 126 of 126 after `11172d4f`. The plan-19 records `95-mutation-close.json` and `95-coverage-close.json` are kept
as measured; they predate the review's changes to `GatesFeed.ts`. `95-REVIEW-MEASURES.md` re-takes both at `06500e6c` with the
records' own invocations: 297 of 297 mutants killed, every touched file at 100%, and the devtools branch total at the base's 98.78%.
`pnpm check:pr` is the regression gate.
