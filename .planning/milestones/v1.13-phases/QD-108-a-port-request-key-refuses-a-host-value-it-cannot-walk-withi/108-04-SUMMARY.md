---
phase: QD-108-a-port-request-key-refuses-a-host-value-it-cannot-walk-withi
plan: 04
subsystem: testing
tags: [red-regressions, port-key, abort-class, child-process]
requires: ["108-02"]
provides:
  - "portKeyChild.ts: a child entry that keys one hostile case and prints one JSON line"
  - "PortKeyAbort.test.ts: a control and eleven abort-class regressions run in a 64 MB child process"
  - "the whole RED set proved: twenty-four regressions red by assertion across core and devtools"
affects: [108-05, 108-08]
key-files:
  created:
    - packages/core/test/portKeyChild.ts
    - packages/core/test/PortKeyAbort.test.ts
  modified:
    - .planning/phases/QD-108-a-port-request-key-refuses-a-host-value-it-cannot-walk-withi/108-RED-EVIDENCE.md
key-decisions:
  - "The child routes every line through one `emit`, so the plan's single-writer acceptance count holds and an unknown case name still answers `unknown-case`"
  - "The twelve `it` rows are written on one line each (`it(title, fn, 30_000);`), the form the plan's acceptance grep reads, over the hand-wrapped form"
requirements-completed: []
duration: 20 min
completed: 2026-11-29
status: complete
phase_base: f630e3a0aa935c66c837cbab521f73607286ea28
commits: 2
plan_head_before: d5ffd3a39a0465369107ff294d4a6ee72fcaf44f
plan_head_after: e9f572a06214b3da78fc15236e40eef19e7de461
actuals:
  tokens: 6500
  tasks: 3
  commits: 2
---

# Phase 108 Plan 04: Abort-class regressions Summary

Eleven host values that abort the process on the base are keyed in a child Node process with a 64 MB heap, so the test observes the abort and fails by its assertion while vitest's worker survives; with the thirteen in-process rows the whole RED set is exactly twenty-four, nothing else red.

## Accomplishments

- `packages/core/test/portKeyChild.ts` reads one case from `process.argv[2]`, builds the value from `hostileKeys.ts`, keys it through `customPredicatePort.key`, `attributeResolverPort.key` or `questionKey` imported from source, and writes one JSON line (`outcome`, `limit`, `path`, `text`, `expected`). It loads under Node's type stripping, on this machine's Node 26 and on `~/.nvm/versions/node/v22.12.0` (the CI floor).
- `packages/core/test/PortKeyAbort.test.ts` has twelve rows under `a port request key refuses a host value that would abort the process`: the control (`the child process keys a plain request`, green) and eleven red. Each row asserts first `child.signal` is null and `child.status` is 0 with a message naming `the key aborted the process`, then the outcome (`TooLarge` with limit 262,144 for a port key, 65,536 for the question key; or `keyed` with the text of the equivalent value for the three length-trap rows).
- Base evidence: every red row's child died with `signal SIGABRT, status null` (exit 134 by hand), none by the 20 s timeout. Whole suite, `pnpm vitest run packages/core packages/devtools`: `red 24 by-assertion 24 outside 0 unloaded 0 kept 3` (5650 tests, 5626 passed); the kept three are the control and the two preservation pins of plan 108-02.
- Devtools has no child row: a child importing `@qadi/core` from source fails with `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX` (parameter property, `Admission.ts`), re-measured here; capture's first call is the same `customPredicatePort.key`, so plan 108-08 runs the 2^32 - 1 proxy through capture in process after the fix.
- `pnpm typecheck` and `pnpm lint` exit 0. `git diff --stat` against the phase base shows no change under `packages/core/src` or `packages/devtools`; no existing test line moved.

## Task Commits

1. Tasks 1 and 2: `c88b3b9c` test(108-04): a host value aborts the process through a port request key
2. Task 3: `e9f572a0` docs(108-04): record the abort-class regressions red on the base

## Deviations from Plan

None - plan executed exactly as written. Two typing fixes inside Task 1 (the resource parameter is `Resource`, and the case lookup is read through a `run === undefined` check for `noUncheckedIndexedAccess`), found by `pnpm typecheck` before the first commit.

## Known Stubs

None.

## Threat Flags

None. The only new surface is test-scope `node:child_process` and `node:url`.

## Self-Check: PASSED

- `packages/core/test/portKeyChild.ts`, `packages/core/test/PortKeyAbort.test.ts` and `108-RED-EVIDENCE.md` exist; `c88b3b9c` and `e9f572a0` are ancestors of HEAD.
