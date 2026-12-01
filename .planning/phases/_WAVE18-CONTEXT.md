# Wave 18 (v1.14): shared context for Phases 109–114

**Read first:** `.planning/phases/_SHARED-CONTEXT.md`. Its house rules, user preferences, verify-command hygiene and the
XC-05 mutation procedure all apply. **This file overrides only what it names:** the source, the base commit, the
numbering, the decisions and the per-phase evidence below.

**Source:** the 2026-11-30 architecture review, copied into the repo as `.planning/phases/_WAVE18-REVIEW.html` (the
original was a session temp file). It was scoped to the hot spots of the last twelve milestone merges (devtools model,
react hydration, core leaf path, audit sink) and checked against `spec/decisions` 001–221. No milestone research was run
(owner, 2026-12-01): `.planning/research/` still holds Wave 17's files and is **not** this wave's input. This file and the
review are the planner's primary input; each phase's own research re-reads the code.

**Base commit:** the head of `arch-wave-18`, off `main` at `184fcf26` (v1.12 merged as #173, v1.13 as #172). Each
phase's base is its first commit's parent; that rule is unchanged from `_SHARED-CONTEXT.md`.

## Decisions (2026-12-01; locked)
- **D1 (scope, owner):** all six review candidates become phases (109–114).
- **D2 (research, owner):** skipped at milestone level.
- **D3 (order):** 109 → 114, strictly serial, in the review's rank. 111 before 114 (both edit `LeafNeeds.ts` and
  `PortAccess.ts`); 112 before 113 (both edit the seed path: `HydrationEngine.ts`, `SeededQuestion.ts`, `QadiAtoms.ts`).
