# Phase 113: One seed-admission rule, not two state machines - Context

**Gathered:** 2026-12-02. This context comes from a smart discuss in autonomous mode. Every decision below was made autonomously on 2026-12-02 under the owner's standing instruction of 2026-11-22: "do not ask me, you are in the autonomous mode. always pick the most complete and clean solutions not the simplest. we don't care about the complexity. Qadi should be very clean". It also follows D7 and D8 in `.planning/phases/_WAVE18-CONTEXT.md`. Compatibility was never the tiebreaker.

**This phase is conditional.** Plan 1 is a probe, and its verdict picks one of two branches:
- **Branch N, not redundant.** The phase closes as a recorded decision.
- **Branch R, redundant.** The merge lands.

Both branches are fully decided below. The verdict is mechanical (D-10). The forecast in D-14 is a forecast only, not the verdict.

There are exceptions. Three choices would change what existing tests assert, and changing a pinned expectation is the owner's call (WX-06). All three arise **only in Branch R**. They are **not** decided here. They are listed under "Owner approvals needed (orchestrator asks once)" at the end of the decisions, each with its condition and a fallback. Branch N moves no existing expectation and needs no approval.

**Status:** Ready for planning. Three conditional items await the owner, and they apply only if the probe says "redundant". Each has a planned fallback.

<domain>
## Phase Boundary

**No live defect.** This is a deepening (review rank 5). Whose seed a hydrated question holds is decided today by two pieces of state:
- **The per-registry record** of the subjects a registry has held: `SubjectsHeld`, `None | One | Changed`. It is kept in `SubjectAtom.ts`'s module-scope `const` `WeakMap` keyed by the registry, and folded by `SeedStanding.ts`'s `holdSubject`.
- **The per-question standing**: `SeedStanding`, `Unclaimed | Held | Spent`. It is kept per registry in `SeededQuestion.ts`'s closure `WeakMap` and stepped by `stepSeed`.

`stepSeedIn` composes them: the record first, then the standing's table.

ADR-QD-217 revision 1.0 introduced the standing. Revision 1.3 added the record over it. Read on paper, the record appears to cover every subject case the standing covers. If so, the standing's `Unclaimed`/`Held` split is a second state machine deciding the same thing, and only "spent yet" needs to stay per question.

**What this phase does.**
1. A probe test, written on the phase base, decides whether that reading holds (SADM-01). It is kept whichever way it falls.
2. **Branch N, if not redundant:** ADR-QD-226 and CCR-QD-506 record the decision and the residual's evidence. No source changes. SADM-02 and SADM-03 are marked superseded.
3. **Branch R, if redundant:** the per-question standing shrinks to `Open | Spent`, which means spent once and announced once.
   - The standing's subject arms and `stepSeedIn` are deleted.
   - One admission function decides from the record, the current subject, the seed's subject and the answer.
   - The 103/104 regression rows pass unedited (SADM-02, SADM-03).
   - ADR-QD-226 amends ADR-QD-217(c) (SADM-04).

**Constraints that are findings (roadmap; not re-decided):**
- `SeedStanding.ts`, `SubjectAtom.ts` and `SeededQuestion.ts` are not in the barrel (`packages/react/src/index.ts`), `spec/overview.md` or `packages/react/package.json`. Checked at `f4f034ff`: no match in any of the three. So no export moves in either branch.
- The one rebindable module-scope name in `@qadi/react` is `DeveloperSignals.ts`'s latch (`MODULE_STATE_BUDGET` = `{ DeveloperSignals.ts: 1 }`, `scripts/check-house-style.mjs` 951-965). The record is a `const` `WeakMap`. Neither budget nor the AGENTS.md §13 note moves unless a plan says why (D-27).
- The phase reads the seed path as Phase 112 left it: `planHydration` returns seeds, `hydrateWith` holds them, and `HydrationSeedLookup` takes an `AskedQuestion`. Phase 112 did not touch `SeedStanding.ts`, `SubjectAtom.ts`, `read`'s seed rule or `SeedSlot`.

The code was read at HEAD `f4f034ff`, after Phase 112's completion on `arch-wave-18`, off `main` at `184fcf26`. The phase base is the parent of the first Phase 113 plan commit, and no `packages/` file changes between `f4f034ff` and it. Line numbers are against `f4f034ff`; re-verify at the base.

**`packages/react/src/SeedStanding.ts` (160 lines):**
- Header (1-34) states the split: the standing is stepped only when a question is read, "so a registry also keeps a record of the subjects it has held, `SubjectsHeld`".
- `SeedStanding` (39), `SeedObservation` (42-49: `subjectId`, `seededFor`, `answered`), `SeedStep` (52-55), `spentSilently` (57).
- `open(standing)` (63-79). The Unclaimed/Held cell that differs: `subjectId === undefined` spends only from `Held` (72-73).
- `fromStanding` table (81-85), `stepSeed` (88-89).
- `SubjectsHeld` (98-101), `heldNone` (104), `heldChanged` (106), `learned`/`learn` (109-118), `holdSubject` (128-133), `spends`/`spendsSeed` (135-145).
- `stepSeedIn` (153-160): `seededFor !== undefined && spendsSeed(held, seededFor) ? spentSilently : stepSeed(standing, observation)`.

**`packages/react/src/SubjectAtom.ts` (126 lines):**
- Header (1-35) states the residual (28-32).
- `heldId` (54-60). `held` is the module-scope `const WeakMap<AtomRegistry, SubjectsHeld>` (63). `heldIn` (65-66), `fold` (68-74).
- `makeSubjectAtom` (106-126):
  - the build folds `(undefined, own?.id)` (112-116);
  - the write folds `(ctx.get(atom)?.id ?? heldId(heldIn(registry)), next?.id)` (117-123).
- `QadiAtoms.ts:205` builds it, and `:247` hands `heldIn` to every question.

**`packages/react/src/SeededQuestion.ts` (331 lines):**
- `SeedState { standing }` (102-110). `seedState`/`seedStateFor`, a closure `WeakMap<AtomRegistry, SeedState>` starting `Unclaimed` (215-222).
- `read` (224-269), in order:
  1. `get.addFinalizer(live())`, the first statement and so once per build (225);
  2. `get(subject)`, which builds the subject atom and so folds the record (229);
  3. `heldIn(get.registry)` (231);
  4. `get(computed)` (233);
  5. `answered = !AsyncResult.isInitial(result)` (240);
  6. `seededIn` (244);
  7. `stepSeedIn(…)` (245-249);
  8. emits `Rechecked` on `announce` (252-263);
  9. serves the seed iff `step.next !== "Spent" && seeded !== undefined` (268).
