---
phase: QD-98-one-leaf-read-keyed-by-leaf-tag
plan: 17
subsystem: docs-website
tags: [upgrade-guide, MissingResourceId, MissingResourceIdResponse, ADR-QD-211]
status: complete
requires:
  - 98-12 (the fix commit that makes `MissingResourceId.relation` optional, in the built `lib/` the fence compiles against)
  - 98-15 (the two Breaking changesets that point to the 0.13 section)
  - 98-16 (ADR-QD-211, the decision the section links)
provides:
  - "The `## 0.13: MissingResourceId may omit relation` section of the upgrade guide: statement, before-and-after table, a compiled presence-check example and the ADR-QD-211 link"
affects:
  - 98-19 (plain records re-reads the upgrade part at the close)
actuals:
  tokens: 600
  tasks: 2
  commits: 1
plan_head_before: db1b373fb9face3425a27c1db65c0c8df2edf503
plan_head_after: 950f73062ed65cd92ac2cbb6e57785a04284ee3b
tech-stack:
  added: []
  patterns:
    - "An optional codec-error member is read in a guide example only after `=== undefined`, and the example builds both shapes of the error"
key-files:
  created: []
  modified:
    - apps/website/src/content/docs/docs/reference/upgrading.md
key-decisions:
  - "The fence builds both a `MissingResourceId` with a relation and one without, so the example shows the absent case rather than only stating it; decided autonomously under the owner's standing instruction"
requirements-completed: [WX-03]
coverage:
  - id: D1
    description: "The 0.13 upgrade-guide section for the optional MissingResourceId.relation, with a compiled presence-check example"
    requirement: WX-03
    verification:
      - kind: other
        ref: "pnpm spec:website-examples (81 blocks compile; an unconditional read of relation as string fails TS2322 in a scratch probe)"
        status: pass
      - kind: other
        ref: "pnpm website (45 pages built)"
        status: pass
      - kind: other
        ref: "node 98-check.mjs records --part upgrade (fails at db1b373f: 0 headings; passes at 950f7306) and plain records"
        status: pass
      - kind: other
        ref: "node 98-check.mjs commit \"docs(98-17): add the 0.13 upgrade-guide entry\" apps/website/src/content/docs/docs/reference/upgrading.md"
        status: pass
    human_judgment: false
duration: about 15 min
completed: 2026-11-29
---

# Phase 98 Plan 17: The 0.13 upgrade-guide entry Summary

**The upgrade guide gains `## 0.13: MissingResourceId may omit relation`: when `relation` is absent (a leaf name that is not a string), that a scoped read and its fixture judgement fail typed there where they threw or died, that `MissingResourceIdResponse` follows it, a three-row before-and-after table, and a compiled example that reads `relation` only after `=== undefined`.**

## Performance

- **Duration:** about 15 min, reading included
- **Completed:** 2026-11-29T16:10Z
- **Tasks:** 2
- **Files modified:** 1

## Accomplishments

- The section is appended after the ADR-QD-210 section at the end of the file. It adds a `## 0.13:` heading in the same shape as every other section of the file, and leaves Phase 97's sections and every other line as they were (`git show --stat HEAD`: 29 insertions, 0 deletions).
- The table's rows:

| Change | Before | After |
| ------ | ------ | ----- |
| `MissingResourceId.relation` | always present | optional, absent when the leaf's name is not a string |
| a scoped read or fixture judgement whose leaf's name is not a string | threw or died | fails with `MissingResourceId` without `relation` |
| `MissingResourceIdResponse.relation` | always present | present only when the error has it |

- The fence imports only `MissingResourceId` from `@qadi/core`, declares `describeMissing(error): string` with an `error.relation === undefined` check, and calls it on `new MissingResourceId({ relation: "approved" })` and `new MissingResourceId({})`. It has no `as`, no `!` and no `any`. The website example gate went from 80 to 81 compiled blocks.
- The section names no package-private read and reads the same under either verdict. It closes with the ADR-QD-211 link, and that link is its one id.

## Task Commits

1. **Task 1 and Task 2, one commit as the plan orders it:** `950f7306` `docs(98-17): add the 0.13 upgrade-guide entry` (one trailer, read back)

**Plan metadata:** the commit `docs(98-17): complete the 0.13 upgrade-guide entry plan`

## Verification

- Precondition: the three 98-16 commits (`71e25af6`, `7f769cdb`, `b66c2e37`) are ancestors of HEAD; the tree was clean; `packages/core/lib/Errors.d.ts` already carried `relation: Schema.optional<Schema.String>`; `pnpm spec:website-examples` passed (80 blocks) before the edit. The manifests read `0.12.0` and the pending changesets are the 0.13 minor.
- Task 1 (tracer): `pnpm spec:website-examples` passes (81 blocks); the exact heading count is 1. Failing direction: in a scratch probe outside the tree, `(error: MissingResourceId): string => error.relation` against the built `lib/` fails with TS2322 and the checked form compiles. The tracer gate re-ran the automated verify and it passed, so expansion went ahead with no checkpoint.
- Task 2: `98-check.mjs scan-ids` passes over `phase_base..HEAD`; `pnpm website` builds 45 pages; `records --part upgrade` and plain `records` pass ("changesets, decision, amendments, behaviours, sweep, upgrade as the lands branch states them"); the commit judge passes. Failing direction of `records --part upgrade`: in a scratch clone at `db1b373f` it exits 1 with "holds 0 headings ## 0.13: MissingResourceId may omit relation, not one", and at `950f7306` it exits 0.
- Clean-up: no `.website-doc-examples/` was left; `scratch-clean` and then `scratch-clean --check` pass; the judged-path `git status --porcelain` is empty.
- Effect-native module check: not applicable (documentation only, no source).

## Decisions Made

- Both shapes of the error are built in the fence, so a reader sees the absent case run as well as read about it.

## Deviations from Plan

None. The plan ran as written. Tasks 1 and 2 land in one commit because the plan says Task 1 does not commit.

## Issues Encountered

- My first loop over the judges passed `records --part upgrade` as a single argument, and the script printed its usage. I re-ran it with the arguments separated and it passed. Nothing was wrong with the judge.

## User Setup Required

None.

## Next Phase Readiness

- Ready for 98-18 (the mutation close). Plain `records` holds every record of the phase under the committed branch.

## Self-Check: PASSED

- FOUND: apps/website/src/content/docs/docs/reference/upgrading.md (heading count 1)
- FOUND: 950f7306 (ancestor of HEAD)

---
*Phase: QD-98-one-leaf-read-keyed-by-leaf-tag*
*Completed: 2026-11-29*
