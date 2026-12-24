---
phase: QD-137-devtools-showcase
plan: 18
subsystem: devtools
status: complete
tags: [why-not, remedies, soundness, calibration, cli, mcp, spec]
requires: [137-13, 137-14, 137-15]
provides:
  - "One rule for what an edited answer rests on, with `RestsOnUnsupplied.beyond`"
  - "`simulateEdit`: a remedy's added relationship, event or signature is run under Live and Snapshot"
  - "True words for a reduced record, a negation and the MCP `explain` answer; `omittedBlocked` in JSON and MCP"
affects: [137-16, 137-17]
key-files:
  created:
    - packages/devtools/test/model/WhyNotCertain.test.ts
  modified:
    - packages/devtools/src/model/WhyNotSupply.ts
    - packages/devtools/src/model/SimulationSource.ts
    - packages/devtools/src/model/Simulation.ts
    - packages/devtools/src/model/WhyNotRun.ts
    - packages/devtools/src/model/WhyNotText.ts
    - packages/devtools/test/model/WhyNotRemedySound.test.ts
    - spec/behaviors/38-devtools-explaining.md
decisions:
  - "No new ADR: ADR-QD-246 is amended under CCR-QD-644"
metrics:
  tasks: 3
  commits: 5
actuals:
  tokens: 15429
  tasks: 3
  commits: 5
commits: 5
plan_head_before: 56eced187817c49b48fd4fe1a0c9cbb51307be0b
plan_head_after: 635123aba14c7c9d3f382c634a9bfb74daa82c2a
completed: 2026-12-23
---

# Phase 137 Plan 18: A remedy is certain only where nothing outside the form could turn it Summary

`BASE` = `56eced187817c49b48fd4fe1a0c9cbb51307be0b`. Change-control row: **CCR-QD-644**.
`actuals.tokens` is chars/4 over the word diff.

## Commits

- `a7f6585f6` test(137-18): a certain remedy result is true under all three sources and in a world with real roles (failing)
- `d9a3d9a33` fix(137-18): a remedy is certain only where nothing outside the form could turn it, and its edit is run under every source
- `7038b7d1e` test(137-18): a refusal, a negation and an agent's answer say the true reason (failing)
- `694ae7ff0` fix(137-18): a refusal, a negation and an agent's answer say the true reason
- `635123aba` docs(137-18): the records say what a certain remedy rests on, and what is not known (CCR-QD-644)

## Counterexamples on the code before the fix

The smallest the widened property saw (5,000 runs, seed 12517, `18-probe-before.json`), except the derived one, which is the
hand-made case in `WhyNotCertain.test.ts`. In each the real person, after the same edit, is allowed.

| Finding | Question | Said before |
|---------|----------|-------------|
| CR-04 | `hasRelationship("owner")`, no edge, live | "with relationship owner on doc-1": does not suffice |
| CR-05 | `hasAttribute("clearance", gte 3)`, subject owns `3`, form lists roles and resolver attributes | evaluate-all: a certain denial |
| CR-06 | `allOf([hasPermission(publish), hasRole("editor")])`, `editor` inherits a role that grants publish | "with role editor": does not suffice |
| D-37 predicate | `allOf([hasCustom("graph"), hasRelationship("owner")])`, the predicate reads relationships | "with relationship owner": does not suffice |
| D-37 derived | `allOf([hasRelationship("viewer"), hasRelationship("owner")])`, the store reads viewer off owner | "with relationship owner": does not suffice |

## Soundness at 200,000 runs

The planner's scratch property, copied into the suite for the run and removed after it, on the fixed code.

| Seed | Result | Duration |
|------|--------|----------|
| 20261223 | nothing wrong (`wrong: {}`) | 400 s |
| 7777 | nothing wrong (`wrong: {}`) | 710 s |

## Remedies that are not certain

`hedge-18.test.ts`, bare record, fixtures, 7,812 remedies: **1,074 (13.7%)**, against 11.2% before. Role remedies: 511 of
3,356 (15.2%), against 10.6%. The same numbers the planner measured.

