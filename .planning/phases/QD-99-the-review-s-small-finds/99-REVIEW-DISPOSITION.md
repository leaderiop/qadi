---
phase: 99
review: 99-REVIEW.md
findings:
  - id: WR-01
    iteration: 1
    severity: warning
    disposition: fixed
    title: "\"Every call that compiled still compiles\" is false for a whole leaf passed as an object literal"
  - id: WR-02
    iteration: 1
    severity: warning
    disposition: fixed
    title: "EMPTY_AT_DEFAULT_BOUND is one mutable value shared by every default-bound store, and it reaches hosts through the public feed"
  - id: IN-01
    iteration: 1
    severity: info
    disposition: fixed
    title: "diagnosticsStarting's doc comment describes only the placeholder role"
  - id: IN-02
    iteration: 1
    severity: info
    disposition: fixed
    title: "EMPTY_AT_DEFAULT_BOUND's doc says \"a store built at that bound\"; the code checks for an omitted capacity"
  - id: IN-03
    iteration: 1
    severity: info
    disposition: fixed
    title: "\"a compile error at its guarded read\" misplaces where the error lands"
  - id: IN-04
    iteration: 1
    severity: info
    disposition: skipped
    title: "StoppedBox takes the stop twice, as notice.status and as stop"
  - id: IN-05
    iteration: 1
    severity: info
    disposition: fixed
    title: "The FEEDS doc overstates what the row type prevents"
  - id: WR-01
    iteration: 2
    severity: warning
    disposition: fixed
    title: "The Pick's \"closed form\" is not enforced for optional members, so the compiler does not refuse a guarded read that drops signerRole"
  - id: WR-02
    iteration: 2
    severity: warning
    disposition: fixed
    title: "The freeze stops one level down and skips diagnosticsOff, so a host's write still reaches every feed"
  - id: IN-01
    iteration: 2
    severity: info
    disposition: fixed
    title: "The devtools changeset does not mention that writing to a shared snapshot now throws"
  - id: IN-02
    iteration: 2
    severity: info
    disposition: fixed
    title: "The FEEDS doc lists what may be swapped between rows, but leaves out lead"
  - id: IN-01
    iteration: 3
    severity: info
    disposition: fixed
    title: "\"Neither can move to the other row\" holds in one direction only: the timeline row's body and sampled fit the diagnostics row"
open: 0
---

# Phase 99 — Review disposition

The review ran three passes under `--fix --all --auto`, the cap.
- Iteration 1 found 0 critical, 2 warning and 5 info. Six were fixed in 7 commits and one was skipped.
- Iteration 2 found 0/2/2. All four were fixed in 4 commits.
- Iteration 3 found 0/0/1. It was fixed in 1 commit.

No finding is open. All of this was decided autonomously on 2026-11-30 under the owner's rule (the most complete and clean fix,
not the simplest), so `--all` put the info findings in scope.

No fix edited a judge or a ledger. No title of a ledgered test file was added, renamed or deleted. `SharedSnapshot.test.ts` is a
new file, created and changed only by review fixes. `FixtureJudgementMembers.tst.ts` gained pins inside its existing titles. The
iteration backups (`99-REVIEW.iterN.md`, `99-REVIEW-FIX.iterN.md`) stay untracked, since the loop ended at the cap rather than on
a clean pass.

