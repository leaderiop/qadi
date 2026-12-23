---
phase: QD-137-devtools-showcase
plan: 04
subsystem: devtools
status: complete
tags: [bug-fix, why-not, evaluate-all, honesty]
requires: [137-01]
provides:
  - "unsuppliedBy (packages/devtools/src/model/WhyNotSupply.ts, package-private)"
  - "EvaluateAllOutcome.Evaluated.unsupplied: ReadonlyArray<{ path, label, fields }>"
  - "whyNotText.notSupplied; dockText.views.guards.closestBlockedBy"
  - "why-not heading and guard closest line lead with a blocker"
affects: [137-05, 137-06, 137-07, 137-11]
key-files:
  created:
    - packages/devtools/src/model/WhyNotSupply.ts
    - packages/devtools/test/model/WhyNotSupply.test.ts
    - packages/devtools-ui/test/state/WhyNotSupply.test.ts
    - .changeset/devtools-why-not-names-what-is-missing.md
    - .changeset/devtools-ui-why-not-names-what-is-missing.md
  modified:
    - packages/devtools/src/model/WhyNot.ts
    - packages/devtools/src/model/WhyNotRun.ts
    - packages/devtools/src/model/WhyNotText.ts
    - packages/devtools/src/model/ViewText.ts
    - packages/devtools-ui/src/state/WhyNotView.ts
    - packages/devtools-ui/src/state/GuardsView.ts
    - packages/devtools-ui/test/state/WhyNotView.test.ts
    - packages/devtools-ui/test/dock/WhyNotPanel.test.ts
    - examples/plain-page/e2e/journeys/inspector.spec.ts
    - scripts/check-package-install.mjs
    - spec/behaviors/38-devtools-explaining.md
    - spec/decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md
decisions:
  - "An attribute the form's subject does not own names both attribute fields until the resolver attributes are supplied"
  - "An undetermined leaf that also lacked a field paints both lines: could not be established, then not measured"
  - "A measured branch with no denied leaf reads 'nothing denied' in its line and in the heading"
metrics:
  tasks: 3
  commits: 4
actuals:
  tokens: 17000
  tasks: 3
  commits: 4
commits: 4
plan_head_before: 5405abda28cae8ebc9e52ea4e32da88db36b420e
plan_head_after: a0b1b47ff
completed: 2026-12-23
---

# Phase 137 Plan 04: Why not names what the record does not carry Summary

"Evaluate all branches" counts a leaf neither as denied nor as allowed when its run read a field nobody supplied; it names the field, and a blocking deny row leads the heading and the guard's closest line.

## Tasks

| Task | Result | Acceptance |
|------|--------|------------|
| 1. Unsupplied leaf is not measured | done | red first (`04-red-task1.log`, 18/18), then green; `unsupplied` 5 in `WhyNotRun.ts`, 0 `WhyNotSupply` in `index.ts`; `WhyNotView.test.ts` changes only the five `Evaluated` values |
| 2. Blocker leads heading and closest line | done | red first (`04-red-task2.log`, 3 failing); `Blocked by: ` 1, `Closest: none.` 2; no pre-phase test file |
| 3. Three approved lines, spec, changesets | done | `WhyNotPanel.test.ts` 2/2, `inspector.spec.ts` 1/1; doc examples, house style, typecheck, `pnpm circular`, gates 11, 12, 13 exit 0 |

`packages/devtools/test/model`, `devtools-ui` `state`, `packages/cli/test`: 258 files, 5018 tests. `devtools-ui` `dock`, `ported`, `host-kinds`, `react`, `effect-ui` and `devtools/test/react`: 103 files, 1059 tests. No expectation beyond the three approved lines changed.

Not run: the plain page's e2e (plan 06, after both fixes are built), gate 14 (`node scripts/check-package-install.mjs`, one input line changed there), coverage, Stryker.

## Commits

- `eba6b05ce` test(137-04): evaluate-all must not count a leaf over a field the record lacks
- `191ddcdc9` fix(137-04): a leaf over a field the record lacks is not measured, not denied
- `38b1ae357` fix(137-04): the why-not heading and the guard's closest line lead with the blocker
- `a0b1b47ff` fix(137-04): the approved why-not expectations, the behaviour spec and the changesets

