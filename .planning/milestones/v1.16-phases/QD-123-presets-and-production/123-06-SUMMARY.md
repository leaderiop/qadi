---
phase: QD-123-presets-and-production
plan: 06
subsystem: devtools-server
tags: [devtools, server-preset, type-tests, tstyche, not-callable-pin-budget, adr-qd-245]
status: complete

requires:
  - phase: QD-123-presets-and-production
    provides: "`devtoolsServer` and its three types at `@qadi/devtools/server` (plan 05)"
provides:
  - "Seven negative `toBeCallableWith` pins, each with a positive twin, for the server preset's compile-time refusals"
  - "Exact-shape pins of `DevtoolsServerOptions`, `DevtoolsDeployment` and `DevtoolsServer` in `surface.tst.ts`"
  - "One `NOT_CALLABLE_PIN_BUDGET` row and one AGENTS.md section 6 row for the new type-test file"
affects: [123-14 (gate 14 consumer), 123-16 to 123-18 (examples)]

actuals:
  tokens: 6000
  tasks: 2
  commits: 2
plan_head_before: 9fb9d1bc75e81ae86e2b6f100c6e44ea8f81940d
plan_head_after: df12f0c6d7b028a5ad622f765ea9bb592d85ad3d

tech-stack:
  added: []
  patterns:
    - "A plain-return subject takes bare negative pins; the union-typed discriminant is pinned with `declare const` values of the whole union and of one member"

key-files:
  created:
    - packages/devtools/test/server/DevtoolsServer.tst.ts
  modified:
    - packages/devtools/test/surface.tst.ts
    - scripts/check-house-style.mjs
    - AGENTS.md

key-decisions:
  - "`DevtoolsServerOptions` is pinned field by field (`keyof` plus one `toBe` per property) rather than as one object literal, because it is an intersection of a base and a union and `toBe` reads a written-out shape as a different type; `DevtoolsDeployment` is pinned whole (decided autonomously)"
  - "`DevtoolsServer['routes']` is pinned as assignable to `Layer.Layer<never, never, unknown>`, not by its requirement type, because that type is a private alias in `DevtoolsServer.ts` (decided autonomously)"

requirements-completed: [DVPRE-01, DVPRE-05]

coverage:
  - id: D1
    description: "Omitting redact, permission or deployment, declaring production without allowInProduction or with [], and a deployment typed as the whole union (with or without allowInProduction) each fail to compile, each beside a twin that compiles"
    requirement: DVPRE-01
    verification:
      - kind: test
        ref: "packages/devtools/test/server/DevtoolsServer.tst.ts (pnpm test:tstyche packages/devtools, both passes)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The preset's three types are frozen by exact-shape pins, so a change to the shape fails a type test"
    requirement: DVPRE-05
    verification:
      - kind: test
        ref: "packages/devtools/test/surface.tst.ts#DevtoolsServerOptions holds exactly these fields, each of this type (ADR-QD-245)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The pin budget and AGENTS.md section 6 agree on the new file (7 callable, 0 constructable) and every negative pin has a twin"
    requirement: DVPRE-01
    verification:
      - kind: command
        ref: "node scripts/check-house-style.mjs"
        status: pass
    human_judgment: false
---

# Phase 123 Plan 06: Compile-time refusals of the server preset Summary

**Seven negative `devtoolsServer` pins with positive twins, held in both tstyche passes and budgeted in the script and AGENTS.md, plus exact-shape pins of the preset's three types.**

Duration: about 10 min. 2 tasks, 2 commits, 4 files (1 created, 3 modified).

## Tasks

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 (tracer) | 0f58551b7 | `DevtoolsServer.tst.ts` with the omitted-`redact` pin and its twin, the `NOT_CALLABLE_PIN_BUDGET` row (1) and the AGENTS.md row, both tstyche passes and house-style green |
| 2 | df12f0c6d | The other six pairs (`permission`, `deployment`, production without `allowInProduction`, `allowInProduction: []`, a union-typed `deployment` with and without the list), both rows raised to 7, and three exact-shape pins in `surface.tst.ts` |

The tracer gate: its `<verify>` passed before Task 2 started.

## Verification

`pnpm test:tstyche packages/devtools`, `node scripts/check-house-style.mjs` (882 files clean, no `[not-callable-*]` line) and `pnpm typecheck` all exit 0. Acceptance criteria: seven `not.toBeCallableWith` lines and seven `type.toBeCallableWith` lines in the new file; `DevtoolsServerOptions` appears in `surface.tst.ts`; the new path appears once in the script and once in AGENTS.md.

Negative control (not committed): making `redact` and `allowInProduction` optional in `DevtoolsServer.ts` turned three tests red in the new file (the omitted `redact` and the two union cases that depend on the production member), so the pins fail for the reason they name. The source was restored with `git checkout -- <file>` and is unchanged.

## Deviations from Plan

None - plan executed exactly as written.

## Owner-approved expectation changes

None. No existing expectation was changed.

## Issues Encountered

None.

## Known Stubs

None.

## Threat Flags

None. Register: T-123-28 (seven negative pins with twins in both passes, the union-typed discriminant refused both ways), T-123-19 (`[not-callable-control]` and the two-direction budget, plus the negative control above), T-123-SC (nothing installed).

## Self-Check: PASSED

- File exists: `packages/devtools/test/server/DevtoolsServer.tst.ts`.
- Commits 0f58551b7 and df12f0c6d are ancestors of HEAD.
- `git rev-list --count 9fb9d1bc7..HEAD` before this file was 2.
