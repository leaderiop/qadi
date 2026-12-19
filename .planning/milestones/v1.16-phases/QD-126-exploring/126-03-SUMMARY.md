---
phase: QD-126-exploring
plan: 03
subsystem: core
tags: [evaluation-environment, seal, metrics, tracing, logging, breaking]
status: complete

requires:
  - phase: QD-126-exploring
    provides: "plan 02: ADR-QD-248, BEH-QD-1019 and INV-QD-497 state the seal before the code"
provides:
  - "EvaluationShadowing is exactly none | sealed; the sealed arm shadows sink, cache, MetricRegistry, tracer (off) and log level (None)"
  - "A five-way core test with an unsealed twin"
  - "simulationLayer and ExportTest's emitted text pass shadow: sealed"
  - "The list of devtools tests the seal breaks (below)"
affects: [126-04, devtools simulation, devtools exported goldens]

actuals:
  tokens: 79000
  tasks: 3
  commits: 3
plan_head_before: 20947dff4bcdc5cb3afc17822fbc228f53dc7c50
plan_head_after: 5bdba7bcb613111488b084db69aa749f006553fd

tech-stack:
  added: []
  patterns:
    - "A seal is shadowing, never omission: every service the environment must not leak into is provided inside it (Layer.sync registry, TracerEnabled false, MinimumLogLevel None), and the host's loggers are never replaced"

key-files:
  created:
    - .changeset/core-sealed-evaluation.md
  modified:
    - packages/core/src/EvaluationEnvironment.ts
    - packages/core/test/EvaluationEnvironment.test.ts
    - packages/core/test/EvaluationEnvironment.tst.ts
    - packages/core/test/ShippedSinkReports.test.ts
    - packages/devtools/src/model/Simulation.ts
    - packages/devtools/src/model/SimulationSource.ts
    - packages/devtools/src/model/ExportTest.ts
    - spec/behaviors/06-services.md
    - spec/invariants.md
    - spec/README.md
    - apps/website/src/content/docs/docs/reference/upgrading.md

key-decisions:
  - "The sealed arm is one Layer.mergeAll of the discarding sink, decisionCacheLayer(), Layer.sync(MetricRegistry, new Map), Layer.succeed(TracerEnabled, false) and Layer.succeed(MinimumLogLevel, 'None'); no loggers are replaced (T-126-37)"
  - "BEH-QD-502 and BEH-QD-503 keep their titles (their anchors are linked from many places); only their bodies state the wider seal"

requirements-completed: [DVEXR-01, DVEXR-02, DVEXR-03, DVEXR-04]

coverage:
  - id: D1
    description: "The sealed arm shadows sink, cache, metric registry, tracer and log level, and the old member is gone"
    requirement: DVEXR-01
    verification:
      - kind: unit
        ref: "packages/core/test/EvaluationEnvironment.test.ts#sealed leaves an outer sink, cache, registry, tracer and logger untouched, whatever the evaluation does"
        status: pass
      - kind: unit
        ref: "packages/core/test/EvaluationEnvironment.test.ts#none, the twin, writes to each of the same five probes"
        status: pass
    human_judgment: false
  - id: D2
    description: "Devtools src callers, core pins, and the compiled spec text speak the new seal; the breaking change ships with its changeset and upgrade note"
    requirement: DVEXR-02
    verification:
      - kind: other
        ref: "pnpm test:tstyche packages/core; pnpm exec tsc -b packages/devtools; pnpm spec:examples; node scripts/spec-revise.mjs --check; node scripts/check-house-style.mjs; pnpm exec changeset status"
        status: pass
    human_judgment: false

duration: ~25 min
completed: 2026-12-09
---

# Phase 126 Plan 03: The complete seal in core Summary

**`"sealed"` shadows the decision sink, the cache, the metric registry, the tracer and the log level in `@qadi/core`'s evaluation environment, proven five ways against an unsealed twin, with every `src` caller, the spec text, a changeset and an upgrade note moved to it.**

## Accomplishments

