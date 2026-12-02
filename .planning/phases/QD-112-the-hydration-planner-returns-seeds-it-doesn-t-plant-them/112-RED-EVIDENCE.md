# Phase 112 RED evidence

phase_base: 2f4110485f49d0d5493d19a3f66889867a4a753a

`git diff 2f4110485f49d0d5493d19a3f66889867a4a753a -- packages` is empty when every base below was taken. node v26.13.0.
No bench gate: hydration runs once per page and no ADR carries a re-measure clause for it.

## Base suites

Every command ran from the repository root with stdin closed, alone (no other vitest or Stryker process of this repository), one at a time.

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm exec vitest run --project react --reporter=json --outputFile=reports/112-base.json` | 0 | 50 files, 921 passed, 0 failed |
| `pnpm test:tstyche` (tsconfig.tstyche.json pass, then tsconfig.test.json pass) | 0 | 92 type-test files passed in each pass; 512 passed + 1 skipped, then 511 passed + 2 skipped, of 513 |
| `pnpm test:bdd` | 0 | 34 files, 570 passed |
| `pnpm typecheck` | 0 | clean |
| `node scripts/check-house-style.mjs` | 0 | `house-style: 682 file(s) clean (3 declared switch(es), 92 type-test file(s))` |
| `pnpm build` | 0 | clean (the surface base follows it) |

Passing counts of the five test files this phase edits, read from `reports/112-base.json`:

| File | Passed / total |
| ---- | -------------- |
| `HydrationPlan.test.ts` | 43 / 43 |
| `HydrationConformance.test.ts` | 21 / 21 |
| `HydrationEngine.test.ts` | 11 / 11 |
| `HydrationSeedFields.test.ts` | 8 / 8 |
| `SeededQuestion.test.ts` | 34 / 34 |

## Bases recorded beside this file

- Mutation (`112-mutation-base.json`, `pnpm exec stryker run stryker.react.mjs --mutate packages/react/src/HydrationEngine.ts,packages/react/src/QadiAtoms.ts,packages/react/src/SeededQuestion.ts`, no `--ignorePatterns` needed; 272 mutants, 662 tests in the dry run): `HydrationEngine.ts` 100 (open 0, ignored 43), `QadiAtoms.ts` 100 (open 0, ignored 0), `SeededQuestion.ts` 88.16 (open 9, ignored 2).
- Coverage (`112-coverage-base.json`, selected by path; 50 files, 921 tests): `HydrationEngine.ts` and `QadiAtoms.ts` 100 on every measure; `SeededQuestion.ts` lines 100, branches 93.33, functions 100, statements 100; react total lines 99.71, branches 98.79, functions 99.24, statements 99.73. Counts, not only percentages, are stored; the close is judged on uncovered counts.
- Surface (`112-surface-base.json`, after `pnpm build`): 954 exports over 10 entries.

## Reserved ids

`cat "$(git rev-parse --git-common-dir)/qadi-reserved-ids.json"` at the base (the close checks it is unchanged):

```json
{ "CCR": 507, "ADR": 227, "BEH": 877, "INV": 462 }
```

## Structure base

`node 112-structure.mjs --at 2f4110485f49d0d5493d19a3f66889867a4a753a --expected` (the expected head value beside each key; every base value equals the value read at planning). The `src` group holds from the first code plan on, the `test` group from the plan that deletes the recording double, and the `tokens` group at every head.

```
engine.planHydration.hold 1  (head: 0)
engine.planHydration.seedFor 2  (head: 0)
engine.planHydration.initialValues 3  (head: 0)
engine.hydrateWith.planHydration 1  (head: 1)
engine.hydrateWith.emitHydrate 1  (head: 1)
engine.hydrateWith.hold 0  (head: 1)
engine.decl.plannedSeed 0  (head: 1)
engine.decl.planHydrationNoLookup 0  (head: 1)
engine.decl.planHydrationWithLookup 1  (head: 0)
engine.import.askedQuestion 0  (head: 1)
seeded.lookupTakesQuestion 0  (head: 1)
seeded.lookupTakesPolicyResource 1  (head: 0)
atoms.openQuestionSeed 0  (head: 1)
atoms.openRecordSeed 1  (head: 0)
atoms.openRecordRead 1  (head: 1)
src.hold.HydrationEngine.ts 1  (head: 1)
src.hold.QadiProvider.tsx 1  (head: 1)
src.files 22  (head: 22)
test.recordingLookup 9  (head: 0)
test.seedCall 4  (head: 0)
test.lookupFiles HydrationEngine.test.ts,HydrationSeedFields.test.ts,support/hydrationPlan.ts  (head: HydrationEvent.tst.ts,HydrationPlanHasNoEffect.test.ts)
test.supportInitialValues 1  (head: 0)
```

`tokens` (every other count of the ten files and eight kinds is 0; each head count is at most its base, a file absent at the base counts 0, and the three `src` files hold 0 `async`, `await`, `switch`, `untraced`, `any`, `let` and `nonnull`):

```
tokens.src/HydrationEngine.ts.as 1
tokens.test/HydrationPlan.test.ts.as 1
tokens.test/HydrationConformance.test.ts.as 1
tokens.test/HydrationEngine.test.ts.as 1
tokens.test/HydrationEngine.test.ts.async 4
tokens.test/HydrationEngine.test.ts.await 4
tokens.test/HydrationSeedFields.test.ts.as 3
```

At the base, `node 112-structure.mjs --check tokens` exits 0.

## Plan 02: the D-18 premise

Taken at `2f4110485f49d0d5493d19a3f66889867a4a753a` with `git diff 2f4110485f49d0d5493d19a3f66889867a4a753a -- packages` empty and no vitest or Stryker process of this repository running (pid 45231 is the hung leftover shell, left alone). Each command ran alone, from the repository root, with stdin closed.

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm exec vitest run --project react packages/react/test/HydrationPayload.test.ts packages/react/test/SeededQuestion.test.ts` | 0 | 2 files, 75 passed |
| `pnpm exec vitest run --project react packages/react/test/SeedWindowPremise.test.ts` (scratch probe, never staged, deleted afterwards) | 0 | 1 file, 3 passed |

