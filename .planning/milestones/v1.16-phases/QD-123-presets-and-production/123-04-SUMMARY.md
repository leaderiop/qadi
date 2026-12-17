---
phase: QD-123-presets-and-production
plan: 04
subsystem: devtools
tags: [remote-diagnostics, fetch, log-identity, foreign-log, epoch]
status: complete

requires:
  - phase: QD-123-presets-and-production
    provides: "the optional environment and epoch wire keys (plan 02), ADR-QD-245 and the id ledger (plan 01)"
provides:
  - "`fetchDiagnostics`, `FetchDiagnosticsOptions` and `RemoteDiagnostics`, public from `@qadi/devtools`"
  - "`DiagnosticsReading.log`, the served log's `environment` and `epoch`"
  - "An epoch-keyed ForeignLog baseline"
affects: [123-07, 123-12]

actuals:
  tokens: 14000
  tasks: 3
  commits: 3
plan_head_before: 5175b9a29079cc6b337e5046589d884c3b188163
plan_head_after: f1182303434327349d6cd85d847ad25be4bbe51d

tech-stack:
  added: []
  patterns:
    - "A wire row read back through the same per-port description that wrote it, so a wrong-typed field reads as absent and the rest are kept"

key-files:
  created:
    - packages/devtools/src/model/RemoteDiagnostics.ts
    - packages/devtools/test/model/RemoteDiagnostics.test.ts
  modified:
    - packages/devtools/src/model/Diagnostics.ts
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools/src/model/Explanation.ts
    - packages/devtools/src/index.ts
    - packages/devtools/test/model/Explanation.test.ts
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts
    - spec/overview.md

key-decisions:
  - "A log identity is present on a reading only when BOTH wire keys are, since the schema keeps each optional (plan 02 carry-forward); the one-key bodies are tested"
  - "`ForeignBaseline.Taken.epoch` and `ProcessReading.epoch` are optional-with-undefined and `handOver`'s epoch parameter is optional, so every existing `Taken({ newestAt })` and `handOver(n)` call stays valid and unchanged; `Taken` carries an `epoch` key only when one was stated, so existing deep-equal expectations hold"
  - "A wire port-call row is rebuilt through each port description's own question and answer structs (laid under the description's keys first), the same description `collectPortCalls` reads spans through, with no cast"
  - "`RemoteDiagnostics` is exported as a type only, as the plan's surface diff states; callers match on `_tag`"

requirements-completed: [DVPRE-02]

duration: 25 min
completed: 2026-12-07

coverage:
  - id: D1
    description: "fetchDiagnostics answers Read only for an exact decodable 200, Refused with the status otherwise, Unreachable on a transport error, with the host's headers per call and never in the URL"
    requirement: DVPRE-02
    verification:
      - kind: test
        ref: "packages/devtools/test/model/RemoteDiagnostics.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "A reading names its log when both keys are present, and the dock names the server by that label in SinkAbsent"
    requirement: DVPRE-02
    verification:
      - kind: test
        ref: "packages/devtools/test/model/RemoteDiagnostics.test.ts#the model names a reading taken from that server by the server's own label"
        status: pass
    human_judgment: false
  - id: D3
    description: "A reading of another epoch retakes the ForeignLog baseline, so another log's calls never count; with no epoch the 122 rule holds"
    requirement: DVPRE-02
    verification:
      - kind: test
        ref: "packages/devtools/test/model/Explanation.test.ts#the foreign-log baseline is keyed by the log's epoch"
        status: pass
    human_judgment: false
  - id: D4
    description: "The three names are public, listed in the overview, and pinned by value and by shape"
    requirement: DVPRE-02
    verification:
      - kind: command
        ref: "pnpm vitest run --project devtools; pnpm test:tstyche packages/devtools; pnpm spec:api; node scripts/check-house-style.mjs; node scripts/spec-revise.mjs --check"
        status: pass
    human_judgment: false
---

# Phase 123 Plan 04: Remote diagnostics reading Summary

**`fetchDiagnostics` reads a diagnostics route with one `no-store`, `redirect: "manual"` GET and answers a closed `RemoteDiagnostics` (`Read` only for an exact decodable 200), the reading carries the served log's `{ environment, epoch }`, and the dock names the server by that label and retakes the ForeignLog baseline when the epoch changes.**

Duration: about 25 min. 3 tasks, 3 commits, 10 files. No package installed, `UNTRUSTED_DECODE_BUDGET` and `scripts/check-house-style.mjs` untouched (the body is decoded by `decodeDiagnostics`).

## Tasks

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 (tracer) | 42e0845bd | `RemoteDiagnostics.ts`, `DiagnosticsReading.log`, `elsewhere.environment` from the reading's log; a stub 200 read back as `SinkAbsent` under `"Server"` |
| 2 | bd01eab98 | every answer pinned (403, 500, 302, 0, 201, 204, non-JSON, unknown key, too deep, transport, per-call headers, no trace context, one-key identities, `Failed`, activity and port-call rows); the epoch-keyed baseline |
| 3 | f11823034 | barrel, value and type pins, three overview rows and the `DiagnosticsReading` row, overview revision 1.223 (`ccr-surface` = CCR-QD-552, ADR-QD-245) |

## Verification

- `pnpm vitest run --project devtools --maxWorkers=6`: 101 files, 2205 tests pass. `pnpm exec tsc -b packages/devtools` clean.
- `pnpm test:tstyche packages/devtools` (both passes) 16 files pass; `pnpm spec:api` 1161 exports documented; `node scripts/check-house-style.mjs` clean (879 files); `spec-revise --check` passes.
- Acceptance greps: `redirect: "manual"`, `no-store` and `decodeDiagnostics` in `RemoteDiagnostics.ts`; `git diff <123-01-base.sha> -- Explanation.words.test.ts` prints nothing; `epoch` appears 15 times in `Explanation.ts`; `fetchDiagnostics` is in the overview, barrel and surface test, `RemoteDiagnostics` in the type pins.

## Deviations from Plan

None - plan executed exactly as written. Two implementation choices inside the plan's words: `epoch` on `ForeignBaseline.Taken` and the `handOver` parameter are optional-with-undefined rather than required, so no existing test call or expectation had to change.

## Owner-approved expectation changes

None. Existing Explanation tests were only added to (58 added lines, none edited).

## Known Stubs

None.

## Threat Flags

None. T-123-04: only an exact 200 whose body decodes strictly is `Read`, every request carries `cache: "no-store"` and `redirect: "manual"`, and each refusal is pinned. T-123-09: each answer test and the per-call header test assert the request URL equals the given URL. T-123-17: `WiringRead.Failed` takes the fixed reason, the label is a decoded string with no HTML sink in the renderer. T-123-SC: no package installed.

## Not checked

The coverage threshold run for `@qadi/devtools` (90%) was not executed; the new module is exercised by 16 tests covering each status, each decode refusal and each wire case.

## Self-Check: PASSED

- `RemoteDiagnostics.ts` and `RemoteDiagnostics.test.ts` exist; commits 42e0845bd, bd01eab98 and f11823034 are ancestors of HEAD; `git rev-list --count 5175b9a29..HEAD` is 3 before this SUMMARY commit.
