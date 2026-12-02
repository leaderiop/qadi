# Requirements: Qadi v1.14 Arch Wave 18

**Defined:** 2026-12-01
**Core Value:** An authorization decision is never wrong and never silent.

**Source:** the 2026-11-30 architecture review (`.planning/phases/_WAVE18-REVIEW.html`). Per-phase evidence, decisions and reserved numbers are in `.planning/phases/_WAVE18-CONTEXT.md`. No milestone research was run; `.planning/research/` holds Wave 17's files and is not this wave's input. Every phase runs on branch `arch-wave-18` (off `main` at `184fcf26`), strictly serial (109 → 114). Scope (all six candidates), order, research (skipped) and the Phase 109 characterisation approval were chosen by the owner on 2026-12-01; every other grey area is decided at its phase's discuss step, taking the most complete, clean design.

## v1.14 Requirements

### The gates feed alone owns "what has been asked" (Phase 109, ARCH-147, devtools)

- [x] **GOWN-01**: A regression test written on the phase base is RED there and green after: with a questions thunk handed and the diagnostics poll starting, or stopped (or dying) before its first sample, the Questions tab shows the feed's rows. The characterisation cells that pin the withheld list change to that outcome (owner-approved 2026-12-01, recorded in the phase's ADR/CCR): cells 3, 5 and 6 of `QuestionsPanel.feed.characterisation.test.tsx`, the `STARTING`/`STARTING_B` lines of `ConfigureFirstRender.characterisation.test.tsx`, and the poll axis of the Phase 92 join golden (12 cells change, 84 keep their values); every other characterisation value stays unedited and green.
- [x] **GOWN-02**: The gates feed owns precedence (a supplied list wins over the thunk), its own read state and its own cadence; the diagnostics status no longer crosses into the questions join, and the dock model's questions store reads only the gates feed.
- [x] **GOWN-03**: `JoinSources`, `joinSourcesOf`, `QuestionsView.Unsampled` and `isUnsampled`'s use in the join are deleted, with no replacement union added; the panel's unsampled render path goes with them. Questions tests need no diagnostics double.
- [x] **GOWN-04**: ADR-QD-222 records the phase (or ADR-QD-169 is amended and 222 named unused); ADR-QD-205 (the unsampled member) and ADR-QD-198 ("three predicates stay distinct") are amended; the affected BEH/INV entries, overview rows and named-barrel groups move with it. `pnpm circular` stays clean.

### One guarded store call for the audit sink (Phase 110, ARCH-148, audit)

- [x] **SCALL-01**: A characterisation written on the phase base pins, for each of commit, stage and write, the outcome matrix (refused → shed, deadline exceeded → failed, store failure → failed, success → ok) and the probe's bound, green before and after.
- [x] **SCALL-02**: One package-private module owns a guarded store call: permit, deadline placed inside the attempt, probe bound equal to its own deadline by construction, and a closed three-way result (`shed | failed | ok`). The sink holds three instances and keeps only the order stage → write → commit.
- [x] **SCALL-03**: The "probe bound = store-call timeout" convention can no longer be broken: the bound is not a separately supplied value, and the permit interface no longer exposes `probe` or `generation` to the sink. ADR-QD-158's `step` is unchanged.
- [x] **SCALL-04**: The deadline matrix moves out of the sink test into the guarded call's own test; the sink test keeps the ordering cases. ADR-QD-223 records the phase (or ADR-QD-126 gets its one-line amendment on where `bounded` lives and 223 is named unused); ADR-QD-219 is cited, and ADR-QD-126's rejected "join core's port registry" stays rejected.

### A leaf's judgement, stated once for both interpreters (Phase 111, ARCH-149, core)

- [x] **LJUDG-01**: A golden written on the phase base pins, for every leaf tag and every outcome (held, not held, undetermined, error), both `evaluate`'s decision and trace mark and `toPredicate`'s fold, green before and after.
- [x] **LJUDG-02**: One judgement step, homed in `LeafNeeds.ts` or `PortAccess.ts` (no new file, ADR-QD-167), returns a closed outcome together with its undetermined bit, carried by the type; the absence check stays separate (ADR-QD-163 D-2).
- [x] **LJUDG-03**: The `evaluate` and `toPredicate` leaf arms only translate that outcome; no arm chooses between `deny` and `denyFor`, so an arm that drops the undetermined mark fails to compile. `evaluateNode` stays the budgeted switch (`SWITCH_BUDGET` unchanged), the traced port reads stay `Effect.fn`, and ADR-QD-073 is untouched.
- [x] **LJUDG-04**: The leaf matrix is tested once against the judgement step, not twice through each interpreter. ADR-QD-224 records the phase; INV/BEH entries naming the per-arm order move with it.

### The hydration planner returns seeds; it doesn't plant them (Phase 112, ARCH-150, react)

