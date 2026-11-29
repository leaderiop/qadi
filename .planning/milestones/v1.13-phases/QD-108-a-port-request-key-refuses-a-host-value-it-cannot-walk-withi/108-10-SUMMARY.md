---
phase: QD-108-a-port-request-key-refuses-a-host-value-it-cannot-walk-withi
plan: 10
subsystem: gate
tags: [gate-14, package-install, port-key, key-refusal]
requires: ["108-08"]
provides:
  - "gate 14's packed consumer matches KeyRefusal exhaustively over its four members"
  - "the TooLarge sentence and the shipped 262144 bound asserted on the packed artifact"
  - "describeKeyRefusal in RUNTIME_PROBES"
affects: [108-11, 108-12]
key-files:
  modified:
    - scripts/check-package-install.mjs
key-decisions:
  - "The template-literal arm in the consumer is written with escaped backticks and dollar so the fixture string survives"
requirements-completed: []
duration: 15 min
completed: 2026-11-29
status: complete
commits: 1
plan_head_before: e391fdde
plan_head_after: ca3203dfdeae31bea1730ee7df5ac9adbda8fb70
actuals:
  tokens: 1500
  tasks: 2
  commits: 1
---

# Phase 108 Plan 10: Gate 14 probes the port key refusal Summary

The packed consumer in `scripts/check-package-install.mjs` now matches `KeyRefusal` exhaustively
(`Circular`, `Unkeyable`, `Unreadable`, `TooLarge`), reads the `TooLarge` sentence, and sees the packed
`attributeResolverPort.key` refuse a 300000-unit request with `TooLarge` and limit 262144.

## Commit

- `ca3203df` test(108-10): the packed consumer matches the port key refusal with its new member

## What changed

- Consumer import list: `attributeResolverPort`, `describeKeyRefusal`, `KeyRefusal`, `makeSubjectId`, each in the
  list's order. `Match` and `Result` were already imported.
- `refusalTag` exhaustive match plus three `expect`s (tag, sentence, shipped bound).
- `RUNTIME_PROBES` gained `describeKeyRefusal` between `decodeDecisionStream` and `diffTraces`.

## Probes seen failing (scratch copies, each restored; `cmp` against `HEAD:scripts/check-package-install.mjs` clean)

- `TooLarge` arm removed from the match (task 2's probe), `pnpm spec:package` exit 1:
  `.package-check/consumer.ts(726,24): error TS2345: Argument of type '{ Circular: () => string; Unkeyable: () => string; Unreadable: () => string; }' is not assignable to parameter of type 'TagHandlers<"_tag", ...`
- Sentence changed to `too big`, exit 1: `consumer: key refusal sentence was the request: too large to key within 1 code units, wanted the request: too big to key within 1 code units`
- Limit expectation changed to 262143, exit 1: `consumer: port key refuses past its bound was TooLarge 262144, wanted TooLarge 262143`
- At the fix (before and after each restore) `pnpm spec:package` exits 0: `package-install: 9 package(s) pack, resolve and authorize (529 runtime export(s))`.

## Deviations from Plan

None - plan executed exactly as written. The two extra probes (sentence, limit) were run because the dispatch asked
for each probe to be shown failing; nothing was committed for them.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `scripts/check-package-install.mjs` carries the change; `ca3203df` is an ancestor of HEAD.
- No `exports`, `package.json`, `index.ts` or `tsconfig.build.json` change since the phase base.
