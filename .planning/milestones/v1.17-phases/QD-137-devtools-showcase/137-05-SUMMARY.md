---
phase: QD-137-devtools-showcase
plan: 05
subsystem: devtools
status: complete
tags: [bug-fix, why-not, calibration, cli, mcp]
requires: [137-04]
provides:
  - "NotCalibrated.difference?: string on EvaluateAllOutcome and RemedyReport"
  - "whyNotText.calibrationRefusal(refusal, difference?)"
  - "ExplainAnswer remedies.NotCalibrated.difference (untrusted, optional)"
affects: [137-06, 137-07, 137-11]
key-files:
  created:
    - packages/devtools/test/model/WhyNotCalibration.test.ts
    - packages/devtools-ui/test/state/WhyNotCalibration.test.ts
    - packages/cli/test/ExplainCalibration.test.ts
    - .changeset/devtools-calibration-says-what-differs.md
    - .changeset/devtools-ui-calibration-says-what-differs.md
    - .changeset/cli-calibration-says-what-differs.md
  modified:
    - packages/devtools/src/model/WhyNotRun.ts
    - packages/devtools/src/model/WhyNotText.ts
    - packages/devtools-ui/src/state/WhyNotView.ts
    - packages/cli/src/Explain.ts
    - packages/cli/src/ExplainLayout.ts
    - packages/cli/src/mcp/Answers.ts
    - spec/behaviors/38-devtools-explaining.md
decisions:
  - "The difference is the baseline reading's caveat reason, or its sentence where it has no caveat"
  - "It quotes no record content (policy tags, positions, counts, error tags and fixed sentences), so no projected re-read was needed"
metrics:
  tasks: 2
  commits: 4
actuals:
  tokens: 9600
  tasks: 2
  commits: 4
commits: 4
plan_head_before: a3ff31a333d5bd9b9bb577f216f9415074a66486
plan_head_after: 240a200335d1fcf729e53e44af9f34d1ffc9d060
completed: 2026-12-23
---

# Phase 137 Plan 05: The calibration refusal says what differs Summary

A refusal whose two verdicts are the same now reads "also gave Deny, but not in the same way: {difference}", in both dock cards, `qadi explain`, its JSON and the MCP answer; a refusal whose verdicts differ reads word for word as before.

`BASE` = `a3ff31a333d5bd9b9bb577f216f9415074a66486`.

## Tasks

| Task | Result | Acceptance |
|------|--------|------------|
| 1. Model to dock card | done | red first (`05-red-task1.log`); `difference` in `WhyNotRun.ts` 0 to 5; no pre-phase test file in its commits |
| 2. CLI, JSON, MCP, spec, changesets | done | red first (`05-red-task2.log`); `difference` 0 to 2 / 3 / 1 in `Explain.ts` / `ExplainLayout.ts` / `Answers.ts`; test diff `BASE..HEAD` removes 0 lines; three changesets |

Ran: `pnpm typecheck` (exit 0, `packages/*/lib` rebuilt from current source, `a3ff31a33` included); vitest `devtools/test/model`, `devtools-ui` `state` and `WhyNotPanel` (4194 passed, 1 failing only on the expectation below, then green), `--project cli` 842 passed (MCP sentinel suite unchanged); doc examples, house style, gates 11 (`node scripts/check-dod-table.mjs`), 12 (`node scripts/check-devtools-claims.mjs`), 13 (`node scripts/check-api-surface.mjs`).

Not run: gate 14 (`node scripts/check-package-install.mjs`), coverage, Stryker, `pnpm circular`, any e2e.

## Commits

- `f4cba5234` test(137-05): a same-verdict calibration refusal must say what differs
- `9150876bb` fix(137-05): a same-verdict calibration refusal says what differs, in the model and the dock
- `ef4be55d5` test(137-05): explain must carry a same-verdict refusal's difference
- `240a20033` fix(137-05): qadi explain and the MCP answer say what differs in a same-verdict refusal

## Deviations from Plan

- **One expectation of this plan's own new test was corrected after its red commit.** `WhyNotCalibration.test.ts` guessed `differs — HasRole at $.0 was allowed and is now denied`; the baseline reading for that record says `differs at 2 nodes, with the same verdict` (the replay short-circuits, so child counts differ). No pre-phase expectation changed.
- `calibrate` now answers `Option<{ refusal, difference? }>` (package-private; no other caller).
- `ExplainLayout.ts` passes only the difference through `safe`, not the whole body: `safe` cuts at 256 code points and the body is longer.

## Known limit

For a short-circuited replay the difference is a node count ("differs at 2 nodes, with the same verdict"), which says that the runs differ and not at which leaf. That is the baseline reading's own sentence, as planned; naming the node would be a change to that reading.

## Notes for plan 06

- **CCR-QD-637** reserved. Row for `spec/README.md`: "A devtools calibration refusal whose two verdicts are the same says what differs, in the dock, `qadi explain`, its JSON and the MCP answer (BEH-QD-975, BEH-QD-976, ADR-QD-246)."
- **`spec/traceability.md`:** new rows `packages/devtools/test/model/WhyNotCalibration.test.ts` (BEH-QD-975, BEH-QD-976, INV-QD-488), `packages/devtools-ui/test/state/WhyNotCalibration.test.ts` (BEH-QD-975, BEH-QD-976), `packages/cli/test/ExplainCalibration.test.ts` (BEH-QD-975, BEH-QD-976); add them to the BEH-QD-975 and 976 requirement rows.
- **`spec/overview.md`:** no new export. Lines 1052 and 1054 (`EvaluateAllOutcome`, `RemedyReport`): their `NotCalibrated` gains an optional `difference`; line 1056 `whyNotText.calibrationRefusal` takes it.
- **Docs:** nothing is now false. Incomplete: `apps/website/src/content/docs/docs/packages/cli.mdx:185-188` ("the section says so and lists which fields were not seeded") and the same paragraph in `packages/cli/README.md` could add that equal verdicts also name what differs, and that `--json` carries `remedies.difference`.
- **Upgrade notes:** none of the three changesets has an upgrade step.

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. T-137-05: the field is untrusted-fenced and built from no record content. T-137-06: a test prints a terminal escape through `safe`.

## Self-Check: PASSED

The six created files are on disk and the four commits are ancestors of HEAD.
