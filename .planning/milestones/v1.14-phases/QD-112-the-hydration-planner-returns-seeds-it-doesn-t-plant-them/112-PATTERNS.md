# Phase 112: The hydration planner returns seeds; it doesn't plant them - Pattern Map

**Mapped:** 2026-12-02
**Files analyzed:** ~22 (3 src modified, 0 new src, 1 new test, 5 test edits, 1 tst, 2 phase scripts, ~12 records, 1 stryker header, 1 changeset)
**Analogs found:** all. Line numbers are at HEAD `4c550163`; re-verify at the phase base. Every analog path is git-tracked (all under `packages/`, `scripts/`, `spec/`, `.changeset/`, `.planning/phases/`).

## File Classification

| File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `packages/react/src/HydrationEngine.ts` (mod) | pure planner + entry point | transform, then effect at one site | `planDehydration` 436-474 in the same file (returns `{ payload, events }`) | exact |
| `packages/react/src/SeededQuestion.ts` (mod, type + doc only) | type | n/a | `SeedSlot` 69-71, same file | exact |
| `packages/react/src/QadiAtoms.ts` (mod, 1 lookup line + comment) | closure capability | request-response | itself 305-315 | exact |
| `packages/react/src/QuestionBook.ts` (read only) | book | CRUD | `AskedQuestion` 59-63, `open` 134-154 | n/a |
| `packages/react/test/HydrationPlanHasNoEffect.test.ts` (new, base first, RED) | effect-pin test | request-response | `packages/react/test/QuestionBook.test.ts` (real book, plain objects) + `HydrationPlan.test.ts` (marker-line adapter) | role-match |
| `packages/react/test/support/hydrationPlan.ts` (mod, delete the double) | test support | transform | itself 119-150, 241-262 | exact |
| `packages/react/test/HydrationPlan.test.ts` (adapter + 1 title, OA-3) | characterisation golden | table | itself 35-43 | exact |
| `packages/react/test/HydrationConformance.test.ts` (OA-1) | conformance test | table | itself: re-check side already builds `makeQadiAtoms` (490-560) | exact |
| `packages/react/test/HydrationEngine.test.ts`, `HydrationSeedFields.test.ts` (OA-2) | test | table / property | `SeededQuestion.test.ts` 70-74, 109-119 (read a held seed through a registry) | role-match |
| `packages/react/test/HydrationEvent.tst.ts` (mod, positive pins) | tstyche | n/a | itself line 87 | exact |
| `112-mutation.mjs`, `112-characterisation-audit.mjs` (phase scripts) | script | batch | `.planning/phases/QD-111-.../111-mutation.mjs`, `111-characterisation-audit.mjs` | exact |
| `stryker.react.mjs` (header comment only) | config | n/a | itself 39-40 (covering-tests list) | exact |
| `spec/decisions/225-*.md`, `index.yaml`, amendments 206/149/212/039/078 | record | n/a | `spec/decisions/224-a-leafs-judgement-is-stated-once-for-both-interpreters.md` (Change History 1.0/1.1/1.2 rows, Rev 1.1 close table) | exact |
| CCR-QD-505 row, BEH-QD-863..867, INV-QD-457..458, traceability, restated BEH-803/832, INV-432 | record | n/a | CCR-QD-504 row (`spec/README.md` 441), BEH-QD-858..862, INV-QD-455/456 | exact |
| `.changeset/react-hydration-plan-returns-seeds.md` | changeset | n/a | `.changeset/audit-batch-admitted-once.md` (use `"@qadi/react": patch`) | exact |

## Pattern Assignments

### `HydrationEngine.ts`: the plan becomes `{ seeds, events }`

**Analog for the shape:** `planDehydration` (436-474) and `DehydrationPlan` (561-564) already return a value beside events:
```typescript
export interface DehydrationPlan {
  readonly payload: DehydratedDecisions;
  readonly events: ReadonlyArray<DehydrateEvent>;
}
```
`HydrationPlan` (567-570) is `{ initialValues: InitialValues; events }` today. Replace with `{ seeds: ReadonlyArray<PlannedSeed>; events }`.

