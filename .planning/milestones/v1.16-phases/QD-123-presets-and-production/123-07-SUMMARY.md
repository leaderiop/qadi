---
phase: QD-123-presets-and-production
plan: 07
subsystem: devtools-ui
tags: [client-preset, stream-source, remote-diagnostics, poll, mount-options]
status: complete

requires:
  - phase: QD-123-presets-and-production
    provides: "`fetchDiagnostics` and the reading's `log` identity (plan 04), ADR-QD-245 and the id ledger (plan 01), `devtoolsPath` and the diagnostics route (plan 05)"
provides:
  - "`MountDevtoolsOptions.url` and `.headers`: one `url` gives the eager mount its decision stream, its merge with an in-process `source`, and the server's diagnostics reading"
  - "Package-private `Preset.ts`: `makePresetSource`, `pollTargetOf`, `samePollTarget`, `pollReading`"
  - "`@qadi/http` as a `workspace:^` dependency of `@qadi/devtools-ui`"
affects: [123-08, 123-12]

actuals:
  tokens: 5000
  tasks: 2
  commits: 3
plan_head_before: f244a9f4f0666d747d27a9bfebc2f48a24c54beb
plan_head_after: 8cf40badd53ee782a38ccd8d9dc7aa301af35818

tech-stack:
  added: []
  patterns:
    - "A source builder that keeps its answer while `url`, `headers` and `source` keep their identity, so a poll answer that reconfigures the model never restarts the stream"
    - "A poll fiber the mount owns outside its program, restarted by `configure` only when its target (`url`, `headers`, interval) changes, and interrupted by a scope finalizer"

key-files:
  created:
    - packages/devtools-ui/src/Preset.ts
    - packages/devtools-ui/test/Preset.test.ts
  modified:
    - packages/devtools-ui/src/Mount.ts
    - packages/devtools-ui/src/Options.ts
    - packages/devtools-ui/test/Options.test.ts
    - packages/devtools-ui/package.json
    - packages/devtools-ui/tsconfig.src.json
    - packages/devtools-ui/vitest.config.ts
    - pnpm-lock.yaml

key-decisions:
  - "A polled reading takes the place of the host's `reading` while it is served (`polled ?? options.reading`); a refused or unreachable answer clears it, so the host's own reading shows again and no card is made from a failed read"
  - "The poll is restarted by `configure` only when the target changed (`samePollTarget`), and an answer from a replaced poll is dropped by target identity; the model is configured before the poll moves, so a refused configure leaves both as they were"
  - "`pollReading` is an `Effect<never>` loop the mount forks and interrupts (a finalizer in the mount's scope), not a scoped effect: the mount must restart it from the synchronous `configure`, which a scope-bound fork cannot do"
  - "The plan's behaviour tests are `mountDock` tests (the real renderer `mountDevtools` binds) at `test/Preset.test.ts`, which the import rule allows because it reads only a test file's own specifiers"

requirements-completed: [DVPRE-02]

duration: 25 min
completed: 2026-12-07

coverage:
  - id: D1
    description: "One `url` makes a streamed record a Log row and the poll's reading the strip's wiring; exactly the two routes are requested, each with the host's header and no query string"
    requirement: DVPRE-02
    verification:
      - kind: test
        ref: "packages/devtools-ui/test/Preset.test.ts#a streamed record is a Log row, the poll's reading is the strip's wiring, and exactly the two routes are requested with the host's header"
        status: pass
    human_judgment: false
  - id: D2
    description: "The merged log shows a record both inputs deliver once, and opposite arrival orders show one order"
    requirement: DVPRE-02
    verification:
      - kind: test
        ref: "packages/devtools-ui/test/Preset.test.ts#the merged log and the empty dock"
        status: pass
    human_judgment: false
  - id: D3
    description: "An empty preset dock says it is connecting with no dropped-parents line; a refused or unreachable poll makes no card and a later 200 shows the reading; a 120-character server label is the SinkAbsent title verbatim in a `overflow-wrap: anywhere` card"
    requirement: DVPRE-02
    verification:
      - kind: test
        ref: "packages/devtools-ui/test/Preset.test.ts#the merged log and the empty dock"
        status: pass
    human_judgment: false
  - id: D4
    description: "`url` and `headers` are validated at the mount in `validateMountOptions`' message form"
    requirement: DVPRE-02
    verification:
      - kind: test
        ref: "packages/devtools-ui/test/Options.test.ts#refuses a url that is not a non-empty string and headers that are not an Effect, each naming its field (ADR-QD-245, DVPRE-02)"
        status: pass
    human_judgment: false
  - id: D5
    description: "The UI-SPEC long-text row's 320 px half (no horizontal overflow) is not measured: happy-dom has no layout"
    requirement: DVPRE-02
    verification: []
    human_judgment: true
    rationale: "Rests on the `.qd-card--empty` rule the test asserts (`overflow-wrap: anywhere`, `max-width: 70ch`), introduced by 122 and unchanged here; no browser measurement of a long label was taken"
