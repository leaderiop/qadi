# Phase 113: One seed-admission rule, not two state machines - Pattern Map

**Mapped:** 2026-12-02
**Files analyzed:** 27 (Branch N: 10, Branch R adds 17)
**Analogs found:** 25 / 27 (the two phase scripts `113-PROBE.md` and `113-RED-EVIDENCE.md` follow Phase 112 shapes; no analog for "ADR closing as keep-as-is", see the end)

All analog paths below are git-tracked (`git ls-files` checked for the three react files and `LeafRowAgreement.test.ts`; the phase scripts live under `.planning/phases/QD-112-…/`, tracked). Line numbers are at HEAD `f4f034ff`; re-verify at the phase base.

## File Classification

| New/Modified File | Branch | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|---|
| `packages/react/test/SeedRecordAgreement.test.ts` (new) | both | test (probe + model comparison) | event-driven (atom graph reads) | `packages/react/test/SeededQuestion.test.ts` 196-224, 365-531 (harness); `packages/core/test/LeafRowAgreement.test.ts` (literal rows + agreement shape) | exact (harness) / role-match (agreement) |
| `113-PROBE.md`, `113-RED-EVIDENCE.md` | both | planning evidence | n/a | `112-RED-EVIDENCE.md` | exact |
| `113-mutation.mjs` | R | script | batch | `112-mutation.mjs` | exact |
| `113-structure.mjs`, `113-characterisation-audit.mjs` | R (optional N) | script | batch | `112-structure.mjs`, `112-characterisation-audit.mjs` | exact |
| `spec/decisions/226-*.md` (new) | both | spec (ADR) | n/a | `spec/decisions/225-…md` | exact |
| `spec/decisions/217-*.md`, `149-*.md` | both (217) / R (149) | spec (dated note) | n/a | 217's own 1.3/1.5/1.7 Change History entries | exact |
| `spec/decisions/index.yaml` | both | config | n/a | entry for ADR-QD-225 (line 729) | exact |
| `spec/behaviors/19-hydration.md` (BEH-QD-845; R: 868/869) | both | spec | n/a | BEH-QD-863..867 | exact |
| `spec/invariants.md` (INV-QD-022; R: 317, 459, 460) | both | spec | n/a | INV-QD-457/458 | exact |
| `spec/traceability.md` rows 280, 311, 368, 693, 797 + new | both | spec | n/a | rows 797-806 | exact |
| `spec/README.md` CCR-QD-506 row | both | spec | n/a | CCR-QD-505 row (line 442) | exact |
| `packages/react/src/SeedStanding.ts` | R | utility (pure rule) | transform | itself, lines 38-160 | exact |
| `packages/react/src/SeededQuestion.ts` | R | service (atom) | event-driven | itself, 102-110, 215-269 | exact |
| `packages/react/src/SubjectAtom.ts` | R (doc only) | store | event-driven | itself | exact |
| `packages/react/test/SeedStanding.test.ts` | R | test (tables) | transform | itself, 33-111, 180-208 | exact |
| `stryker.react.mjs` (header only), `.changeset/react-one-seed-admission-rule.md`, `.planning/REQUIREMENTS.md` | R / both | config | n/a | Phase 112's changeset and header edits | role-match |

## Pattern Assignments

### `packages/react/test/SeedRecordAgreement.test.ts` (test, atom-graph reads)

**Analog:** `packages/react/test/SeededQuestion.test.ts`. Copy its helpers, do not export them.

**Imports** (lines 1-26): `@effect/vitest` `assert, describe, it`; `Effect`, `Layer`, `Metric`, `AsyncResult`, `Atom`, `AtomRegistry` as `effect/...` namespaces; `afterEach` from vitest; `makeSeededQuestion` from `../src/SeededQuestion.ts`; `makeSubjectAtom` from `../src/SubjectAtom.ts`; `SeededAllow` from `../src/SeededDecision.ts`; `hydrationRechecksTotal` from `@qadi/core`. The model additionally imports `holdSubject, spendsSeed, heldNone` and types `SubjectsHeld, SeedObservation` from `../src/SeedStanding.ts`.

**Registry per scenario, disposed in `afterEach`** (27-51):
```ts
const registries: Array<AtomRegistry.AtomRegistry> = [];
const makeRegistry = (options?: Parameters<typeof AtomRegistry.make>[0]) => {
  const registry = AtomRegistry.make(options);
  registries.push(registry);
  return registry;
};
afterEach(() => { for (const registry of registries.splice(0)) registry.dispose(); });
```

