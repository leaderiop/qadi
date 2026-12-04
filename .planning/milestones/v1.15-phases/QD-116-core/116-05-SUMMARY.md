---
phase: QD-116-core
plan: 05
subsystem: core
tags: [wire, codec, untrusted-decode, allow-list, resource, subject, spec, changeset, effect]

requires:
  - phase: QD-116-core plan 04
    provides: SubjectKey and the seed classes' optional subjectKey
provides:
  - "@qadi/core exports ClientDecisionWire, encodeClientDecision and decodeClientDecision: a seed's allow-listed wire form, decoded only through untrustedDecoder"
  - "@qadi/core exports ResourceWire, ResourceWireRefusal and encodeResourceWire: canonical bounded JSON for a resource with a closed typed refusal, never throwing"
  - "@qadi/core exports AuthSubjectWire, encodeAuthSubject and decodeAuthSubject: a subject with sorted grant arrays"
affects: [QD-116-core plans 06 to 11]

actuals:
  tokens: 119000
  tasks: 3
  commits: 4

tech-stack:
  added: []
  patterns: ["Struct.pick allow-list over a wire field struct plus a field-classification test", "Schema.decodeTo to instanceOf(seed class) with SchemaGetter.transformEffect refusing through SchemaIssue.InvalidValue", "a never-throwing Result walk with an ancestor stack and a closed Data.taggedEnum refusal"]

key-files:
  created:
    - packages/core/src/ClientDecisionWire.ts
    - packages/core/src/ResourceWire.ts
    - packages/core/src/AuthSubjectWire.ts
    - packages/core/test/ClientDecisionWire.test.ts
    - packages/core/test/ResourceWire.test.ts
    - packages/core/test/AuthSubjectWire.test.ts
    - .changeset/core-wire-codecs.md
  modified:
    - packages/core/src/index.ts
    - packages/core/test/surface.test.ts
    - scripts/check-house-style.mjs
    - AGENTS.md
    - spec/overview.md
    - spec/behaviors/19-hydration.md
    - spec/decisions/228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md
    - spec/decisions/002-schema-derived-policy-adt.md
    - spec/decisions/143-untrusted-json-is-decoded-through-one-module.md
    - spec/decisions/157-a-seeds-fields-are-the-wires-stated-once.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "encodeClientDecision answers a Result, because the installed Schema.encodeResult type admits SchemaError; for a seed the classes accept it is always a success"
  - "ResourceWire uses the installed Schema.JsonObject (Record(String, Json)), the module the plan's hand-written Record would have duplicated"
  - "ResourceWireRefusal has seven arms (Circular, TooDeep, NonFinite, Unrepresentable, Date, Instance, Unreadable), the ones the task's action and behaviour lists name"

requirements-completed: [CWIRE-04, CWIRE-05, CWIRE-09]

duration: about 35min
completed: 2026-12-03
status: complete
plan_head_before: 4ade6d2f46baca4e34b00c65dceb3af5ccb71b50
plan_head_after: f7f18f4ed5b9372a6cb226736959078616d4d652
commits: 4
---

# Phase QD-116 Plan 05: The wire codecs Summary

**`@qadi/core` exports three wire codecs: `ClientDecisionWire` (a seed by allow-list, decoded only through `untrustedDecoder`, refusing a disagreeing disclosed trace), `ResourceWire` (canonical bounded JSON with a closed seven-arm refusal, never throwing) and `AuthSubjectWire` (sorted grant arrays, strict decode).**

## Accomplishments
- `ClientDecisionWire.ts`: the `Allow` and `Deny` arms are `Struct.pick` of `DecisionWireAllow.fields` and `DecisionWireDeny.fields` by `ALLOW_CARRIED` and `DENY_CARRIED` (exported from the module, kept out of the barrel) plus `disclosure` and an optional `subjectKey`. Each arm is `Schema.decodeTo(Schema.instanceOf(<seed class>))`; decode strips `subjectId` and `subjectKey` into the entry, refuses through `seedEntryAgrees`, else returns `seededDecisionOf`. Encode picks an explicit allow-list from the class, so nothing an instance holds beside its fields can reach the wire. `Struct.omit` appears nowhere in the file.
- `ResourceWire.ts`: one recursive walk with an ancestor stack, depth counted as the receiver's guard counts it, per-read `Result.try` so a throwing getter or trap is `Unreadable` at its own key, containers rebuilt with `Object.fromEntries` so `__proto__` stays data. No reuse of `wireHazard`/`toJson`; `OpaqueKind` and `EncodeRefusal` untouched.
- `AuthSubjectWire.ts`: a plain `Schema.Struct` of the id, two string arrays (permissions as a `${string}:${string}` template literal) and the attributes as `ResourceWire`; two functions, no `Schema.decodeTo`, no counted token.
- `UNTRUSTED_DECODE_BUDGET`: one row, `packages/core/src/ClientDecisionWire.ts`, measured **2** (lines 69 and 85, one `Schema.decodeTo` per arm), `_NAMES` `["ClientDecisionWire"]`, and the AGENTS.md section 7a row. `ResourceWire.ts` and `AuthSubjectWire.ts` hold no counted token and have no row.
- Records: overview rows (nine names), BEH-QD-880 and BEH-QD-881, ADR-QD-228 Rev 1.4, dated notes on ADR-QD-002, ADR-QD-143 and ADR-QD-157, traceability (two BEH rows, INV-QD-305 and INV-QD-333 evidence, three section 4 test rows), the CCR-QD-509 row, `.changeset/core-wire-codecs.md` (minor, no Breaking).

