---
phase: QD-123-presets-and-production
plan: 14
subsystem: package-gate
tags: [gate-14, sentinel, on-demand, conditions, two-call-consumer]
status: complete

requires:
  - phase: QD-123-presets-and-production
    provides: "the server preset entry point `@qadi/devtools/server` (plan 05), the wrappers and `#mount` (plans 10, 11), the on-demand mount and its edges (plans 12, 13), ADR-QD-245 (plan 01)"
provides:
  - "The renderer's sentinel `qadi-dock-renderer`, written as the value of `data-qadi-renderer` on the element the renderer builds, once in `packages/devtools-ui/src`"
  - "Gate 14 check 3e: no static closure of any entry's `import` file or of `#mount`'s `default` holds the sentinel; the closure of the on-demand mount's one `import()` holds it in exactly one file; the island resolves `lib/mount/OnDemand.js` by default and `lib/mount/Eager.js` under `--conditions=development`"
  - "Gate 14 check 3f: the packed on-demand mount, run under happy-dom against a stub `fetch`, resolves no `Eager.js` after a 403 and exactly one after a 200, and opens the region with seven tabs"
  - "Gate 14's consumer: `consumer-server.ts` (only `devtoolsServer`, three `@ts-expect-error` refusals), and one client file per host kind; every name the phase adds is probed"
affects: [123-15, 123-16, 123-17, 123-18]

actuals:
  tokens: 36000
  tasks: 3
  commits: 3
plan_head_before: 1e4031e4a4d1f993b99f7a14ba3fd6f7ea2948c4
plan_head_after: 5f27a7f423272b6fd55943fc7f99870584aea040

tech-stack:
  added: []
  patterns:
    - "A comment-blanking, string-aware tokenizer reads import specifiers from the packed `lib`; its planted cases run first, every run"
    - "A resolve hook (`module.registerHooks`) records what an import resolved, in a child process of its own"
    - "A name no run can call (a hook) is held by the compiled consumer using it beyond its import; a name in a second entry point gets its own module-hook scheme"

key-files:
  created:
    - packages/devtools-ui/test/dock/Sentinel.test.ts
  modified:
    - packages/devtools-ui/src/dock/Renderer.tsx
    - scripts/check-package-install.mjs

key-decisions:
  - "The sentinel check passes only when exactly one file of the dynamic closure holds the string, so a renamed or removed sentinel fails the gate instead of passing it empty"
  - "`devtoolsServer` is probed by a real round trip in check 4's consumer (permitted reader 200, anonymous 403) through a fourth module-hook scheme for `@qadi/devtools/server`; `consumer-server.ts` is compiled only, so its refused calls never run"
  - "`useProvidedDevtoolsFeed` is a hook with no render to run in, so it is held by the packed root exporting it and the compiled consumer using it beyond its import (`REACT_VALUE_PROBES`)"
  - "The shared happy-dom window and poll of the eager and on-demand probes are two string constants interpolated into both, so the two probes cannot drift apart"

requirements-completed: [DVPRE-03, DVPRE-05]

duration: 40 min
completed: 2026-12-07

coverage:
  - id: D1
    description: "The renderer writes the sentinel into the DOM it builds, once in the package source"
    requirement: DVPRE-03
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/dock/Sentinel.test.ts#the renderer's sentinel (DVPRE-03)"
        status: pass
      - kind: command
        ref: "git grep -n qadi-dock-renderer -- packages/devtools-ui/src (one line, src/dock/Renderer.tsx)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Gate 14 proves no static closure of the packed island holds the sentinel, the dynamic closure holds it in exactly one file, and each condition resolves its own mount"
    requirement: DVPRE-03
    verification:
      - kind: command
        ref: "pnpm spec:package (sentinel check, condition resolution)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Gate 14 runs the packed on-demand mount: a 403 loads no eager mount, a 200 loads it once; the eager probe passes under --conditions=development"
    requirement: DVPRE-03
    verification:
      - kind: command
        ref: "pnpm spec:package (on-demand run, 3d under --conditions=development)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Gate 14's consumer compiles exactly the two-call setup, refuses the three server omissions, and probes every new name"
    requirement: DVPRE-05
    verification:
      - kind: command
        ref: "pnpm spec:package (consumer compile with three held @ts-expect-error, probe guard)"
        status: pass
      - kind: command
        ref: "pnpm spec:api"
        status: pass
    human_judgment: false