---

# Phase 123 Plan 07: Client preset data path Summary

**`mountDevtools(element, { url, headers })` streams `<url>/__decisions` (merged with an in-process `source` through `mergeSources`) and polls `<url>/__diagnostics` through `fetchDiagnostics` at the diagnostics interval, handing a `Read` answer's reading to the model and clearing it on any other, so a host writes no source, merge or reading.**

Duration: about 25 min. 2 tasks, 3 commits, 9 files. The only install is `pnpm install` linking the workspace's own `@qadi/http`; the lockfile gained one `link:../http` entry and no registry package.

## Tasks

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 (tracer) | 573d48932 | `Preset.ts`, `url` and `headers` on the options, the mount's source and poll wiring, the `@qadi/http` dependency, tsconfig reference and vitest alias; a stubbed stream frame is a Log row and a stubbed 200 is the strip's `sink present`, with exactly the two URLs requested |
| 2 RED | 95cf650c3 | merge, empty-dock, poll-failure and long-label tests, and the `url`/`headers` refusal tests (the refusals red) |
| 2 GREEN | 8cf40badd | `validateMountOptions` refuses a `url` that is not a non-empty string and `headers` that are not an `Effect` |

## Verification

- `pnpm vitest run --project devtools-ui --maxWorkers=6`: 79 files, 1074 tests pass, every existing test unchanged; `Preset.test.ts` run three times in a row, stable.
- `pnpm typecheck` (`tsc -b tsconfig.json && tsc -p tsconfig.test.json`) clean; `pnpm exec tsc -b packages/devtools-ui` clean; `pnpm circular` clean; `node scripts/check-house-style.mjs` clean (884 files).
- Acceptance: `devtoolsPath("decisions")` and `fetchDiagnostics` are in `Preset.ts`; `@qadi/http` is `workspace:^` in `dependencies`; `grep -e dedup -e "\.sort("` on `Preset.ts` prints nothing.

## Deviations from Plan

None - plan executed exactly as written. Notes inside the plan's words:

- Task 2's merge, empty-dock, poll-failure and long-label tests passed on first run, because Task 1's structure (`mergeSources` plus the timeline's own fold and order, `fetchDiagnostics`'s closed answer) already provides those behaviours; only the validation had a red phase, and that RED was committed separately before its GREEN.
- `pollReading` is an interruptible `Effect<never>` loop rather than a scoped effect (see key-decisions).

## Owner-approved expectation changes

None. No existing test was edited; `Options.test.ts` only gained two cases.

## Known Stubs

None.

## Threat Flags

None. T-123-29: `url` is documented as a host constant never read from the page; the header effect runs only inside the two requests and no value reaches a URL; the tracer test asserts the exact two paths, an empty query string and the header on every request. T-123-20: frames decode through `sourceFromStream` and readings through `fetchDiagnostics`; `Preset.ts` decodes nothing, folds nothing and orders nothing. T-123-SC: no registry package added, the lockfile gained only `link:../http`.

## Not checked

- The 320 px half of the UI-SPEC long-text row (flagged assumption D5): no browser measurement.
- `scripts/check-package-install.mjs` (gate 14, pack and install) and the coverage threshold run for `@qadi/devtools-ui` were not executed; plan 123-12 or the phase gate is where a packed `@qadi/devtools-ui` with its new `@qadi/http` dependency is exercised.

## Self-Check: PASSED

- `packages/devtools-ui/src/Preset.ts` and `packages/devtools-ui/test/Preset.test.ts` exist; commits 573d48932, 95cf650c3 and 8cf40badd are ancestors of HEAD; `git rev-list --count f244a9f4f..HEAD` is 3 before this SUMMARY commit.