**New import** (D-07/D-24). Match the existing type-import lines 71, 73. `QuestionBook.ts` imports only `@qadi/core` and `effect`, so no cycle forms:
```typescript
import type { AskedQuestion } from "./QuestionBook.ts";
```
Line 73 `import type { HydrationSeedLookup } from "./SeededQuestion.ts";` stays, because `hydrateWith` still takes the lookup. `import * as Atom from "effect/reactivity/Atom"` (66) stays for `InitialValues` (76).

**Declaration site** (D-13): put `PlannedSeed` next to `HydrationPlan` (about 566), above `planHydration`, never between `hydrateWith` and its calls.
```typescript
/** One verified entry, as the question it asks and the seed it carries. */
export type PlannedSeed = readonly [question: AskedQuestion, seed: SeededDecision];
```
No `as const`: the tuple type comes from this annotation (D-05).

**Core pattern to change** (587-593, 611-615, 624, 652, 659, 662). Today:
```typescript
export const planHydration = (seedFor: HydrationSeedLookup, payload: unknown, subject: AuthSubject): HydrationPlan => {
  const refuse = (reason, entries): HydrationPlan => ({
    initialValues: [],
    events: [HydrateEvent.PayloadRefused({ reason, entries })],
  });
  ...
      : { initialValues: [], events: [] };
  ...
  const seeded: Array<readonly [Atom.Atom<unknown>, unknown]> = [];
  ...
    seeded.push(seedFor(decoded.success, fields.success.resource).hold(rebuild(fields.success, subject.id)));
  ...
    HydrateEvent.Seeded({ count: seeded.length }),
  return { initialValues: seeded, events };
```
After (D-06/D-08): drop `seedFor`, use `seeds: []` in `refuse` and in the empty exit, `const planned: Array<PlannedSeed> = []`, and
```typescript
    planned.push([{ policy: decoded.success, resource: fields.success.resource }, rebuild(fields.success, subject.id)]);
```
`Seeded({ count: planned.length })`, `return { seeds: planned, events }`. Keep the three `refuse` exits, the empty exit, the bucket loop and the `entryAgrees` check as they are. Delete the doc sentences "It does hand each seed to the lookup it is given … a plan is not a read" (575-578).

**`hydrateWith` after** (692-705, D-10). The opening and holding is inline in its body, with no module-scope helper, so `[hydration-seam-calls]` still finds both calls:
```typescript
  const plan = planHydration(payload, subject);
  const initialValues = plan.seeds.map(([question, seed]) => seedFor(question).hold(seed));
  // Emitted after every seed is held, never interleaved with it.
  emitHydrate(plan.events, {
    dropped: reporterFor(SIGNALS.HydrationDropped, "hydrateDecisions", options?.onDropped),
  });
  return initialValues;
```
Keep the return type `InitialValues`. Restate the header (13-17 "fills a slot through `HydrationSeedLookup`" now says `hydrateWith` alone does) and the doc at 686-688.

**Seam-rule excerpt to keep true** (`scripts/check-house-style.mjs` 2121-2147). The body of `hydrateWith` runs from its `const` line to the next column-0 `const|function|interface|type|class|export`. It must contain `planHydration(` and `emitHydrate(`:
```javascript
const nextDeclaration = /^(?:export\s+)?(?:const|function|interface|type|class)\b/m;
const at = code.search(new RegExp(`^(?:export\\s+)?const\\s+${entry}\\b`, "m"));
```
The count stays 8. The `{@link planHydration}` form in a comment is blanked and does not count.

### `SeededQuestion.ts`: the lookup takes the question