The probe built a fresh `makeQadiAtoms(EvaluationServicesNone)` per test, called `hydrateDecisions(atoms, payload, alice)`, and read through `AtomRegistry.make({ initialValues: [[atoms.subject, undefined], ...pairs] })` with `currentDecision(registry.get(atoms.decision(policy, resource)))?.evaluationId`. The registry had no subject.

| Probe | Payload | Value read |
| ----- | ------- | ---------- |
| one entry | `envelope([good("p1")])` | `"p1"` |
| two entries for one question | `envelope([good("p2"), good("p3")])`; `atoms.asked()` held one question | `"p3"` (the later grant) |
| one entry with a resource | `{ ...good("p4"), resource: { id: "d1" } }`, read under that resource | `"p4"` |

The premise holds: a registry with no subject serves a hydrated seed through a real atom set, the later of two entries for one question wins, and an entry with a resource is served under that resource. `git status --porcelain -- packages` printed nothing after the probe was deleted.

## Plan 02: the RED test

`packages/react/test/HydrationPlanHasNoEffect.test.ts`, written on the base with `git diff 2f4110485f49d0d5493d19a3f66889867a4a753a -- packages/react/src` empty. Its adapter, between `// ---- adapter ----` and `// ---- end adapter ----`, holds `lookupOf(book)` (the book-backed lookup, written as `QadiAtoms.hydrate` writes it) and `planOf(book, payload)`.

Command, run alone from the repository root with stdin closed: `pnpm exec vitest run --project react packages/react/test/HydrationPlanHasNoEffect.test.ts`

Result: 1 failed, 3 passed (4 tests). `pnpm typecheck` is clean and `node scripts/check-house-style.mjs` reports `683 file(s) clean` on the base.

The failing test is `planning one payload twice opens no question and holds no seed`, by its first assertion alone (the one combined record):

```
AssertionError: expected { …(2) } to deeply equal { asked: [], held: [] }

- Expected
+ Received

  {
-   "asked": [],
-   "held": [],
+   "asked": [
+     {
+       "policyTag": "HasRole",
+     },
+   ],
+   "held": [
+     "e1",
+     "e1",
+   ],
  }
```

The three others pass on the base: `hydrateWith opens each planned question and holds each planned seed once`, `every planned seed is held before any drop is reported`, and `hydrateDecisions opens each verified entry's question in its atom set, in payload order`.

The plan's JSON-reporter check printed `red-as-stated` (four tests, exactly one failed, and it is the planning-twice test).

Commit: `2ae85366` as first made; this line was then amended into the same commit, so the commit that holds it has another hash (read it with `git log --format=%h -1 -- packages/react/test/HydrationPlanHasNoEffect.test.ts`).

## Plan 03: the characterisation audit

