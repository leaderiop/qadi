---
phase: QD-118-binding
plan: 01
subsystem: spec
tags: [effect-ui, specification, adr, invariants, agents-md]

requires:
  - phase: QD-116
    provides: core's outcomeOf, the decisions wire, the policy catalog and the subject key
  - phase: QD-117
    provides: decisionsRoute, the server end the binding's remoteEvaluation calls
provides:
  - spec/behaviors/35-effect-ui.md with BEH-QD-889..897 and the empty six-row prototype outcomes table
  - ADR-QD-230 (the binding) and ADR-QD-231 (policy-reference keying), amendment notes on ADR-QD-001, ADR-QD-099, ADR-QD-014
  - INV-QD-464 and INV-QD-465
  - AGENTS.md 13a (Effect UI) and the named-import exception in section 1
  - CCR-QD-511 row
affects: [QD-118 plans 02 onward, QD-119]

actuals:
  tokens: 68475
  tasks: 3
  commits: 3
plan_head_before: 197c03bf3156cc84b10e8bc9c4afdc4d8865f4fa
plan_head_after: 869d2f6f5f9d5e5170a2098825733920cdd21842

tech-stack:
  added: []
  patterns: ["spec first: the behaviour doc, ADRs and house rules are committed before any file under packages/effect-ui/"]

key-files:
  created:
    - spec/behaviors/35-effect-ui.md
    - spec/decisions/230-the-effect-ui-binding-asks-for-decisions-as-queries.md
    - spec/decisions/231-an-effect-ui-decision-is-keyed-by-a-policy-reference.md
  modified:
    - spec/behaviors/index.yaml
    - spec/decisions/index.yaml
    - spec/decisions/001-effect-v4-as-effect-system.md
    - spec/decisions/099-entry-points-are-a-closed-list.md
    - spec/decisions/014-react-via-atoms.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/behaviors/07-enforcement.md
    - spec/behaviors/09-react.md
    - spec/behaviors/19-hydration.md
    - spec/behaviors/23-http.md
    - spec/README.md
    - AGENTS.md

key-decisions:
  - "Reserved ids as printed by next-id.mjs: BEH-QD-889..897, INV-QD-464, INV-QD-465, ADR-QD-230, ADR-QD-231, CCR-QD-511 (the expected numbers; no difference)"
  - "Both new invariants written: INV-QD-022, 028 and 045 are react-specific (per-entry drop, seed standing, counting), none states whole-payload refusal or the server role never shipping a failure; no invariant number is left as a gap"
  - "The structural-keying ADR is ADR-QD-014, confirmed by reading it (Atom.family compares with Equal.equals); it carries the amendment note"
  - "The test/hydration allowance for effect/ui/html and effect/ui/html/testing is stated in ADR-QD-230 item 2, BEH-QD-889 and AGENTS.md 13a"

requirements-completed: []  # EUI-01 is declared again by plan 18, which marks it (orchestrator rule)

coverage:
  - id: D1
    description: "Behaviour document 35-effect-ui.md with nine BEH sections and the empty six-row prototype outcomes table, indexed and read by every spec gate"
    requirement: EUI-01
    verification:
      - kind: other
        ref: "bash spec/scripts/verify-traceability.sh --strict (PASS 21, FAIL 0) and node scripts/check-doc-examples.mjs (126 blocks compile)"
        status: pass
    human_judgment: false
  - id: D2
    description: "ADR-QD-230 and ADR-QD-231, three amendment notes, INV-QD-464 and INV-QD-465, all indexed and traced"
    requirement: EUI-01
    verification:
      - kind: other
        ref: "bash spec/scripts/verify-traceability.sh --strict; node scripts/spec-revise.mjs --check"
        status: pass
    human_judgment: false
  - id: D3
    description: "AGENTS.md 13a and the section 1 exception, four amended behaviour documents, CCR-QD-511 row; merge gate green with no package code"
    requirement: EUI-01
    verification:
      - kind: other
        ref: "pnpm check:pr < /dev/null (exit 0, 18 of 19 steps; mutation skipped by design)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The wording of the contracts (do the nine sections state the locked design exactly)"
    verification: []
    human_judgment: true
    rationale: "No gate reads whether prose matches the owner's locked design; the plans that build each section are its reviewers"

duration: 24min
completed: 2026-12-03
status: complete
---

# Phase QD-118 Plan 01: Spec first Summary

**The Effect UI binding specified before it is built: nine behaviours (BEH-QD-889..897) with an empty six-row prototype table, ADR-QD-230 and ADR-QD-231, INV-QD-464 and INV-QD-465, and AGENTS.md 13a, all committed with no file under packages/effect-ui/.**

## Performance

- **Duration:** 24 min
- **Started:** 2026-12-03T09:24:00Z
- **Completed:** 2026-12-03T09:48:37Z
- **Tasks:** 3
- **Files modified:** 16 (3 created, 13 modified)

## Reserved ids (as printed by `node scripts/next-id.mjs`, recorded in `reports/118-01-ids.txt`)

| Kind | Ids |
| ---- | --- |
| BEH | BEH-QD-889, 890, 891, 892, 893, 894, 895, 896, 897 |
| INV | INV-QD-464, INV-QD-465 |
| ADR | ADR-QD-230, ADR-QD-231 |
| CCR | CCR-QD-511 |

