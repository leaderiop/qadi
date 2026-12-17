---
phase: QD-124-explaining
plan: 04
subsystem: house-style
tags: [house-style, budget, syntax-tree, typescript, no-second-evaluator]

requires:
  - phase: QD-124-explaining
    provides: "plan 01's reserved ids (ADR-QD-246) that the rule and its AGENTS.md paragraph cite"
provides:
  - "POLICY_WALK_BUDGET: an exact per-file count of the six policy and trace walk identifiers in @qadi/devtools and @qadi/devtools-ui src"
  - "[policy-walk], [policy-walk-names], [policy-walk-table] and [policy-walk-self-check] in scripts/check-house-style.mjs"
  - "scripts/lib/policy-walk-scan.mjs, the syntax-tree count run as a TypeScript child"
  - "AGENTS.md section 6 paragraph and the `| Policy walk | Count | Why |` table"
affects: [124-10, 124-11, 124-27]

actuals:
  tokens: 9000
  tasks: 2
  commits: 2

plan_head_before: 1d8b428a9859279bf8328da3d1bd2fcb5ed2efa0
plan_head_after: 54bb348655d5f9b1980c68fa6f81b9a01a38160c

tech-stack:
  added: []
  patterns:
    - "a budget scan run as a TypeScript child over a scratch copy of the real files plus planted violations, as the renderer-sink rule does"
    - "a count's reason names top-level declarations the scan reports, so a rename cannot leave the budget describing nothing"

key-files:
  created:
    - scripts/lib/policy-walk-scan.mjs
  modified:
    - scripts/check-house-style.mjs
    - AGENTS.md

key-decisions:
  - "The scan prints one JSON array line (renderer-sink-scan's form), each element { file, count, names, declared }, not one line per file: the parent reads one child output"
  - "The names check reads `declared` (top-level const/let/var/function names) from the same scan instead of a second text search"
  - "Remedies.ts's count is 4: the foldPolicyCases and PolicyCases import bindings (lines 27 and 49), the PolicyCases annotation of requirementCases (line 360) and the foldPolicyCases call of requirementsOf (line 420); the two doc comments at lines 352 and 413 are not identifiers"

requirements-completed: [DVEXP-01, DVEXP-02]

coverage:
  - id: D1
    description: "A policy or trace walk identifier in an unlisted devtools file, or a moved count in the listed one, fails the merge gate"
    requirement: DVEXP-01
    verification:
      - kind: other
        ref: "node scripts/check-house-style.mjs < /dev/null (exit 0); with `import { childrenOf } ...; export const q = childrenOf;` appended to Inspect.ts it printed [policy-walk] and exit 1, then the file was restored"
        status: pass
    human_judgment: false
  - id: D2
    description: "Every run plants one violation per name, one in a .tsx dock file, and a comment and a string control, and refuses a reading that misses or over-counts"
    requirement: DVEXP-02
    verification:
      - kind: other
        ref: "node scripts/check-house-style.mjs < /dev/null (exit 0); a scratch copy expecting NOPE for the POLICY_TAGS plant printed [policy-walk-self-check]"
        status: pass
    human_judgment: false

duration: 14min
completed: 2026-12-07
status: complete
---

# Phase QD-124 Plan 04: Policy-walk budget Summary

**An exact per-file budget, read from the syntax tree, that refuses any new policy or trace walk in @qadi/devtools and @qadi/devtools-ui, with a planted-violation self-check on every run and its AGENTS.md table**

## Performance

- **Duration:** 14 min
- **Started:** 2026-12-07T20:20:00Z
- **Completed:** 2026-12-07T20:35:00Z
- **Tasks:** 2
- **Files modified:** 3 (one created)

## Accomplishments

