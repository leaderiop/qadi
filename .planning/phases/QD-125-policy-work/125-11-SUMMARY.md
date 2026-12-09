---
phase: QD-125-policy-work
plan: 11
subsystem: devtools-model
tags: [effect, devtools, export-as-a-test, placeholders, property-tests, type-pins, typescript-7]
status: complete

requires:
  - phase: QD-125-policy-work
    provides: "exportTest, ExportSource, ExportedTest and the two goldens (plan 10); Pin.unseeded and makePin (plan 03); replayInput's unseededByReplay; core's redactRecord and the record's erased paths (ADR-QD-235)"
provides:
  - "ExportedTest.Exported.placeholders is filled: each erased resource field (the record's erased.paths) and each unseeded field is a top-level const stand_in_N, named in file order, typed by its form, with a // comment naming its path and kind and 'replace with the real value'"
  - "The written question runs through simulate with the stand-ins in place, so reproduces and the it.effect / it.effect.skip choice read the same input the text writes; a skipped case's comment names each stand-in to fill"
  - "ExportTest.parse.property.test.ts: 200 hostile samples per source kind parsed by typescript 7's own API; ExportTest.noleak.property.test.ts: 200 sentinel scenarios over every source kind"
  - "packages/devtools/test/exportedParse.ts: parseTexts(texts), a batch parse of exported texts through typescript/unstable/sync with a virtual file system (reusable by plan 12)"
  - "ExportTest.tst.ts: two negative pins (a core Question, a SimulationQuestion) with positive twins; NOT_CALLABLE_PIN_BUDGET and AGENTS.md section 6 gain the one row"
affects: [125-12, 125-13, 125-32]

requirements-completed: [DVPOL-02]

actuals:
  tokens: 12200
  tasks: 3
  commits: 3
plan_head_before: 10d8893679c983568ff9eec8be9126fd9e96ab4e
plan_head_after: d9772b8f5e525d70ece73e1057ddbcde6d514291

tech-stack:
  added: []
  patterns:
    - "A value the record cannot give is a Hole on a Case (erased key or unseeded field), filled with its empty stand-in in the input the dock runs, named at file level, and written by reference through one emitter (a private Reference class jsonLiteral writes as a bare name)"
    - "A comment that carries a record-derived path is a // line written through stringLiteral, never a /** */ block: JSON.stringify leaves '*/' alone and U+2028 ends a // comment, so the emitter escapes the separators and the comment is a line"
    - "A property over generated source text parses a whole sampled batch with one server (FastCheck.sample at a fixed seed), not one text per run"

key-files:
  created:
    - packages/devtools/test/exportedParse.ts
    - packages/devtools/test/model/ExportTest.parse.property.test.ts
    - packages/devtools/test/model/ExportTest.noleak.property.test.ts
    - packages/devtools/test/model/ExportTest.tst.ts
  modified:
    - packages/devtools/src/model/ExportTest.ts
    - packages/devtools/test/model/ExportTest.test.ts
    - packages/devtools/test/exported/decision-has-role.test.ts
    - packages/devtools/test/exported/catalog-form.test.ts
    - scripts/check-house-style.mjs
    - AGENTS.md

key-decisions:
  - "Every Decision export has a stand-in for each of the seven unseededByReplay fields (a replay seeds only the subject id), so every decision text states what a replay cannot seed; a Pin gets one only for a field its unseeded list names and its input does not list. Read literally from D-11 and UI-SPEC's 'with these stand-ins'; it makes the two committed goldens longer by seven consts each."
  - "An erased resource field's form is gone with its value, so its stand-in is the empty string, typed string. The names come from erased.paths, which core fills with the top-level keys the record's own policy reads (namedErasedKeys), so no policy walk is needed and POLICY_WALK_BUDGET is untouched; a key the resource still holds is not erased and gets none."
  - "Unseeded paths are subject.roles, subject.permissions, subject.attributes and ports.attributes, ports.relationships, ports.history, ports.signatures; an erased path is resource.<key>."
  - "The stand-in constant's types come from a table closed over SimulationField; the @qadi/core types it names (PermissionKey, RelationshipEdgeInput, ActedEventInput, SignatureInput) are collected as the text is written and imported with import type."
  - "A catalog export name matching stand_in_<digits> is refused as CatalogNameNotIdentifier, as the template's own bindings already are."
  - "The skipped case's comment names the stand-ins ('fill in stand_in_1, stand_in_2 (the placeholders above), then remove .skip.'); with no stand-ins (a named pin) it keeps plan 10's words."

