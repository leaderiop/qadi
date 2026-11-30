---
phase: 93
review: 93-REVIEW.md
findings:
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "PayloadTooDeep is no longer counted by any test"
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "Conformance REASONS is a hand-written list with no exhaustiveness check"
  - id: WR-03
    severity: warning
    disposition: fixed
    title: "BEH-QD-803 states a requirement the hydrate planner does not meet"
  - id: IN-01
    severity: info
    disposition: fixed
    title: "\"Pure planner\" and \"writes nothing\" overclaim for planHydration"
  - id: IN-02
    severity: info
    disposition: fixed
    title: "The seam rule is a per-file token count, not a call-site check"
  - id: IN-03
    severity: info
    disposition: fixed
    title: "HydrationPlan.test.ts's disagreeing fixture is built by the unit under test"
  - id: IN-04
    severity: info
    disposition: fixed
    title: "Counts and a stale failure-mode sentence in the records"
  - id: IN-05
    severity: info
    disposition: fixed
    title: "Test helpers duplicated across the touched files"
  - id: IN-06
    severity: info
    disposition: fixed
    title: "Phase tooling: featureImportBad message and STRAY_EXPLAINED matching"
  - id: R2-IN-01
    severity: info
    disposition: fixed
    title: "ADR-QD-078's Status line in index.yaml omits an amendment the file's Status line carries"
open: 0
---

# Phase 93 — Review disposition

The first `93-REVIEW.md` pass (committed in `d80510be`) found 0 critical, 3 warnings and 6 info. The `--auto` loop's
second review found one more info (`R2-IN-01` below; its iteration-local id was IN-01), and the third review is
`status: clean`, 0/0/0 (`d4e11e4f`). All decided autonomously 2026-11-27 under the owner's rule (the most complete and
clean fix, not the simplest), so `--all` put the info findings in scope too.

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | fixed | `8152c984`: a `PayloadTooDeep` row in `HydrationEvent.test.ts`'s `PayloadRefused` arm and a `hydrateWith` conformance row each move that reason's own counter key. Seen failing on scratch variant `v93r1` (`93-RED-EVIDENCE.md` "Review fix 1"). |
| WR-02 | warning | fixed | `f71c9d79`: the conformance drop-reason list is a record total over the reason type, read with `Record.keys`, so a new reason is a compile error there; no `as`. |
| WR-03 | warning | fixed | `28a4f46e`: BEH-QD-803, INV-QD-045's Source and its traceability row say every exit that writes, seeds, drops or refuses is an event, and a payload with no subject and no entries is an empty plan. ADR-QD-206 follows. |
| IN-01 | info | fixed | `28a4f46e`: BEH-QD-803 retitled "writes no count and calls no reporter"; the engine's doc comments say the hydrate planner holds seeds (comments only, no executable line changed). |
| IN-02 | info | fixed | `0f885434`: a fourth standing check, `[hydration-seam-calls]`, reads `dehydrateDecisions`' and `hydrateWith`'s bodies for their planner and emitter calls; no budget moved. AGENTS.md §13, INV-QD-432, its traceability row and ADR-QD-206 name it. Seen failing on `v93r2`. |
| IN-03 | info | fixed | `f05be964`: the `disagreeing` entry is a literal in `test/support/hydrationPlan.ts`; the golden's expected table is unchanged (`plan-golden-held` holds). |
| IN-04 | info | fixed | `282914c3`: ADR-QD-206 counts tests as tests (43 and 21); the Definition of Done step 22 names the engine's failure mode; ADR-QD-052/078/183 Status lines carry the 2026-11-27 amendment. |
| IN-05 | info | fixed | `1d95c0c1`, `67179b61`: the engine test imports `serverAllow` and `recordingLookup` from the support module; one `saying` spy in the new `test/support/saying.ts`. `support/environment.ts` is byte-identical to the base again (earlier phases' pinned checks hold it). |
| IN-06 | info | fixed | `a73e37ef`: the feature-import failure says "not an allowed import"; the stray-commit rule reports a second commit reusing an explained subject. `60410bbe` lets `circular --record` take a review fix's commit. |
| R2-IN-01 | info | fixed | `fbf60dcf`: `spec/decisions/index.yaml`'s ADR-QD-078 status carries the 2026-11-15 amendment clause, in date order, matching the ADR file. The drift predated this phase. |

Spec edits in the fix round were made in place within this phase's unreleased revisions (CCR-QD-485); `spec-revise.mjs
--check` is clean, so no further bumps. After the last fix commit: `93-check.mjs close` (53 checks), `--self-test` (487),
`93-earlier-checks.mjs` (73 runs match), house-style (653 files), `spec:verify:strict` (21/21), `spec:gates`,
`spec:examples`, api surface 943, react vitest green, tstyche green. The only library-source change is comments, so no
mutant was created or removed; Stryker was not re-run.