- `seed.hold` (271-277) returns `[grantAtom, new SeedGrant()]`. A host can re-grant after a `reset` with `registry.set(grantAtom, grant)`, and the existing reset rows do exactly that.

**`node_modules/effect/src/reactivity/AtomRegistry.ts` `reset` (727-739)** clears every node, the kept-alive subject and grant nodes included, and re-applies no initial values. So after a `reset` the subject node reads `undefined` until written, while the record (module `WeakMap`) and every question's standing (closure `WeakMap`) survive. This is where the two records can part.

**ADR-QD-217's residual, as last stated (note 1.5, restated in `SubjectAtom.ts` 28-32 and BEH-QD-845's residual paragraph):** "a subject a registry was built with that nothing reads or writes before a `reset` is never recorded, and neither is one given as a second entry for the subject atom that nothing writes before a `reset`".
- Note 1.5 also corrected two things:
  - a node given two initial entries is marked valid with no build, so a read records nothing (pinned by `SubjectAtom.test.ts` "a registry given two initial subjects is not built by a read, and records the last at its first write");
  - a sign-out written over a node a reset emptied is a departure (the write's `heldId` fallback).
- Note 1.6 covers an atom-set swap, and note 1.7 makes the record the registry's, shared by every atom set in it.

**The tests that pin this today (the "103/104 regression rows"):**
- `packages/react/test/SeedStanding.test.ts` (259 lines):
  - `stepSeed` rows, 30 `it.each` rows plus 1 case row (33-83);
  - the `stepSeed` Spent-absorbs property (85-111);
  - `holdSubject` rows, 27 plus 1 case row (113-161);
  - `spendsSeed` rows, 4 plus 1 case row (163-178);
  - `stepSeedIn` rows, 10 (180-208);
  - three record properties (210-259).
- `packages/react/test/SeededQuestion.test.ts`, the ADR-QD-217 describes (226-533): "a seed is spent when its registry's subject is another, or leaves", "a seed still covers its own subject's first frames", "a seed's standing is kept per registry", "a seed is spent by every subject its registry has held, whether or not its question was read at the time", and "a spent seed stays spent through a recycle". It also has the earlier rows "reads the seed while the subject is unknown, and drops it once the client answers" and "announces a disagreement once per registry, not once per question".
- `packages/react/test/SubjectAtom.test.ts` (210 lines, 20 tests, the record alone).
- `packages/react/test/QadiProvider.seed.test.tsx`: the three ADR-QD-217 describes (190-361).
- `packages/react/test/RegistryOwner.test.ts` RO17 to RO25 (467-590).
- Phase 104's rows (`QadiProvider.subject.test.tsx` and the `awaitingSubject` rows): named by the roadmap, but they read `subjectPending`, not the seed's admission. They are run, not changed.

**Spec entries naming the two records:**
- ADR-QD-217 (c), (f) and notes 1.2/1.3/1.5/1.6/1.7.
- ADR-QD-149's 2026-11-28 amendment (155-163: "`Unclaimed`, `Held` or `Spent`, stepped by `SeedStanding.ts`").
- BEH-QD-845 (`19-hydration.md` 463-, Source at 579-582, the residual paragraph ≈560-575).
- INV-QD-022 (`invariants.md` 838-, Source 860-866, Enforcement 917).
- INV-QD-317 (4178-).
- `spec/traceability.md` rows 280 (BEH-QD-845), 311 (INV-QD-022), 368 (INV-QD-317), 693 (ADR-QD-217) and 797 (`SeedStanding.test.ts`).
- `stryker.react.mjs` 29, 41, 79-80: `SeedStanding.ts` and `SubjectAtom.ts` are in the standing mutate list.

**ADRs read:** 039 (a seed is not an authority), 149 (a question holds its seeds; its 2026-11-28 amendment), 155 (a seeded question owns its computing atom), 184 (the module-state latch, the budget's one row), 195/199 (a registry's owner; a recycle is `reset` on the same object), 217 (all of it, revisions 1.0 to 1.7), 218 (a pending subject change reads as a re-check; `subjectsEqual`), 225 (Phase 112's seed path).

</domain>

<decisions>
## Implementation Decisions

### Binding milestone decisions (carried from Waves 15-18, `_WAVE18-CONTEXT.md` and Phase 112; not re-decided)

- **D-01:** Work only on branch `arch-wave-18`, on the main tree, one phase at a time. No merge, push, tag, release, publish, `changeset version` or version-packages PR (WX-07).
  - Never `git add -A` or `git add .`. Stage paths by name.
  - Never stage `.planning/config.json`, `.planning/state.json`, `.agents/`, `.codex/`, `assets/`, any `*.iter*.md`, or anything under `.planning/milestones/**`.
  - Run every command from the repo root with `< /dev/null`. Run vitest from the root with `--project react`.
  - In verify commands, use `bash -c '…'` or `/usr/bin/grep`; zsh's `grep` is aliased.
- **D-02:** Use only the reserved records: ARCH-151, ADR-QD-226, CCR-QD-506, BEH-QD-868..872 and INV-QD-459..460.
  - Checked free at `f4f034ff`: none of the ten ids appears in `spec`, `packages/*/src`, `packages/*/test`, `scripts`, `features`, `AGENTS.md` or `.changeset`.
  - The highest ids in `spec/` are ADR-QD-225 (file `225-…`), CCR-QD-505, BEH-QD-867 and INV-QD-458.
  - The shared reservation file holds CCR 507, ADR 227, BEH 877 and INV 462, so this block is already reserved.
  - Never run `node scripts/next-id.mjs`.
  - Name every unused reservation in the CCR-QD-506 row ("Unused: …").
  - Pass `--date 2026-12-02` (or the real edit date) to `scripts/spec-revise.mjs`.
- **D-03 (WX-06):** The probe is written on the phase base, before any source change, and is green there (it characterises).
  - Every new check is shown failing once. The scratch variant, the failing text and the revert go in `113-RED-EVIDENCE.md`.
  - In Branch R, `pnpm circular` is run and its verdict recorded.
  - `pnpm check:pr < /dev/null` is green at the phase end (WX-01).
- **D-04:** Every commit ends with exactly one trailer, `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. `gsd-tools query commit` writes no trailer, so amend and check it with `%(trailers)`.
  - No D-number, plan-local id, scenario label, requirement id or phase number may enter shipped source, a test title or a BDD scenario (WX-07).
  - The probe's row titles are sentences that name a property. The labels P-xx below are for this context and the plans only.
- **D-05 (constraints that are findings):**
  - No new file in `packages/react/src` in either branch.
  - No barrel, `exports` or `spec/overview.md` change.
  - Nothing from WX-04's list is added: no `as` (including `as const`), `!`, `any`, `switch`, `Effect.fnUntraced`, `async`/`await` in src, ambient clock or console, `Record<string, unknown>`, `// Stryker disable`, or module-scope `let`.
  - The probe test may use `async`, as `SeededQuestion.test.ts` already does with `it.live`. It may not use a module-scope `let`.

### Area 1: The probe (SADM-01)

- **D-06: one new test file, `packages/react/test/SeedRecordAgreement.test.ts`, kept in both branches.** The name is at Claude's discretion and must name the property.
  - Its top describe is "whether the registry's subject record alone decides every seed the per-question standing decides".
  - It has two parts:
    - (a) **characterisation rows**: one `it`/`it.live` per scenario, asserting the base's literal output at every read;
    - (b) **the verdict**: a single `it` that replays every scenario through a reference model and asserts the literal list of rows where the model and the base disagree, plus the literal list of input collisions (D-10).
  - Rejected: probing in a scratch file that is thrown away. The roadmap keeps the probe "whichever way it falls", and ADR-QD-226 must cite a test, not a session.
  - Rejected: probing through `QadiProvider` renders. Both records live below the provider. `RegistryOwner` only writes the subject atom, which the probe does directly. AGENTS.md §13 says "test the graph, not the DOM".
- **D-07: the harness is the atom graph, built the way `SeededQuestion.test.ts` builds it.**
  - **Building blocks:**
    - one or two `makeSubjectAtom()`;
    - `makeSeededQuestion` with that atom set's `subject` and `heldIn`;
    - a real `AtomRegistry.make` per scenario, disposed in `afterEach`.
  - **The two runtimes:**
    - the **never-answering** runtime, as in `pendingQuestionOf`: `hasAttribute("standing", eq(literal("good")))` over an `AttributeResolver` that returns `Effect.never`, plus `EvaluationIdLive`. Here `answered` is false at every read, by construction;
    - the **answering** runtime, `EvaluationServicesNone` with `hasRole("admin")`, as `questionOf` uses. It covers the answer axis.
  - **Re-grants** after a `reset` use `registry.set(grantAtom, grant)` after `Atom.isWritable`, as the existing reset rows do.
  - **"Nothing reads the question"** is an `unmount` plus `Effect.sleep("30 millis")` under `it.live` (the existing `unobserved` helper; a real macrotask that no test clock controls).
  - **An observation is one `registry.get(q.read)` made by the test.** At each observation, the harness records five values:
    1. `out`: the value returned, either the seed or not;
    2. `held`: `heldIn(registry)`, read after the read, so it is the record the read saw;
    3. `subjectId`: `registry.get(subject)?.id`, read after the read, whose build has already folded it;
    4. `seededFor`: the subject id of the grant the scenario gave and has not lost to a `reset`. The test knows it by construction;
    5. `answered`: false under the never-answering runtime. Under the answering runtime, a returned value that is not the seed is the computed result, so `answered` is `!AsyncResult.isInitial(out)`; a returned seed means `answered` was false, which is the base's own serve condition and is pinned by "reads the seed while the subject is unknown, and drops it once the client answers".
  - Announcements are counted per scenario with `Metric.value(hydrationRechecksTotal)` deltas, as the existing rows do. The `report` callback is used for the mismatch row.
  - The model is stepped once per observation, not once per registry build. D-13 records this as a limit of the granularity.
- **D-08: the scenario matrix.** Every row below is a characterisation row in part (a) and is replayed in part (b).
  - `x` and `y` are subjects. `X` and `Y` are subject ids. The seed is `seedForX` unless the row says otherwise.
  - The "expected base" values come from reading the code at `f4f034ff`. Plan 1 asserts them literally; D-11 covers a row that reads otherwise.
  - The reset rows (P-13 to P-22) are the residual of note 1.5 and its neighbours. They are the reason for the probe.
  - **Subject change:**
    - P-01: `x` from the start, read (seed), `y` written, read (none).
    - P-02: `x`, read, sign-out written, read (none), and read again after a real turn (none).
    - P-03: unset from mount, read (seed), `y` written, read (none).
    - P-04: `x`, read, `y`, read, `x`, read (none, none).
    - P-05: `y` from the start, read (none).
    - P-06: unset from mount, read (seed), `x` written, read (seed).
    - P-07: `x`, read, a fresh object with id `X` written, read (seed).
  - **Changes while nothing reads the question:**
    - P-08: `x`, read, unobserved; `y` then `x` written; read (none).
    - P-09: `x`, read, unobserved; sign-out then `x` written; read (none).
    - P-10: `x`, read, unobserved; a fresh `X` object written; read (seed).
    - P-11: `x` and `y` written then undone inside one `Atom.batch`; read (none).
    - P-12: a host `registry.refresh(subject)`; read (seed).
  - **Reset (the residual):**
    - P-13: `x`, **read**, `reset`, re-grant, **no write**, read. Expected base: none. The standing is `Held` and the subject reads `undefined`, so the seed is spent. The record is still `One(X)`.
    - P-14: `x` **written with nothing reading the question**, `reset`, re-grant, no write, read. Expected base: seed. The standing is `Unclaimed`, the subject reads `undefined`, and the record is `One(X)`.
    - P-15: `x`, read, `reset`, re-grant, `x` written, read (seed). The write's `heldId` fallback keeps `One(X)`.
    - P-16: `x`, read, `reset`, re-grant, sign-out then `x` written, read (none).
    - P-17: the residual's first clause. The registry is built with `[subject, y]` (one entry) and nothing reads or writes it. Then `reset`, re-grant, read (seed: both records are blind), then `x` written, read (seed: both are still blind, because `Y` was never recorded).
    - P-18: the residual's second clause. Built with `[subject, y], [subject, y]` (two entries) and nothing writes it. Then `reset`, re-grant, `x` written, read (seed: both are blind).
    - P-19: two entries `[subject, y], [subject, y]`, read with the question mounted (none). The standing sees `Y`, and the record is still `None` because no build happened.
    - P-20: two entries `[subject, x], [subject, x]`, read (seed; standing `Held`, record `None`), then `reset`, re-grant, no write, read. Expected base: none.
    - P-21: `x` then `y` with the question read, `reset`, re-grant, `x` written, read (none; it is spent through the recycle).
    - P-22: `y` read by a host only (`registry.get(subject)`), `reset`, re-grant, `x` written, read (none). This is the existing "a subject read as another before a recycle" row.
  - **Re-hydration (a later grant for the same question, a new `hold`):**
    - P-23: `x`, read, a new grant of a second `X` seed, read (the second seed).
    - P-24: `x`, read, `y` written, read (none), a new grant of a seed for `Y`, read (none: spent in this registry).
    - P-25: answering runtime, seeded for `X`, `x`, read (the answer, announced once), new grant of an `X` seed, read (the answer, no announcement).
    - P-26: no grant, `y`, read (the computed result), then a grant of a seed for `Y`, read (that seed).
    - P-27: no grant, `y`, read, `x` written, then a grant of a seed for `X`, read (none).
  - **A second atom set on one registry:**
    - P-28: set A writes `x`. Set B never writes, and B's question is seeded for `X`. Read B (seed; B's standing is `Unclaimed`, B reads `undefined`, the record is `One(X)`).
    - P-29: A writes `x`, B writes `y`. B's question is seeded for `Y`, read (none: `Changed`). A's question is seeded for `X`, read (none).
    - P-30: A writes `x`, and B's question is seeded for `X` and read (seed). Then `reset`, re-grant, read B with no write (base: B's standing is `Held` and B reads `undefined`, so none).
    - P-31: two registries, one atom set. Registry 1 changes to `y`, and registry 2's seed stays (the existing per-registry row, replayed).
  - **Derived copy:**
    - P-32: a `keepAlive` copy of `subject` written with `y`. The record folds and the original node keeps `x`. Read (none; fails closed).
  - **The answer axis (answering runtime):**
    - P-33: unset from mount, read (seed), `x` written, read (the answer, announced once), read again (no second announcement).
    - P-34: P-33, then a sign-out, then `x` again, read (the answer or `Initial`, never the seed).
    - P-35: an answer for another subject: seed for `u1`, subject `u2` written, read (no re-check counted, no mismatch reported). This is the existing row, replayed.
    - P-36: two registries over one question each announce their own first disagreement once (the existing per-registry row, replayed).
  - The planner may add rows; it may not drop one. Every added row is listed in `113-PROBE.md`.