`node .planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-characterisation-audit.mjs < /dev/null` compares the working tree with `phase_base` (`2f4110485f49d0d5493d19a3f66889867a4a753a`) and exits 0 on the unchanged tree (HEAD is the base plus the RED test): `unchanged 182 files under packages/react/test, features`, one `unchanged` line per editable file, and `ok titles of 7 files, 5 new (R9 titles)` (the five are the RED test's describe and four tests, which name no plan-local id). The RED test's red is not an audit concern: the audit reads text, never runs a test.

Every scratch below edited one named file, ran the audit alone from the repository root with stdin closed, and was reverted with `git checkout -- <file>`; the audit then exited 0 again (the run printed `after revert exit=0` for each) and `git status --porcelain -- packages features` printed nothing at the end. `NOEFFECT_AT` is `bbc9fcf9c6e95473b9b50e5b221fa74974ce598b`, the commit of the RED test.

Two notes on the rules as written. First, R6's requirement that the head `seedsOf` call `planHydration(` applies once `seedsOf` has changed from the base's text: on the unchanged tree it is the base's own text, which names no planner, and the plan requires the audit to pass there. Second, R5's literal lists are checked against the base's own test as well as the head's, so a spelling in the script that is not the base's is a FAIL of the script, not of the tree; every listed literal was found in the base as the plan wrote it, so no spelling difference needs noting.

### Scratch R1

File `packages/react/test/QuestionBook.test.ts` (a base file no rule admits any edit in). Edit: one space appended to the end of line 1.

```
FAIL QuestionBook.test.ts :: differs from phase_base
```

Revert: `git checkout -- packages/react/test/QuestionBook.test.ts`.

### Scratch R2

File `packages/react/test/HydrationPlan.test.ts`. Edit: `{ _tag: "Dehydrated", count: 1 }` to `count: 2` in the first expected row that holds it (line 80).

```
FAIL HydrationPlan.test.ts :: the golden differs outside its admitted regions at compared line 51: base "      { _tag: \"Dehydrated\", count: 1 },", head "      { _tag: \"Dehydrated\", count: 2 },"
```

Revert: `git checkout -- packages/react/test/HydrationPlan.test.ts`.

### Scratch R3

File `packages/react/test/support/hydrationPlan.ts`. Edit: inside `good`'s body, `evaluationId,` becomes `` evaluationId: `x-${evaluationId}`, `` (the plan's "evaluation id prefix"; `good` takes the id as a parameter and has no prefix of its own).

```
FAIL support/hydrationPlan.ts :: declaration changed: good
```

Revert: `git checkout -- packages/react/test/support/hydrationPlan.ts`.

### Scratch R4

File `packages/react/test/HydrationConformance.test.ts`. Edit: the `moved` of the first `HYDRATE` row, `MalformedPayload: 1` to `MalformedPayload: 2`.

```
FAIL HydrationConformance.test.ts :: the table part differs at compared line 7: base "      moved: only({ dropped: { MalformedPayload: 1 } }),", head "      moved: only({ dropped: { MalformedPayload: 2 } }),"
```

Revert: `git checkout -- packages/react/test/HydrationConformance.test.ts`.

### Scratch R5 (a test outside the six)

File `packages/react/test/HydrationEngine.test.ts`. Edit: the drop reason literal of the unencodable-policy test, `"UnencodablePolicy"` to `"UnencodablePolicies"` in `assert.deepStrictEqual(drops, [{ reason: …, entries: [bad], wholePayload: false }]);`.

```
FAIL HydrationEngine.test.ts :: the engine file differs outside its admitted regions at compared line 59: base "      assert.deepStrictEqual(drops, [{ reason: \"UnencodablePolicy\", entries: [ba", head "      assert.deepStrictEqual(drops, [{ reason: \"UnencodablePolicies\", entries: ["
```

Revert: `git checkout -- packages/react/test/HydrationEngine.test.ts`.

### Scratch R5 (a literal lost inside one of the six)

File `packages/react/test/HydrationEngine.test.ts`. Edit: in "discloses only when the engine is told to include the trace", `assert.strictEqual(seed.disclosure._tag, "Disclosed");` becomes `assert.isTrue(seed !== undefined);`.

```
FAIL HydrationEngine.test.ts :: test "discloses only when the engine is told t" lost "Disclosed"
```

Revert: `git checkout -- packages/react/test/HydrationEngine.test.ts`.

### Scratch R6

