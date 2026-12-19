---
phase: QD-120-data-plane
plan: 01
subsystem: testing
tags: [dvdata-01, denial-reason, tracerLogger, playwright, contributing]

requires: []
provides:
  - "DVDATA-01 confirmed on this branch: a denial reason reaches no span event, pins pass under Debug with the default loggers"
  - "Playwright host routes (macOS native, Linux container, CI --with-deps) recorded in CONTRIBUTING.md and PROJECT.md"
affects: [QD-122, QD-128]

actuals:
  tokens: 1100
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: []

key-files:
  created: []
  modified:
    - CONTRIBUTING.md
    - .planning/PROJECT.md

key-decisions:
  - "No pin added: all three confirmation facts hold at HEAD, so no source or test file changed (D-01)"
  - "No PR opened for DVDATA-01: it shipped as #179 (ed48882c)"

requirements-completed: [DVDATA-01]

duration: 3min
completed: 2026-12-05
status: complete
plan_head_before: 30a5d1d3640589dcbfbf0e5d8d982ef8f5e640eb
plan_head_after: 2b3b5085a5d650b68ed111ca106f18c792e83cb4
commits: 1

coverage:
  - id: D1
    description: "DVDATA-01 fix and pins confirmed on this branch under Debug with the default loggers"
    requirement: DVDATA-01
    verification:
      - kind: unit
        ref: "packages/core/test/Evaluate.test.ts#a denial's reason never reaches a span event, even at Debug under the default loggers"
        status: pass
      - kind: unit
        ref: "packages/http/test/QadiHttpError.test.ts#puts no AccessDenied reason on the request span under the default loggers"
        status: pass
      - kind: unit
        ref: "packages/core/test/v4-api-smoke.test.ts#the default loggers copy a log line onto the current span as an event"
        status: pass
    human_judgment: false
  - id: D2
    description: "Playwright host route settled: pnpm example passes on macOS, three routes documented"
    verification:
      - kind: other
        ref: "pnpm example (exit 0, 22 passed in the effect-ui example e2e)"
        status: pass
    human_judgment: false
---

# Phase QD-120 Plan 01: DVDATA-01 confirmation and Playwright host route Summary

**DVDATA-01 (a denial reason never reaches a span event) is confirmed on this branch with its three pins green under Debug, and the macOS, Linux-container and CI Playwright routes are recorded after a passing `pnpm example`.**

## Performance

- **Duration:** about 3 min
- **Tasks:** 2 of 2
- **Files modified:** 2

## Task 1: DVDATA-01 confirmation (tracer, no file change, no commit)

- `git merge-base --is-ancestor ed48882c HEAD` exited **0**: the fix is on `devtools`.
- `pnpm vitest run --project core packages/core/test/Evaluate.test.ts packages/core/test/v4-api-smoke.test.ts`: 2 files, **243 passed**.
- `pnpm vitest run --project http packages/http/test/QadiHttpError.test.ts`: 1 file, **61 passed**.
- Source guards present: `packages/core/src/Lifecycle.ts:187` and `packages/http/src/QadiHttpError.ts:469` both filter `logger !== Logger.tracerLogger` inside `Effect.updateService(Logger.CurrentLoggers, ...)` on the one log call (`Lifecycle.ts:176-188`, `QadiHttpError.ts:457-470`).

Three confirmations of the action's step 3:

1. **Core pin** (`packages/core/test/Evaluate.test.ts:2505-2523`): provides `References.MinimumLogLevel` "Debug" (line 2516) with only `testLayer` and `collectingTracer`, no `Logger.layer`, so the default logger set stays. It evaluates a denial (`hasPermission(write)`, asserts `Deny`) and asserts the collected span events are exactly `[]`. That is stronger than "no `qadi.reason`": no event of any kind lands on the span.
2. **Http pin** (`packages/http/test/QadiHttpError.test.ts:189-209`): `eventsWhileLogging` runs `logDenial(error)` under `Effect.withSpan("request")` with a collecting tracer and Debug (line 201), default loggers. The first case is an `AccessDenied` with a reason (the reason-carrying branch) and asserts events `[]`. A second case covers `UndischargedObligation`.
3. **Canary** (`packages/core/test/v4-api-smoke.test.ts:329-350`): asserts `loggers.has(Logger.tracerLogger)` on the default `Logger.CurrentLoggers` and that a Debug line under a span produces one event, so it goes red if `tracerLogger` stops being a default or stops copying lines.

Pin added: **no**. No gap found. No PR opened (shipped as #179).

## Task 2: `pnpm example` and the Playwright routes (commit `2b3b5085`)

- `pnpm example < /dev/null` exited **0** on this macOS host with the cached Chromium; no `playwright install` was needed. Tail: effect-ui example e2e, `Running 22 tests using 1 worker`, `22 passed (16.9s)`, `EXIT=0`.
- `CONTRIBUTING.md` Platform notes: the Playwright bullet is rewritten into three named routes (macOS native `playwright install chromium`; Linux without passwordless `sudo`, the container route in the official Ubuntu Playwright image with podman or docker; CI on `ubuntu-latest`, `playwright install --with-deps chromium`). The step 16 `engines.node >=22.19.0` note is kept.
- `.planning/PROJECT.md`: the stale Fedora known-issue line is replaced by one line pointing at the three routes and stating the macOS native route passed on this host.
- `git show --stat HEAD` lists only `CONTRIBUTING.md` and `.planning/PROJECT.md`: no `package.json`, `pnpm-lock.yaml` or `pnpm-workspace.yaml`. Playwright stays 1.65.0, Vite untouched.

## Deviations from Plan

None - plan executed exactly as written.

## Threat model

- T-120-01 (mitigate): evidenced by the three pins above, all green. No gap.
- T-120-SC (mitigate): no dependency or lockfile change.

## Known Stubs

None.

## Threat Flags

None.

## Next Phase Readiness

Plan 120-02 (spec ids and ADRs) can start. Phases 122 and 128 have a recorded Playwright route.

## Self-Check: PASSED

- `CONTRIBUTING.md`, `.planning/PROJECT.md`: present and edited.
- Commit `2b3b5085` is an ancestor of HEAD.
- Task 2's automated grep gate exits 0; Task 1's three vitest runs and ancestor check exit 0.