- **D-09: the reference model, the one rule SADM-02 names. It is fixed here so it cannot be tuned after the run.**
  - Written in the probe file as a pure function over `@qadi/react`'s own `holdSubject` and `spendsSeed` (imported from `../src/SeedStanding.ts`). Its state per question per registry is `"Open" | "Spent"`.

    ```
    admitModel(held, standing, { subjectId, seededFor, answered }) → { next, announce }
      standing is Spent                                                → { Spent, announce: false }
      seededFor is undefined                                           → answered ? { Spent, false } : { Open, false }
      spendsSeed(holdSubject(held, undefined, subjectId), seededFor)   → { Spent, false }
      answered                                                         → { Spent, true }
      otherwise                                                        → { Open, false }
    served = next is not Spent and seededFor is defined
    ```

  - The model folds the current subject id into the record before asking it (`holdSubject(held, undefined, subjectId)`). This is the "registry's subject history" taken in its strongest form, its latest entry included. It is what the subject atom's build does on every one-entry node, and it closes P-19: a record read raw is `None` there and would serve `X`'s seed to `Y`.
  - Rejected: the record read raw. On P-19 that is a cross-subject leak by construction, so the model would be a strawman.
  - Rejected: a model that treats `One(id)` plus an `undefined` subject as a departure. That changes the base's own behaviour on P-14 and P-28 (it fails closed where the base serves), so it is a different rule, not a merge.
  - `Spent` is persistent in the model, as in the base, so a subject spend is never undone by a later read whose folded record no longer spends.