**Analog:** the type beside `SeedSlot` (69-74). The file already imports `AskedQuestion` as a type (D-11):
```typescript
export interface SeedSlot {
  readonly hold: (decision: SeededDecision) => readonly [Atom.Atom<unknown>, unknown];
}
export type HydrationSeedLookup = (policy: Policy, resource: Resource | undefined) => SeedSlot;
```
Becomes `(question: AskedQuestion) => SeedSlot`, still directly after `SeedSlot` (BEH-QD-832). Check whether `Policy` and `Resource` are still used elsewhere in the file before pruning the imports. `seed.hold` (267-273) and the per-question `seeds` `WeakMap` (177) are not touched, so Phase 113's surface does not move.

### `QadiAtoms.ts`: the one lookup closure

Today (305-315):
```typescript
    // The one place a seed atom is looked up, and it never leaves this closure:
    // `hydrateWith` is handed the lookup, not the atoms.
    hydrate: (dehydrated, hydrateSubject, hydrateOptions) =>
      hydrateWith(
        (policy, resource) => book.open({ policy, resource }).seed,
        dehydrated, hydrateSubject, hydrateOptions),
```
Change the lookup to `(question) => book.open(question).seed`, and extend the comment: "and `hydrateWith` alone uses it". `decision` (253-254) keeps `book.open({ policy, resource })` because it builds its own record. `book.open` (`QuestionBook.ts` 134-154) takes an `AskedQuestion` and rebuilds its own `Key`, so a planned question passes straight through.

### `HydrationPlanHasNoEffect.test.ts` (new): the base-first RED test (D-16)

**Analogs.**
- Real book with plain objects, no atom runtime: `QuestionBook.test.ts` 1-35:
```typescript
const makeBook = (capacity: number) => {
  let built = 0;
  const book = makeQuestionBook<Handle>({
    capacity,
    build: (_question, live) => { built += 1; return { n: built, live }; },
  });
  return { book, built: () => built };
};
```
  For this phase `build` returns `{ seed: { hold } }`, where `hold` pushes `seed.evaluationId` into a record and returns `[Atom.make(undefined), seed]` (the pair type is `readonly [Atom.Atom<unknown>, unknown]`).
- Marker-line adapter: `HydrationPlan.test.ts` 35-43 (`// ---- adapter ----` ... `// ---- end adapter ----`). The lookup line is inside it. On the base it is `(policy, resource) => book.open({ policy, resource }).seed` and `planHydration(lookup, payload, alice)`. After the change it is `(question) => book.open(question).seed` and `planHydration(payload, alice)`.
- The payload builders (`envelope`, `good`, `alice`, `serverAllow`, `malformed`) come from `./support/hydrationPlan.ts`.
- Test 4 (real atom set) copies `HydrationConformance.test.ts`'s setup, 26-29 and 490-560: `makeQadiAtoms(EvaluationServicesNone …)` with `EvaluationIdLive`, then `atoms.asked()`.

Every expectation is a literal. Test 1 is RED on the base (`asked()` holds the `HasRole` question and the holds are two ids), and its failing text goes in `112-RED-EVIDENCE.md`. Tests 2 to 4 are green on both sides.

**Record shape to copy:** `.planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-RED-EVIDENCE.md`. It has the `phase_base:` line, the `git diff <base> -- packages` empty check, the base suites table with per-file pass counts, the mutation base command, and the coverage base command.

### `test/support/hydrationPlan.ts` (mod): delete the double, read the plan

Delete `SeedCall` and `recordingLookup` (119-150), the `Atom` and `HydrationSeedLookup` imports (16, 22), and the header sentence "recording `HydrationSeedLookup`" (7-9). The `HydrationPlan` type import stays.