| Iter | Finding | Severity | Disposition | Source |
|------|---------|----------|-------------|--------|
| 1 | WR-01 | warning | fixed | `336c0eed`: the narrow `Pick` parameters stay (the orchestrator's direction), and every record says what is true: a whole leaf held as a value still fits, and an object literal naming a member outside the `Pick` is refused (TS2353). `@qadi/core`'s changeset is a `minor` with a **Breaking.** paragraph, the upgrade guide gains its section, and BEH-QD-835, ADR-QD-212 and the CCR-QD-491 row are corrected in place. Each of the six titles of `FixtureJudgementMembers.tst.ts` gains a positive twin and a refused inline literal under `@ts-expect-error`. Seen failing: with the asks widened back to the whole leaf, tstyche failed the five widened subjects (`Unused '@ts-expect-error' directive`). Completed by iteration 2's WR-01. |
| 1 | WR-02 | warning | fixed | `35d73390`: `EMPTY_AT_DEFAULT_BOUND` with its `entries`, and `diagnosticsStarting`, are frozen, pinned by the new `SharedSnapshot.test.ts`. `9cb0f89f` names the freeze and the test in ADR-QD-212 decision 3 and INV-QD-443. Seen failing: with the three freezes removed, both titles failed. Completed by iteration 2's WR-02. |
| 1 | IN-01 | info | fixed | `3fccf5b2`: `diagnosticsStarting`'s comment says it is the `Starting` snapshot over the empty reading, both what a reader handed options shows before its feed exists and what a built feed publishes. Comment only. |
| 1 | IN-02 | info | fixed | `78a72f7e`: the comment, ADR-QD-212 decision 3 and INV-QD-443 say the shared value is where a store built with no capacity starts. The code is unchanged. |
| 1 | IN-03 | info | fixed | `2562040b`: the two ask comments, the `.tst.ts` header, BEH-QD-835 and ADR-QD-212 say that a member read outside the `Pick` fails in the ask's own body, and that widening the `Pick` then fails at the judgement's guarded read. Comments and spec only. |
| 1 | IN-04 | info | skipped | Skipped, pre-existing: the box is handed the stop twice, as `notice.status` and as `stop`, and the split predates the phase (the old `reason` prop had it). Deriving `stop` from `notice.status` needs either a `StoppedBoxProps` member set other than the three that `99-check.mjs copy` pins (`notice`, `feed`, `stop`), or a new `FEEDS` row key, which `copy` also refuses. The option the fixer reported is left for a later phase: keep `stop` as the one source the box reads, and compute `stoppedKey(ledger, stop)`, `announcesStop(ledger, stop)` and `announced.record(stop)` from it. It keeps the three props, needs no `as`, and leaves the rendering unchanged. |
| 1 | IN-05 | info | fixed | `77dde395`: the `FEEDS` comment and BEH-QD-834 say what the row type pins (the stop each row's `body` and `sampled` read) and what `StopNotices.characterisation.test.tsx` pins (each row's strings). The type is unchanged. Completed by iteration 2's IN-02 and iteration 3's IN-01. |
| 2 | WR-01 | warning | fixed | `c07ac920`: each judgement's record of guarded reads `satisfies` `GuardedMembers<…>` of its ask's parameter, a package-private type in `PortKey.ts` with every member as a key, an optional one included. This enforces by type what the records state (the orchestrator's direction), and the records are not changed. Pinned inside the existing signature-ask title, with a positive twin. Seen failing: without the `-?`, tstyche failed that title. With `signerRole` dropped from the guarded read, `tsc` failed with TS2741. With `fields` added to the acted `Pick`, `tsc` failed with TS2741. With the `signatureOutcomeOf` parameter widened back, tstyche failed its row. |
| 2 | WR-02 | warning | fixed | `2c0f22ea`: every shared snapshot is frozen deeply, where it is declared, `Data` values included (the orchestrator's direction): `noDiagnostics` with its `wiring` and `activity`, `diagnosticsOff` with its status, `diagnosticsStarting`'s status, `READING`, `UNWIRED` and `PENDING`. `SharedSnapshot.test.ts` gains two titles, and ADR-QD-212 and INV-QD-443 name every frozen value. Seen failing: with each of the nine freezes removed alone, its title failed. |
| 2 | IN-01 | info | fixed | `2953995a`: the devtools changeset names the frozen shared snapshots, says a write to one now throws in strict mode, and says a TypeScript caller is unaffected because the types were always `readonly`. |
| 2 | IN-02 | info | fixed | `8b93bf1b`: the `FEEDS` comment and BEH-QD-834 read "the prefix, the focus target, the lead and the two labels are plain strings". Comment and prose only. |
| 3 | IN-01 | info | fixed | `36b87add`: the `FEEDS` comment and BEH-QD-834 say that the type holds only the diagnostics row's `body` and `sampled` to its own stop, and that the characterisation of the two notices pins everything else. Comment and prose only, in place. |

## Orchestrator findings outside the reviewed scope

- **(a) The plan-07 evidence-judge correction, in its own optional row.** `48f259c3` is `chore(99-07): correct the evidence
  judge's reading of a revert record`. `judgeEvidence` accepted a token only with a seen-failing result, so it refused plan 07's
  true `revert-99c` record, a revert that must pass. It would have refused plans 08 to 11's revert records too. It now reads a
  revert token as its sub-plan's revert record. This was seen failing before and passing after.
- **(b) The judge correction before the mutation close.** `e7655cac` is `chore(99-14): correct the phase judges before the
  mutation close`.
  - `99-check.mjs`'s `judgeRecordIds` counted the changed heading of an amended record as a new definition. Such a heading is now
    a restatement, under its CCR-QD-491 blockquote in that record's own document.
  - `99-mutation.mjs`'s carried floor counted the open mutants that `EQUIVALENT` explains in the close's valid count, unlike the
    static judge. It now leaves them out. Reviewed and accepted: `SignatureHistory.ts` closes at 122/122 normal and 157/157
    static against its floors, with the equivalent `resourceId` ternary left out.

  Each was seen failing before and passing after, and no `EQUIVALENT` entry was added.
- **(c) The `pnpm check` window from `8b52d1ee` to `a59446e2`.** From `8b52d1ee` the overview at revision 1.151 cited CCR-QD-491
  before the register held its row. `a59446e2` adds that row, so `pnpm spec:verify:strict` passes again from there (21/21).
  Accepted. History is not rewritten, because every evidence file records those shas.
- **(d) The earlier-phase reconcile.** `256dab1f` (`chore(99-15): reconcile the earlier-phase ledger with the landed commits`)
  keyed the 236 differences in eight runs that the landed commits make, each measured on a clone of the commit that makes it.
  Plan 06 had predicted them. No expectation was widened and no row was dropped.
- **(e) The judge correction after the review.** `7e750b6f` is `chore(99-15): correct a phase judge after the review`. Two judges
  refused for reasons in the judges, not in the library. Each change was seen failing before and passing after.
  - `99-earlier-checks.mjs` read each run through a pipe. On macOS Node writes a pipe asynchronously, so `98-check.mjs rows
    --close` was read cut at 65,536 bytes: it writes more than that to stderr and exits. Its ledger row held only the lines that
    fit, and any later test-file edit moved the cut. Each run is now read whole from files, with a `--self-test` case that a
    200,000-byte write is read whole (it failed on the pipe runner).
    - The reconciled moves lost the cut's drops and its four cut lines. The row was re-measured at all twelve landed commits it
      is keyed on, with 0 differences each.
    - The moves of five review fixes are keyed on their exact subjects: 85 `no-react-in-model` (the two `Object.freeze`
      statements in `HydrationView.ts`), 95 `comments` (220 files), 97 and 98 `unchanged` (`PortKey.ts`, `Diagnostics.ts` and
      the allowance lines of `DecisionHistory.ts` and `SignatureHistory.ts`), and 98 `rows --close` (the five titles of
      `SharedSnapshot.test.ts`).
    - Each key was seen failing on a clone with the key moved one fix off. None of these moves is a regression of an earlier
      phase's claim.
    - Before: exit 1 with 27 mismatch lines. After: `earlier-checks: 156 runs, all match their rows`.
  - `99-check.mjs revert` reverted a sub-plan's code commits alone, and the review fixes amend 99a, 99d and 99e on the same lines,
    so the revert conflicted. It now reverts, newest first and with the sub-plan, the review fixes this table names that touch a
    `packages/` path the sub-plan's code commits touch. Such a fix's conflict outside `packages/` is taken from HEAD, and one
    inside `packages/` fails. There are four `--self-test` cases, and they failed on the uncorrected logic. Before: 99a, 99d and
    99e conflicted. After: all five sub-plans revert green, 99a with 4 review fixes, 99d with 3 and 99e with 3.
  - Every other judge passed at HEAD with this disposition planted, and was left as it was.
- **(f) The madge row and the measures row.** Ten review fixes touch `packages/`: `336c0eed`, `35d73390`, `3fccf5b2`,
  `78a72f7e`, `2562040b`, `77dde395`, `c07ac920`, `2c0f22ea`, `8b93bf1b` and `36b87add`. Each madge verdict was read from a clone
  of its own sha (244 files, no cycle) and recorded in `11b19396` (`docs(99-15): record the review fixes' madge verdicts`).

  The mutation and coverage measures were re-taken in `99-REVIEW-MEASURES.md`, recorded in `683e3cd7` (`docs(99-15): record the
  measures re-taken after the review`). No score and no coverage fell. No open mutant sits on a line a review fix added or
  changed. `Diagnostics.ts`, given runtime lines by `2c0f22ea`, closes clean in both groups.
- **(g) The orchestrator's directions.**
  - Iteration 1: keep the narrow `Pick`, and make the core changeset a Breaking minor rather than widen the parameters (WR-01).
  - Iteration 2: enforce the members by type rather than correct the records (WR-01). Freeze every shared snapshot deeply,
    `Data` values included (WR-02).

The review fixes are proven by `pnpm check:pr` at HEAD.