- **D-10: the verdict criterion, stated so the test shows it.**
  - **V (decisive):** for every observation of every row, the base's `(served value, announcements so far)` equals the model's `(served, cumulative announce)`, with the model's state threaded per question per registry from `Open`. Part (b) computes `disagreeing`, the titles of the rows with at least one differing observation. Each entry names its row and the first differing observation's index and inputs.
    - **Redundant if and only if `disagreeing` is empty.**
  - **C (diagnostic, recorded, not decisive):** over all observations of all rows, collect the input tuple `(held, subjectId, seededFor, answered, answeredYet)`, where `answeredYet` means an earlier observation of this question in this registry had `answered`. Part (b) computes `collisions`, the pairs of observations with equal tuples and different base outputs.
    - A non-empty `collisions` list means no rule whose only per-question state is "answered yet" can reproduce the base, whatever its formula. ADR-QD-226 records it either way.
  - Both lists are asserted as literals, `expect(disagreeing).toEqual([...])` and `expect(collisions).toEqual([...])`. The literals are the observed lists at the base. Because the probe is new, the first run fixes them; this is recording, not amending an expectation. Plan 1's summary quotes both.
  - Rejected: "redundant" judged by reading the code or by the 103/104 rows alone. Reading is the roadmap's stated reason for the probe. The existing rows were written for the base's two records, and none of them reads a question after a `reset` with no subject written, which is exactly where the records can part.
- **D-11: characterisation literals, and what a surprising base value means.**
  - Part (a)'s expected outputs are written from the rule in ADR-QD-217 as amended, as literal seeds or "none" and literal announcement counts.
  - If a row reads otherwise on the base, Plan 1 corrects that new row's literal to the observed base value and records the difference in `113-PROBE.md`. This is not an amendment of an existing expectation.
  - **Exception:** if an observed base value serves a seed to a defined subject whose id differs from `seededFor`, that is a live defect against INV-QD-022 and BEH-QD-845.
    - Plan 1 records it in `113-PROBE.md`, stops, and the orchestrator reports it.
    - This phase does not fix it (roadmap: "Live defect: no"). It goes to Deferred with a proposed phase.
- **D-12: the probe is green on the base in both branches.** Part (a) is a characterisation and part (b) asserts the observed lists, so the file passes at the base.
  - In Branch R it must still pass, unedited, at every later commit: `disagreeing` stays `[]` and so does whatever `collisions` was.
  - In Branch N it is the evidence ADR-QD-226 cites.
