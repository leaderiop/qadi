---
phase: QD-126-exploring
plan: 21
subsystem: devtools-ui
tags: [sandbox, imports-condition, house-style, gate-14, bundle-sentinel]

requires:
  - phase: QD-126-exploring
    provides: plan 20's sandbox model (the controller's types name CandidateSubject, SandboxSource and Hold from @qadi/devtools)
provides:
  - "@qadi/devtools-ui imports[#sandbox]: lib/sandbox/SandboxLive.js under development, SandboxOff.js under every other condition, types to the off module, bun's development and default to the source files"
  - "SandboxController, SandboxCommandResult (Done | Refused { reason }), SandboxRefusal (NotDevelopment) and SandboxBuild in src/sandbox/SandboxService.ts; src/sandbox/Sandbox.ts is the one file that names the specifier"
  - "the sandbox-dev-only house rule and the src/sandbox/ row of devtools-ui-imports, each with planted violations on every run"
  - "gate 14 check 3h (the packed #sandbox under both conditions) and #sandbox in check 3e's static closure"
  - "check-bundle-sentinel.mjs ABSENT_EVERYWHERE (qadi-sandbox-live) with planted manifests, and Bundle.test.ts's production absence plus its development twin"
affects: [QD-126 plans 22 to 26 and 32 to 34 (the bindings' seams, the controller, the Sandbox tab, the examples' production e2e)]

requirements-completed: [DVEXR-03, DVEXR-04]

actuals:
  tokens: 34000
  tasks: 3
  commits: 4

plan_head_before: 723da0417ebdbdc48d7a376752c4c8d658e30609
plan_head_after: 800df8b2f123351d198f54aab0f26268dfdc1116

tech-stack:
  added: []
  patterns:
    - "a development-only module chosen by a package imports condition, with a type-identical off module and one file that names the specifier (as #mount and #timeTravel)"
    - "a check seen failing first: each of the three production guards was run once against a deliberately broken input"

key-files:
  created:
    - packages/devtools-ui/src/sandbox/SandboxService.ts
    - packages/devtools-ui/src/sandbox/SandboxLive.ts
    - packages/devtools-ui/src/sandbox/SandboxOff.ts
    - packages/devtools-ui/src/sandbox/Sandbox.ts
    - packages/devtools-ui/test/sandbox/SandboxOff.test.ts
    - packages/devtools-ui/test/sandbox/SandboxLive.test.ts
  modified:
    - packages/devtools-ui/package.json
    - packages/devtools-ui/vitest.config.ts
    - scripts/check-house-style.mjs
    - scripts/check-package-install.mjs
    - scripts/check-bundle-sentinel.mjs
    - examples/effect-ui-newsroom/test/Bundle.test.ts
    - stryker.devtools-ui.mjs
    - spec/traceability.md

key-decisions:
  - "The sentinel literal lives only in SandboxLive.ts (the shared types name it as a type, which emits nothing), so the off module's static closure holds no copy"
  - "The development twin builds the island's sandbox entry as a Vite library under explicit conditions, because the newsroom's own client reaches no sandbox module until the Sandbox tab does"
  - "sandbox-dev-only reads a specifier's last segment, so a packed-path reach (@qadi/devtools-ui/lib/sandbox/SandboxLive.js) is refused as well as a relative one, and a non-literal reach is refused in these three packages' src and test"

patterns-established:
  - "a test of a package may name a live sandbox module of its own src by a relative path; any other reach is refused"

duration: 17min
completed: 2026-12-10
status: complete
---

# Phase 126 Plan 21: The island's `#sandbox` condition Summary

**`@qadi/devtools-ui` resolves its sandbox controller through a `#sandbox` package import (live under `development`, an off module refusing every command everywhere else), with a `sandbox-dev-only` house rule, gate 14 under both conditions and a bundle sentinel check, each seen failing first.**

## Performance

- **Duration:** 17 min
- **Started:** 2026-12-10T04:15:00Z
- **Completed:** 2026-12-10T04:32:00Z
- **Tasks:** 3 (one tracer)
- **Files modified:** 14 (six created, eight modified)

## Accomplishments