patterns-established:
  - "ExportTest.ts still holds no schema decode, JSON.parse, policy walk or hasCustom: only NOT_CALLABLE_PIN_BUDGET changed (git diff of scripts/check-house-style.mjs against 125-01-base.sha is the one added row)"

coverage:
  - id: D1
    description: "An erased resource field is a named stand-in with its path, kind and 'replace with the real value', and the case that cannot reproduce the recorded outcome is it.effect.skip with reproduces false; no erased value appears"
    requirement: DVPOL-02
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/ExportTest.test.ts#exportTest placeholders an erased resource field is a named stand-in and the case that cannot reproduce is skipped"
        status: pass
    human_judgment: false
  - id: D2
    description: "A log row's unseeded fields are stand-ins named in order and typed by their form; a pin gets one only for a listed, unseeded field; Pin and Pins write their cases with stand-in names unique across the file"
    requirement: DVPOL-02
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/ExportTest.test.ts#exportTest placeholders"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/ExportTest.test.ts#exportTest pins"
        status: pass
    human_judgment: false
  - id: D3
    description: "For hostile strings in every value position of every source kind, each exported text parses with no diagnostic and holds only imports, stand-in consts, one describe call, the template's calls, no cast, non-null, type assertion or any, and __proto__ only as a computed key"
    requirement: DVPOL-02
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/ExportTest.parse.property.test.ts"
        status: pass
    human_judgment: false
  - id: D4
    description: "No erased sentinel, trace-reason sentinel or captured-answer sentinel is in any text or placeholder of any source kind exported from projected records; a kept value does reach the text"
    requirement: DVPOL-02
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/ExportTest.noleak.property.test.ts"
        status: pass
    human_judgment: false
  - id: D5
    description: "exportTest cannot be called with a core Question or a SimulationQuestion, by type; the one budget row is recorded where it is checked"
    requirement: DVPOL-02
    verification:
      - kind: other
        ref: "pnpm test:tstyche packages/devtools (ExportTest.tst.ts) and node scripts/check-house-style.mjs ([not-callable-pin], [not-callable-pin-table], [not-callable-control])"
        status: pass
    human_judgment: false

duration: 18min
completed: 2026-12-09
---

# Phase 125 Plan 11: Export's honesty Summary

**An erased resource field or an unseeded replay field becomes a named, typed `stand_in_N` constant the written question runs with (a case that cannot reproduce is `it.effect.skip`), proved by a hostile-string parse property read by typescript 7's own API, a sentinel no-leak property over every source kind, and two negative type pins that refuse a `Question` and a `SimulationQuestion`.**

## Performance

- **Duration:** 18 min
- **Started:** 2026-12-09T02:54Z
- **Completed:** 2026-12-09T03:12Z
- **Tasks:** 3 (task 1 is the tracer)
- **Files modified:** 10 (4 created, 6 modified; the two goldens are regenerated)

## Accomplishments