- `EvaluationShadowing` is `"none" | "sealed"` (a full-union edit, no alias). The sealed arm provides, inside the environment only: the discarding sink, a private cache, `Layer.sync(Metric.MetricRegistry, () => new Map())` (a fresh registry per build), `References.TracerEnabled` `false`, and `References.MinimumLogLevel` `"None"`.
- The core test runs a denial, a failing port (`PortReply.fail`) and a timing-out port (`PortReply.after` under `attributeResolverTimingOut`, driven by `TestClock.adjust`) in the sealed environment with an outer `makeDecisionLog` sink, outer `decisionCacheLayer()`, outer `MetricRegistry` map, `collectingTracer` and `collectingLogger` (outer level `Debug`, because the denial line is a debug line). All five stay untouched; the `"none"` twin moves each of them, so the sealed assertions can fail. The metric is read with `Metric.value(decisionsTotal.Deny)` against the outer registry, never by a `qadi_` literal.
- `simulationLayer` passes `shadow: "sealed"`; `ExportTest.ts` writes `shadow: "sealed"` into the text it emits; the doc comments of `Simulation.ts` and `SimulationSource.ts` state the wider seal.
- BEH-QD-501 to BEH-QD-503 (with the compiled fence), INV-QD-042 and INV-QD-312 rewritten for the new union and the five shadowed services; revisions bumped with `scripts/spec-revise.mjs`; CCR-QD-567 row added to `spec/README.md`.
- `.changeset/core-sealed-evaluation.md` (`@qadi/core` minor, `**Breaking.**` paragraph and `Upgrade:` line) and the `## 0.13: a sealed evaluation also seals metrics, spans and log lines` upgrade section.

## Open points verified (Task 1)

**(a) Do `TracerEnabled` false and `MinimumLogLevel` `"None"`, provided through a layer, silence every span and log path inside a sealed evaluation? Yes.** Mutation check on the five-way test: removing `TracerEnabled` leaves 5 spans in the outer collecting tracer; removing `MinimumLogLevel` leaves 1 line in the outer collecting logger; removing the registry leaves the outer registry holding series. Each layer is necessary, and with all three in place the outer tracer holds 0 spans and the outer logger 0 lines across a denial, a failing port and a timing-out port. The probes are not vacuous: the `"none"` twin sees a record, a cache entry, a registry series, a `qadi.evaluate` span and a log line. Caveat unchanged from the ADR: a metric written off the evaluating fiber still reaches the default registry; nothing off-fiber runs inside an evaluation. Port spans (`qadi.AttributeResolver...`) are silenced by the same flag (the 5 spans seen without it include them).

**(b) Does any pre-phase test assert metrics or spans coming out of `simulate`?**
- Metrics: none. No devtools, devtools-ui, http, testing, react or effect-ui test that runs a simulation reads a `Metric` value or snapshot.
- Spans: yes, `qadi.evaluate` span counts, in exactly the four files the owner approved (round 2, item 5): `ImpactReplay.test.ts`, `ImpactReplaySession.test.ts`, `PolicyDiff.test.ts`, `ReplaySeed.test.ts`. Their positive counts now fail (five tests: `ImpactReplay` 2, `ImpactReplaySession` 2, `PolicyDiff` 1); `ReplaySeed.test.ts` asserts `evaluations(spans) === 0` and still passes, now vacuously. The other `collectingTracer` users in devtools (`SimulationSession*`, `WhatIf`, `PinSession.runs`, `StatedRun*`) count spans the devtools code opens itself (`qadi.devtools.*`), outside the sealed environment, and are unaffected. Plan 04 changes the four files.

## Broken by the seal

`pnpm vitest run --project devtools --maxWorkers=6`: 23 files fail, 61 tests; 146 files and 2889 tests pass. No STOP file was written: every failing file is in the approved set.

