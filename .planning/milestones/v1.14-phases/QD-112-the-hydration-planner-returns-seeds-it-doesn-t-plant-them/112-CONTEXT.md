# Phase 112: The hydration planner returns seeds; it doesn't plant them - Context

**Gathered:** 2026-12-02. This was a smart discuss in autonomous mode. Every decision below was made autonomously on 2026-12-02, under the owner's standing instruction of 2026-11-22: "do not ask me, you are in the autonomous mode. always pick the most complete and clean solutions not the simplest. we don't care about the complexity. Qadi should be very clean". It also follows D8 in `.planning/phases/_WAVE18-CONTEXT.md`. Compatibility was never the tiebreaker.

There are three exceptions. Three of the choices would change how existing characterisation or regression tests read or what they assert, and changing a pinned expectation is the owner's call (WX-06). They are **not** decided here. They are listed under "Owner approvals needed (orchestrator asks once)" at the end of the decisions, each with a fallback the planner plans when no approval is recorded.
**Status:** Ready for planning (three items await the owner; each has a planned fallback)

<domain>
## Phase Boundary

**No live defect.** This is a deepening (review rank 4). Nothing a consumer observes changes: no export, no type a consumer can name, no payload byte, no seed, no count, no report, no order of either, and no question `asked()` lists after `hydrateDecisions`. ADR-QD-206 calls the planner pure, and it is not. The planner is package-private and called once per hydration, so no public path repeats the side effect.

**The problem.** `planHydration(seedFor, payload, subject)` is handed the atom set's seed lookup and, for every verified entry, calls `seedFor(policy, resource).hold(seed)` inside the planning loop (`HydrationEngine.ts:652`). With the library's lookup (`QadiAtoms.ts:309-315`, `(policy, resource) => book.open({ policy, resource }).seed`) that one line performs every side effect hydration has:
- `book.open` admits a book entry the first time a question is seen: `MutableHashMap.set` and `order.push` (so `asked()` grows), and, past `maxTrackedQuestions`, `signal()`, which makes the atom set's scheduler fork one deferred sweep (`QuestionBook.ts`'s `admit`);
- the book's `build` calls `makeSeededQuestion`, which allocates the question's grant atom, its computing atom and its reader;
- `hold` mints a fresh `SeedGrant` and writes it into the question's own `seeds` `WeakMap` (`SeededQuestion.ts:177`, `268-272`).

So planning the same payload twice plants two seeds, and the plan's own doc comment says so (`HydrationEngine.ts:576-578`: "a plan is not a read"), as does BEH-QD-803 ("planning the same payload twice plants two seeds. The plan golden gives it a recording lookup"). The plan's `initialValues` field is the result of those holds, so the plan golden can see a seed only through `test/support/hydrationPlan.ts`'s recording lookup double.

**A correction to the brief.** The seed `WeakMap` planning writes is the per-question `seeds` map in `SeededQuestion.ts`, keyed by `SeedGrant`. `SubjectAtom.ts`'s module-scope `WeakMap` is the registry's record of the subjects it has held (ADR-QD-217, AGENTS.md §13). Planning never touches it, and neither does this phase.

**What this phase does.**
- `planHydration(payload, subject)` takes no lookup and returns the verified seeds as values, `[question, seed]` pairs, beside its events. Planning opens nothing, allocates no atom and holds nothing.
- `hydrateWith` is the one place that opens a question, holds its seed and emits: it plans, opens and holds every planned seed in plan order through the lookup, then emits, then returns the pairs.
- The recording lookup double is deleted. The plan golden asserts seeds as values, through its adapter alone.
- A test written on the phase base is RED there: planning one payload twice opens a book entry and holds two seeds.

**Constraints that are findings (roadmap; not re-decided):** ADR-QD-206 rejected a planner module, so no new file (HSEED-04). `HYDRATION_SEAM_BUDGET` and its AGENTS.md §13 table stay unchanged, and `[hydration-seam-calls]` must still find both calls in each entry point's own body. `hydrateDecisions → atoms.hydrate → hydrateWith` is the hop that keeps the seed slot private (ADR-QD-039/080), and it stays. The drop vocabulary is not merged (ADR-QD-152/183/206; `_WAVE18-CONTEXT.md` "do not reopen").

The code was read at HEAD `4c550163`, after Phase 111's completion on `arch-wave-18`, off `main` at `184fcf26`. The phase base is the parent of the first Phase 112 commit. Line numbers are against `4c550163`; re-verify at the base.

**`packages/react/src/HydrationEngine.ts` (777 lines):**
- Header (1-42): "this module fills a slot through `HydrationSeedLookup` and does nothing else with a seed"; "Both entry points are **pure and synchronous**".
- `planDehydration` (436-474): pure already. Untouched.
- `rebuild` (476-477), `entryAgrees` (494-499): unchanged.
- `DehydrationPlan` (561-564), `HydrationPlan` (567-570, `{ initialValues: InitialValues; events }`).
- `planHydration` (572-663): its doc (572-586), signature (587), `refuse` (590-593, `initialValues: []`), the empty-payload exit (614, `{ initialValues: [], events: [] }`), the loop (624-653) whose last line is `seeded.push(seedFor(decoded.success, fields.success.resource).hold(rebuild(fields.success, subject.id)))` (652), and `Seeded({ count: seeded.length })` (659).
- `hydrateWith` (665-705): plans with the lookup (698), then `emitHydrate` (700-703), then returns `plan.initialValues`. Its doc says the lookup is the atom set's closure (686-688).
- `dehydrateDecisions` (727-741), `hydrateDecisions` (772-777): public, untouched.

**`packages/react/src/QadiAtoms.ts` (319 lines):** `book` (238-251), `decision` (253-254, `book.open({ policy, resource }).read`), `hydrate` (305-315), whose comment says "The one place a seed atom is looked up, and it never leaves this closure: `hydrateWith` is handed the lookup, not the atoms."