- `scripts/lib/policy-walk-scan.mjs` counts `Identifier` nodes spelling `foldPolicyCases`, `PolicyCases`, `POLICY_TAGS`, `foldTraceCases`, `TraceCases` and `childrenOf` (import bindings, type references, calls, property names) and reports each with its line, plus the file's top-level declarations. Comments, doc comments and strings are not identifiers and count nothing.
- `POLICY_WALK_BUDGET` holds one row, `packages/devtools/src/model/Remedies.ts: 4` (the lines named in key-decisions). `[policy-walk]` fails in both directions, and a budgeted file that is gone is reported, not a crash. `[policy-walk-names]` requires `requirementCases` and `requirementsOf` to be top-level declarations. `[policy-walk-table]` compares the AGENTS.md section 6 table with the budget.
- `[policy-walk-self-check]` plants, on every run, one violation for each of the six names, a `.tsx` one under a `devtools-ui/src/dock/` path, and two controls (a line comment; a doc comment, a string and a template), into a scratch directory outside the repository, removed in a `finally`.
- AGENTS.md section 6 gained the `POLICY_WALK_BUDGET` paragraph (ADR-QD-246, ADR-QD-004) and the table with its `Remedies.ts` row, after the `MODULE_STATE_BUDGET` table.

## Task Commits

1. **Task 1: the scan, the rule and the one row end to end** - `cf696039a` (feat)
2. **Task 2: the rule's self-check plants** - `54bb34865` (test)

**Plan metadata:** the docs commit that follows this file.

## Files Created/Modified

- `scripts/lib/policy-walk-scan.mjs` - the syntax-tree count per file, run as a TypeScript child.
- `scripts/check-house-style.mjs` - `POLICY_WALK_BUDGET`, `POLICY_WALK_BUDGET_NAMES`, `policyWalkPlants`, `[policy-walk]`, `[policy-walk-names]`, `[policy-walk-table]`, `[policy-walk-self-check]`, `[policy-walk-scan]`.
- `AGENTS.md` - the section 6 paragraph and table.

## Decisions Made

See key-decisions. The rule mirrors the renderer-sink rule's form (scratch copy of the real files plus plants, one child run) rather than adding a second scanning mechanism.

## Deviations from Plan

None - plan executed exactly as written. Two small shape choices inside the plan's latitude: the scan prints one array line instead of one line per file, and Task 1 was committed with the plants removed from the file and Task 2 restored them, so each task has its own commit.

No existing test expectation was changed; no owner-approved expectation change applies to this plan.

## Verification

- `bash -c 'node scripts/check-house-style.mjs' < /dev/null`: exit 0, "895 file(s) clean".
- Acceptance 1: `POLICY_WALK_BUDGET` appears on 14 lines of `check-house-style.mjs` (at least 3); the AGENTS.md table header line appears once.
- Acceptance 2: a scratch copy of `Inspect.ts` with one `import { childrenOf } from "@qadi/core";` line appended scanned to count 1; `git status --porcelain -- packages` printed nothing.
- Acceptance 3: `policyWalkPlants` appears on 3 lines; a run of the rule changes no file (a throwaway copy of the script used to prove the self-check can fail was deleted).
- Negative proof for the rule: with a `childrenOf` import appended to `Inspect.ts` in the tree the rule printed `[policy-walk]` and exited 1; the file was restored byte-for-byte from a backup and the rule is green again.

## Issues Encountered

None.

## Threat Flags

None. No new network, auth or file-access surface; the scan reads the workspace's own `typescript`, and no package was installed (T-124-SC).

## Notes for later plans

- Plan 10 (`whyNot`) and plan 11: the budget does not read `Match.tags*` over a `Policy`-typed value (no type information in the scan); the `whyNot` agreement member covers that residue (T-124-20). Any later plan that adds a walk identifier to a devtools file must make the reviewed edit to `POLICY_WALK_BUDGET` and the section 6 table together.
- ADR-QD-246's text should list `POLICY_WALK_BUDGET` if the plan that writes the ADR body has not yet; this plan cites the id only.

## Self-Check: PASSED

- `scripts/lib/policy-walk-scan.mjs`: FOUND
- commits `cf696039a`, `54bb34865`: FOUND
- `[policy-walk]`, `[policy-walk-names]`, `[policy-walk-table]`, `[policy-walk-self-check]` all exercised: PASSED

---
*Phase: QD-124-explaining*
*Completed: 2026-12-07*