- **D-13: recording the verdict, and the granularity limit.** Plan 1 writes `113-PROBE.md` in the phase dir with:
  - the matrix, each row's observations as `(held, subjectId, seededFor, answered) → base out / model out`;
  - the two lists;
  - the verdict line, either "REDUNDANT" or "NOT REDUNDANT", and which branch the following plans take;
  - the limit: the model is stepped per test observation, not per registry build (a subject change rebuilds `read` twice, ADR-QD-217(d)).
    - A disagreement is still sound, because the base's own output at that read differs from the model's.
    - "Redundant" holds over this matrix only. That is why Branch R also requires every existing seed row unedited and a mutation floor (D-22, D-23).
  - Show the verdict check failing once: a scratch edit of the model's spend line to `false`, run, record the failing text, then revert. Show one characterisation row failing once: a scratch literal flip, run, record, revert. Both go in `113-RED-EVIDENCE.md`.
- **D-14: the forecast. This is not the verdict.** Reading the code at `f4f034ff` predicts **NOT REDUNDANT**.
  - **Disagreement.** On P-13, the base spends the seed: the standing is `Held` and the subject reads `undefined` after the `reset`. The model serves it: `One(X)` folded with `undefined` is `One(X)`, which does not spend a seed for `X`. P-20 and P-30 are expected to disagree for the same reason.
  - **Collision.** P-13 (base: none) and P-14 or P-28 (base: seed) are expected to present the same tuple: `(One(X), undefined, X, false, false)`.
  - **What the collision means.** The standing's `Held` carries one fact the record cannot: this question was read, in this registry, while its own subject was held. That fact survives a `reset`, which the record does not see as an event. A `reset` is not a write, and ADR-QD-217 rejected taking the registry's `onNodeRemoved` slot.
  - **What the forecast does not mean.** No row is expected to serve a seed to another defined subject. The records are expected to part only on "a `reset` and then no subject written", which no provider takes, because every provider commit writes the subject.

### Area 2: Branch N, not redundant: the recorded decision (SADM-01, SADM-04)

- **D-15: the plan list for Branch N.**
  1. **113-01:** the probe (D-06..D-13), `113-PROBE.md` and `113-RED-EVIDENCE.md`. Test file and phase-dir files only.
  2. **113-02:** the records (D-16, D-17). Spec and planning files only. `pnpm check:pr < /dev/null` must be green, with the gate-10/11/12/13 lines quoted in the summary.
  - Nothing in `packages/*/src`, `AGENTS.md`, `scripts/` or `stryker.react.mjs` changes. Verify at the close that `git diff <base> -- packages/react/src packages/core/src AGENTS.md scripts stryker.react.mjs .changeset` is empty.