`hydration` (241-262) today:
```typescript
const hydration = (plan, entries, seen: ReadonlyArray<SeedCall>): HydrationRecord => {
  const values = [...plan.initialValues];
  assert.strictEqual(values.length, seen.length);
  values.forEach((pair, at) => assert.strictEqual(pair[1], seen[at]?.held));
  return { seeded: seen.map((call) => { const from = entries.findIndex((entry) => evaluationIdOf(entry) === call.held.evaluationId);
      assert.isTrue(from >= 0, "a seed matches no payload entry");
      return { from, tag: call.held._tag, subjectId: call.held.subjectId, policyTag: call.policy._tag,
        ...(call.resource === undefined ? {} : { resource: call.resource }) }; }),
    events: plan.events.map((event) => eventRecord(event, entries)) };
};
```
After (D-17, OA-3): signature `(plan, entries)`, drop the two consistency lines, and map `plan.seeds` with `([question, seed])` in place of `call`. `question.policy._tag` and `question.resource` replace `call.policy._tag` and `call.resource`; the record type and the `...(resource === undefined ? {} : { resource })` spread are unchanged. Keep the `from` lookup and its `assert.isTrue(from >= 0, …)`.

### `HydrationPlan.test.ts` (adapter + OA-3 title)

Adapter, 35-43. After the change it reads `const hydrate = (payload: unknown): HydrationRecord => planRecord.hydration(planHydration(payload, alice), entriesOf(payload));`, the same one-liner form as `dehydrate` just above it. Remove `recordingLookup` from the import list (lines 25-26). The one title edit is the OA-3 retitle ("an entry's resource is planned with its policy"). No expected row changes. `112-characterisation-audit.mjs` must admit exactly this and nothing else.

### `HydrationConformance.test.ts` / `HydrationEngine.test.ts` / `HydrationSeedFields.test.ts` (OA-1, OA-2)

**Analog for reading a seed through a real registry** (`SeededQuestion.test.ts` 70-74, 109-119). It is the model for "hydrateWith through a real atom set, then read each planned question from a registry built from the pairs, with no subject":
```typescript
const decisionIn = (registry, q) => {
  const result = registry.get(q.read);
  return AsyncResult.isSuccess(result) ? result.value : undefined;
};
...
const registry = makeRegistry({ initialValues: [q.seed.hold(allow)] });
registry.mount(q.read);
assert.strictEqual(decisionIn(registry, q), allow);
```
The context says to re-verify "reads the seed while the subject is unknown" on the base before relying on it (it is at line 109).

**Conformance** (`hydrated` helper, 396-406) today builds `recordingLookup()` and `hydrateWith(lookup, payload, alice, { onDropped })`. Replace the lookup with `makeQadiAtoms(...)` (already imported at line 63) and `atoms.hydrate(payload, alice, { onDropped })`. The `seeds` column becomes `planHydration(row.payload, alice).seeds.map(([, seed]) => seed.evaluationId)`. Remove `pair[1] === held[at]`. Pair count `pairs.length === row.seeds.length` and `atoms.asked()` are new asserts. The row test (408-431) already calls `planRecord.hydration(planHydration(planned.lookup, row.payload, alice), entriesOf(row.payload), planned.seen)`; it drops the second lookup and the `seen` argument.

**SeedFields** `seedsOf` (100-114) today builds an inline recording lookup and calls `hydrateWith(lookup, payload, alice)`. It becomes `planHydration(payload, alice).seeds.map(([, seed]) => seed)`. Delete `expect(pairs).toHaveLength(held.length)` and the now-unused `Atom` and `HydrationSeedLookup` imports.

**Engine** (88-135, 152-157, 231-233): the first two read the plan's pairs for tags, ids, disclosure, policy tags and resources, and run `hydrateWith` through a real atom set for counts, drops and `asked()` order. The ADR-QD-214 describe loses `seedLookup`.

### `HydrationEvent.tst.ts` (D-19)