- `ExportTest.ts`: a `Case` carries its `holes`; `filled` builds the input the dock runs (an empty stand-in in each hole) and the holes themselves; `fileText` names them once per file and writes the constants before the `describe`; `exported` answers `placeholders` from the same naming. The run and the text are the same question, so `reproduces` and the skip rule are about what is written.
- The tracer proved the path on a record whose `owner` the sink's allowlist erased (a real `redactRecord` projection): `const stand_in_1: string = "";`, its comment `"resource.owner" (Erased): replace with the real value.`, `owner: stand_in_1` in the resource, `it.effect.skip(`, `reproduces` false, and no value of the erased field anywhere.
- The parse property (200 samples per source kind, fixed seed) feeds hostile strings through subject ids, actions, resource keys and values, policy leaves, obligation ids and attributes, erased paths, policy refs, catalog module and export names, pin labels, roles, permissions, attributes, edges, events and signatures. Two deliberate mutations were each caught: writing `__proto__` as a plain key, and dropping the U+2028 escape.
- The no-leak property plants sentinels in the erased resource fields, a trace reason and a snapshot's captured answers, projects with `redactRecord` under five redactions, exports every source kind, and also reads the control the other way (a kept value reaches the text). Deliberately skipping the projection made it fail.
- `ExportTest.tst.ts`: `Params<typeof exportTest>` with two positive pins (a `Decision`, a `Pin`) and two negative ones; `NOT_CALLABLE_PIN_BUDGET` and AGENTS.md section 6 gain the row. The plan's own check holds: the diff of `scripts/check-house-style.mjs` against `125-01-base.sha` is exactly one line.

## Task Commits

1. **Task 1 (tracer): an erased or unseeded value is a named stand-in; the case that cannot reproduce is skipped** - `d20546849` (feat)
2. **Task 2: the parse property, the no-leak property and the pins sources' placeholders** - `786b82f44` (test)
3. **Task 3: the type pins, the budget row and the AGENTS.md row** - `d9772b8f5` (test)

**Plan metadata:** the docs commit that follows this file.

## Files Created/Modified

- `packages/devtools/src/model/ExportTest.ts` - holes, stand-ins, the `Reference` emitter value, type imports, placeholder naming
- `packages/devtools/test/model/ExportTest.test.ts` - placeholder tests (erased, unseeded, seeded, numbering) and the denial pin case
- `packages/devtools/test/model/ExportTest.parse.property.test.ts`, `ExportTest.noleak.property.test.ts` - the two properties
- `packages/devtools/test/exportedParse.ts` - `parseTexts`: one server, a virtual file system, each text a file
- `packages/devtools/test/model/ExportTest.tst.ts` - the negative pins and twins
- `packages/devtools/test/exported/decision-has-role.test.ts`, `catalog-form.test.ts` - regenerated goldens (seven stand-ins each)
- `scripts/check-house-style.mjs`, `AGENTS.md` - the one `NOT_CALLABLE_PIN_BUDGET` row

## Decisions Made

See `key-decisions`. The two that change what a reader sees: every decision text now states what a replay cannot seed, and a stand-in for an erased field is the empty string because the field's form is erased with its value.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `typescript` 7 has no `createSourceFile`**
- **Found during:** Task 2
- **Issue:** the plan names `typescript`'s `createSourceFile` and `SyntaxKind`; the installed `typescript@7.0.2` exports only a version, and its parser is `typescript/unstable/sync`'s `API`, which reads files.
- **Fix:** `test/exportedParse.ts` runs the `API` over `typescript/unstable/fs`'s virtual file system (one tsconfig, one file per text, `noLib`), reads syntactic diagnostics and the node tree with the `unstable/ast` guards, and parses the whole sampled batch with one server. The property samples with `FastCheck.sample` at a fixed seed instead of one parse per run, so it does not shrink; a counterexample names its text.
- **Files modified:** `packages/devtools/test/exportedParse.ts`, `ExportTest.parse.property.test.ts`
- **Verification:** the parse property passes, and two mutations of the emitter each fail it.
- **Committed in:** `786b82f44`

