---
phase: QD-124-explaining
plan: 24
subsystem: testing
tags: [gate-14, package-install, probes, stryker, mutation, devtools, remedies]

requires:
  - phase: QD-124-explaining
    provides: the 36 new @qadi/devtools names, remediesRoute and RemediesRouteOptions, PortReply.after, Clipboard.ts
provides:
  - gate 14's check-4 consumer probes every name the phase publishes outside the D-18 time-travel unit
  - the island's Stryker scope holds src/Clipboard.ts
  - TraceView.ts at 88.99 percent mutation score (was 77.98)
affects: [124-27, 124-28]

actuals:
  tokens: 26000
  tasks: 2
  commits: 2
plan_head_before: 3df323ae3a7e356191ed54ef41e4a12e0e6a2576
plan_head_after: f5dffcfa4e6a8034e6d9bdf56f280df0949269e3

tech-stack:
  added: []
  patterns:
    - "A tagged-enum value is a property-read probe ($is / constructor); a tagged-enum or interface type is a type probe (an annotated declared value)"
    - "A new HTTP route is a real round trip through HttpRouter.toWebHandler, with a second mount behind a permission the subject lacks for the refused case"

key-files:
  created: []
  modified:
    - scripts/check-package-install.mjs
    - stryker.devtools-ui.mjs
    - packages/devtools/test/model/TraceView.test.ts

key-decisions:
  - "whyNot was the tracer: probed end to end, then removed to see the gate fail ('never calls whyNot'), then restored, before the other names were added"
  - "dropsBetween is probed too (it is in 124-surface-expected.txt as a value), though the plan's list of functions omits it"
  - "whyNotText, traceText and timelineDiffText are objects of functions, so they are property-read probes the consumer reads by calling a method; the dock model block also reads model.whyNot and model.remediesGrant through WhyNotSession and RemediesGrant"
  - "The mutation runs were scoped to the new modules first (5 minutes each), then run in full for the gate's own bar"

patterns-established:
  - "answering(204, ...) builds a bodiless Response: a 204 with a body string throws in Node's Response constructor"

requirements-completed: []  # DVEXP-01..05, 07 are marked by the orchestrator at phase close (owner rule)

coverage:
  - id: D1
    description: "A consumer installing the packed packages type-checks and runs against every new @qadi/devtools name, remediesRoute, RemediesRouteOptions and PortReply.after; dropping one probe fails the gate"
    requirement: "DVEXP-01"
    verification:
      - kind: other
        ref: "pnpm build && pnpm spec:package (exit 0, 11 packages, 699 runtime exports); whyNot call removed -> 'the consumer fixture never calls whyNot'; WhyNotText annotation and remediesRoute mount removed -> 'never declares a value typed RemediesRouteOptions, WhyNotText'"
        status: pass
    human_judgment: false
  - id: D2
    description: "remediesRoute is served over a real round trip: 204 with private, no-store for its permission's holder, 403 for a subject without it and for an anonymous request; fetchRemediesGrant reads an exact 204 as Granted and 200, 403, 404 as NotGranted"
    requirement: "DVEXP-02"
    verification:
      - kind: other
        ref: "scripts/check-package-install.mjs consumer, run by pnpm spec:package"
        status: pass
    human_judgment: false
  - id: D3
    description: "The island's mutation scope holds Clipboard.ts and both mutation runs meet the break threshold"
    requirement: "DVEXP-07"
    verification:
      - kind: other
        ref: "pnpm exec stryker run stryker.devtools-ui.mjs (92.41 percent), pnpm exec stryker run stryker.devtools.mjs (94.98 percent), break 80"
        status: pass
    human_judgment: false
---

# Phase 124 Plan 24: Gate 14 and mutation scope for the explaining surface Summary

**Gate 14's packed-artifact consumer now probes every name the phase publishes (whyNot first, as the tracer), `remediesRoute` over a real 204/403 round trip, and `PortReply.after` inside a real evaluation; the island's Stryker scope gains `Clipboard.ts` and both mutation runs clear the bar.**

## Performance

- **Duration:** about 1h 15m (mutation runs: 43 and 48 minutes, run together at 4 workers each)
- **Tasks:** 2 of 2
- **Files modified:** 3

## Accomplishments

- **Tracer (Task 1).** `whyNot` was added to `DEVTOOLS_RUNTIME_PROBES` and called in the consumer on a decoded denial (`Denied`) and on an allow (`NotADenial`). `pnpm build && pnpm spec:package` passed; deleting the call failed with `the consumer fixture never calls whyNot`; the call was restored.
- **Every other name.** Functions the consumer calls with real arguments: `whyNotText`, `traceView`, `sequenceOf`, `traceText`, `timelineDiff`, `timelineDiffText`, `dropsBetween`, `rawRecordJson`, `erasedText`, `fetchRemediesGrant`. Tagged-enum values read as properties: `WhyNot`, `WhyNotBlocker`, `EvaluateAllOutcome`, `RemedyResult`, `RemedyReport`, `WhyNotState`, `TraceView`, `SequenceMessage`, `PortCallOutcome`, `TimelineDiff`, `PolicyComparison`, `RawRecordJson`, `RemediesGrant`. Types annotate declared values (27 added to `TYPE_ONLY_PROBES`, `RemediesRouteOptions` among them). `WhyNotSession` and `WhyNotState` are read through the packed dock model, configured with `remediesGrant: Granted`.
- **HTTP.** `remediesRoute` is in `HTTP_RUNTIME_PROBES` and served through `HttpRouter.toWebHandler`: 204, `private, no-store`, empty body for the holder; 403 behind a permission alice lacks; 403 anonymous. `fetchRemediesGrant` runs against the in-process stub: 204 grants, 200/403/404 do not.
- **Core.** `PortReply` joined `RUNTIME_PROBES`; the consumer scripts the attribute port with `PortReply.after(Duration.millis(1), PortReply.answer(5))` and evaluates through it (Allow, one request seen).
- **Mutation (Task 2).** `src/Clipboard.ts` is in `stryker.devtools-ui.mjs`'s `mutate`; thresholds untouched and `stryker.devtools.mjs` unchanged from the base sha.