`BASE` = `5405abda28cae8ebc9e52ea4e32da88db36b420e`.

## Deviations from Plan

- `branchLine` also changed (no new parameter): a measured branch with nothing denied reads `nothing denied`, not `0 requirements away`.
- The view paints the `not measured` line under an undetermined leaf too, so the field is named on screen and not only in the outcome.

## Known limit

Under a `Live` or `Snapshot` source an attribute the form's subject does not own counts as answered by the resolver, as the plan's rule says. If the real subject held it as a subject attribute (the `AttributeResolverFromSubject` case) and the form lists none, that leaf can still read `denied`. Fixtures, the default, are not affected. Requiring subject attributes there too would close it, at the price of asking for them on every store-backed attribute. **Closed afterwards by the orchestrator:** under those sources the leaf is measured only once the form lists the subject's own attributes, an empty list included.

## Notes for plan 05

`evaluateAllBranches` now builds `Evaluated({ whyNot, unsupplied })` from a list of `{ path, label, answer, fields }`. `NotCalibrated` is unchanged.

## Notes for plan 06

- **CCR-QD-636** (635 is plan 01's). Row for `spec/README.md`: "Devtools evaluate-all no longer counts a leaf over a field the record does not carry: it is not measured, names the field and is the reviewer's to supply; the why-not heading and the guard's closest line lead with a blocker (BEH-QD-972, BEH-QD-974, BEH-QD-989, ADR-QD-246)."
- **`spec/invariants.md`:** INV-QD-486 gains that an answer over an unsupplied field is not counted (BEH-QD-974; test `WhyNotSupply.test.ts`). INV-QD-488: calibration alone does not make a leaf measured, since a short-circuiting deny row replays the same without the subject's grants.
- **`spec/traceability.md`:** new rows `packages/devtools/test/model/WhyNotSupply.test.ts` (BEH-QD-972, BEH-QD-974, INV-QD-486) and `packages/devtools-ui/test/state/WhyNotSupply.test.ts` (BEH-QD-974, BEH-QD-989); add them to the BEH-QD-972, 974 and 989 requirement rows.
- **`spec/overview.md`:** no new export. `EvaluateAllOutcome` (gains `unsupplied`), `WhyNotText` (gains `notSupplied`), `DockText` (gains `views.guards.closestBlockedBy`).
- **Docs now false or incomplete:** `apps/website/src/content/docs/docs/packages/devtools-ui.mdx:333` and `packages/devtools-ui/README.md:245` (the Why not row: "the count of requirements each is away", nothing on not measured or the blocker leading); `devtools-ui.mdx:353` and that README near line 263 ("the lens popover ... shows the closest branch": with a blocker it shows `Blocked by:`); `devtools.mdx:607-612` and `packages/devtools/README.md:524-528` (still true, silent on both new rules). The 0.13 upgrade notes take the changeset's "Upgrade:" line.

## Notes for plan 07: the new sentences

- Leaf: `○ not measured: {label}. The record does not carry {fields, comma-separated}: yours to supply.`
- Custom leaf: `○ not measured: {label}. The record does not carry what a custom predicate reads, and no field can supply it.`
- Heading with a blocker: `Denied. {blocker sentence}. Without it, {n} branch(es) could have allowed; it is {k} requirement(s) away.` (`the closest is` for several; `Without the blockers` for several blockers; `none was fully measured by this decision.`; `nothing in it was denied.` / `nothing in the closest was denied.`)
- Guard line: `Blocked by: {whyNotText.blocker(...)}`, for example `Blocked by: ✕ A deny row matched: banned`.
- Branch line with nothing denied: `{rank}. nothing denied: {label}`.
- A branch whose leaf was run and not measured still reads `... never asked` in its own line.

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. T-137-04 is mitigated (one test row per leaf kind), the `Live` limit above since closed; every verdict still comes from `simulate`.

## Self-Check: PASSED

The created files are on disk and the four commits are ancestors of HEAD.