| Files | Tests | Cause | Owner approval |
| ----- | ----- | ----- | -------------- |
| `test/exported/*.test.ts`, the generated goldens (16 of the 19 fail: `asserted-pins` (2 tests), `catalog-form`, `composite-fields-obligation`, `decision-has-role`, `failing-port`, `leaf-has-acted`, `leaf-has-action`, `leaf-has-attribute`, `leaf-has-custom`, `leaf-has-not-acted`, `leaf-has-permission`, `leaf-has-relationship`, `leaf-has-resource-attribute`, `leaf-has-signature`, `named-pin-catalog-form`, `unasserted-pin`; 17 tests) | they spell the old member and fail at run time (`Match.exhaustive: absurd`) | the rename | round 1, item 1 |
| `test/model/ExportTest.golden.test.ts` | 19 byte-for-byte comparisons: `ExportTest` now writes `"sealed"` | the rename | round 1, item 1 |
| `test/agreement/Agreement.test.ts` (17), `test/agreement/arbitraries.test.ts` (1), `test/model/PolicyDiff.property.test.ts` (2) | all reach `test/agreement/runners.ts:119`, which still passes the old member | the rename | round 1, item 1 |
| `test/model/ImpactReplay.test.ts` (2), `test/model/ImpactReplaySession.test.ts` (2), `test/model/PolicyDiff.test.ts` (1) | positive `qadi.evaluate` span counts read 0 | tracing off in the seal | round 2, item 5 (plan 04) |

Not failing but holding the old name (plan 04 changes them under item 1): `packages/devtools/test/agreement/runners.ts`, `packages/devtools/test/model/SimulationSource.test.ts` (a doc comment only, so it still passes), and `examples/effect-ui-newsroom/test/PinExport.test.ts` line 47, which will fail at run time the same way as the goldens (plan 04's file list already names it). Not failing and unchanged: `ReplaySeed.test.ts` (vacuous, see above).

Also still spelling the old name in spec text, all plan 04's files: `spec/behaviors/28-devtools-screens.md`, `29-devtools-simulator.md`, `39-devtools-policy-work.md`, `spec/overview.md`; `40-devtools-exploring.md` names it only to say it must go.

## Owner-approved expectation changes

- `packages/core/test/EvaluationEnvironment.test.ts`: the three existing cases moved from `"sinkAndCache"` to `"sealed"` (round 1, item 1). The file was created by commit `c39231569`, before this phase. Two cases and a helper were added (`probedRun`); `environmentOf` gained an optional `overrides` argument.
- `packages/core/test/EvaluationEnvironment.tst.ts` and `packages/core/test/ShippedSinkReports.test.ts` (created by `445101125`, before this phase): the type pin and the `N4` sink-name case spell `"sealed"` (round 1, item 1). No other expectation changed.

No expectation was changed outside the approved set. No plan-directed update of a test written in this phase was needed.

## Task Commits

1. Task 1 (tracer): `f74bafcd3` the sealed arm and its five-way test with twin
2. Task 2: `03d14e799` core pins, devtools sources, compiled spec text, CCR-QD-567 row
3. Task 3: `5bdba7bcb` changeset and upgrade note

## Deviations from Plan

None: the plan executed as written. Two small notes: the test reads the outer registry's size before reading `Metric.value` because reading a series registers it; and BEH-QD-502/503 and INV-QD-312 keep their titles so their anchors stay valid.

## Issues Encountered

None blocking. The devtools suite is red between this plan and plan 04 by design (the flagged assumption in the plan).

## Known Stubs

None.

## Threat Flags

None. T-126-35 (a sealed run counting, tracing or logging as host traffic) is mitigated and proven by the five-way test; T-126-36 by the list above; T-126-37: no logger is replaced.

## Notes for later plans

- Plan 04 owns: `runners.ts`, the 19 goldens, `SimulationSource.test.ts`, `PinExport.test.ts`, the four span-count files, and the stale spec text listed above.
- `TracerEnabled` false is read by `Effect.withSpan`/port spans alike, so a sealed run records no port-call spans either; plan 04's port-call and fault work should not expect span-based capture inside a sealed run.

## Self-Check: PASSED

- Created and modified files exist; commits `f74bafcd3`, `03d14e799`, `5bdba7bcb` are ancestors of HEAD (3 commits since `20947dff4`).
- `git grep sinkAndCache -- packages/core/src packages/core/test packages/devtools/src` prints nothing (CHANGELOG history excepted).
- Verified green: `vitest EvaluationEnvironment + ShippedSinkReports` (26 tests), `pnpm test:tstyche packages/core` (50 files), `tsc -b packages/core`, `tsc -b packages/devtools`, `pnpm spec:examples` (170 blocks), `spec-revise --check`, `check-house-style.mjs`, `changeset status`.