## Words, before and after

- Refusal: "… was denied in the record and is could not be established in the replay" is now
  "“…” at the root was denied in the record and is not established in the replay".
- Never asked: "○ never asked: not" is now "○ never asked: not banned".

## Superseded sentences

| File | Old sentence | Replacement |
|------|--------------|-------------|
| `spec/behaviors/38` BEH-QD-974 | with the resolver attributes unsupplied, both attribute fields are named | the subject attributes are needed over every source, the resolver ones too over fixtures |
| `spec/behaviors/38` BEH-QD-975 | `NotCompared` words the baseline caveat and lists unseeded fields; a label is unquoted; "could not be established" | "the record lacks …", an empty list, a quoted label, "not established" |
| `spec/behaviors/38` BEH-QD-976 | `RestsOnUnsupplied { verdict, fields }` over a field nothing supplied; "the custom predicate's inputs" | `{ verdict, fields, beyond }`, the cell rules, the added row run under every source |
| `spec/behaviors/29` BEH-QD-219 | every question goes to the source | the rows an edit adds are asked first, and only a yes is taken |
| `spec/behaviors/41` BEH-QD-1052 | the answer carries `{ verdict, fields }` | adds `beyond` and `omittedBlocked`; a negation is named |
| `spec/invariants.md` INV-QD-488 | a remedy is uncertain over an unsupplied field | also over an added role, a derived relationship and a predicate's reads; the edit is run |

Also stated, with no sentence superseded: an open branch is open as things stand (BEH-QD-972); an edit that removes a row
changes nothing a `Live` or `Snapshot` source answers (BEH-QD-222); the host store that reads the subject's roles is asked as
it stands.

## Verification

On `635123aba`, logs `.scratch/v117-kit/137/18-*.log`. The plan's Task 3 verify command passes.

| Step | Exit | Duration | Count |
|------|------|----------|-------|
| `pnpm typecheck` | 0 | 14 s | |
| `pnpm lint` | 0 | 15 s | |
| `pnpm circular` | 0 | 5 s | |
| `pnpm test:tstyche` | 0 | 102 s | 650, both passes |
| vitest core, devtools, devtools-ui, cli | 0 | 245 s | 11323 passed, 3 skipped |
| `pnpm test:bdd` | 0 | 5 s | 608 |
| gate 14 (`node scripts/check-package-install.mjs`) | 0 | 81 s | |
| step 29 (`node scripts/check-website-doc-examples.mjs`) | 0 | 52 s | |
| step 36 (`node scripts/check-website-claims.mjs`) | 0 | 6 s | |
| step 16 (`pnpm --filter @qadi/example-effect-ui check`) | 0 | 179 s | 102 unit, 79 e2e |
| step 17 (`pnpm --filter @qadi/example-plain-page check`) | 0 | 164 s | 146 e2e |
| Next.js typecheck, build, vitest | 0 | 16 s | 84 |
| Next.js Playwright, on 3299 and 3298 | 0 | 57 s | 56 |

Ports 3211 and 3212 had no listener before or after, and the throwaway config is gone.

## Expectations from before phase 137

None changed by this plan. The tests edited here were all added in phase 137.

## Deviations from Plan

- The plan's example refusal ("was not established when it was recorded, and is denied here", at `$.policies[0]`) is not the
  sentence's shape. The existing "was … in the record and is … in the replay" is kept, with the review's "not established".
- The committed property runs 3,000 questions (about 3 s).
- `packages/devtools-ui/test/state/WhyNotCalibration.test.ts` is listed by the plan and needed no change.

## For later plans

- The dock's remedy lines can now end in more than one sentence (a role reason is long). The showcase's two remedy stories
  grant a permission, so their words do not change; plan 16's walk is the first look at a long one in the panel.
- Not changed, and older than this phase: the Simulator's what-if still offers to remove typed rows under `Live` and
  `Snapshot`, where the source never reads them.

## Self-Check: PASSED