**2. [Rule 1 - Bug] The no-leak property cannot live in core's `Redaction.property.test.ts`**
- **Found during:** Task 2
- **Issue:** the plan's truth says the property is "in the sentinel method of core's `Redaction.property.test.ts`", but the files list (and the dependency direction) puts it in `@qadi/devtools`, which core cannot import.
- **Fix:** `ExportTest.noleak.property.test.ts` follows core's sentinel method (planted ASCII sentinels, `redactRecord` with the same redaction cases, a keeps control) and exports through `exportTest`.
- **Committed in:** `786b82f44`

**3. [Rule 2 - Missing critical] A comment that carries a record path must not be a block comment**
- **Found during:** Task 1
- **Issue:** D-11 calls for a doc comment naming the path, and the path of an erased key is record-derived; `JSON.stringify` leaves `*/` alone, so a hostile key would close a `/** */` comment.
- **Fix:** the comment is a `//` line written through `stringLiteral` (which escapes both line separators and the JSON escapes), so no input ends it. The parse property covers it.
- **Committed in:** `d20546849`

**4. [Rule 1 - Bug] A host-text sentinel would need a hand-built port error**
- **Found during:** Task 2
- **Issue:** a Failed record carrying a sentinel `cause` needs `AttributeResolveError` built in a test, which `PORT_DOUBLE_BUDGET` counts, and the plan says the phase changes no budget but `NOT_CALLABLE_PIN_BUDGET`.
- **Fix:** the no-leak scenarios carry no failed record; host-text erasure is core's own property, and a Failed outcome carries a tag only into an export.
- **Committed in:** `786b82f44`

### Plan-directed departures (decided, not auto-fixed)

- **Implementation of the pins sources was already in plan 10.** `Pin` and `Pins` (one case per asserted pin, `left` counted by reason) landed in plan 10's tracer; this plan adds their stand-ins and the denial/numbering tests. Task 2 is `tdd="true"` in a `type: execute` plan, and its implementation landed in Task 1 (the stand-ins are one change to the case builder), so there is no RED commit; the tests were run against real behaviour, and the mutation runs above show they fail when the behaviour is wrong.
- **Every decision text carries seven unseeded stand-ins** (key-decision 1). Reading D-11 as "only where a field is needed" would need a policy walk (`POLICY_WALK_BUDGET`) or a trial run; the literal reading needs neither. The cost is longer files; the benefit is that every decision file says what its replay did not seed. Plan 12's `unseeded-grants` golden is then an ordinary decision with a recorded allow its stand-ins cannot reproduce (skipped).
- **A decision text's ports are fixtures over the empty stand-ins** (`attributeResolverFromRecord(stand_in_4)`), not the fail-closed defaults plan 10 wrote when the input listed nothing. `simulate` runs with the same empty data, so `reproduces` is true for the same cases it was, and a case the empty data does not give back is skipped.

### Owner-approved expectation changes

None. No existing test was changed.

### Plan-directed update of a test written in this phase

- `packages/devtools/test/exported/decision-has-role.test.ts` (created in `48f022503`, plan 10) and `catalog-form.test.ts` (created in `c203b29cf`, plan 10) are generated goldens. They are regenerated, not edited: each now opens with seven stand-in constants and writes its ports and subject through them (`ExportTest.golden.test.ts` regenerates them byte for byte and they still run green). Both were pinned to the interim state before stand-ins existed; plan 12 replaces the table that lists them.

---

**Total deviations:** 4 auto-fixed (1 Rule 3, 2 Rule 1, 1 Rule 2), 3 plan-directed departures.
**Impact on plan:** none changes the goal; the typescript 7 fix changes how the parse property samples (batch, no shrink), and the no-leak property drops the host-text sentinel.

## Issues Encountered

- The Write tool turned the escape sequences for U+2028, U+2029, NUL and a lone surrogate in two new test files into raw characters (carry note 40), which broke a regex literal. Found by the parse error, fixed by rewriting each non-ASCII or control character as an escape; `grep -nP '[^\x00-\x7F]'` prints nothing for every file this plan wrote.
- `pnpm exec tsc -p tsconfig.test.json` (not `tsc -b packages/devtools`) is what type-checks the goldens and the new helper; both are clean.