---

# Phase 123 Plan 14: Gate 14 proves production loading and the two-call setup Summary

**Gate 14 now walks the packed `@qadi/devtools-ui`: the renderer's sentinel lives only behind the on-demand mount's one `import()`, the default and `development` conditions each resolve their own mount, the on-demand mount loads the dock after a 200 and after nothing else, and the consumer compiles exactly the two-call setup with every name the phase added probed.**

## Performance

- **Duration:** about 40 min (start 10:07Z estimated, end 10:47Z)
- **Tasks:** 3 (one tracer, two auto)
- **Files modified:** 3 (one created)

## Accomplishments

- `Renderer.tsx` writes `data-qadi-renderer="qadi-dock-renderer"` on the container it appends to the dock's root; the literal appears once in `packages/devtools-ui/src`. `Sentinel.test.ts` mounts a dock through the real renderer and reads exactly one holder.
- Check 3e reads the packed manifest's `exports` and `imports["#mount"].default`, walks static specifiers through the packed `lib` (relative ones and `#mount`; a bare package is outside the island), and prints: 11 files in the static closure of 4 entry points hold no sentinel; the one `import()` reaches 45 files, exactly one of which holds it (`lib/dock/Renderer.js`). The scanner's planted cases (a commented `import()`, a multi-line named import, a bare side-effect import, a string holding `http://`) run first.
- Check 3e's second half imports the island twice behind a `registerHooks` resolve hook: the default conditions resolve `OnDemand.js` and not `Eager.js`, `--conditions=development` resolves `Eager.js`.
- Check 3f (`probe-on-demand.mjs`) runs in a child per answer: a 403 gives `Refused` with 403, zero `Eager.js` resolutions and an empty host; a 200 with a decodable body gives `Loaded`, exactly one resolution and the region with seven tabs. Check 3d's eager probe runs unchanged under `--conditions=development`.
- The consumer: `consumer-server.ts` (only `devtoolsServer`, development deployment, its routes served through `HttpRouter.toWebHandler`, three refused calls), `consumer-react.tsx` (`<QadiDevtools url="/api" />`), `consumer-plain.ts` (`mountDevtools(element, { url: "/api" })`), `consumer-effect-ui.ts` (`devtoolsMount({ url: "/api" })`).
- New names probed: `fetchDiagnostics` (called and counted by the run, a `Read` for a decodable 200 and a `Refused` with 403), `devtoolsServer` (called and counted through a fourth hook scheme; a permitted reader gets 200 and an anonymous one 403), `useProvidedDevtoolsFeed` (a hook: held by the packed root exporting it and the compiled consumer using it beyond its import), and the types `FetchDiagnosticsOptions`, `RemoteDiagnostics`, `DevtoolsServerOptions`, `DevtoolsServer`, `DevtoolsDeployment`, `DevtoolsLoad`, `ProvidedDevtoolsFeed`, each annotating a declared value.

## Task Commits

1. **Task 1 (tracer): the sentinel end to end** - `e9874e13c` (feat)
2. **Task 2: the on-demand run, the eager probe under `--conditions=development`** - `4c76f6745` (feat)
3. **Task 3: the two-call consumer and every new name probed** - `5f27a7f42` (feat)

## Tracer gate

Auto mode: Task 1's `<verify>` was run to completion before Task 2. The sentinel test, `check-house-style` and the 3d, 3e checks of `pnpm spec:package` passed; `pnpm spec:package` as a whole still failed on two consumer compile errors that Task 3 owns (see Deviation 1), which were the only failure lines. Task 2 and 3 followed.

## Owner-approved expectation changes

Approved 2026-12-07 (D-11 and D-18, plan text and CONTEXT Resolution):

- Check 3d's pill read moved under `--conditions=development` (the packed default is the on-demand mount, which draws nothing until the chord).
- The two wrapper consumers' bodies were replaced: `consumer-react.tsx` no longer pins `QadiDevtoolsProps` as assignable to and from `MountDevtoolsOptions` or the bare `<QadiDevtools />`; `consumer-effect-ui.ts` no longer pins `devtoolsMount({ options })` (a shape the wrapper no longer has) and no longer imports `MountDevtoolsOptions`. Each now writes only the one call a host writes.