File `packages/react/test/HydrationSeedFields.test.ts`. Edit: in the property test, outside `seedsOf`, `expect(seeds).toHaveLength(1);` becomes `toHaveLength(2)`.

```
FAIL HydrationSeedFields.test.ts :: the seed-field test differs outside its admitted regions at compared line 80: base "        expect(seeds).toHaveLength(1);", head "        expect(seeds).toHaveLength(2);"
```

Revert: `git checkout -- packages/react/test/HydrationSeedFields.test.ts`.

### Scratch R7 (a base line gone)

File `packages/react/test/HydrationEvent.tst.ts`. Edit: the line `expect<{ readonly dropped: undefined }>().type.toBeAssignableTo<HydrateHooks>();` deleted.

```
FAIL HydrationEvent.tst.ts :: base lines are gone: 119:expect<{ readonly dropped: undefined }>().type.toB
```

Revert: `git checkout -- packages/react/test/HydrationEvent.tst.ts`.

### Scratch R7 (a negative pin added)

File `packages/react/test/HydrationEvent.tst.ts`. Edit: the line `expect<1>().type.not.toBe<2>();` appended.

```
FAIL HydrationEvent.tst.ts :: a negative pin was added: 124:expect<1>().type.not.toBe<2>();
```

Revert: `git checkout -- packages/react/test/HydrationEvent.tst.ts`.

### Scratch R8

File `packages/react/test/HydrationPlanHasNoEffect.test.ts`. Edit: one expected literal outside the adapter, `held: ["e1", "e2"], pairs: 2` to `held: ["e1", "e3"], pairs: 2`.

```
FAIL HydrationPlanHasNoEffect.test.ts :: the RED test differs outside its admitted regions at compared line 63: base "      { asked: [{ policyTag: \"HasRole\" }], held: [\"e1\", \"e2\"], pairs: 2 },", head "      { asked: [{ policyTag: \"HasRole\" }], held: [\"e1\", \"e3\"], pairs: 2 },"
```

Revert: `git checkout -- packages/react/test/HydrationPlanHasNoEffect.test.ts`.

### Scratch R9

File `packages/react/test/HydrationEvent.tst.ts`. Edit: a block `test("a pin that cites its decision (D-19)", () => {});` appended (the audit also printed `ok HydrationEvent.tst.ts (added lines only, none negative (D-19))` for R7, which is right: the added line is a positive one).

```
FAIL HydrationEvent.tst.ts :: a new title names a plan-local id: a pin that cites its decision (D-19)
```

Revert: `git checkout -- packages/react/test/HydrationEvent.tst.ts`.

### Admitted edits pass

Three edits the rules must admit, each scratch and reverted the same way, each exiting 0 with the editable file reported `ok`: the OA-3 retitle in `HydrationPlan.test.ts` (`ok … imports, adapter and the one retitled row only (OA-3)`), the RED test's adapter edited to `planHydration(payload, alice)` (`ok … adapter only (D-16)`), and `support/hydrationPlan.ts` with the recording-lookup section deleted and its two lookup checks removed (`ok … the double may go (D-17, OA-3)`).

## Plan 04: the tracer

Source commit `80182a0e`. Each scratch edited `packages/react/src/HydrationEngine.ts`, ran the named check alone with stdin closed, and was reverted with `git checkout -- packages/react/src/HydrationEngine.ts`; `git status --porcelain -- packages` printed nothing after the last revert.

### Scratch (a)

Edit: the `emitHydrate(…)` call moved above the line that maps the planned seeds in `hydrateWith`. Run: `pnpm exec vitest run --project react packages/react/test/HydrationPlanHasNoEffect.test.ts`.

```
 × every planned seed is held before any drop is reported
 FAIL  |react| test/HydrationPlanHasNoEffect.test.ts > a hydration payload > every planned seed is held before any drop is reported
AssertionError: expected [ { asked: [], held: [] } ] to deeply equal [ { …(2) } ]
 Tests  1 failed | 3 passed (4)
```

### Scratch (c)

Edit: `HydrateEvent.Seeded({ count: seeds.length })` became `HydrateEvent.Seeded({ count: entries.length })`, the number of entries visible in the payload. Run: `pnpm exec vitest run --project react packages/react/test/HydrationPlan.test.ts`. Golden rows fail, among them:

```
 × an entry nested past the bound alone is one EntryTooDeep event
 × a malformed entry alone is one MalformedEntry event
 × an undecodable policy alone is one UndecodablePolicy event
 × an entry whose trace disagrees with its policy alone is one MalformedEntry event
```

### Scratch (d)

