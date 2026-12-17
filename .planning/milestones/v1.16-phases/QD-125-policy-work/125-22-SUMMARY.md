---
phase: QD-125-policy-work
plan: 22
subsystem: devtools-model
tags: [coverage, never-asked, words, public-surface, effect]

requires:
  - phase: QD-125-policy-work
    provides: "125-21 the session coverage store (Coverage, per-node requirements, the Recorded and Pins sources)"
provides:
  - "neverAsked(coverage, roles): NoDeclaredRoles | NoDecision | Listed { permissions, roles }"
  - "coverageText: every UI-SPEC Coverage and Never asked this session sentence, one home"
  - "dockText.coverage: the seven coverage labels"
  - "nine public coverage names with overview rows and surface pins"
affects: [125-23, 125-24, 125-32, 125-33]

actuals:
  tokens: 38700
  tasks: 3
  commits: 4

plan_head_before: 2dd12463a978636122d6fc55958a6c70d2538a7b
plan_head_after: ff6f7e445f48d67e3fd83635525cc67f39a52a8a

tech-stack:
  added: []
  patterns:
    - "a leaf is matched by its kept requirement (kind and key), never by its words"
    - "a sentence module takes values and never decides; a count of one reads as one"

key-files:
  created:
    - packages/devtools/src/model/CoverageText.ts
    - packages/devtools/test/model/NeverAsked.test.ts
    - packages/devtools/test/model/CoverageText.test.ts
  modified:
    - packages/devtools/src/model/Coverage.ts
    - packages/devtools/src/model/DockText.ts
    - packages/devtools/test/model/DockText.test.ts
    - packages/devtools/src/index.ts
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts
    - spec/overview.md

key-decisions:
  - "neverAsked takes the coverage and the catalogue's roles (the model's role store list) and reads only NodeCoverage.requirement: a Permission key against the flattened permission keys, a Role key against the role name"
  - "A role is listed only when no HasRole leaf named it and none of its flattened (inherited) permissions was asked; its count is the flattened size"
  - "NeverAsked is exported in the barrel's value group only (it is a type and a value); Coverage is exported type-only"
  - "coverageText takes DropTotal for its drops line: Exact 0 reads `no records lost this session`, an unknown total with nothing known reads `records lost this session: unknown`, never a zero"

requirements-completed: [DVPOL-05]

coverage:
  - id: D1
    description: "neverAsked lists the declared permissions and the roles no reached leaf named, sorted, with NoDeclaredRoles, NoDecision and the two-empty-lists cases"
    requirement: DVPOL-05
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/NeverAsked.test.ts#one decision asking doc:read lists the other permissions, sorted, and the role none of whose permissions was asked"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/NeverAsked.test.ts#a reached leaf is matched by its requirement key, which is core's permissionKey of the permission"
        status: pass
    human_judgment: false
  - id: D2
    description: "coverageText and dockText.coverage hold the UI-SPEC coverage sentences and labels verbatim, singular and plural, and no member's output says unused"
    requirement: DVPOL-05
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/CoverageText.test.ts#no member's output contains `unused`"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/DockText.test.ts#the coverage labels are the UI-SPEC's, and the word `unused` is nowhere in them"
        status: pass
    human_judgment: false
  - id: D3
    description: "The nine coverage names are public: barrel lines, overview rows, surface value list and type pins; the surface compare prints exactly the 59 expected non-replay ADDED lines"
    requirement: DVPOL-05
    verification:
      - kind: unit
        ref: "packages/devtools/test/surface.test.ts"
        status: pass
      - kind: other
        ref: "pnpm test:tstyche packages/devtools; pnpm spec:api; node scripts/surface-diff.mjs compare (59 ADDED, 0 REMOVED, 0 CHANGED)"
        status: pass
    human_judgment: false

duration: 13min
completed: 2026-12-09
status: complete
---

# Phase 125 Plan 22: Never asked this session and coverage's words Summary