- `imports["#sandbox"]` in `@qadi/devtools-ui`, shaped like `#timeTravel`. `SandboxOff.ts` answers `Refused { reason: "NotDevelopment" }` to `start`, `reset`, `setSubject`, `setSource`, `hold` and `release`, with `build: "off"` and no state. `SandboxLive.ts` carries `build: "qadi-sandbox-live"` and answers `Done` (plan 24 wires it). `Sandbox.ts` is the only file naming the specifier, annotated with the shared type.
- Gate 14 check 3h loads `#sandbox` from the packed tarball in a probe placed inside the installed package, under the default conditions (must load `SandboxOff.js` alone, build `off`, refuse `start`) and under `--conditions=development` (`SandboxLive.js` alone, the sentinel, `Done`). Check 3e's closure follows `#sandbox` to its default target and fails when any file of the static closure holds the sandbox sentinel.
- `sandbox-dev-only` over `packages/{devtools-ui,react,effect-ui}/{src,test}`: 25 planted cases (relative `.ts`, `.js` and extensionless imports, type-only, dynamic `import()` on one line and across two, `export * from`, named re-export, `import()` type, `require`, `SandboxSeamLive` in react and effect-ui, a packed-path import, a non-literal `import()`, a cross-package test reach, against `#sandbox`, a same-package test import, `SandboxOff`, `SandboxService`, `SandboxLiveness`, `TimeTravelLive` and a comment/string). Plus the `src/sandbox/` row of `devtools-ui-imports` with eight plants.
- `check-bundle-sentinel.mjs` gains `ABSENT_EVERYWHERE = ["qadi-sandbox-live"]`, read over every chunk of the manifest, with three planted manifests run before the real build. `Bundle.test.ts` pins that the production newsroom build lacks the sentinel and adds the twin: a Vite library build of `Sandbox.ts` holds the off controller under `production` and the sentinel under `development`.

## Task Commits

1. **Task 1: the `#sandbox` condition end to end (tracer)** - `c5de8bfe3` (feat)
2. **Task 2: the `sandbox-dev-only` rule and the `src/sandbox/` row** - `c1aa14f9e` (feat)
3. **Task 3: the sentinel absent from production builds, planted first** - `a34211bb1` (feat)

