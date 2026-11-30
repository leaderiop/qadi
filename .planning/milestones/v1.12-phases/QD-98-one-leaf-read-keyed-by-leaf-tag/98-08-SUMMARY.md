---
phase: QD-98-one-leaf-read-keyed-by-leaf-tag
plan: 08
subsystem: testing
tags: [tstyche, vitest, PortAccess, MissingResourceId, characterisation, red-rows]
status: complete
requires:
  - 98-01 (the commit subject table, phase_base, the run rules)
  - 98-03/98-04 (98-check.mjs's commit, rows, proof and circular modes)
  - 98-05 (the rows ledger's base-title tables)
  - 98-07 (98-COMMITS.md and the plan 07 madge line, left uncommitted for this plan)
provides:
  - "PortAccess.tst.ts: three negative pins refusing a leading \"toPredicate\" on the relationship, custom and signature reads, each with its positive twin, and six toBe pins of each read's call type"
  - "NOT_CALLABLE_PIN_BUDGET for PortAccess.tst.ts at 9, with its AGENTS.md section 6 row, in the same commit"
  - "packages/core/test/MissingResourceName.test.ts: 355 literal rows (262 green on the base, 93 red titled `without a relation`)"
  - "One red decode row in packages/http/test/QadiHttpError.test.ts"
  - "98-COMMITS.md committed with the three base code commits' passing proof blocks; the Plan 07 and Plan 08 madge lines and the red-rows line committed in 98-RED-EVIDENCE.md"
affects:
  - 98-09 (seen-failing --count 94 over the red rows, and each new pin seen failing on a variant)
  - 98-10 (the typing gate compares the keyed variant with these base pins)
  - 98-12 (the fix turns the 94 red rows green without editing them)
tech-stack:
  added: []
  patterns:
    - "A literal row table over tag x scope x site x name x route, two template call sites: one for the green rows, one whose title carries `without a relation` for the red rows"
    - "Each route runs as one Effect under Effect.suspend and is read through Effect.exit, so a throw or a defect is an outcome (Died) that no row expects"
key-files:
  created:
    - packages/core/test/MissingResourceName.test.ts
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-08-SUMMARY.md
  modified:
    - packages/core/test/PortAccess.tst.ts
    - scripts/check-house-style.mjs
    - AGENTS.md
    - packages/http/test/QadiHttpError.test.ts
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-ROWS.md
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-COMMITS.md
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-RED-EVIDENCE.md
key-decisions:
  - "The name table reuses fixtureJudgement.ts's `alice`, `SITES` and `untypedWith` rather than restating them, so its four sites are the ones the fixture judgement tests already walk"
  - "The red rows are one templated call site whose static title carries `without a relation`, so the phrase is in no green title by construction; the runner expands it into 93 core tests"
  - "The evaluate route has one row per scoped port, each with the name 5 at Resource scope (relationship: no scope) and no resource"
requirements: [LREAD-03, LREAD-04, WX-04, WX-06]
requirements-completed: []
estimate:
  tokens: 150000
actuals:
  tokens: 19300
  tasks: 3
  commits: 3
plan_head_before: 99786c1196f568a26450bbdd54e15c029da01853
plan_head_after: eedb552658685873b956bc3d064a81a6faca79af
coverage:
  - id: D1
    description: "Nine negative pins and six toBe pins in PortAccess.tst.ts, budget and AGENTS row at 9, both tstyche passes green"
    requirement: LREAD-04
    verification:
      - kind: other
        ref: "node scripts/run-tstyche.mjs (490 passed, 2 skipped, 492 total in the rule-on pass)"
        status: pass
      - kind: other
        ref: "node scripts/check-house-style.mjs (660 files clean)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The literal name table: 262 green rows pass on the base; 93 core and 1 http red rows listed by name"
    requirement: LREAD-03
    verification:
      - kind: unit
        ref: "pnpm exec vitest run --project core --project http packages/core/test/MissingResourceName.test.ts packages/http/test/QadiHttpError.test.ts -t \"^(?!.*without a relation)\" (317 passed, 94 skipped)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The three base code commits proven, their madge verdicts recorded and committed"
    requirement: WX-06
    verification:
      - kind: other
        ref: "98-check.mjs proof (3 code commits, each with one passing block); 98-check.mjs circular (3 commits, 244 files, no cycle)"
        status: pass
    human_judgment: false
duration: "about 20 minutes"
completed: 2026-11-29
---

# Phase 98 Plan 08: The base pins and the leaf-name table Summary

**The base now pins three things before the spike. First, the call types of the five port reads. Second, the three reads that take no interpreter refuse a leading `"toPredicate"`. Third, a 355-row literal table records what a scoped read, its judgement and `evaluate` do with each kind of leaf name. The live defect is in that table as 93 core rows and 1 http row, all red and titled `without a relation`.**

## Commits

| Task | Commit | Subject |
| ---- | ------ | ------- |
| 1 | 8434de02 | `test(98-08): pin each port read's call types` |
| 2 | f03d6e25 | `test(98-08): pin what a scoped read and its judgement do with the leaf's name` |
| 3 | eedb5526 | `docs(98-08): record the base commits' proof` |

Each commit holds exactly the paths in the table and carries one trailer. The commit judge passes for all three.

## Task 1: the call-type pins

- **Three negative pins** of the form `expect<Params<typeof askX>>().type.not.toBeCallableWith("toPredicate", subject, <leaf>, resource)`, one each for `askRelationship`, `askCustom` and `askSignature`. Their titles are "a relationship read admits no translator", "a custom read admits no translator" and "a signature read admits no translator". Each sits beside the existing positive twin with the same subject text.
- **Six `toBe` pins.** I read each expected type from the base compiler on a scratch clone, not from memory, by assigning each call to `never` and reading TS2322:

| Call | Base type |
| ---- | --------- |
| `askActed("toPredicate", subject, anyActedLeaf, undefined)` | `Effect.Effect<ActedResult, DecisionHistoryUnavailable, DecisionHistory>` (no `MissingResourceId`: CONTEXT's fact holds) |
| `askActed("evaluate", subject, actedLeaf, resource)` | `Effect.Effect<ActedResult, DecisionHistoryUnavailable \| MissingResourceId, DecisionHistory>` |
| `readAttribute("evaluate", subject, attributeLeaf)` | `Effect.Effect<unknown, AttributeResolveError, AttributeResolver>` |
| `askRelationship(subject, relationshipLeaf, resource)` | `Effect.Effect<RelatedResult, MissingResourceId \| RelationshipResolveError, RelationshipResolver>` |
| `askCustom(subject, customLeaf, resource)` | `Effect.Effect<boolean, CustomPredicateError, CustomPredicate>` |
| `askSignature(subject, signatureLeaf, resource)` | `Effect.Effect<ReadonlyArray<Signature>, MissingResourceId \| SignatureHistoryUnavailable, SignatureHistory>` |

- `declare const anyActedLeaf: AnyActedLeaf` is added, with every new type brought in by `import type`. The header comment gains a paragraph on what the file now pins. The existing pins are unchanged, byte for byte.
- `NOT_CALLABLE_PIN_BUDGET` for the file is now `{ callable: 9, constructable: 0 }`. The AGENTS.md §6 row reads `| packages/core/test/PortAccess.tst.ts | 9 | 0 | The five port reads return an Effect: refused through Params<…>, and the three that admit no translator |`. No other budget or row moved.
- In `98-ROWS.md`, the ten base titles of `PortAccess.tst.ts` are marked `kept`, and the nine new titles are listed in table two.

## Task 2: the leaf-name table

`packages/core/test/MissingResourceName.test.ts` has these dimensions:

- **Tags and scopes:** `HasActed` and `HasNotActed` at `Resource` and `Any`, `HasRelationship` with no scope, and `HasSignature` at `Resource` and `Any`. That is seven leaf kinds.
- **Sites:** the four sites of `fixtureJudgement.ts`: no resource, a resource with no id, a resource whose id is not a string, and a usable id.
- **Names:** `"approved"`, `""`, `"résumé"` (combining characters, not normalised), `5`, a symbol, `undefined`, `null` and `{}`.
- **Routes:**
  - The read (`evaluate` interpreter, `fixturePortsLayer` with empty answers): 224 rows.
  - The judgement (`actedOutcomeFromEvents`, `signatureOutcomeFromSignatures`): 128 rows.
  - `evaluate`: one row per scoped port, 3 rows.
- **Total:** 355 literal rows. Every expectation is written out in the table. For the green rows, I probed the answers on a scratch clone; the red rows hold the fixed behaviour.

The 93 red rows are exactly the rows with a non-string name, at `Resource` scope or no scope, at a site with no usable id. On the base, every one of them dies or throws with `Schema validation failed`. I checked that this set matches the probe in both directions. Each red row expects `{ _tag: "MissingResourceId", hasRelation: false }`, read through `Object.hasOwn`.

The http row decodes `{ _tag: "MissingResourceId" }` through `MissingResourceIdResponse` and expects a `MissingResourceId` with no own `relation`. It is titled "a MissingResourceId body decodes to the error without a relation". No other line of `QadiHttpError.test.ts` changed.

**Measured red counts** (these feed `--count` for plans 09 and 12):

| Count | Core | http | How it was counted |
| ----- | ---- | ---- | ------------------ |
| Runtime | 93 | 1 | `vitest list --staticParse=false -t "without a relation"`, 94 in all |
| Static | 1 | 1 | The plan's literal `vitest list` command without `--staticParse=false` |

The static count is lower because the default static parse lists the one templated call site in each file.

- **Green rows on the tree:** the plan's command passes with 317 tests (262 core and 55 http) and skips 94.
- **Probes, on scratch clones only, never on the tree:**
  - The red rows on the base: 94 failed, each with `expected { _tag: 'Died', … } to deeply equal { _tag: 'MissingResourceId', … }`.
  - Under a sketched fix in the clone (`relation: Schema.optional(Schema.String)`, and the name set only when it is a string), all 411 tests of both files pass. The red rows can be met, and the green rows are held.

## Task 3: the proof

- `98-COMMITS.md` holds three passing blocks: df2e5436, 8434de02 and f03d6e25. Each records:
  - typecheck, build and house style
  - vitest with the red exclusion: 3195 passed at 8434de02; 3457 passed and 94 skipped at f03d6e25
  - tstyche: 490 passed, 2 skipped, 492 total
  - api-surface: 946
  - surface: equal, 951 exports
- `98-RED-EVIDENCE.md`:
  - `## Plan 07` sits directly above the plan 07 madge line.
  - `## Plan 08` holds the two plan 08 madge lines (244 files, no cycle) and `- red-rows: core 93, http 1 …`.
- `98-check.mjs proof` gives "3 code commits since phase_base, each with one passing block".
- `98-check.mjs circular` gives "3 commits since phase_base touch packages/, each with its madge line of 244 files and no cycle".
- `rows`, `scan-ids --commit` and `scan-forbidden --commit` pass for both code commits. `scratch-clean` and `scratch-clean --check` pass, and the tree is clean.

## Deviations from Plan

1. **The probe used vitest in the clone, not Node type stripping.** `Admission.ts` has a parameter property that Node's strip-only mode refuses. TypeScript 7 (the installed `tsc`) has no JS API, so I read the call types from TS2322 messages.
2. **`SITES` is imported, not redeclared.** `fixtureJudgement.ts` already exports the four sites with these exact meanings, along with `alice` and `untypedWith`. The new file imports them, and declares `NAMES` at module scope.
3. **I ran the red rows only on the scratch clone.** That was a probe, outside any verify. Running them there confirmed they fail for the reason they name, and pass under the fix. They never ran on the tree.
4. **The pin guard was late once.** I ran it after the first write of the new test file instead of before it, because the generated file was written in the same step as the generator. It passed before and after, and before every commit.

No Effect-native module was missing: the table uses `Match.discriminatorsExhaustive`, `Effect.fromResult`, `Exit.match` and `Cause.findErrorOption`.

## Known Stubs

None.

## Self-Check: PASSED

- `packages/core/test/MissingResourceName.test.ts` exists and contains `without a relation`.
- `PortAccess.tst.ts` contains `toBeCallableWith("toPredicate", subject, relationshipLeaf`.
- 8434de02, f03d6e25 and eedb5526 are ancestors of HEAD.