**`neverAsked` reads the catalogue's declared roles and permissions against the reached leaves' kept requirements, `coverageText` holds every UI-SPEC coverage sentence (never the word `unused`), and the nine coverage names are public with the surface compare at exactly the 59 expected lines.**

## Performance

- **Duration:** 13 min
- **Started:** 2026-12-09T04:12:00Z
- **Completed:** 2026-12-09T04:25:00Z
- **Tasks:** 3
- **Files modified:** 10 (3 created)

## Accomplishments

- `Coverage.ts`: `NeverAsked = NoDeclaredRoles | NoDecision | Listed { permissions, roles }` and `neverAsked(coverage, roles)`. A permission is asked when a reached `HasPermission` leaf's requirement carries its key (pinned equal to core's `permissionKey`); a role is asked when a reached `HasRole` leaf names it or any permission it grants, inheritance included, was asked. Both lists are in code-unit order (`Order.String`), each listed role carrying its flattened permission count.
- `CoverageText.ts`: the two summaries, the empty readings, the bound, the drops line with `this session`, both sources' node descriptions, `×{n}`, the lead (`A role or permission not asked here may still be used elsewhere.`), the sub-headings, the role note, the three empty sentences and the reset confirmation; a test over every member pins that none contains `unused`.
- `DockText.coverage`: `Coverage`, `Coverage from`, `Recorded decisions`, `Asserted pins`, `Reset coverage`, `Keep coverage counts`, `Never asked this session`.
- The nine names are public; `spec/overview.md` rev 1.244 has three rows citing DVPOL-05 and ADR-QD-247.

## Task Commits

1. **Task 1 (tracer): `neverAsked` end to end** - `99adc047c` (feat)
2. **Task 2: the other cases and every coverage sentence**
   - RED `e4c11a3c6` (test): `CoverageText.test.ts` failed to load (`CoverageText.ts` did not exist) and the `DockText` coverage test failed on `coverage` being undefined; the extra `neverAsked` cases already held because Task 1 built the complete reading.
   - GREEN `e07b6bda4` (feat): `CoverageText.ts`, `DockText.coverage`, and the `Permission`-typed test helper.
3. **Task 3: publish the names** - `ff6f7e445` (feat)

**Plan metadata:** the commit that carries this file.

## TDD Gate Compliance

Task 2 is `tdd="true"` inside an `execute` plan, so no plan-level gate applies. RED `e4c11a3c6` precedes GREEN `e07b6bda4`. Semantic assessment of the RED: the target `DockText` test ran and failed on the planned assertion (`Cannot read properties of undefined (reading 'toggle')`); the `CoverageText` file failed at import because the module is the thing being created. The `check tdd-red-evidence` classifier was not run (`workflow.tdd_mode` is not a requirement of this plan).

## Owner-approved expectation changes

None. No existing test expectation changed. "Plan-directed update of a test written in this phase": none (`surface.tst.ts` and `surface.test.ts` gained lines only).

## Decisions Made

See `key-decisions`. Grammar choices beyond UI-SPEC's literal templates (it gives only the plural of the summaries and the bound): a count of one reads as one in the summaries (`1 decision`, `1 node`), the bound (`1 node is not tracked`) and the role note (`none of its 1 permission was asked`); the plural forms are the UI-SPEC text verbatim.

## Deviations from Plan

**1. [Plan text stale] The surface compare prints 59 ADDED lines, not 52**
- **Found during:** Task 3
- **Issue:** the plan's acceptance criterion says 52 (every non-replay name); plans 05 to 19 added names (carry notes 67 and 72), so the non-replay set is 59 lines.
- **Fix:** none needed in code. The compare's ADDED set is identical to `125-surface-expected-stopped.txt` (59 lines), a subset of `125-surface-expected.txt` (71), with 0 REMOVED and 0 CHANGED; `neverAsked (value)` and `coverageText (value)` are among them.
- **Verification:** `diff <(grep ^ADDED compare) <(grep ^ADDED expected-stopped)` empty. The compare writes to stderr and exits 1 on any difference (carry note 22), so it was run with `2>&1` into the file and the lines were checked on that text.