Edit: a top-level `const planViaHelper = (payload, subject) => planHydration(payload, subject);` between `hydrateWith`'s doc and its declaration, and `hydrateWith` calling `planViaHelper(payload, subject)`. Run: `node scripts/check-house-style.mjs < /dev/null`.

```
packages/react/src/HydrationEngine.ts  [hydration-seam-calls] `hydrateWith` does not call `planHydration`.
    An entry point calls its planner and then its emitter itself; a call moved elsewhere in the file keeps the count and loses the report.

1 house-style violation(s). See AGENTS.md.
```

### The slice, passing

- The RED test passes at this commit: `pnpm exec vitest run --project react packages/react/test/HydrationPlanHasNoEffect.test.ts` printed `Tests  4 passed (4)`, beside the failing text recorded under `## Plan 02: the RED test`. With the golden, `Tests  47 passed (47)` (4 and 43). The whole react project: 51 files, 925 tests passed.
- `pnpm circular`: `Processed 247 files (1.2s) (69 warnings)` then `No circular dependency found!`. The one new edge is `HydrationEngine.ts` to `QuestionBook.ts`, type only; `QuestionBook.ts` imports nothing local, so no cycle.
- `node scripts/check-house-style.mjs`: `house-style: 683 file(s) clean (3 declared switch(es), 92 type-test file(s))`, no `[hydration-seam*]` line; the budget stays 8/3/2.
- `112-structure.mjs --check src` exits 0. The plan's keys: `engine.planHydration.hold 0`, `engine.hydrateWith.hold 1`, `engine.decl.plannedSeed 1`, `engine.decl.planHydrationNoLookup 1`, `engine.import.askedQuestion 1`, `seeded.lookupTakesQuestion 1`, `seeded.lookupTakesPolicyResource 0`, `atoms.openQuestionSeed 1`, `atoms.openRecordSeed 0`, `src.hold.HydrationEngine.ts 1`, `src.hold.QadiProvider.tsx 1`, `src.files 22` (22 at the phase base too).

## Plan 05: the conformance hydrate side

Source commit `fc034653` (the test commit). The scratch edited `packages/react/src/HydrationEngine.ts`, ran the two files alone with stdin closed, and was reverted with `git checkout -- packages/react/src/HydrationEngine.ts`; `git status --porcelain -- packages` printed nothing after the revert. Before the scratch: the conformance file `Tests  21 passed (21)` (21 at the base), the whole react project 51 files and 925 tests passed, the audit and `112-structure.mjs --check tokens` exit 0, and `112-structure.mjs` prints `test.recordingLookup 4` (the engine tests and the support file).

### Scratch (b)

Edit: in `hydrateWith`, `plan.seeds.map(…)` became `plan.seeds.slice(0, -1).map(…)`, so every planned seed but the last is held. Run: `pnpm exec vitest run --project react packages/react/test/HydrationConformance.test.ts packages/react/test/HydrationPlanHasNoEffect.test.ts`.

The conformance row fails on its pair count, which is asserted before the registry's served seed, so the `s1` served where `s2` was planned last is not reached:

```
 FAIL  |react| test/HydrationConformance.test.ts > hydrateWith: a plan becomes counts and reports > Seeded > the entries seeded are counted as seeded and nothing is announced
AssertionError: expected 1 to equal 2
```

The throwing-reporter row fails on the served seed (`expected [] to deeply equal [ 'x1' ]`), and the RED test fails on `held`:

```
 FAIL  |react| test/HydrationPlanHasNoEffect.test.ts > a hydration payload > hydrateWith opens each planned question and holds each planned seed once
AssertionError: expected { …(3) } to deeply equal { …(3) }
     "held": [
       "e1",
-      "e2",
     ],
-    "pairs": 2,
+    "pairs": 1,
 Tests  12 failed | 13 passed (25)
```

The other failures (the one-entry `EntriesDropped` rows, and the five re-check rows, whose single planned seed the slice also dropped) are the same missing hold seen through other rows.

## Plan 07: the type pins

Source commit `6b515e63` (the test commit). Each scratch edited the expected type of one pin in `packages/react/test/HydrationEvent.tst.ts`, ran `pnpm test:tstyche < /dev/null` (both passes), and was reverted with `git checkout -- packages/react/test/HydrationEvent.tst.ts`; `git status --porcelain -- packages` printed nothing after the last revert. Before the scratches `pnpm test:tstyche` exited 0 in both passes (92 files, 512 tests passed, 2 skipped). With a scratch, each pass reports exactly one failed assertion (`Tests: 1 failed, 512 passed, 1 skipped` in pass 1; `1 failed, 511 passed, 2 skipped` in pass 2), the pin edited and no other. A scratch that left an import of the original pin unused first failed on that import's diagnostic instead of the pin, so e2 and e3 keep the import used with an exported alias in the scratch only; the failing lines below are the pins' own.