**Analog:** line 87, in the same file and the same style, imports at 19:
```typescript
expect<ReturnType<typeof planHydration>["events"]>().type.toBe<ReadonlyArray<HydrateEvent>>();
```
Add three positive pins beside it (or a new `HydrationPlan.tst.ts`, which is Claude's choice; it would need its `ls` row in the tstyche selection, so beside line 87 is cheaper):
```typescript
expect<Parameters<typeof planHydration>>().type.toBe<[payload: unknown, subject: AuthSubject]>();
expect<HydrationPlan["seeds"]>().type.toBe<ReadonlyArray<PlannedSeed>>();
expect<Parameters<HydrationSeedLookup>>().type.toBe<[question: AskedQuestion]>();
```
No negative `toBeCallableWith`, so `NOT_CALLABLE_PIN_BUDGET` and its AGENTS.md table are untouched. Show each pin failing against a wrong type once (D-20e).

### Phase scripts (D-21, D-22)

**Analog:** `.planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-mutation.mjs`. Constants to rewrite (lines 36-60):
```javascript
const GROUPS = [{ name: "core", report: "reports/mutation/mutation.json", files: [WALK, ...] }];
const BASE_ABSENT = [];
const RENAMED = {};
const FRESH_REQUIRED = [WALK, PREDICATE, LEAF_NEEDS];
const COVERED = FILES;
const MEASURES = ["lines", "branches", "functions", "statements"];
const FLOOR = 95;
```
For 112: one group `{ name: "react", report: "reports/mutation-react/mutation.json", files: [HydrationEngine.ts, QadiAtoms.ts, SeededQuestion.ts] }` (the report path matches `stryker.react.mjs` 65, and `stryker.react.mjs`'s standing `mutate` list is not edited; the files are passed by `--mutate`), `FRESH_REQUIRED = [HydrationEngine.ts, QadiAtoms.ts]`, `BASE_ABSENT`/`RENAMED` empty. Drop `RECLASSIFIED`, `EQUIVALENT` and the bench bits unless the close needs them. `FLOOR` is 90 (the react threshold) or the base score, whichever the script's rule already uses. Keep the coverage compare judging `total - covered` per measure (D-22).

The Stryker invocation shape, which 109 used (`109-RED-EVIDENCE.md` "Mutation base"): `pnpm exec stryker run stryker.react.mjs --mutate <comma list> < /dev/null`. Coverage, by path, from the same file: `pnpm exec vitest run packages/react/ --coverage.enabled --coverage.include='packages/react/src/**' --coverage.exclude=packages/react/src/index.ts --coverage.reporter=json-summary --coverage.reportsDirectory=reports/112-coverage-<base|close> < /dev/null`.

**Audit script analog:** `111-characterisation-audit.mjs` 1-25. It reads `phase_base` from `111-mutation-base.json`, then diffs `TREES` against it:
```javascript
const { phase_base: base } = JSON.parse(readFileSync(join(here, "111-mutation-base.json"), "utf8"));
const TREES = ["packages/core/test", "packages/devtools/test", "features"];
```
For 112 the tree is `packages/react/test`. Admitted edits: the OA-1/OA-2/OA-3 files, the D-17 adapter, the support double's deletion, the D-19 pin, and the new D-16 file. Every other base test stays byte-identical.

### House-style, spec and changeset

- **No `scripts/check-house-style.mjs` edit** (D-13, D-14). Exact reads: `HYDRATION_SEAM_BUDGET` 789-797 (`HydrationEngine.ts` 8), `HYDRATION_SEAM_BUDGET_NAMES` 805-809, `HYDRATION_ENTRY_CALLS` 818-821, `HYDRATION_SEAM_TOKEN` 824, `[hydration-seam-calls]` 2121-2147. Run `node scripts/check-house-style.mjs < /dev/null` after each `HydrationEngine.ts` commit and record the `[hydration-seam*]` lines.
- **ADR-QD-225:** copy the section layout and Change History row style of `spec/decisions/224-a-leafs-judgement-is-stated-once-for-both-interpreters.md` (line 13: `1.2 (date): a dated note … / 1.1 (date): the close's mutation, coverage, surface and bench / 1.0 (date): accepted (ARCH-149, CCR-QD-504)`). For 112 use `ARCH-150, CCR-QD-505`. Amend 206, 149, 212, 039 and 078 with dated notes in the same style, using `scripts/spec-revise.mjs --date 2026-12-02`. Update `spec/decisions/index.yaml`.
- **CCR-QD-505 row:** `spec/README.md` 441 is the CCR-QD-504 row. Also add the `Change History` entries at line 13 in the same style ("1.488 (2026-12-02): CCR-QD-505 opened (ARCH-150, ADR-QD-225)" and so on). Name every unused reservation ("Unused: …").
- **BEH-QD-863..867, INV-QD-457..458:** analogs are BEH-QD-858..862 and INV-QD-455/456 (`spec/README.md` section index and `spec/traceability.md` 47 and 13 carry their range cells and Change History). Home them in `spec/behaviors/19-hydration.md` (BEH-QD-803 at 1556-1583, BEH-QD-832 at 1625) and `spec/invariants.md` (INV-QD-432 at 5505). Restate BEH-QD-803's "plants" and its "A plan is not a read" paragraph, BEH-QD-832's third requirement and INV-QD-432's Implication with dated notes. Traceability rows 136, 788, 791, 792, 804 are updated, plus new rows for the D-16 test file.
- **Changeset:** `.changeset/audit-batch-admitted-once.md` is the analog:
```
---
"@qadi/audit": patch
---

<one paragraph of what changed>

No export changes.
```
  New file `.changeset/react-hydration-plan-returns-seeds.md` with `"@qadi/react": patch` and the D-29 text.

## Shared Patterns

### One site opens, holds and emits; a planner returns values
**Source:** `HydrationEngine.ts` `dehydrateDecisions` 727-741 (the mirror). It plans, emits, then returns the plan's value:
```typescript
  const plan = planDehydration(entries, options?.includeTrace ?? false);
  emitDehydrate(plan.events, { leftOut: reporterFor(SIGNALS.DehydrationDropped, "dehydrateDecisions", options?.onDropped) });
  return plan.payload;
```
**Apply to:** `hydrateWith`, which gets the same plan-then-act-then-emit-then-return shape.

### Closure capability, never a side table
**Source:** `QadiAtoms.ts` 305-315 and ADR-QD-039/080. **Apply to:** the lookup; it is built in `QadiAtoms.hydrate` only and never leaves the closure.

### Characterisation files hold their table byte for byte; only an adapter between marker lines moves
**Source:** `HydrationPlan.test.ts` 1-12 header and the `// ---- adapter ----` markers. **Apply to:** `HydrationPlan.test.ts` and the new D-16 file. A pinned title or assertion change needs the owner (OA-1..OA-3 are recorded 2026-12-02, approved).

### WX-04 / AGENTS.md forbidden list
No `as` (including `as const`), `!`, `any`, `switch`, `Effect.fnUntraced`, `async`, ambient clock or console, `Record<string, unknown>`, `// Stryker disable`, or module-scope `let`. Imports are submodule namespace imports with `.ts` extensions and `import type` for type-only. No D-number, plan id or phase number in source, a test title or a scenario (WX-07).

### Every new check is shown failing once
Scratch edit, failing text, revert, all recorded in `112-RED-EVIDENCE.md` (D-20 a to e). The `.planning/phases/QD-109-.../109-RED-EVIDENCE.md` layout is the model.

## No Analog Found

| File | Role | Reason |
|---|---|---|
| (none) | | Every file has an in-file or sibling-phase analog. The only new source-shaped file, `HydrationPlanHasNoEffect.test.ts`, composes two existing test styles (`QuestionBook.test.ts` for the real book, `HydrationPlan.test.ts` for the marker adapter). The context asks for a lookup that mirrors `QadiAtoms.hydrate` line for line, which no existing test does. |

## Metadata

**Analog search scope:** `packages/react/src`, `packages/react/test` (and `test/support`), `scripts/check-house-style.mjs`, `stryker.react.mjs`, `.changeset`, `spec/decisions`, `spec/README.md`, `spec/traceability.md`, and the Phase 109 and 111 directories under `.planning/phases/`.
**Files scanned:** about 25.
**Not read in full:** `spec/behaviors/19-hydration.md`, `spec/invariants.md` (only the context's cited ranges are known), and the bodies of `111-mutation.mjs` and `111-characterisation-audit.mjs` beyond their constants and headers.
**Pattern extraction date:** 2026-12-02