**2. [Rule 1 - doc wording] `CoverageText.ts`'s own header could not say `unused`**
- **Found during:** Task 2
- **Issue:** the plan's grep (`git grep -w -i unused` over the two source files) would have matched the header sentence that explains the rule.
- **Fix:** the header says "dead weight". `git grep` is clean.
- **Committed in:** `e07b6bda4`

**Total deviations:** 1 plan-text note, 1 auto-fixed wording. **Impact:** none on the contract.

## Issues Encountered

One full `vitest --project devtools` run under host load reported 2 failing files at 130 s; the identical rerun passed (159 files, 2,810 tests). Not related to the change.

## Known Stubs

None. No WINDOWS.md entry added.

## Threat Flags

None. T-125-65 (a role called unused from one session) is mitigated by the `this session` and `may still be used elsewhere` wording, and `unused` is absent by test and grep. T-125-66 (a permission matched by prose) is mitigated by reading only requirement kind and key, with the `permissionKey` pin. No package was installed.

## Next Phase Readiness

For plan 23 (the explorer's coverage toggle and the Roles tab's section) and plan 32 (spec rewrite):

- `neverAsked(coverage, roles: ReadonlyArray<Role>)`: pass `model.roles.getSnapshot().list` and `model.coverage.getSnapshot()` (Recorded source). `Listed.roles` elements are `{ name, permissions }` (an inline type, no public name). It reads only the coverage it is given, so with the Pins source on it would read the pins; the Roles section should read the Recorded reading.
- A caveat for the section's honesty: coverage tracks at most 2,000 nodes per revision and 50 revisions, so a leaf beyond a bound that was asked reads as not asked. `Counted.omittedRevisions` and each revision's `omittedNodes` say when that can be true; the section should show `coverageText.bounded(...)` when either is non-zero. `neverAsked` has no field for it.
- `coverageText` members: `revision(identity, hash)`, `recordedSummary({ reached, total, revision, decisions, start })`, `pinsSummary({ reached, total, revision })`, `noDecision`, `noPin`, `bounded(omitted, bound)`, `drops(total: DropTotal)`, `node(source, reached)`, `times(reached)`, `neverAsked.{ lead(start), permissions(n), roles(n), roleNote(k), none, noDeclaredRoles, noDecision }`, `reset.{ done, confirm(start) }`. `RecordedSummaryParts` and `PinsSummaryParts` are module-exported, not in the barrel. `dockText.coverage` keys: `toggle`, `sourceGroup`, `recorded`, `pins`, `reset`, `keep`, `neverAsked`. The `start` strings are the view's (the page's own zone); the drops line's visibility is the view's.
- Surface: expected files are unchanged (the nine names were pre-stated). `spec/overview.md` revision is 1.244. BEH-QD-1016 and BEH-QD-1017 (as the plan cites them) and INV-QD-496 still read "not yet written" in the traceability rows for plan 32.

## Self-Check: PASSED

- Created files exist: `CoverageText.ts`, `NeverAsked.test.ts`, `CoverageText.test.ts`.
- Commits `99adc047c`, `e4c11a3c6`, `e07b6bda4`, `ff6f7e445` are ancestors of HEAD.
- `pnpm vitest run --project devtools` 2,810 passed; `pnpm test:tstyche packages/devtools` 136 passed; `tsc -b packages/devtools` and `tsc -p tsconfig.test.json --noEmit` clean; `check-house-style` clean; `spec:api`, `spec:gates` and `spec:claims` pass; the surface compare is exactly the 59 expected ADDED lines.

---
*Phase: QD-125-policy-work*
*Completed: 2026-12-09*