### Scratch (e1)

Edit: the planner pin's expected type became `[seedFor: HydrationSeedLookup, payload: unknown, subject: AuthSubject]`, the shape with a lookup parameter back. tstyche, at the pin's line 95:

```
Error: Type '[payload: unknown, subject: AuthSubject]' is not the same as type '[seedFor: HydrationSeedLookup, payload: unknown, subject: AuthSubject]'.
```

### Scratch (e2)

Edit: the seeds pin's expected type became `InitialValues`, the old field's type. tstyche, at line 96:

```
Error: Type 'readonly PlannedSeed[]' is not the same as type 'InitialValues'.
```

### Scratch (e3)

Edit: the lookup pin's expected type became `[policy: Policy, resource: Resource | undefined]`, the old parameters. tstyche, at line 97:

```
Error: Type '[question: AskedQuestion]' is not the same as type '[policy: Policy, resource: Readonly<Record<string, unknown>> | undefined]'.
```

## Plan 10: the close

Taken on the committed tree at `41ddf7b3044a10fc3a09efe03011ce6ffa015c74` (the head after plan 09), each run alone after a process check that printed nothing, with the invocations of the base unchanged. The base is `2f4110485f49d0d5493d19a3f66889867a4a753a`.

### Mutation

`pnpm exec stryker run stryker.react.mjs --mutate packages/react/src/HydrationEngine.ts,packages/react/src/QadiAtoms.ts,packages/react/src/SeededQuestion.ts < /dev/null`, exit 0 (overall 96.05 against the break threshold of 80). `112-mutation.mjs compare` exits 0:

```
packages/react/src/HydrationEngine.ts  base 100  close 100
packages/react/src/QadiAtoms.ts  base 100  close 100
packages/react/src/SeededQuestion.ts  base 88.16  close 88.16
```

| File | Killed + Timeout (base / close) | Open (base / close) | Ignored (base / close) |
| ---- | ------------------------------- | ------------------- | ---------------------- |
| `HydrationEngine.ts` | 126 / 128 | 0 / 0 | 43 / 43 |
| `QadiAtoms.ts` | 25 / 24 | 0 / 0 | 0 / 0 |
| `SeededQuestion.ts` | 67 / 67 | 9 / 9 | 2 / 2 |

`SeededQuestion.ts`'s 9 open mutants are the same 9 as at the base, keyed by status, mutator, replacement and mutated text (the lines moved by the phase's own edits: 313, 83, 184, 184, 313, 313, 313, 317, 205 at the base; 317, 188, 188, 87, 317, 317, 317, 321, 209 at the close). They are the seed-precedence survivors the scorer measures and never credits. No test was added and no equivalence was claimed.

`112-mutation.mjs fresh` exits 0:

```
packages/react/src/HydrationEngine.ts  added lines 34  mutants on them 11  open 0
packages/react/src/QadiAtoms.ts  added lines 2  mutants on them 1  open 0
packages/react/src/SeededQuestion.ts  added lines 6  mutants on them 0  open 0
```

`112-mutation-close.json` records `close_head` (the scorer writes `phase_base` only for the base record); the base's `phase_base` is the sha above.

### Coverage

`pnpm exec vitest run packages/react/ --coverage.enabled --coverage.include='packages/react/src/**' --coverage.exclude=packages/react/src/index.ts --coverage.reporter=json-summary --coverage.reportsDirectory=reports/112-coverage-close < /dev/null`: 51 files, 925 tests passed. `112-mutation.mjs coverage compare` exits 0. Per file and measure, covered/total at the base then at the close, and the uncovered count in brackets:

| File | Lines | Branches | Functions | Statements |
| ---- | ----- | -------- | --------- | ---------- |
| `HydrationEngine.ts` | 96/96 to 97/97 (0, 0) | 37/37 to 37/37 (0, 0) | 27/27 to 28/28 (0, 0) | 103/103 to 105/105 (0, 0) |
| `QadiAtoms.ts` | 27/27 to 27/27 (0, 0) | 4/4 to 4/4 (0, 0) | 10/10 to 10/10 (0, 0) | 29/29 to 29/29 (0, 0) |
| `SeededQuestion.ts` | 52/52 to 52/52 (0, 0) | 28/30 to 28/30 (2, 2) | 12/12 to 12/12 (0, 0) | 56/56 to 56/56 (0, 0) |
| react total | 690/692 to 691/693 (2, 2) | 246/249 to 246/249 (3, 3) | 263/265 to 264/266 (2, 2) | 755/757 to 757/759 (2, 2) |