No other existing expectation changed.

## Decisions Made

See `key-decisions` in the frontmatter.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `consumer.ts`'s `DevtoolsHandle` literal lacked `open`**
- **Found during:** Task 1 (the first full `pnpm spec:package` run)
- **Issue:** Plan 12 added a required `open` to `DevtoolsHandle`; the fixture's typed handle literal in check 4's `consumer.ts` did not have it, so the consumer compile failed at the base, independently of this plan. The `devtoolsMount({ options })` error beside it is the one the plan's Task 3 replaces.
- **Fix:** added `open: () => {}` to the literal, in Task 3's commit. The literal still annotates `DevtoolsHandle` and its `configure` still asserts the shell it was given.
- **Files modified:** `scripts/check-package-install.mjs`
- **Commit:** `5f27a7f42`

**2. [Rule 1 - Ordering] Check 3d's condition change landed in Task 1's commit, not Task 2's**
- **Found during:** Task 1
- **Issue:** Task 1's `<verify>` runs all of `pnpm spec:package`, and the eager probe's pill read fails under the default (on-demand) mount, so the one-line `--conditions=development` change had to be in Task 1 for its verify to reach its own checks. Task 2's acceptance (`conditions=development` present) holds.
- **Commit:** `e9874e13c`

**3. [Rule 3 - Scope of the plan's `node -e`] the condition probe is a file**
- The plan asked for `node -e` twice; it is `probe-conditions.mjs` in the sandbox run twice, like every other probe in the script (a resolve hook registered by `import { registerHooks } from "node:module"` needs top-level `await import`, which reads better as a module file). Same behaviour.

**Total deviations:** 3 (one blocking fix of a stale fixture literal, two ordering or form notes). **Impact:** none on the plan's truths.

## Verification

- `pnpm vitest run --project devtools-ui --maxWorkers=6`: 84 files, 1124 tests pass.
- `pnpm spec:package`: exits 0; prints the sentinel line, the condition line, both on-demand lines and "11 package(s) pack, resolve and authorize (674 runtime export(s))".
- `pnpm spec:api`: 1168 exports documented across 11 packages.
- `node scripts/check-house-style.mjs`: 893 files clean.
- Acceptance greps: `git grep -n "qadi-dock-renderer" -- packages/devtools-ui/src` prints one line (`src/dock/Renderer.tsx`); the gate script holds `consumer-server.ts`, `useProvidedDevtoolsFeed`, `fetchDiagnostics`, `DevtoolsLoad`, `DevtoolsDeployment`, `conditions=development` and `registerHooks`; `devtoolsMount({ options` prints nothing.
- Not run: `pnpm check` in full (stryker and the whole gate list are the phase's last plan); `pnpm typecheck`.

## Known Stubs

None.

## Threat Flags

None beyond the plan's register. T-123-36 (both condition resolutions checked on the packed manifest), T-123-37 (static closure empty, dynamic closure exactly one, so not vacuous) and T-123-38 (three `@ts-expect-error` lines held by the compile) are mitigated. T-123-SC: `happy-dom` is linked from the island's devDependencies; nothing was fetched from a registry.

## Issues Encountered

- `node scripts/check-dod-table.mjs` (gate 11) reports 5 drifts, all in `spec/decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md` (lines 233, 279, 282, 290 and one more) where "gate 14" / "gate 13" is written without naming the script. This is plan 01's text, not touched here and outside this plan's files; it will fail `pnpm check` until the ADR names `scripts/check-package-install.mjs` and `scripts/check-api-surface.mjs` beside those numbers. Recorded in `deferred-items.md` of the phase directory.

## Next Phase Readiness

- Plan 15 (Chromium specs) and later plans can rely on gate 14 holding the packed contract; the focus rule's Chromium confirmation is still plan 15's.
- The sentinel scan is a regex tokenizer (a `shortcut:` comment names its limit: a regex literal holding a quote would end a string early); compiled `lib` output has none today.

---
*Phase: QD-123-presets-and-production*
*Completed: 2026-12-07*

## Self-Check: PASSED