## Mutation results

| Run | Scope | Score | Notes |
| --- | ----- | ----- | ----- |
| island, scoped | Clipboard, ChangesSession, InspectorView, PointsSession, TraceLayout, WhyNotView | 89.69 | 5 min |
| model, scoped | RawRecord, RemediesGrant, TimelineDiff(+Text), TraceText, TraceView, WhyNot(+Run, Session, Text) | 86.99 | 5 min; TraceView 77.98 |
| island, full (`stryker.devtools-ui.mjs`) | the config's whole `mutate` | **92.41** | break 80 |
| model, full (`stryker.devtools.mjs`) | `src/model/**` | **94.98** | break 80 |

Per-file scores under 80 in the full runs are not this plan's modules or were already so: island `Mount.ts` 79.60 (modified in this phase by an earlier plan, aggregate above the bar), model `ModelBounds.ts` 75.00 and `Verdict.ts` 70.00 (no-coverage mutants, untouched here). New modules at or just above the bar: `WhyNotRun.ts` 80.79, `WhyNotSession.ts` 82.42, `TimelineDiff.ts` 83.45, `WhyNot.ts` 84.78, `WhyNotView.ts` 84.55, `TraceLayout.ts` 84.62; none excluded.

### Tests added to kill surviving mutants

`packages/devtools/test/model/TraceView.test.ts` (created in this phase by commit `ea8cde5bc`; the new block is not an owner-approved expectation change, it only adds cases): five cases over calls written by hand, covering a call's offset against a non-zero record start, a finished call's duration/outcome/attempts against an in-flight one that carries none of the three, the question-only fields of a call (no subject, no interpreter), an evaluation timed from the row of its own span, and a call with a duration but no outcome ending as `Call` then `InFlight`. TraceView 77.98 to 88.99. No other survivor in a new module was below the bar that needed a test.

## Task Commits

1. **Task 1: gate 14 probes** - `04068ba5c` (feat)
2. **Task 2: Clipboard.ts mutation scope and TraceView cases** - `f5dffcfa4` (test)

## Deviations from Plan

None - plan executed exactly as written, with three notes:

- The plan's function list omits `dropsBetween`; it is a value in `124-surface-expected.txt` and the acceptance criteria name every such name, so it is probed (runtime probe, called with two real `DropTotal`s).
- The plan says to run the full mutation runs; the dispatch brief says to scope them. Both were done (scoped first, then full), which is where the TraceView case came from.
- `Recorded.ts` (plan 21's line) is not added; the time-travel unit ships separately (D-18).

**Total deviations:** 0 auto-fixed. **Impact:** none.

### Owner-approved expectation changes

None were needed. No existing test, RED or characterization expectation was changed.

## Issues Encountered

- A 204 `Response` with a body string throws in Node (`Invalid response status code 204`); the existing `answering` helper now passes `null` for a 204.
- Stryker's CLI has no nested `--jsonReporter.fileName`; scoped runs used `--mutate` with `--tempDirName .stryker-tmp/ui|model` so the two runs did not share a sandbox (both removed afterwards).
- Running vitest from `packages/devtools` fails on a missing project config; from the repo root use `--project devtools <path>`.

## Known Stubs

None.

## Threat Flags

None. Gate 14 installs only the workspace's own packed tarballs (T-124-SC mitigated unchanged).

## Notes for later plans

- **124-27 (surface compare):** the surface list is still 42 lines (39 on deferral). `PortReply.after` is a member of an existing name, so no surface line. The three `@qadi/devtools-ui/effect-ui` names are plan 21's to probe inside the deferral unit; nothing here touches them.
- **124-27 (stryker scopes):** no change needed. `stryker.devtools.mjs` mutates `src/model/**/*.ts`, which already covers `TimelineDiff.ts`, `TimelineDiffText.ts`, `WhyNot.ts`, `WhyNotText.ts`, `RawRecord.ts`, `RemediesGrant.ts`, `WhyNotSession.ts` and the other new model files; the island's `src/state/**/*.ts` covers its new views and sessions.
- **Gate 14** passes with eight tabs (`on-demand run: ... eight tabs`).

## Self-Check: PASSED

- `scripts/check-package-install.mjs`, `stryker.devtools-ui.mjs`, `packages/devtools/test/model/TraceView.test.ts`: FOUND, committed.
- Commits `04068ba5c` and `f5dffcfa4`: FOUND in history (2 measured from `3df323ae3`).
- Acceptance: every `@qadi/devtools` and `@qadi/http` name in `124-surface-expected.txt` appears at least once in the script; `/usr/bin/grep -c "src/Clipboard.ts" stryker.devtools-ui.mjs` is 1; `git diff --quiet <base> -- stryker.devtools.mjs` exits 0; the island's thresholds line is present once.
- `pnpm build && pnpm spec:package` exit 0; `pnpm exec tsc -p tsconfig.test.json` clean; `node scripts/check-house-style.mjs` clean; `node scripts/check-dod-table.mjs` clean.
