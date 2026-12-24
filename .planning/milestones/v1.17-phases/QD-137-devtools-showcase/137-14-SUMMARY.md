---
phase: QD-137-devtools-showcase
plan: 14
subsystem: devtools
status: complete
tags: [bug-fix, why-not, calibration, who-can, simulator, cli, mcp]
requires: [137-13]
provides:
  - "NotCalibrated.difference?: { _tag: \"Differs\" | \"NotCompared\"; sentence: string }"
  - "WhyNot.Denied.omittedBlocked?: { branches: number; by: ReadonlyArray<string> }"
  - "FieldView.emptied and dockText.fields.none"
  - "who_can Denied row blocked?: untrusted text"
affects: [137-15, 137-16]
key-files:
  created:
    - packages/devtools/test/model/SimulationFieldEmptied.test.ts
    - packages/devtools-ui/test/dock/FieldEmptied.test.ts
  modified:
    - packages/devtools/src/model/WhyNotRun.ts
    - packages/devtools/src/model/WhyNotText.ts
    - packages/devtools/src/model/WhyNot.ts
    - packages/devtools/src/model/WhoCanText.ts
    - packages/devtools/src/model/SimulationSession.ts
    - packages/devtools/src/model/SimulationFields.ts
    - packages/devtools/src/model/DockText.ts
    - packages/devtools-ui/src/state/WhyNotView.ts
    - packages/devtools-ui/src/dock/panels/SubjectCard.tsx
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - packages/cli/src/Explain.ts
    - packages/cli/src/ExplainLayout.ts
    - packages/cli/src/mcp/Answers.ts
    - packages/cli/src/mcp/WhoCanTool.ts
    - spec/overview.md
decisions:
  - "A same-verdict replay is compared node by node over the two inspected trees, because the trace diff stops at a changed child count and never reaches the part that turned"
  - "The fallback reads 'differs in {what} at {name} ({path})', since '{what} differs' is not grammatical for plural kinds"
  - "An open branch cut by the bound, with every listed one blocked, reads 'N branches could have allowed; none of them is listed'"
metrics:
  tasks: 2
  commits: 4
actuals:
  tokens: 9474
  tasks: 2
  commits: 4
commits: 4
plan_head_before: f2a8bbc7724c74a2b4b81af3dffa79e28795fadc
plan_head_after: b9a4010f73bfdd9a68b47d7489767f5cc8c53145
completed: 2026-12-23
---

# Phase 137 Plan 14: A refusal names what differs, or says nothing was compared Summary

`BASE` = `f2a8bbc7724c74a2b4b81af3dffa79e28795fadc`.

## Commits

- `41e037d95` fix(137-14): a calibration refusal names what differs, or says nothing was compared
- `046117771` fix(137-14): why not counts the whole list, and who_can says what blocks a closest branch
- `02ae7ad32` fix(137-14): a source switch ends a run, an emptied field reads none, a duration stays on one line
- `b9a4010f7` docs(137-14): the tools table states who_can's blocked closest branch

Each behaviour was run red first (`14-red-task1.log`, `14-red-d35.log`, `14-red-task2.log`); tests and code share a commit.

## The two review probes, before and after

| Case | Before | After |
|------|--------|-------|
| WR-02, role holder denied elsewhere | also gave Deny, but not in the same way: differs at 3 nodes, with the same verdict. | also gave Deny, but not in the same way: Author at $.0.0.0 was allowed in the record and is denied in the replay; 3 more differ. |
| WR-01, redacted record | Replaying it with the same input also gave Deny, but not in the same way: the logged record had 2 resource fields erased ... Fix: ... supply those fields | This record was redacted, so it was not compared: the logged record had 2 resource fields erased ... Fix: ask for a record whose resource was kept. |

## Added (D-35)

- The summary counts open and blocked branches over the whole list; `Denied.omittedBlocked` carries the blocked ones the bound cut.
  When all are blocked, "Without it" is said only for one blocker path over the whole list.
- The MCP `who_can` row has `blocked`, the dock's blocker line, and its tool description says so. `spec/overview.md`'s Tools row
  follows it (gate 13, `node scripts/check-api-surface.mjs`, refused the drift).

## Changed public types (plan 15's changesets)

- `@qadi/devtools`: `NotCalibrated.difference` on `EvaluateAllOutcome` and `RemedyReport`: string to `{ _tag: "Differs" | "NotCompared"; sentence }`.
- `@qadi/devtools`: `WhyNotText.calibrationRefusal`'s second argument takes the same shape.
- `@qadi/devtools`: `WhyNot`'s `Denied` member gains optional `omittedBlocked`.
- `@qadi/devtools`: `FieldView` gains required `emptied`; `DockText.fields` gains `none`.
- `@qadi/cli`: `explain`'s `remedies.difference` is `{ _tag, sentence: untrusted }`; `who_can`'s `Denied` row gains `blocked`.
- Behaviour: `SimulationSession.chooseSource` ends a run in flight.

## Acceptance

- devtools, devtools-ui and cli: 6,876 passed, 3 skipped. `pnpm typecheck`, `pnpm circular`, house style, gates 11
  (`node scripts/check-dod-table.mjs`), 12 (`node scripts/check-devtools-claims.mjs`), 13, and step 29
  (`node scripts/check-website-doc-examples.mjs`) pass.
- `Replay.test.ts`, `ReplaySeed.test.ts`: no diff. `SimulationSession.test.ts`: 0 lines removed. No older expectation changed.
- `WhyNotRemedySound.test.ts` timed out once in a loaded run and passed alone; later full runs passed.

Not run: any e2e, gate 14 (`node scripts/check-package-install.mjs`), coverage, Stryker.

## Notes for later plans

- Plan 15: the three `*-calibration-says-what-differs.md` changesets still say "untrusted text" and "by another route", and
  `cli.mdx` and both READMEs say "the same verdict by another route"; a redacted record is now a separate case.
  `spec/behaviors/38-devtools-explaining.md` does not name `NotCompared`, the whole-list count or `blocked`.
- Plan 16: a new typed subject (Access, Sandbox, or the Simulator seeded from a candidate) lists its fields empty, so each
  shows `none`. The trace table's nowrap is measured by no test here; check the `port-call` crop.

## Self-Check: PASSED

The two created test files exist and the four commits are ancestors of HEAD.