**Answering runtime** (38-73): `Atom.runtime(EvaluationServicesNone)`, `questionOf` builds `makeSubjectAtom()` then `makeSeededQuestion({ policy, resource: undefined, runtime, subject, heldIn, report, live: () => () => {} })`; `decisionIn` reads `registry.get(q.read)` and returns the value iff `AsyncResult.isSuccess`.

**Never-answering runtime and seed fixtures** (196-224):
```ts
const neverAnswering = Atom.runtime(Layer.merge(
  Layer.merge(EvaluationServicesNone, Layer.succeed(AttributeResolver, { resolve: () => Effect.never })),
  EvaluationIdLive));
const seedForX = new SeededAllow({ evaluationId: "ex", subjectId: makeSubjectId("x"), durationMillis: 0, obligations: [], disclosure: { _tag: "Withheld" } });
const pendingQuestionOf = () => { const { atom: subject, heldIn } = makeSubjectAtom(); /* makeSeededQuestion({ policy: goodStanding, runtime: neverAnswering, … }) */ return { q, subject }; };
```

**Drive a subject change** (227-235): `makeRegistry({ initialValues: [q.seed.hold(seedForX), [subject, x]] })`, `registry.mount(q.read)`, `registry.set(subject, y)`, then `decisionIn`.

**Nothing reads the question (P-08..P-10)** (365-371, 373-385): `unobserved(unmount)` is `unmount(); yield* Effect.sleep("30 millis")` under `it.live`; then `registry.set(subject, y); registry.set(subject, x); registry.mount(q.read)`.

**Reset plus re-grant (P-13..P-16, P-20..P-22)** (419-436, 483-510, 513-530):
```ts
const [grantAtom, grant] = q.seed.hold(seedForX);
if (!Atom.isWritable(grantAtom)) return assert.fail("the grant atom is writable");
const registry = makeRegistry({ initialValues: [[grantAtom, grant], [subject, x]] });
registry.reset();
registry.set(grantAtom, grant);   // the host's re-grant
```
P-14 and P-28 analog is 483-495 (subject written with nothing reading, `reset`, re-grant); P-16 is 497-510; P-22 is 449-462.

**Refresh (P-12)** 438-447: `registry.refresh(subject); assert.strictEqual(registry.get(subject), x)`.

**Two registries, one atom set (P-31, P-36)** 464-481 and 351-363. **Announcement counting (P-25, P-33, P-36)** 284-296: `const rechecks = () => Effect.runSync(Metric.value(hydrationRechecksTotal)).count` and deltas.

**Second atom set on one registry (P-28..P-30):** no question-level analog; the record-level analog is `SubjectAtom.test.ts` 192-209 (`makeSubjectAtom()` twice, `registry.set(first.atom, x)`, `second.heldIn(registry)`). Build two `makeSeededQuestion`s, each with its own set's `subject`/`heldIn`.

**Two initial entries for the subject atom (P-18..P-20):** `SubjectAtom.test.ts` 42-50 ("a registry given two initial subjects is not built by a read…") and 174-180; pass `[subject, y], [subject, y]` in `initialValues`.

**Derived copy (P-32) and batch (P-11):** `SubjectAtom.test.ts` 83-94 uses `Atom.batch(() => { … })`. No existing test writes a `keepAlive` copy of the subject atom; build it in the probe with `Atom.keepAlive` over a writable copy (no analog).