- [x] **HSEED-01**: A test written on the phase base is RED there and green after: planning the same payload twice opens no book entry and holds no seed; only `hydrateWith` does.
- [x] **HSEED-02**: `planHydration` takes no lookup and returns the verified seeds as values (`[question, seed]` pairs) beside its events; `hydrateWith` is the one place that opens book entries, holds seeds and emits.
- [x] **HSEED-03**: `test/support/hydrationPlan.ts`'s recording lookup double is deleted and the plan tests assert seeds as values. `HYDRATION_SEAM_BUDGET` and its AGENTS.md table are unchanged (or changed together, in one commit, if the count moves).
- [x] **HSEED-04**: ADR-QD-225 records the phase (or ADR-QD-206 is amended and 225 named unused); no new planner module is added (ADR-QD-206 rejected one).

### One seed-admission rule, not two state machines (Phase 113, ARCH-151, react)

- [x] **SADM-01**: Before any code change, the phase re-checks ADR-QD-217's reset residual (note 1.5) with a probe test on the base and records whether the per-registry subject record and the per-question standing are redundant. If they are not, the phase closes as a recorded decision (ADR + CCR, no code change) and SADM-02..03 are marked superseded.
- [x] **SADM-02**: The seed tests (the 103/104 regression rows and `SeedStanding.test.ts`'s subject cases) pass unedited against one rule: the registry's subject history alone decides whose seed it is. *(Superseded by ADR-QD-226: the probe found the records not redundant, 2026-12-02.)*
- [x] **SADM-03**: The per-question state shrinks to "answered yet" (spent once, announced once); `SubjectsHeld` and the subject arms of `stepSeedIn` are deleted, and `SeedStanding.test.ts` shrinks accordingly. *(Superseded by ADR-QD-226: the probe found the records not redundant, 2026-12-02.)*
- [x] **SADM-04**: ADR-QD-226 records the outcome, amending ADR-QD-217(c); `MODULE_STATE_BUDGET` and the AGENTS.md §13 note on `SubjectAtom.ts`'s `WeakMap` are updated only if they move.

### The resource-scoped read, gathered into ScopedLeaf (Phase 114, ARCH-152, core)

- [x] **SCOPE-01**: The phase decides, at discuss, between gathering the scoped route into `ScopedLeaf.ts` and a recorded rejection (the review's test: worth it only if a new scoped port is planned), and records the decision with the rejected option in ADR-QD-227.
- [x] **SCOPE-02**: If gathered: `ScopedLeaf.ts` owns the live read, the fixture judgement, the `Any`/`Resource` choice and the scope predicate for decision history, signature history and relationships; the three ports' copies (`DecisionHistory.ts`, `SignatureHistory.ts`, `RelationshipResolver.ts`) and the agreement tests that only keep two copies in step are deleted; `isAnyActedLeaf` is removed or read by source; `pnpm circular` stays clean and spans are unchanged. *(Superseded by ADR-QD-227: the scoped route stays where it is; recorded rejection, 2026-12-02.)*
- [x] **SCOPE-03**: Either way, ADR-QD-203 item 6, ADR-QD-211 and ADR-QD-189 are amended or cited as standing, and the CCR row names any reservation left unused.

### Cross-cutting (every v1.14 phase)

- [x] **WX-01**: `pnpm check:pr < /dev/null` is green at the end of each phase.
- [x] **WX-02**: Each phase records its ADR (or names it "Unused" in its CCR row), its CCR row, and its BEH/INV/traceability changes, using only its reserved numbers (ADR-QD-222..227, CCR-QD-502..507, BEH-QD-848..877, INV-QD-451..462; per phase in order: one ADR, one CCR, five BEH, two INV). `node scripts/next-id.mjs` is never run.
- [x] **WX-03**: `spec/overview.md` names every added export and drops every removed one (gate 13). Gate 14 probes every changed public signature. Changeset policy: a patch per edited public package, none for package-private moves, a Breaking minor plus upgrade-guide entry for a Breaking change.
- [x] **WX-04**: Nothing new is added from this list: `as`, `!`, `any`, `switch`, `Effect.fnUntraced`, `async`/`await` in src, ambient `console`/`process.env`/clock, `Record<string, unknown>`, `// Stryker disable`, a module-scope `let`. A budget changes only together with its AGENTS.md table, in one commit.
- [x] **WX-05**: Coverage thresholds hold (core at least 95%, the others at least 90%). The Stryker score of touched files does not fall: re-taken per phase at the phase base and at close with the same invocation (a `RENAMED` map for moves). A drop is closed with a test, never re-baselined.
- [x] **WX-06**: Every behaviour change is preceded by a characterisation or regression test written on the phase base: RED for a change, green for preserved behaviour. Every new check is shown failing once, with the scratch variant and failing text recorded. Every move records its `pnpm circular` verdict. A RED expectation is amended only with the owner's approval (Phase 109's characterisation amendments already have it).
- [x] **WX-07**: No D-numbers, plan-local ids or phase numbers enter shipped source, test titles or BDD scenarios. Nothing is released, published, pushed or merged, and no version-packages PR is merged. Nothing under `.planning/milestones` is staged with `git add -A`.

## Future Requirements

- Align `@qadi/react`'s gate registry, which swallows listener errors, with ADR-QD-177's rethrow contract (carried from v1.7).
- Structural (deep) identity for feed inputs (carried from v1.9).
- Exporting the lens session from `@qadi/devtools`' barrel (carried from v1.9).
- Upstream: `@effect/atom-react`'s `RegistryProvider` has the same dispose-in-cleanup shape as the defect v1.10 Phase 82 fixed.
- `QadiProvider`'s three instrumentation decisions are testable only by rendering (carried from v1.12).
- The generic `QuestionBook`'s error message names `makeQadiAtoms: maxTrackedQuestions` (carried from v1.12).

## Out of Scope

| Item | Reason |
|------|--------|
| The per-port `*Retrying`/`*Bounded`/`*TimingOut` exports | One-line derivations and public interface (ADR-QD-094); checked by the review |
| Deleting `Evaluate.ts` | It is the public `evaluate` name; checked by the review |
| Merging the hydration drop vocabulary | ADR-QD-152/183/206 already reject the obvious merges |
| devtools' `*Like` copies of react types | Deliberate under ADR-QD-053, checked by the example's dock-wiring test |
| `SimulationSession`'s setters | Excluded by ADR-QD-192 decision 11 |
| A shared child-walk driver for Walk/Predicate | ADR-QD-073; measured and rejected (Phase 111 leaves composites alone) |
| A new module for the leaf judgement or the hydration planner | ADR-QD-167 and ADR-QD-206 rejected sibling modules |
| Joining the audit store call to core's port registry | ADR-QD-126 rejected it; Phase 110 does not reopen it |
| Upgrading any dependency | Every API needed is installed |
| Formatting with `oxfmt` | AGENTS.md §17 |
| Merge, release or publish | Standing instruction: release only when the user explicitly asks for "the release" |

## Traceability

Which phases cover which requirements. Each phase-specific requirement maps to exactly one of Phases 109 to 114; the seven cross-cutting requirements (WX-01..07) apply to every phase and are listed under each phase in the roadmap as "Cross-cutting".

| Requirement | Phase | Status |
|-------------|-------|--------|
| GOWN-01 | Phase 109 | Complete |
| GOWN-02 | Phase 109 | Complete |
| GOWN-03 | Phase 109 | Complete |
| GOWN-04 | Phase 109 | Complete |
| SCALL-01 | Phase 110 | Complete |
| SCALL-02 | Phase 110 | Complete |
| SCALL-03 | Phase 110 | Complete |
| SCALL-04 | Phase 110 | Complete |
| LJUDG-01 | Phase 111 | Complete |
| LJUDG-02 | Phase 111 | Complete |
| LJUDG-03 | Phase 111 | Complete |
| LJUDG-04 | Phase 111 | Complete |
| HSEED-01 | Phase 112 | Complete |
| HSEED-02 | Phase 112 | Complete |
| HSEED-03 | Phase 112 | Complete |
| HSEED-04 | Phase 112 | Complete |
| SADM-01 | Phase 113 | Complete |
| SADM-02 | Phase 113 | Superseded (ADR-QD-226: the probe found the records not redundant) |
| SADM-03 | Phase 113 | Superseded (ADR-QD-226: the probe found the records not redundant) |
| SADM-04 | Phase 113 | Complete |
| SCOPE-01 | Phase 114 | Complete |
| SCOPE-02 | Phase 114 | Superseded (ADR-QD-227: the scoped route stays where it is; recorded rejection) |
| SCOPE-03 | Phase 114 | Complete |
| WX-01 | Phases 109–114 (every phase) | Complete |
| WX-02 | Phases 109–114 (every phase) | Complete |
| WX-03 | Phases 109–114 (every phase) | Complete |
| WX-04 | Phases 109–114 (every phase) | Complete |
| WX-05 | Phases 109–114 (every phase) | Complete |
| WX-06 | Phases 109–114 (every phase) | Complete |
| WX-07 | Phases 109–114 (every phase) | Complete |

**Coverage:**
- v1.14 requirements: 30 total (23 phase-specific + 7 cross-cutting)
- Mapped to phases: 30 (23 phase-specific, each to exactly one of Phases 109 to 114: Phase 109 4, Phase 110 4, Phase 111 4, Phase 112 4, Phase 113 4, Phase 114 3; 7 cross-cutting, each applying to all six)
- Unmapped: 0

---
*Requirements defined: 2026-12-01*
*Last updated: 2026-12-01 after roadmap creation (traceability filled)*