React total percentages at the close: lines 99.71, branches 98.79, functions 99.24, statements 99.73; every measure is at least the floor of 90 and equal to the base's.

### Surface

After `pnpm build` (exit 0), `node scripts/surface-diff.mjs snapshot ... 112-surface-close.json --phase-base 2f4110485f49d0d5493d19a3f66889867a4a753a` wrote 954 exports over 10 entries; the base holds the same count.

```text
surface-diff: equal, 954 exports over 10 entries
```

`git diff 2f4110485f49d0d5493d19a3f66889867a4a753a -- packages/react/src/index.ts packages/react/package.json spec/overview.md packages/react/test/surface.test.ts` prints nothing (0 bytes).

`pnpm-lock.yaml` is unchanged from the base. `stryker.react.mjs` differs from the base in its doc comment alone (plan 07 added `HydrationPlanHasNoEffect.test.ts` to the list of covering tests); its `mutate` list, thresholds and options are untouched.

## Plan 11: the close audits

Taken on the committed tree at `81a630398930eac07c6611e2d16b3333fc8c1a7b` (the head after plan 10; `git status --porcelain -- packages spec scripts AGENTS.md .changeset stryker.react.mjs` printed nothing). Base `2f4110485f49d0d5493d19a3f66889867a4a753a`. Each command ran from the repository root with stdin closed. The branch has no upstream (`git rev-parse @{u}`: `no upstream configured for branch 'arch-wave-18'`), so nothing was pushed.

| Check | Command | Result |
| ----- | ------- | ------ |
| Characterisation audit | `node 112-characterisation-audit.mjs` | exit 0; `ok titles of 7 files, 6 new (R9 titles)` |
| Structure, all groups | `node 112-structure.mjs --check all` | exit 0 |
| House style | `node scripts/check-house-style.mjs` | `house-style: 683 file(s) clean (3 declared switch(es), 92 type-test file(s))` (the base was 682 and the RED test makes 683) |
| Cycles | `pnpm circular` | `No circular dependency found!` |
| Trailers | `git log --format=... 2f41104..HEAD` | 35 commits; 0 with a trailer count other than 1; all 35 read `Claude Opus 5.5 <noreply@anthropic.com>` |
| Forbidden paths | `git diff --name-only 2f41104..HEAD` | 46 paths; 0 match the forbidden pattern (config.json, state.json, `.agents/`, `.codex/`, `assets/`, `README.md`, `reports/`, `.planning/milestones/`, `*.iter*.md`); outside `.planning/phases/QD-112…` they are the changeset, ROADMAP and STATE, three `packages/react/src` files, seven react tests, `spec/`, and `stryker.react.mjs` |
| Ids in source | added lines of `git diff 2f41104..HEAD -- packages/react/src .changeset` matching D-numbers, OA ids, HSEED-, WX-0, ARCH-150, `112` | 0 |
| Lockfile | `git diff 2f41104..HEAD -- pnpm-lock.yaml` | empty (0 bytes) |
| `packages/react/src` file count | head against base | 22 and 22 |
| Reservation file | `cat "$(git rev-parse --git-common-dir)/qadi-reserved-ids.json"` | CCR 507, ADR 227, BEH 877, INV 462: the base's values (`next-id.mjs` never ran) |

The structure table at head, beside the base values recorded under `## Structure base` (every head value equals the expected head value, and every `tokens` count is at most its base):