## Evidence
- New tests: 40 (ClientDecisionWire 16, ResourceWire 15, AuthSubjectWire 9), plus 6 new names in `surface.test.ts`'s root list. `pnpm vitest run --project core` on the four files: 41 passed.
- `pnpm check:pr`: exit 0. Core+react+others `Test Files 344 passed (344)`, `Tests 8754 passed (8754)`; second project `34 files, 570 tests`; `house-style: 696 file(s) clean`; `spec-revise --check` ok; `verify-traceability.sh --strict` PASS 21, FAIL 0; `api-surface: 967 export(s) documented` (958 before, +9); `package-install: 9 package(s) ... 551 runtime export(s)`. Last lines of `reports/116-05-check-pr.log`:

```
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
```

## Task Commits
1. **Task 1 (tracer): ClientDecisionWire, barrel, surface, budget row, section 7a row, tests** - `ec2f8d56` (feat)
2. **Task 2 RED: ResourceWire and AuthSubjectWire tests** - `c3ff7de3` (test)
3. **Task 2 GREEN: ResourceWire and AuthSubjectWire** - `f07756dd` (feat)
4. **Task 3: records and changeset; check:pr green** - `f7f18f4e` (docs); no fix commit needed

New ids: BEH-QD-880 and BEH-QD-881 (from `next-id.mjs`; BEH-QD-882 was also reserved by a second call and is an unused gap, which the register tolerates). ADR-QD-228, INV-QD-463 and CCR-QD-509 were the reserved ones.

## Deviations from Plan

**1. [Rule 3 - Blocking] Commit trailer names Sonnet 5.5, not Opus 5.5** - as in plans 01 to 04; one `Co-Authored-By:` line per commit, the trailer check printed 1 for all four.

**2. [Note] `encodeClientDecision` returns a `Result`.** The plan allowed it when the installed encoder admits a failure: `Schema.encodeResult` is typed `Result<Encoded, SchemaError>`. Plan 116-10 will read `.success`. The doc comment says why.

**3. [Note] `Equal` after the round trip is exact only up to `undefined`-valued trace keys.** An evaluated trace holds `label: undefined` and `visibleFields: undefined` as own keys, which JSON cannot carry, so a disclosed seed built from an evaluated decision is not `Equal.equals` to its decoded form. The property test compares a disclosed seed by wire text and a withheld one by `Equal`; hand-built disclosed traces omit the keys and are compared by `Equal`. No expectation of an existing test changed. Recorded in BEH-QD-880.

**4. [Note] `ResourceWireRefusal` has seven arms,** the ones the task's action and behaviour lists name; the objective's wording ("ninth", "listed eight") did not match them. `Unreadable` is the one the plan's choices added.

**5. [Note] `ResourceWire` is `Schema.JsonObject`,** the installed `Record(String, Json)`, instead of writing the record by hand.

**6. [Note] Known limit, recorded in BEH-QD-881:** `encodeResourceWire` counts depth from the resource, so a subject's attributes nested exactly to the bound encode and are then refused `TooDeep` by `decodeAuthSubject`, whose guard counts the subject's own level. A caller that needs the round trip keeps attributes one level shallower.

**7. [Note] ADR-QD-002 has no Revision / Change History rows,** so `spec-revise.mjs` declined it; the dated amendment is in place and the CCR row names the file without a revision.

**Total deviations:** 1 attribution, 6 notes. **Impact:** none on any existing wire, tag or test.

## Issues Encountered
None blocking. The `[no-type-assertion]` gate caught one `as` in my first test draft; fixed with a typed assignment.

## Known Stubs
None.

## Threat Flags
None beyond the plan's register. T-116-11 is pinned by the field-classification tests and the withheld-wire test; T-116-12 by the disagreeing-trace refusal; T-116-13 by the depth boundary on either side for both decoders and the encoder; T-116-14 by the own `__proto__` key tests on `encodeResourceWire` and `decodeAuthSubject`; T-116-15 by the strict decode tests.

## User Setup Required
None.

## Next Phase Readiness
The three codecs are in core for plans 116-10 and 116-11 (the decisions endpoint reads `encodeClientDecision(...)` as a `Result` and `ResourceWire` for its rows). ADR-QD-228 (Rev 1.4) and CCR-QD-509 stay open for later revisions.

## Self-Check: PASSED
- Files exist: `packages/core/src/ClientDecisionWire.ts`, `packages/core/src/ResourceWire.ts`, `packages/core/src/AuthSubjectWire.ts`, the three test files, `.changeset/core-wire-codecs.md`.
- Commits `ec2f8d56`, `c3ff7de3`, `f07756dd`, `f7f18f4e` are ancestors of HEAD; `git log --format=%s -2` at the Task 2 GREEN commit showed `feat(116-05)` above `test(116-05)`.
- Acceptance: `Struct.pick` 3 and `Struct.omit` 0 in `ClientDecisionWire.ts`; the path appears twice in `check-house-style.mjs` and once in `AGENTS.md`; `JSON.parse|Schema.decodeUnknown` 0 in `ClientDecisionWire.ts`; "classif" 4 in its test; `wireHazard|toJson|JsonHazard` 0 in both Task 2 sources; `Object.fromEntries` 2 in `ResourceWire.ts`; `ResourceWire.ts|AuthSubjectWire.ts` 0 in `check-house-style.mjs`; the overview names the three schemas; trailer check 1 on all four commits.

---
*Phase: QD-116-core*
*Completed: 2026-12-03*