- **D4 (branch):** `arch-wave-18` off `main` at `184fcf26`. No merge, no push, no release.
- **D5 (Phase 109, owner-approved):** cells 5–6 of
  `packages/devtools/test/react/QuestionsPanel.feed.characterisation.test.tsx` ("5 no thunk, poll starting",
  "6 thunk handed, stopped before a sample") change on purpose to match ADR-QD-169 ("a poll that stops still shows the
  questions"), approved by the owner on 2026-12-01. **Widened the same day** (Phase 109 discuss, owner: "Approve all"):
  reading the goldens found that deleting the withholding also flips panel cell 3 ("thunk handed, poll starting"), the
  `STARTING`/`STARTING_B` lines of `ConfigureFirstRender.characterisation.test.tsx` (`questions=Unsampled` → the thunk's
  view) and Phase 92's 96-cell join golden, whose poll axis goes (12 cells change, 84 keep their values). Those are all
  approved; the phase records the approval in its ADR/CCR. **Widened again the same day** (Phase 109 planning, owner: "Approve all"). Three more moves are approved: the panel golden's "questions absent, unsampled" (becomes `Absent`); `STARTING`/`STARTING_B` measured as `questions=Rows…`, the thunk's view, because that test hands a thunk; and `DiagnosticsScreens.test.tsx` D5 (the not-handed copy now shows). Cadence-only input additions (`questionsIntervalMillis`) are approved too, with expected values unchanged. No other expected value of any characterisation changes.
- **D6 (Phase 114):** speculative. Closing it as a recorded rejection (ADR + CCR, no code change) is an acceptable
  outcome; the review's own test is "worth raising only if a new scoped port is planned".
- **D7 (Phase 113):** re-check ADR-QD-217's reset residual (note 1.5) before committing to the merge. If the residual
  shows the two records are not redundant, the phase closes as a recorded decision instead.
- **D8 (grey areas):** every other choice is decided at its phase's discuss step under the owner's standing instruction
  (take the most complete, clean design; breaking changes are fine with a **Breaking** changeset and an upgrade-guide
  entry) and recorded there as decided, with the rejected options. Changeset policy carries over (one patch per edited
  public package; package-private moves need none).

## Execution order
Phases run strictly one at a time, in numeric order (109 → 114): every records plan edits the same spec registers, and
`use_worktrees` is false.

## Numbering reserved for v1.14
Next free on `184fcf26`: ADR-QD-222, CCR-QD-502, BEH-QD-848, INV-QD-451. The highest ARCH id in use is ARCH-146
(ARCH-147…152 are this wave's).

**The whole block below is reserved** in the shared reservation file
(`$(git rev-parse --git-common-dir)/qadi-reserved-ids.json`), set to CCR 507, ADR 227, BEH 877, INV 462 on 2026-12-01.
- **Never run `node scripts/next-id.mjs` while executing these phases**: every call writes a reservation.
- If a reservation goes unused, name it in the phase's CCR row ("Unused: …"). A phase that needs no new ADR (an amendment
  of an existing one suffices) leaves its ADR number unused and says so.
- Pass `--date 2026-12-01` (or the real date of the edit) to `spec-revise`.

| Phase | ARCH | ADR-QD | CCR-QD | BEH-QD | INV-QD |
|---|---|---|---|---|---|
| 109 | 147 | 222 | 502 | 848–852 | 451–452 |
| 110 | 148 | 223 | 503 | 853–857 | 453–454 |
| 111 | 149 | 224 | 504 | 858–862 | 455–456 |
| 112 | 150 | 225 | 505 | 863–867 | 457–458 |
| 113 | 151 | 226 | 506 | 868–872 | 459–460 |
| 114 | 152 | 227 | 507 | 873–877 | 461–462 |

ADR Document IDs must equal the file number (gate 10).

## Per-phase evidence (from the review; line numbers against `184fcf26`, re-verify before planning)

### Phase 109 (ARCH-147, devtools) — the gates feed alone owns "what has been asked" (review rank 1, Strong)
- `packages/devtools/src/model/DockModel.ts` ≈206–213, ≈281 (`unsampled: isUnsampled(snapshot.status)`), ≈346–355
  (`joinSourcesOf(…, isUnsampled(shownReading.getSnapshot().status))`).
- `packages/devtools/src/model/Gates.ts` ≈319–325 (`QuestionsView.Unsampled`), ≈353–373 (`JoinSources`,
  `joinSourcesOf(…, pollUnsampled)`), ≈431–451.
- `packages/devtools/src/model/GatesFeed.ts` ≈261–299; `packages/devtools/src/react/QuestionsPanel.tsx` ≈179.
- Defect: ADR-QD-169 moved the questions thunk into the gates feed, but the join still waits for the diagnostics poll's
  first sample, so a dying diagnostics collector blanks the Questions tab while the feed holds the rows. Cell 6 of the
  characterisation pins that empty panel.
- After: precedence (supplied list over thunk), read state and cadence sit in the gates feed; the diagnostics poll feeds
  only the diagnostics cards. Deletes `JoinSources`, `joinSourcesOf`, `Unsampled`; adds nothing. Questions tests need
  no diagnostics double.
- ADRs: fixes the contradiction with ADR-QD-169; amends ADR-QD-205 (the unsampled member) and ADR-QD-198 ("three
  predicates stay distinct"). Blast radius stays inside `@qadi/devtools`.

### Phase 110 (ARCH-148, audit) — one guarded store call for the audit sink (rank 2, Strong)
- `packages/audit/src/AuditDecisionSinkLive.ts` ≈192–315: `commitEntry` ≈243, `stageEntry` ≈269, `attemptWrite` ≈300 —
  each repeats `breaker.withPermit` → match `Refused | Admitted` → `bounded(call)` inside `admitted.attempt` (ADR-QD-126
  D-03, restated in four comments) → `Exit.isFailure` → `shed | failed | ok`.
- `packages/audit/src/CircuitBreaker.ts` ≈100–188: `probeBound` ≈108 (`= storeCallTimeout` is an unchecked convention;
  tests use `Duration.zero`), `Admitted.probe`, `generation` ≈133.
- After: a package-private module owns one store call under its own breaker and deadline and answers a three-way
  result; three instances; the sink keeps only the call order. The probe-bound mismatch cannot be written; the permit
  interface shrinks (`probe`, `generation`); the deadline matrix moves out of the 656-line sink test.
- ADRs: fits ADR-QD-219 (three breakers → three instances) and ADR-QD-158 (`step` unchanged); ADR-QD-126 gets a one-line
  amendment on where `bounded` lives. Does **not** reopen ADR-QD-126's rejected "join core's port registry".

### Phase 111 (ARCH-149, core) — a leaf's judgement, stated once for both interpreters (rank 3)
- `packages/core/src/Walk.ts` ≈115–116, ≈201–304, ≈345–414 (~10 arms); `packages/core/src/Predicate.ts` ≈151,
  ≈471–497, ≈717–724 (~6 arms); `packages/core/src/LeafNeeds.ts`; `packages/core/src/PortAccess.ts` ≈630–682.
- Each arm restates `absenceOf → errorOf → readLeaf → LEAF_VERDICTS[tag]` and then, in `evaluate`, chooses `deny` vs
  `denyFor`, which decides whether the undetermined mark (ADR-QD-214/215) survives; correct today only because some
  outcomes happen to be binary.
- After: the absence check stays separate (ADR-QD-163 D-2); one judgement step returns a closed outcome plus its
  undetermined bit, carried by the type; `evaluate` maps outcome → sentence, `toPredicate` outcome → fold. The leaf
  matrix is tested once.
- Constraints: ADR-QD-163 D-5 keeps `evaluateNode` as the budgeted switch (`SWITCH_BUDGET`); ADR-QD-167 rejected a
  sibling module, so no new file; ADR-QD-073 (composite driver) untouched; AGENTS.md §5 traced port reads stay.

### Phase 112 (ARCH-150, react) — the hydration planner returns seeds; it doesn't plant them (rank 4)
- `packages/react/src/HydrationEngine.ts` ≈572–586, ≈587 (`planHydration(seedFor, payload, subject)`), ≈652
  (`seeded.push(seedFor(…).hold(rebuild(…)))`), ≈693–698 (`hydrateWith`).
- `packages/react/src/QadiAtoms.ts` ≈309–315 (`lookup = book.open`): planning opens book entries (`asked()` + capacity)
  and writes the seed `WeakMap`; "planning a payload twice plants two seeds".
- `packages/react/test/support/hydrationPlan.ts`: the recording lookup double this removes.
- After: the plan carries `[question, seed]` values; `hydrateWith` is the one place that opens, holds and emits.
- ADRs: consistent with ADR-QD-206 (the planner is the tested surface and is called pure); no new planner module (ADR-206
  rejected one); `HYDRATION_SEAM_BUDGET` unchanged (AGENTS.md §13 table).

### Phase 113 (ARCH-151, react) — one seed-admission rule, not two state machines (rank 5)
- `packages/react/src/SeedStanding.ts` ≈60–161 (`Unclaimed | Held | Spent` + `SubjectsHeld`, `stepSeedIn`);
  `packages/react/src/SubjectAtom.ts` ≈62–140 (the per-registry `WeakMap` record, AGENTS.md §13);
  `packages/react/src/SeededQuestion.ts` ≈220–265 (`read` folds the subject in first).
- ADR-QD-217 revision 1.3 added the per-registry record over revision 1.0's per-question standing; the record appears to
  cover every subject case the standing covers. Found by reading, not by probe.
- After: the registry's subject history alone decides ownership; per question: answered yet (spent once, announced
  once). `SeedStanding.test.ts` (259 lines) shrinks.
- ADRs: amends ADR-QD-217(c), whose split argument predates revision 1.3. D7 above: re-check the reset residual first.

### Phase 114 (ARCH-152, core) — the resource-scoped read, gathered into ScopedLeaf (rank 6, Speculative)
- `LeafNeeds.ts` ≈96–118, ≈173–184 (`resourceId` column); `PortAccess.ts` ≈218–386 (≈170 lines of types), ≈576;
  `ScopedLeaf.ts`; `PortDescription.ts` ≈166 (`ScopedName`); `DecisionHistory.ts` ≈183, ≈454–485 (`"Any"/"Resource"`);
  `SignatureHistory.ts` ≈142 (same ternary); `RelationshipResolver.ts` ≈374 (`leafName`). `isAnyActedLeaf =
  ¬isResourceScoped` is held only by a test.
- The scoped route is written twice (live read, fixture judgement); agreement tests exist only to keep the copies in
  step. After: `ScopedLeaf.ts` (already cycle-free) owns the whole route for both.
- ADRs: reopens ADR-QD-203 item 6 and ADR-QD-211; touches ADR-QD-189 (fixture judgements kept off the layer). D6 above.

## Checked, and not worth changing (do not reopen)
The per-port `*Retrying`/`*Bounded`/`*TimingOut` exports (ADR-QD-094); `Evaluate.ts` (the public `evaluate` name);
the hydration drop vocabulary (ADR-QD-152/183/206); devtools' `*Like` copies of react types (ADR-QD-053, checked by the
example's dock-wiring test); `SimulationSession`'s setters (ADR-QD-192 decision 11). Wave 17's list still stands too.