These are exactly the numbers the plan expected. Later plans read them from here and never reserve. Invariant numbers left as a gap: none.

## Accomplishments
- `spec/behaviors/35-effect-ui.md`: BEH-QD-889 (package and imports), 890 (subject), 891 (decision query and layer), 892 (asking), 893 (reading), 894 (Can and Cannot), 895 (re-checking), 896 (page state), 897 (nothing secret), plus the `## Prototype outcomes` table (six rows, Observed/Evidence/Branch taken/Date all `—`). It says verbatim that a decisions allow is presentation, never enforcement, and every contract is a `ts` listing.
- ADR-QD-230 states nine decisions including the `test/hydration/` allowance; ADR-QD-231 records policy-reference keying (114 B / 0.6 us against 737 B / 56 us). Dated amendment notes on ADR-QD-001, ADR-QD-099 and ADR-QD-014.
- INV-QD-464 and INV-QD-465 in INV-QD-463's shape, with traceability rows for them, for ADR-QD-230/231 and for BEH-QD-889..897 (their source and test cells say none exists yet).
- AGENTS.md `## 13a. Effect UI` and a section 1 paragraph for the `effect/ui` and `effect/ui/testing` named-import exception; `07-enforcement.md` gains a MUST NOT requirement, `09-react.md`, `19-hydration.md` and `23-http.md` gain their notes.

## Task Commits

1. **Task 1: behaviour document skeleton, indexed** - `b25124e9` (docs)
2. **Task 2: two ADRs, three amendments, two invariants, traced** - `98473d25` (docs)
3. **Task 3: AGENTS.md rules, four amended documents, CCR row** - `869d2f6f` (docs)

`git log --format=%s` lists all three before any commit adding a file under `packages/effect-ui/` (none exists: `test -d packages/effect-ui` fails).

## Merge gate (`reports/118-01-check-pr.log`, last lines)

```
[run-check 18/18] pnpm surface:self-test
surface-diff self-test: 25 passed
run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

## Decisions Made
- Both invariants written: INV-QD-022, 028 and 045 are react's per-entry, per-seed and counting rules; none states a whole-payload refusal or the server role never shipping a failure.
- ADR-QD-014 confirmed as the structural-keying ADR by reading it (no swap).
- ADR-QD-230 and BEH-QD-889 state the `test/hydration/` allowance and why (only `effect/ui/html/testing` adopts a server render).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Task 1 could not link ADR-QD-230/231 or name CCR-QD-511 and still pass its own verify**
- **Found during:** Task 1 (`verify-traceability.sh --strict`: relative link integrity and CCR register coverage failed)
- **Issue:** the plan creates the ADRs in Task 2 and the CCR row in Task 3, but Task 1's document links to the ADRs and names the CCR, and its verify must pass.
- **Fix:** Task 1 wrote the ADR ids as plain text and opened a short CCR-QD-511 row in `spec/README.md` (also a documents-table row for 35); Task 2 turned the ids into links and revised the document (Rev 1.1); Task 3 completed the CCR row. `spec/README.md` is therefore touched in Task 1 as well as Task 3.
- **Files modified:** `spec/behaviors/35-effect-ui.md`, `spec/README.md`
- **Verification:** `verify-traceability.sh --strict` PASS 21, FAIL 0 after each task
- **Committed in:** `b25124e9`, `98473d25`, `869d2f6f`

**2. [Rule 1 - Bug] The Pending-rule prototype row began with a backtick, so the plan's own row count (7) read 6**
- **Fix:** the row now reads "The Pending rule of `decisionAt` for `queryMany`"; count is 7.
- **Committed in:** `98473d25`

**3. [Rule 3 - Blocking] ADR-QD-001 and ADR-QD-014 have no Document Control table, so `spec-revise.mjs` cannot revise them**
- **Fix:** the dated `## Amendment (2026-12-03, ...)` section is appended; no revision bump (they carry a status-line header). ADR-QD-099, which has the table, was revised (1.4) and its index status and Status row extended.

**4. Additions beyond the listed files:** `spec/traceability.md` also gained a BEH-QD-889..897 block (rows in the behaviour table and the behaviour-file table), which the plan did not list but the traceability chain expects for new BEH ids.

---

**Total deviations:** 4 (2 Rule 3, 1 Rule 1, 1 scope addition)
**Impact on plan:** none on the spec's content; ordering fixes only.

## Issues Encountered
- `verify-traceability.sh --strict` takes about two minutes; run in foreground with a long timeout.
- `actuals.tokens` is chars/4 over the added diff lines; it is inflated because `spec-revise` rewrites the very long Change History rows of `spec/README.md`, `spec/traceability.md` and `spec/invariants.md` in full.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Plan 02 can scaffold the package: the spec, ADRs, AGENTS.md 13a and the id list above are in place. The `effect-ui-imports` house-style rule named in AGENTS.md 13a does not exist yet and lands with the scaffold.
- Evidence rows for INV-QD-464/465 and BEH-QD-889..897 carry "none built yet" cells to be replaced as the code lands.

## Known Stubs
None (specification only; the empty prototype outcome table is by design and filled by the prototype plan).

## Self-Check: PASSED

Created files exist; commits `b25124e9`, `98473d25`, `869d2f6f` are ancestors of HEAD; `pnpm check:pr` exit 0.

---
*Phase: QD-118-binding*
*Completed: 2026-12-03*