- **D-16: ADR-QD-226, "The seed's standing and the registry's subject record stay two" (wording at Claude's discretion).**
  - **Context:** the review's reading, ADR-QD-217(c)'s split, and note 1.5's residual.
  - **Decision:** both stay. The standing's `Unclaimed`/`Held` split is load-bearing on the rows `disagreeing` names.
  - **Evidence:** the probe's two literal lists and the rows behind them, quoted from `113-PROBE.md`.
  - **Alternatives rejected:**
    - (i) Merge anyway and accept the behaviour change on the disagreeing rows. A deepening may not move behaviour. On P-13 it would serve a seed to a registry whose subject reads `undefined` after a defined subject was seen, which ADR-QD-217's "never after its own subject leaves" excludes.
    - (ii) Make the record see a `reset`. It needs `onNodeAdded`/`onNodeRemoved`, the single public slots ADR-QD-217 already refused to take.
    - (iii) Read `One(id)` with an `undefined` subject as a departure. It fails closed on P-14 and P-28, where the base serves, so it is a behaviour change with its own owner question, not this phase's.
  - **Consequences:** none in code. The residual is restated as two residuals: the one both records share (P-17, P-18) and the one only the standing closes (P-13, P-20, P-30).
  - Cite ADR-QD-217, 149, 039 and 195/199. If `collisions` is non-empty, quote its finding that no "answered yet"-only rule exists, not just this model.
  - Update `spec/decisions/index.yaml`.
- **D-17: the other records for Branch N.**
  - **ADR-QD-217:** a dated note (revision 1.8): "(c)'s split re-checked against the record in ADR-QD-226 and kept; the residual of note 1.5 is now pinned by the probe". No other text changes.
  - **BEH-QD-845:**
    - its residual paragraph gains, with a dated note, the second residual: "a question read while its own subject was held, and read again after a `reset` with no subject written, has its seed spent; one never read before the `reset` still serves it";
    - its Tests list gains the probe file.
  - **INV-QD-022's Enforcement** gains the probe file.
  - **`spec/traceability.md`:** a new row for the probe file (BEH-QD-845, INV-QD-022, ADR-QD-226), a new ADR-QD-226 row, and an amended row 280.
  - **CCR-QD-506 row** (`spec/README.md`): "Unused: BEH-QD-868, BEH-QD-869, BEH-QD-870, BEH-QD-871, BEH-QD-872, INV-QD-459, INV-QD-460". No new behaviour or invariant exists to number, and BEH-QD-845 is restated instead.
  - **`.planning/REQUIREMENTS.md`:** SADM-01 and SADM-04 complete, and SADM-02 and SADM-03 marked "Superseded (ADR-QD-226: the probe found the records not redundant)". Done in the phase-close bookkeeping, not in a source plan.
  - **No changeset:** no package changes. **No mutation or coverage run:** no `src` file is touched (WX-05 is vacuous). `113-CLOSE.md` records the empty `src` diff as its evidence.
  - Rejected: spending BEH-QD-868 on a new behaviour that says "the two records stay two". That is a decision, not an observable behaviour, and BEH-QD-845 already owns the observable part.

### Area 3: Branch R, redundant: the merge (SADM-02, SADM-03, SADM-04)

- **D-18: the plan list for Branch R.**
  1. **113-01:** the probe (as in Branch N; `disagreeing` is `[]`).
  2. **113-02:** the mutation and coverage base (D-23), then the admission rule test-first (D-19, D-20, and the new admission table in `SeedStanding.test.ts`; that table is red until the code lands in the same plan). Then the source change.
     - The probe, every row in `SeededQuestion.test.ts`, `SubjectAtom.test.ts`, `QadiProvider.seed.test.tsx` and `RegistryOwner.test.ts`, and `SeedStanding.test.ts`'s `holdSubject`, `spendsSeed` and record-property rows all pass **unedited**.
     - The old standing tests remain and are expected to fail to compile once `stepSeed`/`stepSeedIn` change. To keep the plan green, 113-02 lands only after OA-1..OA-3 are answered and folds their moves in. If the owner declines any of them, see each fallback.
  3. **113-03:** the mutation and coverage close, `pnpm circular`, and the doc comments in `SeedStanding.ts`, `SubjectAtom.ts`, `SeededQuestion.ts` and `stryker.react.mjs`'s header.
  4. **113-04:** the records (D-24) and the changeset (D-25).
- **D-19: the per-question state is `SeedStanding = "Open" | "Spent"`, and one function admits a seed.**
  - `SeedStanding.ts` keeps the record (`SubjectsHeld`, `heldNone`, `holdSubject`, `spendsSeed`), unchanged and with its rows unedited.
  - It replaces `open`, `fromStanding`, `stepSeed` and `stepSeedIn` with one exported `admitSeed(held, standing, observation): SeedStep`, whose cells are exactly D-09's model.
  - It is dispatched by a table indexed by the standing (`Readonly<Record<SeedStanding, …>>`, AGENTS.md §5a's third form, as today). The `Open` row asks the record (with the current id folded in), then the answer.
  - `SeedObservation` and `SeedStep` are unchanged.
  - **Reconciling SADM-03's wording.** It says "`SubjectsHeld` and the subject arms of `stepSeedIn` are deleted", while SADM-02 says "the registry's subject history alone decides".
    - The record is the subject history, so it stays.
    - What is deleted is the per-question subject state: `Unclaimed`/`Held`, `open`'s subject cells, and `stepSeedIn` as a composition of two machines.
    - ADR-QD-226 states this reading.
  - Rejected: deleting `SubjectsHeld`. Nothing would be left to decide whose seed it is, which contradicts SADM-02.
  - Rejected: a boolean `answeredYet`. "Spent" is the spec's term across BEH-QD-845 and INV-QD-317, it is set by a subject spend too, and the house prefers closed literal unions (ADR-QD-217(c) rejected flags).
  - Rejected: renaming the file to `SeedAdmission.ts`. The file still holds a seed's standing. A rename edits the `stryker.react.mjs` list, ADR/BEH/INV source lines and the test's import, for a name.
  - Rejected: moving the record's fold into `SubjectAtom.ts`. The pure rule stays in the pure, mutation-gated module, and `SubjectAtom.ts` stays the store.
- **D-20: `read` calls `admitSeed`, and `SeedState.standing` starts `"Open"`.**
  - The order in `read` is unchanged: `live`, subject, record, computed, `answered`, `seededIn`, step, announce, serve.
  - `makeSeededQuestion`'s `heldIn` input stays. `SubjectAtom.ts` and `QadiAtoms.ts` are untouched except doc comments that name `stepSeedIn`.
  - ADR-QD-217(d)'s subscribed subject read stays: it is what rebuilds `read` on a change the computation answers with an equal `Initial`.
- **D-21: no new house-style rule.** The record's write stays in `SubjectAtom.ts`'s `fold`, and the per-question state stays closure-private.
- **D-22: the seed tests that must pass unedited, and what happens if one does not.**
  - **Unedited:**
    - all of `SubjectAtom.test.ts`;
    - every row of `SeededQuestion.test.ts` (581 lines);
    - `QadiProvider.seed.test.tsx`;
    - `RegistryOwner.test.ts` RO1..RO25;
    - Phase 104's `QadiProvider.subject.test.tsx` and the `awaitingSubject` rows;
    - the probe;
    - `SeedStanding.test.ts`'s `holdSubject` (27+1), `spendsSeed` (4+1) and record-property (3) tests.
  - **Moved, with the owner's approval:** the `stepSeed` rows, the `stepSeed` property and the `stepSeedIn` rows (OA-1..OA-3).
  - **If any unedited row fails after the merge, the merge is not behaviour-preserving, whatever the probe said.** The source commit is reverted, the phase falls through to Branch N, and the failing row is quoted in ADR-QD-226 as the evidence. The row is never edited (WX-06).
- **D-23: mutation, coverage and circular.**
  - Copy `112-mutation.mjs` to `113-mutation.mjs`. There is one group: report `reports/mutation-react/mutation.json`, files `SeedStanding.ts` and `SeededQuestion.ts`, and `RENAMED` empty.
  - The invocation is the same at the base and the close: `pnpm exec stryker run stryker.react.mjs --mutate packages/react/src/SeedStanding.ts,packages/react/src/SeededQuestion.ts < /dev/null`.
  - `SeedStanding.ts` keeps ADR-QD-217's floor: no surviving and no uncovered mutant. `SeededQuestion.ts` may not fall below its base (88.16 at Phase 112's close; re-read at the base). A drop is closed with a test, never re-baselined.
  - Coverage is judged on uncovered counts, as in Phase 112 D-22: `pnpm exec vitest run packages/react/ --coverage.enabled --coverage.include='packages/react/src/**' --coverage.exclude=packages/react/src/index.ts --coverage.reporter=json-summary --coverage.reportsDirectory=reports/113-coverage-<base|close> < /dev/null`. The react total stays at least 90%.
  - `pnpm circular`: no import edge is added (`SeededQuestion.ts` already imports `SeedStanding.ts`). Record the verdict.
  - No bench: `@qadi/react` has none, and the change removes a branch per build of `read`.
- **D-24: the records for Branch R.**
  - **ADR-QD-226, "One seed-admission rule: the registry's subject history":**
    - it amends ADR-QD-217(c): the standing is `Open | Spent`, the record decides whose seed it is, and the split argument of (c) predates revision 1.3;
    - it holds the probe's evidence, the SADM-03 wording reconciliation (D-19), the owner's answers to OA-1..OA-3 with dates (or the fallbacks taken), and the mutation and coverage tables.
  - **ADR-QD-217** revision 1.8 note pointing to 226. **ADR-QD-149**'s 2026-11-28 amendment gets a dated note ("`Open` or `Spent`").
  - **BEH-QD-845** and its Source and Tests lines, **INV-QD-022**'s Source and Enforcement, and **INV-QD-317**'s Source are restated with dated notes.
  - **New ids** (wording at Claude's discretion):
    - BEH-QD-868: whose seed a registry may read is decided by the subject history it has held, its current subject included, and nothing per question;
    - BEH-QD-869: per question per registry, a seed is spent once and announced at most once, by the client's first own answer for the seed's subject;
    - INV-QD-459: a seed's admission is a function of the registry's record, its current subject id, the seed's subject id and whether the question is spent;
    - INV-QD-460: `Spent` is absorbing, and a record that spends a seed spends it for every later read.
  - Unused: BEH-QD-870, 871 and 872, named in the CCR-QD-506 row.
  - **Traceability:** rows 280, 311, 368, 693 and 797 updated; new rows for the new ids, ADR-QD-226 and the probe file. `spec/decisions/index.yaml` updated.
  - **`stryker.react.mjs`'s header** (29, 41): the wording, with the list unchanged.
  - **`.planning/REQUIREMENTS.md`:** SADM-01..04 complete at the phase close.
- **D-25: changeset for Branch R.** One `@qadi/react` **patch**, `.changeset/react-one-seed-admission-rule.md`: "Whose hydration seed a registry may read is decided by one rule, the subjects the registry has held; nothing a consumer observes changes." The roadmap names a patch when code lands, and Phase 112 set the precedent for a package-private change. It is not Breaking, so there is no upgrade-guide entry.

### Area 4: Both branches

- **D-26: Breaking verdict: not Breaking in either branch.** No export, type a consumer can name, payload byte, event, metric or render sequence changes.
  - Branch N changes no package. Branch R changes package-private modules only.
  - Verify that `git diff <base> -- packages/react/src/index.ts packages/react/package.json spec/overview.md packages/react/test/surface.test.ts` is empty. In Branch R, also check that `node scripts/surface-diff.mjs` at the close equals the base (954 at Phase 112's close).
  - Rejected: a Breaking minor. Nothing public moves.
- **D-27: SADM-04's budgets.**
  - `MODULE_STATE_BUDGET` stays `{ DeveloperSignals.ts: 1 }`, and AGENTS.md §13's note on `SubjectAtom.ts`'s module-scope `const` `WeakMap` stays word for word. The record is unchanged in both branches. The per-question state is a closure `WeakMap`, not module scope.
  - `DECISION_READ_BUDGET` is unchanged: `SeedStanding.ts` holds no `AsyncResult` token, and `read`'s one `isInitial` stays where it is.
  - `HYDRATION_SEAM_BUDGET` is unchanged: no planner or emitter moves.
  - Each plan that edits `packages/react/src` runs `node scripts/check-house-style.mjs < /dev/null` and records `[module-state]`, `[decision-read]` and `[hydration-seam*]` (none expected).
- **D-28: the probe's titles** carry no ADR id, plan label or phase number. The existing "(ADR-QD-217)" title suffix predates WX-07 and is not copied.

## Owner approvals needed (orchestrator asks once)

**Unconditional: none.** Branch N moves no existing expectation. The probe is a new file whose literals are recorded, not amended (D-10, D-11).

**Conditional: three, and they apply only if the probe's verdict is REDUNDANT (Branch R).** If the verdict is NOT REDUNDANT, none of the three is asked, and the phase closes per D-15..D-17.

The orchestrator should ask all three once, together, after Plan 1 records a REDUNDANT verdict, or ahead of Plan 1 marked "only if the probe says redundant". The planner plans each fallback unless an approval is recorded.

- **OA-1 (only if REDUNDANT): `SeedStanding.test.ts`'s `stepSeed` cell table moves into the admission table.** Recommended answer: **approve ("Move the cells into the admission table")**.
  - **File:** `packages/react/test/SeedStanding.test.ts`, describe "stepSeed, one row per cell (ADR-QD-217)".
  - **Old:**
    - 30 `it.each(rows)` rows titled "%s, subject %s, seed %s, answered %s", each expecting `stepSeed(standing, { subjectId, seededFor, answered })` to equal `{ next, announce }` with `standing`/`next` drawn from `Unclaimed | Held | Spent`. Example: `["Held", undefined, x, false, "Spent", false]` and `["Unclaimed", undefined, x, true, "Spent", true]`;
    - the row "an id differing from the seed's only in case is another subject", expecting `stepSeed("Held", { subjectId: X, seededFor: x, answered: false })` to equal `{ next: "Spent", announce: false }`.
  - **New:**
    - the describe and its 31 tests are deleted;
    - each cell's case moves into one `admitSeed` table with a record column (`None` where the old row started `Unclaimed` with no subject seen, `One(x)` where it started `Held`, the record a write would leave where the old row's subject differs) and the standing `Open | Spent`;
    - every `announce` value is unchanged, and `next` maps `Unclaimed`/`Held` to `Open`;
    - the case row becomes "an id differing from the seed's only in case spends it" against `admitSeed`, with the same `{ Spent, false }`.
  - **Why it needs the owner:** pinned rows are deleted and their expectations restated in a new vocabulary.
  - **Fallback:** keep `stepSeed` as a package-private, test-only-reachable function beside `admitSeed`, with its 31 rows unedited. ADR-QD-226 records it as a residual. This keeps a second table SADM-03 wants gone, so it is the worse design, which is why approval is recommended.
- **OA-2 (only if REDUNDANT): the `stepSeed` sequence property is restated over `admitSeed`.** Recommended answer: **approve**.
  - **File:** same file, describe "stepSeed over any sequence of observations (ADR-QD-217)", test "once Spent, every later step is Spent and never announces".
  - **Old:** over `stepSeed` from any of `Unclaimed | Held | Spent`, returns `true`, meaning no step after `Spent` is non-`Spent` or announces.
  - **New:** the same property and title over `admitSeed`, from `Open | Spent`, with an arbitrary record per step. The expected value, the property holding for 200 runs, is unchanged.
  - **Why it needs the owner:** the function and the start states of a pinned property change.
  - **Fallback:** as OA-1, the property stays over the kept `stepSeed`, and a twin is added over `admitSeed`.
- **OA-3 (only if REDUNDANT): `SeedStanding.test.ts`'s `stepSeedIn` rows are deleted, and their cases move into the admission table.** Recommended answer: **approve**.
  - **File:** same file, describe "stepSeedIn, the record before the table (ADR-QD-217)". It has 10 rows, each with its old expectation `{ next, announce }`:
    - "Changed spends from Unclaimed" → `{ Spent, false }`;
    - "Changed spends silently when answered" → `{ Spent, false }`;
    - "One of another id spends" → `{ Spent, false }`;
    - "One of the seed's id steps by the table: held" → `{ Held, false }`;
    - "One of the seed's id steps by the table: answer" → `{ Spent, true }`;
    - "None steps by the table: nothing seen" → `{ Unclaimed, false }`;
    - "None steps by the table: another subject" → `{ Spent, false }`;
    - "Changed with no seed steps by the table" → `{ Unclaimed, false }`;
    - "One of another id with no seed steps by the table" → `{ Unclaimed, false }`;
    - "Spent stays Spent" → `{ Spent, false }`.
  - **New:** the describe is deleted, because `stepSeedIn` is deleted. Each row's `(record, observation)` becomes an `admitSeed` row with the standing column reduced to `Open | Spent`:
    - every `announce` is unchanged;
    - `Held` and `Unclaimed` become `Open`;
    - "None steps by the table: another subject" keeps `{ Spent, false }` through the folded current id (D-09);
    - the titles drop "by the table", since there is one rule.
  - **Why it needs the owner:** pinned rows and titles are deleted.
  - **Fallback:** none that keeps `stepSeedIn`, because SADM-03 names it for deletion. If OA-3 is declined, Branch R stops before 113-02, and the phase closes per Branch N with ADR-QD-226 recording "redundant, merge declined by the owner".

### Claude's Discretion

- The probe file's name and its describe and row titles (D-06), within WX-07.
- The exact shape of the harness's observation record and of the `disagreeing`/`collisions` entries (D-10), provided they name the row and the observation index.
- The wording of ADR-QD-226, the dated notes, and (Branch R) BEH-QD-868/869 and INV-QD-459/460.
- In Branch R, the order of rows in the admission table, and whether the record column is written as tagged literals or through `holdSubject` calls (literals preferred, as the existing tables are).

</decisions>

<code_context>
### Owner answers (2026-12-02)

The orchestrator asked once, on 2026-12-02, before planning. All three are conditional: they apply only if the probe says the two records are redundant (Branch R). If the probe says the records are not redundant (Branch N), they go unused.

- **OA-1: "Approve (Recommended)".** The 31 rows of "stepSeed, one row per cell" move into an `admitSeed` table with a record column. Every `announce` value is kept. `Unclaimed` and `Held` become `Open`.
- **OA-2: "Approve (Recommended)".** "Once Spent, every later step is Spent and never announces" is re-run over `admitSeed`, starting from `Open|Spent`.
- **OA-3: "Approve (Recommended)".** The 10 rows of "stepSeedIn, the record before the table" are deleted. Their cases move into the admission table, with every `announce` value unchanged.

## Existing Code Insights

### Reusable Assets
- `SeededQuestion.test.ts`'s `pendingQuestionOf`, `questionOf`, `decisionIn`, `makeRegistry` with an `afterEach` dispose, and `unobserved` (unmount plus a 30 ms real sleep under `it.live`) are the probe's harness. Copy them; do not export them from that file.
- `SubjectAtom.test.ts` shows each record path on a bare registry, including two initial entries, `reset`, `batch`, `refresh` and two atom sets. Its rows are the probe's guide for writing the record's expected tags.
- `SeedStanding.ts`'s `holdSubject` and `spendsSeed` are the reference model's only imports from `src`, so the model rests on the shipped fold.
- `hydrationRechecksTotal` with `Metric.value` deltas is how the existing rows count announcements.
- `112-mutation.mjs` (the scorer, `compare` and `coverage`, judged on uncovered counts) is Branch R's model for `113-mutation.mjs`.

### Established Patterns
- Characterisation first, then the change. A new test's literals are recorded at the base, and an existing expectation moves only with the owner's approval (Phases 109-112 OA items, ADR-QD-217's own two moves).
- Conditional phases close as recorded decisions with an ADR and a CCR whose row names every unused reservation (`_WAVE18-CONTEXT.md` D6/D7, WX-02).
- AGENTS.md §5a's third dispatch form, a `Record` indexed by a key the code wrote, is the standing's table today and stays the form in Branch R.
- A seed spent by a subject is spent silently. Only the client's own first answer for the seed's subject announces (ADR-QD-217(e), (g)).

### Integration Points
- **Branch N:**
  - `packages/react/test/SeedRecordAgreement.test.ts` (new);
  - `spec/decisions/226-*.md` (new) and `217-*.md` (note);
  - `spec/decisions/index.yaml`;
  - `spec/behaviors/19-hydration.md` (BEH-QD-845);
  - `spec/invariants.md` (INV-QD-022 Enforcement);
  - `spec/traceability.md`;
  - `spec/README.md` (the CCR-QD-506 row);
  - `.planning/REQUIREMENTS.md` (at the close).
- **Branch R adds:**
  - `packages/react/src/SeedStanding.ts` (`SeedStanding`, `admitSeed`; the old step and composition deleted);
  - `packages/react/src/SeededQuestion.ts` (`read`'s step call, `SeedState`'s start, the header);
  - `packages/react/src/SubjectAtom.ts` (doc comment only);
  - `packages/react/test/SeedStanding.test.ts` (OA-1..OA-3);
  - `stryker.react.mjs` (header only);
  - `spec/decisions/149-*.md` (note);
  - INV-QD-317;
  - `.changeset/`.
- Phase 114 (core) does not touch `@qadi/react`, so nothing downstream depends on which branch this phase takes.

</code_context>

<specifics>
## Specific Ideas

- The source review is `.planning/phases/_WAVE18-REVIEW.html`, candidate 5. Its claim, "the record appears to cover every subject case the standing covers", was found by reading. The roadmap's own evidence line says so, which is why D7 makes the probe the gate.
- Reading the code found the one place the two records can part. `AtomRegistry.reset` empties the kept-alive subject node without a write. Afterwards the subject reads `undefined`, the registry's record still says `One(X)`, and each question's standing still says whatever its last read saw:
  - a question that had seen `X` (`Held`) spends its seed when re-granted and read;
  - a question that never had (`Unclaimed`) serves it.
  No function of the record and the observation alone can give both answers. That is D-14's forecast and the reason for the collision diagnostic in D-10.
- Reading also found the two-entry path (P-19). There the record is blind (`None`, no build) and the standing is not: it spends `X`'s seed for `Y`. A merged rule must therefore fold the current subject id into the record (D-09), or it would leak across subjects. The forecast says this part merges cleanly; only the reset rows part.
- Note 1.5's residual proper (P-17, P-18) is a gap both records share: both are blind there. It is not evidence either way, and ADR-QD-226 restates it as such.

</specifics>

<deferred>
## Deferred Ideas

- Whether a `reset` with no subject written should count as a departure for every question, so P-14 and P-28 would also spend. That would make the records redundant by changing behaviour (fail closed where the base serves). It needs its own owner decision and phase, and it touches ADR-QD-217's refusal of the registry's `onNodeRemoved` slot.
- Closing the shared residual (P-17, P-18): recording a subject a registry was built with, before anything reads it. That needs a hook at `AtomRegistry.make` or at `reset`, which this library does not own. No provider takes the path.
- A live defect, if D-11's exception fires: it goes into its own phase, with a regression test written on the base.
- Retitling existing test titles that carry "(ADR-QD-217)". They predate WX-07, and this phase does not retitle them (D-28).

</deferred>