| Key | Base | Head | Expected head |
| --- | ---- | ---- | ------------- |
| `engine.planHydration.hold` | 1 | 0 | 0 |
| `engine.planHydration.seedFor` | 2 | 0 | 0 |
| `engine.planHydration.initialValues` | 3 | 0 | 0 |
| `engine.hydrateWith.planHydration` | 1 | 1 | 1 |
| `engine.hydrateWith.emitHydrate` | 1 | 1 | 1 |
| `engine.hydrateWith.hold` | 0 | 1 | 1 |
| `engine.decl.plannedSeed` | 0 | 1 | 1 |
| `engine.decl.planHydrationNoLookup` | 0 | 1 | 1 |
| `engine.decl.planHydrationWithLookup` | 1 | 0 | 0 |
| `engine.import.askedQuestion` | 0 | 1 | 1 |
| `seeded.lookupTakesQuestion` | 0 | 1 | 1 |
| `seeded.lookupTakesPolicyResource` | 1 | 0 | 0 |
| `atoms.openQuestionSeed` | 0 | 1 | 1 |
| `atoms.openRecordSeed` | 1 | 0 | 0 |
| `atoms.openRecordRead` | 1 | 1 | 1 |
| `src.hold.HydrationEngine.ts` | 1 | 1 | 1 |
| `src.hold.QadiProvider.tsx` | 1 | 1 | 1 |
| `src.files` | 22 | 22 | 22 |
| `test.recordingLookup` | 9 | 0 | 0 |
| `test.seedCall` | 4 | 0 | 0 |
| `test.lookupFiles` | `HydrationEngine.test.ts,HydrationSeedFields.test.ts,support/hydrationPlan.ts` | `HydrationEvent.tst.ts,HydrationPlanHasNoEffect.test.ts` | the same |
| `test.supportInitialValues` | 1 | 0 | 0 |

`tokens` at head: `src/HydrationEngine.ts.as` 1, `test/HydrationPlan.test.ts.as` 1, `test/HydrationConformance.test.ts.as` 1, `test/HydrationEngine.test.ts.as` 1 / `.async` 4 / `.await` 4, `test/HydrationSeedFields.test.ts.as` 3, the same as the base; every other count of the ten files and eight kinds is 0, so the three `src` files hold 0 `async`, `await`, `switch`, `untraced`, `any`, `let` and `nonnull`, and the new RED test counts 0 on all eight.

## Plan 11: check:pr

`pnpm check:pr < /dev/null > reports/112-11-check-pr.txt 2>&1`, run alone on `6d69c0993de1337019c1056d69fbc39b4d8f21dc` (the commit that recorded the close audits; it changes no file outside this evidence, so the tree the audits ran on is the tree `check:pr` ran on). Before it, the process check found no vitest, Stryker or `check:pr` process of this repository (pid 31216 is an `npm exec rea-agents mcp` server and pid 45231 the hung leftover shell, left alone). Exit code 0; `run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).` The mutation step is the one `check:pr` removes, and plan 10 ran it on the three files the phase touched.

| Step | Result |
| ---- | ------ |
| 1 `pnpm typecheck` | clean |
| 2 `pnpm lint` | oxlint clean; `house-style: 683 file(s) clean (3 declared switch(es), 92 type-test file(s))` |
| 3 `pnpm circular` | `No circular dependency found!` |
| 4 `pnpm test:tstyche` | pass 1 (tsconfig.tstyche.json): 92 files passed, 513 passed + 1 skipped; pass 2 (tsconfig.test.json): 92 files passed, 512 passed + 2 skipped. The base was 512 + 1 and 511 + 2: one new pin, in both passes |
| 5 `pnpm coverage` | 336 test files passed, 8656 tests passed (the react project inside it is 51 files and 925 tests, against 50 and 921 at the base, read in plan 10); statements 99.71, branches 98.85, functions 99.66, lines 99.86; no threshold failure |
| 6 `pnpm test:bdd` | 34 files, 570 tests passed (the base's count) |
| 7 `pnpm spec:examples` | pass |
| 8 `pnpm spec:verify:strict` | `PASS: 21   FAIL: 0   SKIP: 0` |
| 9 `pnpm spec:gates` | pass |
| 10 `pnpm spec:claims` | pass |
| 11 `pnpm spec:api` | `api-surface: 949 export(s) documented across 9 package(s)` |
| 12 `pnpm spec:package` | pass |
| 13 `pnpm example` | example typecheck clean, 7 files and 43 tests passed, `next build` clean, 30 end-to-end tests passed |
| 14 `pnpm spec:website-examples` | pass |
| 15 `pnpm website` | `astro check` clean, `astro build` clean |
| 16 `pnpm spec:publish` | `9 package(s) and 6 document(s) agree on version (0.12.0)` |
| 17 `pnpm bench:self-test` | `self-test: 25 passed` |
| 18 `pnpm surface:self-test` | `surface-diff self-test: 25 passed` |

`git status --porcelain` after the run lists only the owner's untracked and modified files (`.planning/config.json`, `.agents/`, `.codex/`, the iteration files); nothing of the phase is uncommitted.