## User Setup Required

None - no external service configuration required.

## Known Stubs

None in this plan's files. The `.planning/WINDOWS.md` row for `ExportedTest.Exported.placeholders` (row 4) is marked fixed. Row 3 (the `PinsPanel` press handlers) stays open for plan 13.

## Next Phase Readiness

Notes for later plans (also in the return message):

- **Plan 12** (`ExportTestText`, the goldens): `placeholders[i]` is `{ name: "stand_in_N", path, kind, json }` with `path` one of `resource.<key>`, `subject.roles`, `subject.permissions`, `subject.attributes`, `ports.attributes`, `ports.relationships`, `ports.history`, `ports.signatures`. UI-SPEC's two placeholder lines take `{identifier}` = `name` and `{path}` = `path`; `kind` picks "erased by this record's redaction" or "not seeded from the record". Every `Decision` export has the seven unseeded entries, so the list is never empty for a decision; the skip comment already names the stand-ins in the text. `ExportPlaceholder.json` is the stand-in value (`""`, `[]` or `{}`), still typed `unknown`. `test/exportedParse.ts` (`parseTexts`) parses any set of texts with typescript 7; use it for a golden syntax check if wanted. Regenerating a golden after a template change: the temporary-test recipe in plan 10's SUMMARY still holds (run, then delete the test).
- **Plan 12 goldens:** an `erased-resource-field` golden is a decision record built through `redactRecord` (see `projectedEntry` in `ExportTest.test.ts`), whose policy reads the erased key; `unseeded-grants` is any decision whose recorded allow the empty stand-ins do not give back.
- **Plan 13:** the Copy-as-test handlers (WINDOWS.md row 3) take `ExportedTest.Exported`; `placeholders` and `reproduces` are what the panel words.
- **Plan 32:** rewrite as built: BEH-QD-1002 (stand-in names and paths above; the unseeded stand-ins on every decision; the skip comment), INV-QD-492 (the parse property reads the syntax tree, with typescript 7's `unstable/sync` API), INV-QD-493 (the no-leak property is in devtools, not core's `Redaction.property.test.ts`).
- **Any plan:** `typescript` is 7.x here: there is no `createSourceFile`; the in-tree readers use `typescript/unstable/sync` (needs a native server, and a virtual file system lets a test hand it text).

---
*Phase: QD-125-policy-work*
*Completed: 2026-12-09*

## Self-Check: PASSED

- Created files all present: `packages/devtools/test/exportedParse.ts`, `ExportTest.parse.property.test.ts`, `ExportTest.noleak.property.test.ts`, `ExportTest.tst.ts`.
- Commits `d20546849`, `786b82f44`, `d9772b8f5` are ancestors of HEAD; `git rev-list --count` from the ledger base is 3.
- Plan verification: the three vitest files and the golden pass (32 tests in 4 files), `pnpm test:tstyche packages/devtools` passes (18 files, `ExportTest.tst.ts` among them), `node scripts/check-house-style.mjs` clean, and its diff against `125-01-base.sha` is the one row. Also clean: `tsc -b packages/devtools`, `tsc -p tsconfig.test.json`, `pnpm circular`, oxlint on the touched files; the whole devtools project passes (130 files, 2616 tests).
- Acceptance: `ExportTest.test.ts` asserts `stand_in_1`, `Erased`, `replace with the real value` and `it.effect.skip(`; the parse property names `AsExpression`, `NonNullExpression`, `TypeAssertionExpression`, `AnyKeyword` (through `FORBIDDEN_KINDS`) and `ComputedPropertyName`; the no-leak property names `redactRecord` and the `ZQSENTINEL` prefix; `grep -n "ExportTest.tst.ts" AGENTS.md scripts/check-house-style.mjs` prints one line from each.