**Reading seeds back through `hydrateDecisions` / `currentDecision`** (the context's other harness option): `HydrationConformance.test.ts` 428-442, helper `hydrated`:
```ts
const atoms = makeQadiAtoms(EvaluationServicesNone);
const initialValues: InitialValues = [[atoms.subject, undefined], ...run.value];
const served = AtomRegistry.make({ initialValues });
… currentDecision(served.get(atoms.decision(question.policy, question.resource)))?.evaluationId
```
Use it only if a scenario needs a real atom set; D-07 builds the graph by hand.

**Reference-model table and the disagreement list (part b)** analog: `packages/core/test/LeafRowAgreement.test.ts` 1-60. Its header says rows are "written out", no expectation computed from the code under test, readers are named adapters, rows are a typed `interface …Row { name; …; outcome }`. Copy that shape: one typed `Scenario` row, a pure `admitModel` beside the real reads, and `expect(disagreeing).toEqual([...])`, `expect(collisions).toEqual([...])` with literals. The same style of comparison also exists in `DecisionAgreement.test.ts` and `SinkCodecAgreement.test.ts` (core); read them only if the first is not enough.

**Rules from AGENTS.md for this file:** `it.live`/async is allowed in tests (as `SeededQuestion.test.ts` does); no module-scope `let`, no `as`, no `any`; titles state a property and carry no ADR id, plan label or phase number (D-28; do not copy the "(ADR-QD-217)" suffix at line 226).

---

### `packages/react/src/SeedStanding.ts` (Branch R; utility, pure transform)

**Analog:** the file itself.

**Keep unchanged** (record, with its rows unedited): `SubjectsHeld` 98-101, `heldNone` 104, `heldChanged` 106, `learned`/`learn` 109-118, `holdSubject` 128-133, `spends`/`spendsSeed` 135-145.

**Delete:** `open` 63-79, `fromStanding` 81-85, `stepSeed` 88-89, `stepSeedIn` 153-160. `SeedObservation` 42-49, `SeedStep` 52-55 and `spentSilently` 57 stay.

**Dispatch form to keep** (AGENTS.md §5a third form, already in the file, 30-33 and 81-85):
```ts
const fromStanding: Readonly<Record<SeedStanding, (observation: SeedObservation) => SeedStep>> = {
  Unclaimed: open("Unclaimed"),
  Held: open("Held"),
  Spent: () => spentSilently,
};
```
Branch R shape: `type SeedStanding = "Open" | "Spent"`; `Record<SeedStanding, (held: SubjectsHeld, o: SeedObservation) => SeedStep>`; `Spent: () => spentSilently`; `Open` applies D-09's cells, folding with `holdSubject(held, undefined, subjectId)` then `spendsSeed(…, seededFor)`. The no-seed cell and the answered cell reuse `open`'s lines 68-70 and 77 (`answered ? spentSilently : …`; `{ next: "Spent", announce: true }`). The "subject is checked before the answer" rule (header 19-21) stays in the doc comment.

---

### `packages/react/src/SeededQuestion.ts` (Branch R; atom, event-driven)

**Analog:** itself. Edits are four lines of code plus doc comments.

**State start** 215-222: `const created: SeedState = { standing: "Unclaimed" };` becomes `"Open"`. `SeedState` (102-110) keeps its closure `WeakMap<AtomRegistry, SeedState>`; do not move it to module scope.

**The one call site** 245-250, replaced by `admitSeed(held, state.standing, {…})`; the observation literal is unchanged:
```ts
const step = stepSeedIn(held, state.standing, {
  subjectId: current?.id, seededFor: seeded?.subjectId, answered });
state.standing = step.next;
```
**Order of `read` that must not change** (225-268): `get.addFinalizer(live())`, `get(subject)`, `heldIn(get.registry)`, `get(computed)`, `answered`, `seededIn`, step, announce via `emitRecheck`, serve iff `step.next !== "Spent" && seeded !== undefined`. Doc comments naming `stepSeedIn` (also `SubjectAtom.ts` header 28-32, `makeSeededQuestion`'s `heldIn` comment 169-173) are reworded.

---

### `packages/react/test/SeedStanding.test.ts` (Branch R; test, tables)

**Analog:** itself.

**Moves (owner's answers OA-1..OA-3 of 2026-12-02, approved):**
- 33-83 (`rows` plus the case row): becomes the `admitSeed` table. Keep the typed tuple style (24-31), adding a `held: SubjectsHeld` column and the standing as `"Open" | "Spent"`; `it.each(rows)` with the title format at 71-72. Case row: 78-82 becomes "an id differing from the seed's only in case spends it".
- 85-111, "once Spent, every later step is Spent and never announces": same property and title over `admitSeed`, starting `FastCheck.constantFrom<SeedStanding>("Open", "Spent")`, an arbitrary record per step (reuse the `id` arbitrary from 211).
- 180-208 (`inRows`, ten rows) are deleted; each case folds into the admission table, `Held`/`Unclaimed` becoming `Open`, every `announce` unchanged.

**Unedited:** `holdRows` 120-161, `spendRows` 163-178, the three record properties 210-259, and the header's note that this file covers `SubjectAtom.ts`.

---

### Phase scripts (Branch R; batch)

- **`113-mutation.mjs`, copy of `112-mutation.mjs` (289 lines).** Header documents the exact Stryker line (base and close identical), `record base|close`, `compare`, `fresh`, then coverage. Edits: line 7's `--mutate` becomes `packages/react/src/SeedStanding.ts,packages/react/src/SeededQuestion.ts`; constants 24-33 (`GROUPS` with one group, `reports/mutation-react/mutation.json`, `RENAMED = {}`, `BASE_ABSENT = []`, `FRESH_REQUIRED` to `SeedStanding.ts`; `COVERED`, `FLOOR = 90`). Keep the rule "compare exits 1 when a close score is below base; a tie passes; no static mutant credited" and the uncovered-count judgement for coverage. `112-mutation.mjs` also refuses a dirty `packages` tree at `record base` (lines ~44-48).
- **`113-structure.mjs`, copy of `112-structure.mjs`:** counts by exact pattern, `--at <rev>`, `--check tokens` judged against `phase_base` with `async/await/switch/untraced/any/let/nonnull` at 0 in src. Re-point its file list to the three react files.
- **`113-characterisation-audit.mjs`, copy of `112-characterisation-audit.mjs`:** byte comparison with `phase_base`; admitted edits are only the owner's three answers. For 113 the only edited test file is `SeedStanding.test.ts`; every other file under `packages/react/test` and `features` must stay byte-identical (this is D-22).
- **`113-RED-EVIDENCE.md`:** copy `112-RED-EVIDENCE.md`'s sections: `phase_base: <sha>`, "Base suites" table (command, exit, result), "Bases recorded beside this file", "Reserved ids", then one "Scratch" subsection per red shown (D-13: model spend line flipped to `false`; one characterisation literal flipped).

---

### Spec records

**ADR-QD-226** analog `spec/decisions/225-…md`: Document Control table (lines 3-13: Document ID `QADI-ADR-226`, Revision, Effective Date, Status `Accepted — amends ADR-QD-217` for Branch R, or `Accepted` for Branch N, Change History), then `## Context`, `## Decision`, `## Alternatives rejected` (bullet per rejected alternative, 110-130, which Branch N's D-16 (i)-(iii) copy), `## Effect modules checked` (table: Module / Name / Verdict, 136-142), `## Consequences` (opens "**What a caller observes is unchanged.**", then "**What stands.**", 144-). Branch N keeps the same sections with a Decision of "both stay".

**ADR-QD-217 revision 1.8** analog: its own Change History line style, e.g. `1.5 (2026-11-28): dated note: the gap's code review; …; the residual is pinned … (CCR-QD-496)` and `1.7 (2026-11-28): dated note: …(CCR-QD-496)`. Notes read `N.M (date): dated note: <one clause> (CCR-QD-NNN)`; newest first, joined by `<br>`. Same for ADR-QD-149's 2026-11-28 amendment (Branch R) and ADR-QD-225's own `1.2 … (CCR-QD-505)`.

**index.yaml** (729-732): `- id: "ADR-QD-225"`, `file: "225-….md"`, `title: "…"`, `status: "Accepted — amends …"`. Add the 226 block after it.

**CCR-QD-506 row**, analog `spec/README.md` line 442 (CCR-QD-505): `| CCR-QD-505 | 2026-12-02 | <every changed file with its Rev and the one-clause change>, … |` followed by the used/unused statement. Also add a Change History line to README (`1.494 (2026-12-02): CCR-QD-505 row names … (ARCH-150)`). Name unused ids: Branch N `Unused: BEH-QD-868, BEH-QD-869, BEH-QD-870, BEH-QD-871, BEH-QD-872, INV-QD-459, INV-QD-460`; Branch R `Unused: BEH-QD-870, BEH-QD-871, BEH-QD-872`. Existing precedent for the "Unused" wording: README Change History 1.202 ("every file, the evidence, Used and Unused", CCR-QD-438) and 1.351 (CCR-QD-469). Use `scripts/spec-revise.mjs --date 2026-12-02`; never `next-id.mjs`.

**traceability** rows: 280 (BEH-QD-845), 311 (INV-QD-022), 368 (INV-QD-317), 693 (ADR-QD-217), 797 (`SeedStanding.test.ts`); new probe row beside 798-806, format `| \`packages/react/test/X.test.ts\` | BEH-…, INV-…, ADR-… — one sentence of what it pins |`.

**Branch N precedent search:** I found no ADR in `spec/decisions/` that closes as "kept as is, no code change". `_WAVE18-CONTEXT.md` D6 (line 30) names "closing as a recorded rejection (ADR + CCR, no code change)" as acceptable for Phase 114, but no shipped example. The nearest shape is ADR-QD-225's "Alternatives rejected" plus "Consequences: what a caller observes is unchanged"; and ADR-QD-214-family "no reserved id unused" rows for the CCR. Say so in the plan rather than citing a precedent.

---

## Shared Patterns

### MODULE_STATE_BUDGET and the record's `WeakMap` (quote, do not move)
**Source:** AGENTS.md §6 table row and `scripts/check-house-style.mjs` 951-955:
```js
const MODULE_STATE_BUDGET = {
  // The latch that lets the production-instrumentation default speak once per process.
  "packages/react/src/DeveloperSignals.ts": 1,
};
```
AGENTS.md §6: "A `let` or `var` binding that a file declares outside every function and class body in `packages/*/src` … counts no `const`, and with it no `const` holding a mutable container … Test scope is exempt." Table row: `packages/react/src/DeveloperSignals.ts | 1 | warnedInstrumentedInProduction …`.
AGENTS.md §13: "the record of the subjects a registry has held is a module-scope `const` `WeakMap` keyed by the registry (`SubjectAtom.ts`, ADR-QD-217), because a seed's rule is what its registry held, through any atom set." The record is `SubjectAtom.ts` 62-63: `const held = new WeakMap<AtomRegistry.AtomRegistry, SubjectsHeld>();`. The per-question state is a closure `WeakMap` (`SeededQuestion.ts` 215), not module scope. Neither changes in either branch (D-27); a plan edits them only if it says why.

### Dispatch (AGENTS.md §5a)
`SeedStanding.ts` uses the third form (a `Record` indexed by a key the code wrote) and `Match.type<…>().pipe(Match.tagsExhaustive(…))` built once at module scope (`learned` 109-115, `spends` 135-141). No `switch`, no `Effect.fnUntraced`. The probe's model should use a table or `Match`, not `switch`.

### Gates per plan touching `packages/react/src`
Run `node scripts/check-house-style.mjs < /dev/null`; record `[module-state]`, `[decision-read]`, `[hydration-seam*]`. `DECISION_READ_BUDGET`: `SeedStanding.ts` holds no `AsyncResult` token; `read`'s one `isInitial` (SeededQuestion.ts 240) stays. Final: `pnpm check:pr < /dev/null`; Branch R adds `pnpm circular`.

### Commits and staging
Use `/usr/bin/grep` or `bash -c`; stage by path; end with the single trailer; never stage `.planning/config.json`, `.agents/`, `.codex/`, `*.iter*.md` or `.planning/milestones/**`.

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| Probe scenario P-32 (keepAlive copy of the subject atom) | test | event-driven | No existing test writes a derived copy; build from `Atom.keepAlive` and `Atom.writable` per `SubjectAtom.ts` 107-124. |
| ADR that closes as "keep as is" (Branch N) | spec | n/a | None found in `spec/decisions/`; use ADR-QD-225's section shape. |
| Model-vs-real comparison inside the react package | test | transform | Only core has agreement tests (`LeafRowAgreement.test.ts`, `DecisionAgreement.test.ts`, `SinkCodecAgreement.test.ts`); copy their row-literal discipline. |

## Metadata

**Analog search scope:** `packages/react/src`, `packages/react/test`, `packages/core/test` (names only), `spec/decisions`, `spec/README.md`, `spec/traceability.md`, `scripts/check-house-style.mjs`, `stryker.react.mjs`, Phase 112 directory.
**Files read in full or by range:** `SeedStanding.ts`, `SubjectAtom.ts` (50-126), `SeededQuestion.ts` (95-285), `SeedStanding.test.ts`, `SeededQuestion.test.ts` (27-75, 196-244, 365-531), `SubjectAtom.test.ts` (14-25, 181-210), `HydrationConformance.test.ts` (425-442), `LeafRowAgreement.test.ts` (1-60), `112-mutation.mjs` (1-80).
**Not read:** `HydrationPlanHasNoEffect.test.ts` (context names it; the `hydrated` helper in `HydrationConformance.test.ts` covers the same seed-read idiom), the bodies of BEH-QD-863..867 and INV-QD-457/458, `112-structure.mjs` and `112-characterisation-audit.mjs` past their headers, and ADR-QD-217's body.
**Pattern extraction date:** 2026-12-02
