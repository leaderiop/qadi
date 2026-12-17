---
phase: QD-120-data-plane
plan: 10
subsystem: http
tags: [reauth, devtools-routes, diagnostics, sse, redaction, sentinel]

requires:
  - phase: QD-120-data-plane
    provides: "redaction and the one delivery (plans 07, 08), dropped counts (plan 09), the id ledger (plan 02)"
provides:
  - "DEFAULT_REAUTH_INTERVAL and the closed reauth option ({ interval } | \"off\"); absent means on"
  - "diagnosticsRoute and DiagnosticsRouteOptions, the guarded GET-only diagnostics reading"
  - "DevtoolsRoute gains \"diagnostics\" (segment __diagnostics); devtoolsRoutes({ diagnostics }) mounts it"
  - "RedactedLogHttp.test.ts, the sentinel judge over the SSE and backlog exits"
affects: [QD-120 plan 11, 123-diagnostics-probe, 17-docs]

actuals:
  tokens: 42000
  tasks: 3
  commits: 3

plan_head_before: 95f5ceed7fe621087e25addd2a56c5135b216c5f
plan_head_after: b4dd46f8669a67a90121c539e6b57af21377e8ac

tech-stack:
  added: []
  patterns:
    - "A guarded devtools route is addGuardedRoute plus devtoolsPath; its failure arm logs one fixed line and answers an empty 500"
    - "A route test counts the SubjectExtractor's calls to observe whether a recheck ran"

key-files:
  created:
    - packages/http/src/DiagnosticsRoute.ts
    - packages/http/test/DiagnosticsRoute.test.ts
    - packages/http/test/RedactedLogHttp.test.ts
  modified:
    - packages/http/src/DecisionStreamRoute.ts
    - packages/http/src/DevtoolsRoutes.ts
    - packages/http/src/DevtoolsRouteAddress.ts
    - packages/http/src/index.ts
    - packages/http/test/decisionStream.test.ts
    - packages/http/test/DecisionLogHttp.tst.ts
    - packages/http/test/DevtoolsRouteAddress.tst.ts

key-decisions:
  - "Default reauth interval is 60 seconds (Claude's discretion under the routes ADR), exported as DEFAULT_REAUTH_INTERVAL"
  - "The recheck is observed through the extractor's call count, not a TestClock: the response body bridge runs on wall-clock time, and Effect.repeat's first iteration runs at once"
  - "diagnosticsRoute contains a defect with catchCause on the read alone and never orDie; the 500 body is empty and the log line names nothing of the defect"
  - "The sentinel judge feeds the log through real evaluations (the evaluator's sink emitter), because the sink's own record does not project: deliverRecord does, and it is package-private"

patterns-established:
  - "The HTTP exits of a redacted log are judged by planted sentinels read back from the bytes served"

requirements-completed: [DVDATA-06, DVDATA-10, DVDATA-04]

coverage:
  - id: D1
    description: "An absent reauth option reauthorizes: a revoked subject's stream ends at the recheck, with no terminal frame; reauth off builds the bare feed; a cancelled body stops the recheck; a non-positive explicit interval still throws"
    requirement: "DVDATA-06"
    verification:
      - kind: test
        ref: "packages/http/test/decisionStream.test.ts#reauth is on by default"
        status: pass
    human_judgment: false
  - id: D2
    description: "The diagnostics route answers 200 to a permitted subject, 403 to a denied and an anonymous one with the read not run, 500 with an empty body for a defect, is GET only, and mounts through devtoolsRoutes only when given"
    requirement: "DVDATA-10"
    verification:
      - kind: test
        ref: "packages/http/test/DiagnosticsRoute.test.ts"
        status: pass
    human_judgment: false
  - id: D3
    description: "The SSE frames and the backlog body of a redacted log carry no planted id, ssn or cause, and keep the allowlisted value, over one fixed case and one hundred generated ones"
    requirement: "DVDATA-04"
    verification:
      - kind: test
        ref: "packages/http/test/RedactedLogHttp.test.ts"
        status: pass
    human_judgment: false

duration: 25min
completed: 2026-12-05
status: complete
---

# Phase QD-120 Plan 10: HTTP routes Summary

**Devtools streams reauthorize by default (60 s, named `"off"` opt-out), `diagnosticsRoute` serves a host's JSON reading behind the devtools guard, and a sentinel test judges the SSE and backlog bodies of a redacted log.**

## Performance

- **Duration:** about 25 min
- **Completed:** 2026-12-05
- **Tasks:** 3
- **Files modified:** 10 (3 created, 7 modified)

## Accomplishments