**Spec bookkeeping:** `800df8b2f` (docs: BEH-QD-1040's row and three per-test rows in `spec/traceability.md`, revision 1.500)

## Seen failing first

- `sandbox-dev-only`: appended `export * from "./SandboxLive.ts"` to `Sandbox.ts`; the gate printed `Sandbox.ts:18  [sandbox-dev-only] export-from of ./SandboxLive.ts ...` and went green again on restore.
- Gate 14 check 3h: `#sandbox`'s default pointed at `SandboxLive.js` in the working tree; the gate failed with `the default conditions loaded [SandboxLive.js] with build "qadi-sandbox-live" ... wanted SandboxOff.js alone`. Restored byte for byte (diffed against a backup).
- `Bundle.test.ts`: the same swap failed `the sandbox entry built for production holds the off controller and not the sentinel`.
- `check-bundle-sentinel.mjs`: a throwaway manifest with the sentinel in a dynamic chunk exited 1 naming the chunk; without it, exit 0.

## Files Created/Modified

- `packages/devtools-ui/src/sandbox/SandboxService.ts` - controller, command answer, refusal and build types; no value that names the live build
- `packages/devtools-ui/src/sandbox/{SandboxLive,SandboxOff,Sandbox}.ts` - the two modules and the entry
- `packages/devtools-ui/test/sandbox/{SandboxOff,SandboxLive}.test.ts` - the answers, the marker, the entry under the development alias
- `packages/devtools-ui/package.json`, `vitest.config.ts` - the condition; the suite's alias for `#sandbox`, as for `#mount` and `#timeTravel`
- `scripts/check-house-style.mjs` - `sandbox-dev-only`, the sandbox import row and plants, header text
- `scripts/check-package-install.mjs` - check 3h, the `#sandbox` closure step, header line
- `scripts/check-bundle-sentinel.mjs`, `examples/effect-ui-newsroom/test/Bundle.test.ts` - the absent list and the production and development builds
- `stryker.devtools-ui.mjs` - `SandboxLive.ts` joins `mutate`
- `spec/traceability.md` - BEH-QD-1040 names the tests that landed

## Decisions Made

- The newsroom's own client reaches no sandbox module yet (nothing imports `Sandbox.ts` until plan 24 puts the controller in `mountIsland`), so a development build of the newsroom cannot hold the sentinel today. The twin therefore builds `Sandbox.ts` itself as a Vite library under explicit `module`, `browser` and `development`/`production` conditions: it proves the condition resolves through a real bundler, and the production-newsroom absence check becomes meaningful when plans 24 and 25 add the reach.
- `Hold` and `SandboxSource` are imported as types from `@qadi/devtools`, so the controller's six commands already have their final parameter types and plan 24 changes only the bodies and the seam.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Added the suite's `#sandbox` alias to `packages/devtools-ui/vitest.config.ts`**
- **Found during:** Task 1
- **Issue:** the plan's files list omits it, but `Sandbox.ts` imports `#sandbox` and a test of the entry resolves it through the same alias `#mount` and `#timeTravel` have
- **Fix:** alias to `src/sandbox/SandboxLive.ts`, with a comment that the off module is tested directly
- **Files modified:** `packages/devtools-ui/vitest.config.ts`
- **Committed in:** `c5de8bfe3`

**2. [Rule 3 - Blocking] The development twin builds the sandbox entry, not a mounted newsroom**
- **Found during:** Task 3
- **Issue:** the plan says the twin finds the sentinel "once the newsroom mounts the dock", but no module the newsroom's mount reaches imports `Sandbox.ts` before plan 24, and `Mount.ts` is outside this plan's files; the sentinel cannot appear in that bundle
- **Fix:** a library-mode build of the entry under explicit conditions, plus the newsroom production absence case the plan names
- **Files modified:** `examples/effect-ui-newsroom/test/Bundle.test.ts`
- **Committed in:** `a34211bb1`

**3. [Rule 2 - Missing critical] Traceability rows for the tests that landed**
- **Found during:** after Task 3 (carry-note convention for traceability rows)
- **Fix:** BEH-QD-1040's row and three per-test rows; `spec-revise` bump to 1.500; `verify-traceability.sh --strict` 21 pass, 0 fail
- **Committed in:** `800df8b2f`

---

**Total deviations:** 3 (two blocking, one missing-critical documentation). **Impact:** none beyond what the plan's own flagged assumption anticipated.

## Owner-approved expectation changes

None. No existing test, RED, characterization or type pin changed. The precondition (round-1 item 4, the `#sandbox` condition) is recorded in `126-CONTEXT.md`.

## Issues Encountered

- Check 3e's `#sandbox` closure step and its sentinel scan are dormant: no packed file reaches `Sandbox.js` statically yet, so they hold nothing until plan 24 imports it from `mountIsland`. Check 3h is what proves the condition today. A later plan should confirm the 3e scan sees `Sandbox.js` in the closure once reached (the closure lists the file, and the scan then reads `SandboxOff.js`).

## Known Stubs

- `packages/devtools-ui/src/sandbox/SandboxLive.ts` (the six commands answer `Done` and do nothing): intentional per the plan, resolved by plan 24; recorded in `.planning/WINDOWS.md`.

## Threat Flags

None. No new network endpoint, auth path, file access or schema at a trust boundary; the probe file gate 14 writes lives in its throwaway sandbox install.

## Next Phase Readiness

- For plan 24: `SandboxController` in `SandboxService.ts` is the type to extend (seam type, richer arguments); `SandboxLive.ts` and `SandboxOff.ts` must keep exporting the same names, `sandboxController` taking no arguments today. When `mountIsland` imports `Sandbox.ts`, gate 14's checks 3e and 3h and `Bundle.test.ts` start covering the real reach.
- For plan 25: the Sandbox tab writes `controller.build` as `data-qd-sandbox-build`; once it does, point the `Bundle.test.ts` development twin at the newsroom's own development build, beside the entry-level twin.
- For plans 22 and 23: `sandbox-dev-only` already covers `packages/react` and `packages/effect-ui` (`SandboxSeamLive`), and refuses a non-literal `import()` in all three packages. Gate 14's probe pattern (a file inside the installed package importing `#sandbox`) is the one to copy.

## Self-Check: PASSED

- Created files exist (six sandbox files, two tests); commits `c5de8bfe3`, `c1aa14f9e`, `a34211bb1`, `800df8b2f` are ancestors of HEAD.
- Acceptance criteria: one `"#sandbox"` line in `package.json`; only `src/sandbox/Sandbox.ts` names it in `src`; `sandbox-dev-only` appears in the header, rule and self-test; `SandboxLive.ts` appears once in `stryker.devtools-ui.mjs`; `qadi-sandbox-live` appears in the list and its plants in `check-bundle-sentinel.mjs`.
- Verification run: sandbox tests 4/4, `tsc -b packages/devtools-ui`, `pnpm build`, gate 14 (`node scripts/check-package-install.mjs`) green with the `sandbox:` line, `node scripts/check-house-style.mjs` clean, `check-dod-table.mjs`, `spec-revise.mjs --check`, `verify-traceability.sh --strict`, newsroom `Bundle.test.ts` 5/5, `pnpm build:e2e` and the sentinel script, newsroom `pnpm typecheck`, `tsc -p tsconfig.test.json`.
- Not run: the whole devtools-ui vitest suite and Stryker (the only change to the suite's configuration is the added alias).

---
*Phase: QD-126-exploring*
*Completed: 2026-12-10*