**`packages/react/src/SeededQuestion.ts` (327 lines):** `SeedSlot` (69-71), `HydrationSeedLookup` (74, `(policy, resource) => SeedSlot`), `seeds` (177), `seed.hold` (267-273). BEH-QD-832 requires `HydrationSeedLookup` to be declared here, beside `SeedSlot`.

**`packages/react/src/QuestionBook.ts` (185 lines):** `AskedQuestion` (59-63), `open` (134-154), `admit` (127-132). Imports nothing local (ADR-QD-037). Untouched.

**Who calls what in `src`:** `planHydration` is called only by `hydrateWith`. `hydrateWith` is called only by `QadiAtoms.hydrate`. `HydrationSeedLookup` is built only in `QadiAtoms.hydrate`. `seed.hold` is called only through the lookup, inside `planHydration`.

**The seam rule today** (`scripts/check-house-style.mjs` 789-824, 1574-1582, 2086-2172):
- `HYDRATION_SEAM_BUDGET`: `HydrationEngine.ts` 8, `HydrationEvent.ts` 3, `SeededQuestion.ts` 2. `HYDRATION_SEAM_TOKEN` counts `planDehydration`, `planHydration`, `emitDehydrate`, `emitHydrate` and `emitRecheck` per line, in non-test `packages/` files. Comments and strings are blanked (ADR-QD-206), so a `{@link planHydration}` in a doc comment does not count.
- `HydrationEngine.ts`'s 8 are: two planner declarations, `planDehydration(` in `dehydrateDecisions`, `planHydration(` in `hydrateWith`, `emitDehydrate` and `emitHydrate` on the import line (70), and one call of each.
- `[hydration-seam-calls]` (2121-2147) blanks comments and finds `^(?:export\s+)?const\s+hydrateWith\b`. The body runs from there to the next line that starts, at column 0, with `(export )?(const|function|interface|type|class)`, and must contain `planHydration(` and `emitHydrate(`. A top-level declaration placed between `hydrateWith` and either call cuts the body and fails the rule.
- `[hydration-seam-names]` requires `planDehydration`, `planHydration`, `dehydrateDecisions` and `hydrateWith` in `HydrationEngine.ts`, and `makeSeededQuestion` in `SeededQuestion.ts`. `[hydration-seam-table]` checks AGENTS.md §13's `| Hydration seam | Count | Why |` table against the budget.