- `reauth` is `{ interval } | "off"`, resolved once at construction. Absent runs the recheck at `DEFAULT_REAUTH_INTERVAL` (`"1 minute"`), `"off"` builds the bare feed, and a zero or negative explicit interval throws the existing message. The module doc is rewritten: on by default, the opt-out, the live-extractor limit (a revocation is seen only through an extractor that consults a live store), and that a refusal ends the stream with no terminal frame so the reconnect meets the guard's 403. `DecisionStreamEvent` is untouched.
- `diagnosticsRoute(permission, policy, read, options?)` is GET only behind `addGuardedRoute`, answers `application/json` with `cache-control: private, no-store` and `vary: Cookie`, and turns a defect in `read` into an empty 500 with the single line `qadi: the devtools diagnostics read failed`. `devtoolsRoutes` mounts it under the same guard and prefix when `diagnostics` is given and mounts nothing new otherwise. `@qadi/http` learns no devtools type.
- `RedactedLogHttp.test.ts` evaluates a relationship denial (before connect) and an attribute outage (after `synced`) into a log declared with `ResourceRedaction.Paths(["title"])` and reads both the SSE text and the backlog body: none of the id, ssn or cause sentinels appear, `ZQKEPT` does. A no-redaction control proves the bodies would carry them, and 100 generated cases vary the cause (text, `Error`, nested record) and the allowlist.

## Task Commits

1. **Task 1: reauth on by default (tracer)** - `14592287` (feat)
2. **Task 2: guarded diagnostics route and its address** - `e15235eb` (feat)
3. **Task 3: sentinel judge over SSE and backlog, union type pin** - `b4dd46f8` (test)

**Plan metadata:** committed with the final docs commit.

## Expectation changes (D-24)

| File | Test or row | Old | New | Decision |
|------|-------------|-----|-----|----------|
| packages/http/test/DecisionLogHttp.tst.ts | "DecisionStreamOptions still carries reauth and onRefused" | `{ readonly interval: Duration.Input } \| undefined` | `{ readonly interval: Duration.Input } \| "off" \| undefined` | D-14 |
| packages/http/test/DevtoolsRouteAddress.tst.ts | the `DevtoolsRoute` union pin | `"decisions" \| "backlog" \| "permissions"` | `"decisions" \| "backlog" \| "permissions" \| "diagnostics"` | D-16 |

No runtime assertion changed. Both are positive type pins, so `NOT_CALLABLE_PIN_BUDGET` is unchanged.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The fast-check variant is a fixed table of 100 generated cases**
- **Found during:** Task 3
- **Issue:** `fast-check` is not a dependency of `@qadi/http` (it is core's catalog dev dependency) and is not reachable from `packages/http/test`; adding it needs an install, which this plan forbids.
- **Fix:** a deterministic loop of 100 cases varying the sentinel suffix, the cause kind (text, `Error`, nested record) and the allowlist. The heavy property over the record exit stays core's.
- **Files modified:** packages/http/test/RedactedLogHttp.test.ts
- **Commit:** b4dd46f8

**2. [Rule 1 - Bug in the plan's method] The sentinel test delivers through real evaluations, not `sink.record`**
- **Found during:** Task 3
- **Issue:** calling the log's `DecisionSink.record` directly stored the unprojected record (the projection lives in `deliverRecord`, which is package-private); the first run showed every sentinel served.
- **Fix:** records are made by `evaluate` under the log's layer, so they go through the evaluator's sink emitter, the path a host's evaluations take. This is a stronger judge of the exit than a direct `ingest`.
- **Commit:** b4dd46f8

**3. [Type-level ripple] The union pin's test title changed from "three" to "four"**
- The title named the old count; the assertion is the one listed in the Expectation changes table.
- **Commit:** b4dd46f8

**Total deviations:** 3, none changing a runtime expectation.

## Issues Encountered

None beyond the deviations above.

## Known Stubs

None.

## Threat Flags

None beyond the plan's register: the diagnostics route is the plan's own T-120-21 surface and is guarded.

## Next Phase Readiness

Plan 11 (the devtools source) can read the closed `reauth` behavior: a refusal ends the stream with no frame and the next connection is a 403. Plan 17 owns the `spec/overview.md` rows for `DEFAULT_REAUTH_INTERVAL`, `diagnosticsRoute` and `DiagnosticsRouteOptions`, the changeset and the traceability paths. A reauth recheck costs one extractor lookup a minute per open connection for hosts with a live store.

## Self-Check: PASSED

- FOUND: packages/http/src/DiagnosticsRoute.ts, packages/http/test/DiagnosticsRoute.test.ts, packages/http/test/RedactedLogHttp.test.ts
- FOUND commits: 14592287, e15235eb, b4dd46f8
- `pnpm vitest run`, `pnpm test:tstyche`, `pnpm test:bdd`, `pnpm typecheck`, `pnpm lint` exit 0 at the tip.