**The tests that read the lookup or the plan's `initialValues` today:**
- `packages/react/test/support/hydrationPlan.ts` (265 lines): `recordingLookup` and `SeedCall` (119-150). `planRecord.hydration(plan, entries, seen)` (241-262) asserts `plan.initialValues.length === seen.length` and `pair[1] === seen[at].held`, then reports each seed from `seen`.
- `packages/react/test/HydrationPlan.test.ts` (568 lines, ADR-QD-206's plan golden, 43 tests): "held byte for byte … Only the imports and the adapter between its two marker lines may follow a change". The adapter is lines 35-43: `hydrate(payload)` builds a `recordingLookup` and calls `planHydration(lookup, payload, alice)`.
- `packages/react/test/HydrationConformance.test.ts` (608 lines): the hydrate side (274-462). Its `hydrated` helper (396-406) calls `hydrateWith` with a `recordingLookup`. The row test (408-431) checks the plan's events through a second `recordingLookup`. Its `seeds` column holds the evaluation ids the lookup held, and `pair[1] === held[at]`.
- `packages/react/test/HydrationEngine.test.ts` (287 lines): `recordingLookup` in "keeps the first subject's entries, counts and reports the rest, and round-trips" (88-121) and "discloses only when the engine is told to include the trace" (126-135). There are inline lookups in "a payload naming no subject yet carrying entries is refused whole, its entries handed back" (152-157) and the ADR-QD-214 describe's `seedLookup` (231-233).
- `packages/react/test/HydrationSeedFields.test.ts` (257 lines): `seedsOf` (100-114), an inline recording lookup feeding the property and the golden.
- `packages/react/test/HydrationEvent.tst.ts:87`: `ReturnType<typeof planHydration>["events"]` is `ReadonlyArray<HydrateEvent>`. This is unchanged.
- `SeededQuestion.test.ts` calls `q.seed.hold(…)` directly on a seeded question. `SeedSlot` does not change, so this file is untouched.

**ADRs read:** 039 (the seed lookup is a closure capability of the atom set; rev 1.1, 1.2), 078 (both directions have one owner; 2026-11-27 note), 080 (closure state, not a side table), 099 (closed `exports`), 103 (a question is opened once), 149 (a question holds its seeds; a registry holds a grant), 152/183 (the drop vocabulary and its buckets), 206 (the plan as the test surface; the seam rule; rejected "a new module for the planners … they need the engine's private seed lookup and codec"), 212 (`HydrationSeedLookup` declared beside `SeedSlot`), 217 (a seed is read only by its own subject; the subjects-held record).

**Spec entries naming the planner's side effect or the lookup:**
- BEH-QD-803 (`19-hydration.md` 1556-1583): "`planHydration` the seeds a call plants", and the paragraph "A plan is not a read of the lookup it is given … planning the same payload twice plants two seeds. The plan golden gives it a recording lookup."
- BEH-QD-832 (1625): the third requirement, that `HydrationSeedLookup` is declared in `SeededQuestion.ts`.
- ADR-QD-206 line 126: "`hydrateWith` with a recording lookup".
- INV-QD-432 (`invariants.md` 5505-): its Implication, "a planner's payload taken without its emitter would embed or seed".
- INV-QD-045 Source (846, 2069-2073): "`planHydration`, called by `hydrateWith`". This stays true.
- `spec/traceability.md` 136 (BEH-QD-803), 788 (`HydrationEngine.test.ts`), 791 (`HydrationPlan.test.ts`), 792 (`HydrationConformance.test.ts`), 804 (`HydrationSeedFields.test.ts`).

</domain>

<decisions>
## Implementation Decisions

### Binding milestone decisions (carried from Waves 15-18 and `_WAVE18-CONTEXT.md`; not re-decided)

- **D-01:** Work only on branch `arch-wave-18`, on the main tree, one phase at a time. No merge, push, tag, release, publish, `changeset version` or version-packages PR (WX-07).
  - Never `git add -A` or `git add .`. Stage paths by name.
  - Never stage these, which are the owner's uncommitted work or tool state: `.planning/config.json`, `.planning/state.json`, `.agents/`, `.codex/`, `assets/`, any `*.iter*.md`, and the untracked `.planning/milestones/**` review iterations.
  - Run every command from the repo root with `< /dev/null`.
  - Run vitest from the root with `--project react` (and `--project core` only if a core file is read by a check; none is edited).
  - In verify commands use `bash -c '…'` or `/usr/bin/grep`, because zsh's `grep` is aliased.
- **D-02:** Use only the reserved records: ARCH-150, ADR-QD-225, CCR-QD-505, BEH-QD-863..867 and INV-QD-457..458. Checked free at `4c550163`: the highest ids in `spec/` are ADR-QD-224, CCR-QD-504, BEH-QD-862 and INV-QD-456. None of the reserved ids, nor ARCH-150, appears anywhere in `spec`, `packages`, `scripts`, `features`, `AGENTS.md` or `.changeset`. The shared reservation file holds CCR 507, ADR 227, BEH 877, INV 462.
  - Never run `node scripts/next-id.mjs`.
  - Name every unused reservation in the CCR-QD-505 row ("Unused: …").
  - Pass `--date 2026-12-02`, or the real edit date, to `scripts/spec-revise.mjs`.
- **D-03 (WX-06):** Every behaviour or type change is preceded by a test written on the phase base: RED there for a change, green for preserved behaviour.
  - This phase's base test is RED (D-16).
  - Every new check is shown failing once. The scratch variant and the failing text are recorded in `112-RED-EVIDENCE.md`.
  - `pnpm circular` is run and its verdict recorded (D-24).
  - `pnpm check:pr < /dev/null` is green at the phase end (WX-01).
- **D-04:** Every commit ends with exactly one trailer, `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. `gsd-tools query commit` writes no trailer, so amend and check it with `%(trailers)`.
  - No D-number, plan-local id, requirement id or phase number may enter shipped source, a test title or a BDD scenario (WX-07). A test title names a property.
- **D-05 (constraints that are findings):**
  - No new file in `packages/react/src` (ADR-QD-206, HSEED-04). `planHydration` stays in `HydrationEngine.ts`.
  - `HYDRATION_SEAM_BUDGET` stays `HydrationEngine.ts: 8`, `HydrationEvent.ts: 3`, `SeededQuestion.ts: 2`. AGENTS.md §13's table and its "Why" text are unchanged. If a count moves anyway, the budget and the table change together in one commit (HSEED-03, WX-04).
  - `hydrateDecisions → atoms.hydrate → hydrateWith` stays, and so does `HydrationTarget`. The drop vocabulary, `PAYLOAD_PRODUCERS`/`PAYLOAD_REASONS`, the buckets and the events are untouched.
  - Nothing from WX-04's list is added: no `as` (including `as const`; a pair gets its tuple type from a contextual annotation), `!`, `any`, `switch`, `Effect.fnUntraced`, `async`/`await`, ambient clock or console, `Record<string, unknown>`, `// Stryker disable`, or module-scope `let`.

### Area 1: The plan is a value (HSEED-02)

- **D-06: `planHydration(payload: unknown, subject: AuthSubject): HydrationPlan`, with no lookup.**
  - The planner decodes, checks the subject, verifies each entry and rebuilds each seed exactly as today. Where it called `seedFor(…).hold(…)`, it now appends `[question, rebuild(fields.success, subject.id)]` to its seeds.
  - Every exit keeps its events byte for byte: the three `refuse` exits, the empty-payload exit with no event, and `Seeded({ count })` with `count` the number of planned seeds.
  - Rejected: keep the lookup parameter but call it lazily or read-only. A planner that still takes the capability can still use it. The type is what makes "planning has no side effect" impossible to break, not a review.
- **D-07: the plan's shape is `{ seeds, events }`, and `initialValues` leaves the plan.**
  - `HydrationPlan` becomes `{ readonly seeds: ReadonlyArray<PlannedSeed>; readonly events: ReadonlyArray<HydrateEvent> }`.
  - `PlannedSeed` is `readonly [question: AskedQuestion, seed: SeededDecision]`. `AskedQuestion` is imported as a type from `QuestionBook.ts`, which imports nothing local, so no cycle can form (D-24).
  - Both are exported in place from `HydrationEngine.ts` for tests and for declaration emission, and kept out of the barrel and the `exports` map (ADR-QD-099), as `HydrationPlan` already is.
  - `initialValues` is what `hydrateWith` returns, not what a plan holds.
  - Rejected: a plan holding a deferred `(lookup) => InitialValues`. The effect would only be postponed, and a function cannot be compared with a literal.
  - Rejected: parallel `questions` and `seeds` arrays. That is two lists to keep aligned by index.
  - Rejected: a `Map` keyed by question. It would merge two entries for one question, changing `Seeded.count` and the number of holds (D-08).
  - Rejected: keeping the field name `initialValues` for pairs that are not initial values.
- **D-08: a planned question is the one `book.open` receives today, and every verified entry is one seed.**
  - The question is `{ policy: decoded.success, resource: fields.success.resource }`. That is the record `QadiAtoms.hydrate` builds today, so `asked()` lists the same questions in the same order after `hydrateDecisions`.
  - Two entries for one question stay two planned seeds and two holds. A registry given both pairs keeps the later grant, as today.
  - Rejected: de-duplicating in the plan. It is a behaviour change (`qadi_hydration_seeded_total` would count fewer) that this phase does not own.
- **D-09: no planner module.** The planner keeps the codec (`decodeEnvelope`, `decodeEntry`, `decodePolicy`, `entryAgrees`, `rebuild`), all module-private (ADR-QD-206). Rejected: moving the planner now that it needs no lookup. It still needs the private codec, so a new module would have to export it, and HSEED-04 forbids it.

### Area 2: `hydrateWith` is the one place that opens, holds and emits (HSEED-02)

- **D-10: `hydrateWith` plans, then opens and holds every planned seed in plan order, then emits, then returns.**
  - Body, in order:
    1. `const plan = planHydration(payload, subject)`;
    2. `const initialValues = plan.seeds.map(([question, seed]) => seedFor(question).hold(seed))`, written inline;
    3. `emitHydrate(plan.events, { dropped: reporterFor(…) })`, unchanged;
    4. `return initialValues`.
  - This keeps today's observable order exactly. Every question is open and every seed is held before any count moves or any reporter runs, because today the holds happen inside the plan and the plan comes before the emit.
  - The opening and holding is written in `hydrateWith`'s own body, with no module-scope helper, so "the one place" is one function body. No top-level declaration is added between `hydrateWith`'s declaration and its two seam calls (`[hydration-seam-calls]`, see code_context).
  - Rejected: emit, then hold. A reporter that reads the atom set (`asked()`, a sweep it triggers) would see a book without the payload's questions, which is a change.
  - Rejected: a `holdSeeds` helper. It makes a second function that opens and holds.
  - Rejected: a lazy iterable as `initialValues`. Holds would be deferred until a provider builds its registry, which moves when `asked()` grows and when a sweep can be signalled.
- **D-11: `HydrationSeedLookup` takes the question: `(question: AskedQuestion) => SeedSlot`.**
  - It stays declared in `SeededQuestion.ts`, directly after `SeedSlot` (BEH-QD-832), which already imports `AskedQuestion` as a type.
  - `QadiAtoms.hydrate` passes `(question) => book.open(question).seed`.
  - The plan carries the question as one value, `book.open` takes it as one value, and the lookup no longer splits it into two arguments to rebuild the same record.
  - Rejected: keep `(policy, resource)`. It restates the book's key at the one call site.
  - Rejected: hand `hydrateWith` the book. The book also has `sweep` and `asked`, which is a wider capability than ADR-QD-039's "the lookup is a closure capability of the atom set".
- **D-12: the closure and the hop stay.** `QadiAtoms.hydrate` stays the one place the lookup is built. Its comment keeps "`hydrateWith` is handed the lookup, not the atoms" and gains that `hydrateWith` alone uses it. `hydrateDecisions` keeps delegating to the target's `hydrate` (ADR-QD-039/080, BEH-QD-792).
- **D-13: the seam rule holds without an edit.**
  - `HydrationEngine.ts` keeps exactly 8 seam tokens: two planner declarations, one `planDehydration(` in `dehydrateDecisions`, one `planHydration(` in `hydrateWith`, the two emitter names on the import line, and one call of each emitter.
  - Every plan that edits `HydrationEngine.ts` runs `node scripts/check-house-style.mjs < /dev/null` after its source commit and records the `[hydration-seam*]` lines (none expected).
  - `PlannedSeed`'s declaration sits above `planHydration`, never between `hydrateWith` and its calls.
- **D-14: no new house-style rule for `.hold(`.** After D-06, the planner's signature cannot reach a slot, and `QadiAtoms.ts` is the only module holding the book. That is held by the type and by closure scope (ADR-QD-039).
  - Rejected: a `SEED_HOLD_BUDGET`. A text rule on `.hold(` would also count `RegistryOwner`'s unrelated `hold()`, and it would restate what the type already decides.
- **D-15: no public surface moves, so the change is not Breaking.**
  - The barrel (`packages/react/src/index.ts` 30-36) names `dehydrateDecisions`, `hydrateDecisions`, `DehydrateOptions`, `DehydratedDecisions`, `DehydratedEntry` and `HydrateOptions` from this module, and nothing else. The `exports` map is `{ ".": … }` alone. `spec/overview.md` names neither planner, plan type nor lookup.
  - `dehydrateDecisions` and `hydrateDecisions` keep their signatures and behaviour.
  - Verify at the close that `git diff <base> -- packages/react/src/index.ts packages/react/package.json spec/overview.md packages/react/test/surface.test.ts` is empty, and that `node scripts/surface-diff.mjs` close equals base (D-25).
  - Rejected: a Breaking minor that publishes the plan. Nothing outside the package needs a plan, and ADR-QD-099/206 keep it package-private.

### Area 3: Tests (HSEED-01, HSEED-03)

- **D-16: the base-first RED test, a new file, `packages/react/test/HydrationPlanHasNoEffect.test.ts`.** The name is at Claude's discretion; it names the property.
  - Written on the phase base, with an adapter between two marker lines. The adapter is the only part a later plan may edit (the `HydrationPlan.test.ts` convention). Every expectation is a literal.
  - The book is a real `makeQuestionBook` whose `build` returns a handle `{ seed: { hold } }`, with `hold` counting into a record of evaluation ids. The lookup mirrors `QadiAtoms.hydrate` line for line: on the base `(policy, resource) => book.open({ policy, resource }).seed`, after D-11 `(question) => book.open(question).seed`. That line is in the adapter.
  - **Test 1, "planning one payload twice opens no question and holds no seed".** Plan a one-entry payload twice: on the base through `planHydration(lookup, payload, alice)`, after through `planHydration(payload, alice)`. Expect `book.asked()` `[]` and holds `[]`.
    - RED on the base: `asked()` holds the `HasRole` question and the holds are two ids.
    - Also expect the two plans to be `deepStrictEqual` (a plan is a value). On the base each pair carries a distinct atom, so this is RED too.
  - **Test 2, "hydrateWith opens each planned question and holds each planned seed once".** One `hydrateWith(lookup, payload, alice)` gives `asked()` with one question and holds `["e1"]` (literal ids). Green on both sides.
  - **Test 3, "every planned seed is held before any drop is reported".** A payload with one good and one malformed entry, and an `onDropped` that reads `book.asked()` and the holds. Expect the good entry's question and seed already there. Green on both sides, and it pins D-10's order.
  - **Test 4, "only hydrateWith opens the atom set's questions".** Through a real `makeQadiAtoms(…)` and the public `hydrateDecisions`: `atoms.asked()` grows by the payload's questions. Green on both sides.
  - Record test 1's failing text on the base in `112-RED-EVIDENCE.md`, then green at the commit that lands D-06/D-10.
- **D-17: the plan golden changes only its adapter, and the recording lookup double is deleted (HSEED-03).**
  - `test/support/hydrationPlan.ts` loses `recordingLookup` and `SeedCall`, and its header's "recording `HydrationSeedLookup`" sentence.
  - `planRecord.hydration(plan, entries)` reads `plan.seeds` and reports `{ from, tag, subjectId, policyTag, resource? }` from each `[question, seed]`, the same record type and the same keys as today. The `from` index is still matched by evaluation id and asserted to exist.
  - The two consistency checks that compared `initialValues` with what the lookup saw go, because neither side exists any more (listed under OA-3 for visibility).
  - The event serializer, its entry-identity check and its exact key-set check are unchanged.
  - `HydrationPlan.test.ts`: only the imports and the adapter (`hydrate = (payload) => planRecord.hydration(planHydration(payload, alice), entriesOf(payload))`) change. Every expected row stays byte for byte, so all 43 tests hold their values. The one title change is OA-3.
- **D-18: tests read a seed's content from the plan, and drive `hydrateWith` only through a real atom set (OA-1, OA-2; fallbacks below).**
  - What a seed holds (its tag, evaluation id, subject, disclosure, mark, fields, and its question's policy and resource) is the planner's work, so a test reads it from `planHydration(payload, alice).seeds`.
  - What `hydrateWith` does (counts, reports, one pair per planned seed, the questions it opens) is read from a real atom set: `makeQadiAtoms(layer)` through `hydrateDecisions` or `atoms.hydrate`, `atoms.asked()`, and, where a held seed must be seen, a registry built from the returned pairs, read with no subject. `SeededQuestion.test.ts`'s "reads the seed while the subject is unknown" shows that a seedless-subject read serves the seed; re-verify it on the base before relying on it.
  - After this phase no test hand-writes a `HydrationSeedLookup` except the RED test's book-backed one (D-16), which mirrors the library's own.
  - Files: `HydrationConformance.test.ts`'s hydrate side (OA-1), `HydrationEngine.test.ts` and `HydrationSeedFields.test.ts` (OA-2).
  - Rejected: keep hand-written lookups for `hydrateWith`. A double that returns `[atom, decision]` makes the pair's value the decision, which the real slot never does (it returns an opaque grant). The tests would then pin a shape the library does not have.
- **D-19: type pins, positive only.**
  - In `packages/react/test/HydrationEvent.tst.ts` beside the planners' events pin, or in a file at Claude's discretion:
    - `Parameters<typeof planHydration>` is `[payload: unknown, subject: AuthSubject]`;
    - `HydrationPlan["seeds"]` is `ReadonlyArray<PlannedSeed>`;
    - `Parameters<HydrationSeedLookup>` is `[question: AskedQuestion]`.
  - No negative `toBeCallableWith` pin is added, so `NOT_CALLABLE_PIN_BUDGET` and its AGENTS.md table are unchanged. If the planner finds a negative pin is the only way to state one fact, it adds the budget row and the AGENTS.md row in one commit, with a positive twin (AGENTS.md §6).
- **D-20: every new check is shown failing once, on a reverted scratch edit.** Record the command, the failing text and the revert in `112-RED-EVIDENCE.md`.
  - (a) `hydrateWith` emits before holding. D-16 test 3 fails.
  - (b) `hydrateWith` holds every planned seed but the last. The conformance pair-count column fails, and so does D-16 test 2 on a two-entry variant.
  - (c) `planHydration`'s `Seeded.count` is taken from something other than the planned seeds. The plan golden fails.
  - (d) The `planHydration(` call is moved into a new top-level helper that `hydrateWith` calls. `[hydration-seam-calls]` fails ("`hydrateWith` does not call `planHydration`").
  - (e) Each D-19 pin is seen failing against a wrong type.

### Area 4: Measurement (WX-05)

- **D-21: mutation.**
  - Copy `111-mutation.mjs` to the phase dir as `112-mutation.mjs`. One group: report `reports/mutation-react/mutation.json`; files `HydrationEngine.ts`, `QadiAtoms.ts` and `SeededQuestion.ts`; `BASE_ABSENT` and `RENAMED` empty.
  - `FRESH_REQUIRED` is `HydrationEngine.ts` and `QadiAtoms.ts`. `SeededQuestion.ts` gains only a type.
  - Invocation, identical at base and close: `pnpm exec stryker run stryker.react.mjs --mutate packages/react/src/HydrationEngine.ts,packages/react/src/QadiAtoms.ts,packages/react/src/SeededQuestion.ts < /dev/null`.
  - No file's score may fall. A drop is closed with a test, never re-baselined. `SeededQuestion.ts`'s known survivors are in the seed precedence (ADR-QD-155) and are measured, not credited.
  - `stryker.react.mjs`'s standing `mutate` list is unchanged. Rejected: adding `QadiAtoms.ts` or `SeededQuestion.ts` to it. ADR-QD-206 kept `SeededQuestion.ts` out for its known survivors, and this phase does not reopen that.
- **D-22: coverage, judged on uncovered counts from the start.**
  - Invocation, selected by path: `pnpm exec vitest run packages/react/ --coverage.enabled --coverage.include='packages/react/src/**' --coverage.exclude=packages/react/src/index.ts --coverage.reporter=json-summary --coverage.reportsDirectory=reports/112-coverage-<base|close> < /dev/null`.
  - `112-mutation.mjs coverage compare` judges each touched file on the uncovered count (`total - covered`) of each measure, which must be at most the base's. It prints the percentages for reading only.
  - This is fixed at plan time. Phase 111 had to change its rule mid-phase, after a shrinking denominator read as a loss.
  - The react total stays at least 90%.
- **D-23: no bench gate.**
  - Hydration runs once per page, not per evaluation. No ADR carries a re-measure clause for it, and `packages/react` has no bench.
  - The change replaces one inline call per seed with one pair allocation and one later call.
  - Rejected: building a hydration bench for this phase. It would measure a once-per-page path with no decision attached to the number.
- **D-24: `pnpm circular`.** One import edge is added, `HydrationEngine.ts → QuestionBook.ts` (`import type`). `QuestionBook.ts` imports nothing local, so no cycle can form. `HydrationEngine.ts` still imports nothing from `QadiAtoms.ts` or `QadiProvider.tsx` (its header's promise). Record the verdict.
- **D-25: surface.** Run `node scripts/surface-diff.mjs snapshot <phase dir>/112-surface-base.json --phase-base <base>` after `pnpm build`, and again at the close. The two must be equal (954 exports at Phase 111's close; re-read at the base).

### Area 5: Records

- **D-26: a new ADR-QD-225, "The hydration planner returns seeds; it does not plant them".**
  - Chosen over amending ADR-QD-206 alone, because this phase makes several decisions with rejected alternatives: the plan's shape (D-07), one seed per entry (D-08), the order in `hydrateWith` (D-10), the lookup's parameter (D-11), no hold rule (D-14), the test seams (D-18), no bench (D-23) and the owners' answers.
  - It cites ADR-QD-206, 039, 080, 099, 149 and 212 as standing. It quotes the owner's answers to OA-1..OA-3 with their dates, or records the fallbacks taken. It holds the mutation and coverage tables.
- **D-27: dated amendment notes.**
  - ADR-QD-206: the plan is now free of side effects as well as of counts and reports. The "recording lookup" in "Each property has one seam" is superseded per OA-1's answer. The planner-module rejection stands, for the codec's sake.
  - ADR-QD-149: a seed is held only by `hydrateWith`, never while planning.
  - ADR-QD-212: `HydrationSeedLookup` takes the question; it is still declared beside `SeedSlot`.
  - ADR-QD-039: a note that the closure lookup now takes one question, with the guarantee unchanged.
  - ADR-QD-078: a note on its 2026-11-27 note, that `hydrateWith` holds what `planHydration` plans.
  - Update `spec/decisions/index.yaml`.
- **D-28: the other records.**
  - The CCR-QD-505 row.
  - BEH-QD-863..867 and INV-QD-457..458, homed in `spec/behaviors/19-hydration.md` and `spec/invariants.md`. Exact wording is at Claude's discretion. They cover:
    - BEH-QD-863: `planHydration` takes a payload and a subject only, and returns the verified seeds as `[question, seed]` values beside its events, one per verified entry, in payload order.
    - BEH-QD-864: planning has no effect. Planning a payload any number of times opens no question, holds no seed, writes no count, calls no reporter, and returns equal plans.
    - BEH-QD-865: `hydrateWith` is the one place that opens a question and holds its seed. It holds every planned seed once, in plan order, through the atom set's lookup, before it emits, and returns one pair per planned seed.
    - BEH-QD-866: the atom set's seed lookup takes the question the plan names, and only `QadiAtoms.hydrate` builds it.
    - BEH-QD-867: a seed's content is asserted on the plan, and `hydrateWith` through a real atom set (per OA-1/OA-2's answers).
    - INV-QD-457: a hydration plan is a value; planning changes nothing outside its return.
    - INV-QD-458: every seed a registry is granted through hydration was planned, and was held once by `hydrateWith`.
  - Name any unused id in the CCR row.
  - Restate in place, with dated notes:
    - BEH-QD-803: "the seeds a call plants" becomes "the seeds a call plans", and the paragraph "A plan is not a read of the lookup it is given …" is replaced by a pointer to BEH-QD-864;
    - BEH-QD-832's third requirement: shape unchanged in wording, and the lookup's parameter is noted;
    - INV-QD-432's Implication ("embed or seed" becomes "embed"; seeding is `hydrateWith`'s alone);
    - BEH-QD-802's and BEH-QD-804's "Pinned by" lists, if any title moves.
  - Traceability: rows 136, 788, 791, 792 and 804 updated; new rows for the new ids and for the D-16 test file.
  - Source doc comments are restated in the same commits as the code: `HydrationEngine.ts`'s header, `HydrationPlan`'s and `planHydration`'s docs ("a plan is not a read" goes), `hydrateWith`'s doc, `QadiAtoms.hydrate`'s comment, `HydrationSeedLookup`'s doc, and `stryker.react.mjs`'s covering-test list (the D-16 file added).
- **D-29: changeset.** One `@qadi/react` **patch**, `.changeset/react-hydration-plan-returns-seeds.md`: "Planning a hydration payload no longer opens questions or holds seeds; `hydrateDecisions` opens and holds them once, after the payload is verified. No export, payload, seed, count, report or order changes." It is not Breaking (D-15), so there is no upgrade-guide entry.

## Owner approvals needed (orchestrator asks once)

**Owner answers, recorded 2026-12-02 (asked once by the orchestrator through AskUserQuestion):**

- **OA-1, 2026-12-02:** "Approve (Recommended)". Approved: `HydrationConformance.test.ts` reads its seeds from the plan and drives `hydrateWith` through a real atom set; the `pair[1] === held[at]` identity check is removed. The fallback (a file-local recording lookup) is not taken.
- **OA-2, 2026-12-02:** "Approve (Recommended)". Approved: the named `HydrationEngine.test.ts` tests and `HydrationSeedFields.test.ts`'s `seedsOf` read seeds from the plan and drive `hydrateWith` through a real atom set; the pair-atom identity checks and the pair-count check are removed. The fallback (file-local lookups) is not taken.
- **OA-3, 2026-12-02:** "Retitle (Recommended)". Approved: the `HydrationPlan.test.ts` row is retitled "an entry's resource is planned with its policy" with its expected value unchanged, and the adapter's two lookup checks go. The fallback (keep the title) is not taken.

These are not decided here. Each changes what an existing characterisation or regression test asserts, though no literal expected value changes. The planner plans the stated fallback unless the owner's approval is recorded before planning.

- **OA-1: `HydrationConformance.test.ts`'s hydrate side reads its seeds from the plan and drives `hydrateWith` through a real atom set (D-18).** Recommended answer: **approve ("Read seeds from the plan; drive a real atom set")**.
  - File: `packages/react/test/HydrationConformance.test.ts`, describe "hydrateWith: a plan becomes counts and reports". It has 11 tests:
    - the nine table rows:
      - "a payload that is not an envelope still counts one drop, with no entries";
      - "a payload of another subject with no entries still counts one drop";
      - "a payload of another subject with one entry counts one drop and hands the entry back";
      - "a payload of another subject with many entries counts one drop per entry and hands them all back";
      - "a payload whose subject is nested past the bound counts one drop and hands the entry back";
      - "malformed entries are counted per entry, announced once, and the good entry is still seeded";
      - "entries with an undecodable policy are counted per entry, announced once, and the good entry is still seeded";
      - "entries nested past the bound are counted per entry and announced once, with nothing seeded";
      - "the entries seeded are counted as seeded and nothing is announced";
    - "inside each report its reason and every earlier one are counted and the seeded entries are not yet";
    - "a throwing reporter changes neither the seeds nor a count, and is named under onDropped once".
  - Old:
    - `hydrateWith` is called with the support's `recordingLookup`;
    - the `seeds` column (`[]`, `["m1"]`, `["n2"]`, `[]`, `["s1", "s2"]`; `["x1"]` in the throwing-reporter test) is "the evaluation id of each decision the lookup was asked to hold";
    - each row also asserts `pairs.length === seeds.length` and `pair[1] === held[at]`, the returned pair's value being the very decision the lookup held.
  - New:
    - the same literals, now "the evaluation id of each seed the plan returned", read from `planHydration(row.payload, alice).seeds` in the adapter that already reads the plan's events;
    - `hydrateWith` is driven through a real atom set (`makeQadiAtoms`, which this file already builds for the re-check side), which gives `pairs.length === row.seeds.length`, `atoms.asked()` equal to the planned questions, and, through a registry built from the pairs with no subject, each planned question reading the last seed planned for it;
    - `pair[1] === held[at]` is removed, because a real slot's pair holds an opaque grant;
    - the throwing-reporter test compares `asked()` and the registry reads of the loud and the quiet run, where it compared the lookup's records;
    - the file header's "`hydrateWith` with a lookup that records what it seeded" is restated.
  - Counts, reports and events are unchanged in every row.
  - Why it needs the owner: a pinned column changes its source and one identity assertion is replaced.
  - **Fallback:** a file-local recording lookup in `HydrationConformance.test.ts`, not in `support/`. Every assertion is kept, and only the plan-events adapter call changes. HSEED-03 is met literally (the support double is deleted). ADR-QD-225 records the file-local double as a residual.
- **OA-2: `HydrationEngine.test.ts` and `HydrationSeedFields.test.ts` read seeds from the plan and drive `hydrateWith` through a real atom set (D-18).** Recommended answer: **approve ("Seeds from the plan; hydrateWith through a real atom set")**.
  - `packages/react/test/HydrationEngine.test.ts`, "keeps the first subject's entries, counts and reports the rest, and round-trips". BEH-QD-804 pins this title, and it stays.
    - Old: `pairs[0][0] === calls[0].atom` and `pairs[1][0] === calls[1].atom`; `pairs[0][1]` a `SeededAllow` with `"e1"` and `"Withheld"`; `pairs[1][1]` a `SeededDeny` with `"e2"` and `"Withheld"`; `calls.map(policy._tag)` `["HasPermission", "HasRole"]`; resources `undefined` and `{ id: "doc-1" }`; no pair holding `"e3"`.
    - New: the same tags, ids, disclosures, policy tags, resources and absent `"e3"`, read from the plan's `[question, seed]` pairs. Through a real atom set: seeded count +2, drops `[]`, two pairs, and `asked()` listing the `HasPermission` question and then the `HasRole` one with `{ id: "doc-1" }`.
    - The two pair-atom identity assertions are removed.
  - Same file, "discloses only when the engine is told to include the trace": `pairs[0][1].disclosure._tag` `"Disclosed"` becomes the plan's one seed's `disclosure._tag`, `"Disclosed"`.
  - Same file, "a payload naming no subject yet carrying entries is refused whole, its entries handed back": the inline lookup is replaced by a real atom set. The values are unchanged (`pairs.length` 0, mismatch count +1, the one drop literal).
  - Same file, describe "a disclosed trace keeps the undetermined mark (ADR-QD-214)": `seedLookup` is removed.
    - "carries the mark through a payload of version 3 and hydrates it" and "writes no mark when the trace is withheld" read the seed from the plan. The values are unchanged: `trace.undetermined` `true`, and `"Withheld"`.
    - "refuses a payload of version 2, 4 or none, whole" goes through a real atom set. The values are unchanged: `pairs.length` 0 and reasons `["UnsupportedPayloadVersion"]`.
  - `packages/react/test/HydrationSeedFields.test.ts`, `seedsOf`, which feeds "PROPERTY: every wire field the payload discloses reaches the seed" and that file's golden, reads `planHydration(payload, alice).seeds`. Its `expect(pairs).toHaveLength(held.length)` is removed.
  - Why it needs the owner: assertions on the pair a lookup returned are removed or re-sourced in regression tests.
  - **Fallback:** each of these tests keeps a file-local lookup. The recording one used by the first two tests is inlined into `HydrationEngine.test.ts`, and every assertion is unchanged.
- **OA-3: the plan golden's one title, and its adapter's two lookup consistency checks (D-17).** Recommended answer: **approve ("Retitle; drop the lookup checks")**.
  - `packages/react/test/HydrationPlan.test.ts`, row title "an entry's resource is handed to the seed lookup with its policy" becomes "an entry's resource is planned with its policy". Its expected value is unchanged (`{ from: 0, tag: "SeededAllow", subjectId: "u1", policyTag: "HasRole", resource: { id: "d1" } }`, `Seeded` 1). The file holds its table byte for byte, titles included, so a title edit needs the owner.
  - `packages/react/test/support/hydrationPlan.ts`, `planRecord.hydration`: `assert.strictEqual(values.length, seen.length)` and `pair[1] === seen[at].held` are removed. Neither a lookup nor `initialValues` remains on a plan. Every other row of the 43 is unchanged.
  - **Fallback:** the title stays. It still reads true end to end, because `hydrateWith` hands the plan's question to the lookup. ADR-QD-225 notes the wording. The consistency checks go either way, because their subject no longer exists.

### Claude's Discretion

- The names `PlannedSeed` and `seeds`, and the D-16 file's name.
- Whether D-19's pins live in `HydrationEvent.tst.ts` or a new `HydrationPlan.tst.ts`.
- The layer the real atom sets use in D-18 (`EvaluationServicesNone` with `EvaluationIdLive`, as the conformance file's re-check side does, or the smallest layer that builds).
- The exact wording of the new BEH and INV entries, and of the restated doc comments.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `makeQuestionBook` is generic and free of `effect/reactivity`, "testable with plain objects" (its header). D-16 builds a real book around a counting `hold` without an atom runtime.
- `makeQadiAtoms`, `hydrateDecisions` and `atoms.asked()` already give a test the real lookup without reaching it (ADR-QD-039). `HydrationConformance.test.ts`'s re-check side already builds real atom sets.
- `SeededQuestion.test.ts`'s `decisionIn` and its "reads the seed while the subject is unknown" show how to read a held seed back through a registry built from `initialValues`.
- `planRecord`'s event serializer (entry identity, exact key sets) carries over unchanged.
- `111-mutation.mjs` (the scorer, `compare`, `fresh`, and `coverage` judged on uncovered counts) is the model for `112-mutation.mjs`. Phase 111's bench tools are not needed (D-23).

### Established Patterns
- Characterisation files hold their expected tables byte for byte, and only an adapter between marker lines changes (`HydrationPlan.test.ts`'s own header; Phase 111 D-17). Changing a pinned assertion or title has needed the owner (Phase 110 OA-1/OA-2, Phase 111 OA-1/OA-2).
- Package-private names exported in place for tests and declaration emission, out of the barrel and the closed `exports` map (ADR-QD-099, ADR-QD-206).
- Closure capability over side table: the atom set builds the lookup in its own closure and hands it to the engine (ADR-QD-039 rev 1.1, ADR-QD-080).
- Standing house-style budgets checked both ways, with AGENTS.md tables changed only together with them.

### Integration Points
- `packages/react/src/HydrationEngine.ts`: `PlannedSeed`, `HydrationPlan`, `planHydration`, `hydrateWith`, the header, and the `AskedQuestion` type import.
- `packages/react/src/SeededQuestion.ts`: `HydrationSeedLookup`'s parameter and doc.
- `packages/react/src/QadiAtoms.ts`: `hydrate`'s lookup line and comment.
- Tests: the new D-16 file; `test/support/hydrationPlan.ts`; `HydrationPlan.test.ts` (adapter, OA-3); `HydrationConformance.test.ts` (OA-1); `HydrationEngine.test.ts` and `HydrationSeedFields.test.ts` (OA-2); one `.tst.ts` (D-19).
- Spec: `spec/behaviors/19-hydration.md`, `spec/invariants.md` (INV-QD-432 plus the new 457/458), `spec/traceability.md`, `spec/decisions/{039,078,149,206,212,225}-*.md`, `spec/decisions/index.yaml`, `spec/README.md` (the CCR-QD-505 row).
- `stryker.react.mjs` header (covering tests only), `.changeset/`.
- Phase 113 depends on this phase's settled `HydrationEngine.ts`, `SeededQuestion.ts` and `QadiAtoms.ts`. This phase leaves `SeedStanding.ts`, `SubjectAtom.ts`, `read`'s seed rule and `SeedSlot` untouched, so 113's surface (the seed-admission rule) does not move.

</code_context>

<specifics>
## Specific Ideas

- The source review is `.planning/phases/_WAVE18-REVIEW.html`, candidate 4. Its sentence "planning a payload twice plants two seeds" is the engine's own doc comment (`HydrationEngine.ts:576-578`) and BEH-QD-803's. Both admitted the effect, and neither pinned it as wanted.
- Reading the code found that the side effect is wider than "opens a book entry and holds a seed". Past capacity, planning signals the atom set's sweep scheduler, and a first-time question allocates its three atoms. D-16's book-backed lookup observes the opens and holds. The rest follows from them, because each happens only inside `book.open` or `hold`.
- Reading the tests found that the hand-written lookups return `[atom, decision]`, so the pair's value was the decision. The library's slot returns `[grantAtom, SeedGrant]`, an opaque grant (ADR-QD-149). Tests that read `pairs[i][1]` as a seed pinned a shape the library never produces. That is why D-18 reads seeds from the plan.
- The phase moves where an effect happens, not whether it happens. Every count, report, seed and question `hydrateDecisions` produces is the same, in the same order (D-10), and D-16's test 3 is the order's pin.

</specifics>

<deferred>
## Deferred Ideas

- Phase 113: one seed-admission rule (`SeedStanding.ts`, `SubjectAtom.ts`, `read`). It is untouched here.
- Adding `QadiAtoms.ts` or `SeededQuestion.ts` to `stryker.react.mjs`'s standing list. This phase measures them for itself (D-21) and does not reopen ADR-QD-206's exclusion.
- Existing test titles that carry ids: "dehydrateDecisions and hydrateWith: both directions through the engine (ARCH-51)", "a refused payload is always counted (INV-QD-045, ARCH-60)", "dehydrate never throws (INT-03)" and "a seed keeps every disclosed wire field (BEH-QD-556, INV-QD-333)". They predate WX-07, and this phase does not retitle them. A later hygiene change may.
- De-duplicating repeated questions in a payload (D-08). It would be a behaviour change with its own count consequence. Raise it only if a server is found sending duplicates.

</deferred>
