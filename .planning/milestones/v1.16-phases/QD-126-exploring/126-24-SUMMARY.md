---
phase: QD-126-exploring
plan: 24
subsystem: devtools-ui
tags: [sandbox, controller, seam, react, effect-ui, optional-peer, gate-14, holds, ends]

requires:
  - phase: QD-126-exploring
    provides: plan 20's sandboxLayer and holds, plan 21's #sandbox condition and the off/live controller modules, plan 22's React provider seam, plan 23's Effect UI decision-layer seam and sandboxSeamOf
provides:
  - "makeSandboxController (SandboxController.ts): start as yourself on fixtures, setSubject, setSource, hold, release, reset, and one end for every way out, over a binding-neutral seam; every command returns an Effect"
  - "the neutral SandboxSeam (enter, leave, active, yourself, subscribe, reask) both bindings are adapted to: ReactSandboxSeam.ts (QadiDevtools) and EffectUiSandboxSeam.ts (devtoolsMount)"
  - "sandboxController is per run: sandboxController({ model, seam }) is an Effect in a Scope, built in openRun after the page session, exposed as IslandSessions.sandbox; the package-private IslandOptions.sandboxSeam is filled only through mountDevtoolsWith"
  - "@qadi/react's seam gained yourself, subscribe and reask, and useDecisionSuspense reads the override's answer while one is set; @qadi/effect-ui's seam gained reask and its overrides service gained track"
  - "candidateSubjectOf is published from @qadi/devtools (72 added, 2 removed surface names, 69 for devtools)"
  - "@qadi/effect-ui is an optional peer of @qadi/devtools-ui (workspace:^ peer, peerDependenciesMeta optional, workspace:^ devDependency), reached from src/effect-ui and test/effect-ui only"
  - "gate 14 check 3k (ranged optional peer; root and ./react load with @qadi/effect-ui refused under both conditions) and check 3h driving the Effect-returning controller"
affects: [QD-126 plan 25 (the Sandbox tab and its panel), later plans' AGENTS.md section 13b and ADR notes for #sandbox]

requirements-completed: [DVEXR-03, DVEXR-04]

actuals:
  tokens: 143000
  tasks: 3
  commits: 3

plan_head_before: 69e19b8ab7168442841c5ecb5eb3eb634ca6c6b9
plan_head_after: 226942305a879ae3b96bc260c4075bf133ae3a24
commits: 3

tech-stack:
  added: []
  patterns:
    - "a binding-neutral seam the island's controller drives, adapted per binding by a wrapper-only module that the house-style import row confines to that wrapper's directory"
    - "one end function (endNow) run under a lock by every way out: Reset, a seam-announced end, and the scope finalizer"
    - "a hold's first ask looks up the hold in the state held now, so the controller holds the entry before the binding is handed its layer"

key-files:
  created:
    - packages/devtools-ui/src/sandbox/SandboxController.ts
    - packages/devtools-ui/src/react/ReactSandboxSeam.ts
    - packages/devtools-ui/src/effect-ui/EffectUiSandboxSeam.ts
    - packages/react/src/SandboxRead.ts
    - packages/devtools-ui/test/support/stubSeam.ts
    - packages/devtools-ui/test/support/askedIn.ts
    - packages/devtools-ui/test/sandbox/SandboxController.test.ts
    - packages/devtools-ui/test/sandbox/SandboxEnds.test.ts
    - packages/devtools-ui/test/sandbox/SandboxPersists.test.ts
    - packages/devtools-ui/test/react/SandboxReact.test.tsx
    - packages/devtools-ui/test/react/SandboxLayer.tst.ts
    - packages/devtools-ui/test/effect-ui/SandboxEffectUi.test.ts
    - packages/devtools-ui/test/effect-ui/SandboxLayer.tst.ts
    - packages/devtools-ui/test/dock/SandboxOperable.test.ts
  modified:
    - packages/devtools-ui/src/sandbox/{Sandbox,SandboxService,SandboxLive,SandboxOff}.ts
    - packages/devtools-ui/src/{IslandOptions,Mount,MountDevtools}.ts
    - packages/devtools-ui/src/react/QadiDevtools.tsx
    - packages/devtools-ui/src/effect-ui/DevtoolsMount.ts
    - packages/devtools-ui/{package.json,tsconfig.src.json,vitest.config.ts}
    - packages/react/src/{QadiProvider.tsx,SandboxSeam.ts,SandboxSeamLive.ts,hooks.ts}
    - packages/effect-ui/src/{DecisionLayer,SandboxSeam,SandboxSeamLive}.ts
    - packages/devtools/src/index.ts
    - scripts/check-house-style.mjs
    - scripts/check-package-install.mjs
    - stryker.devtools-ui.mjs
    - spec/{overview,README,traceability}.md and ADR-QD-248
    - AGENTS.md
    - .changeset/{devtools-exploring,devtools-ui-exploring,react-sandbox-seam,effect-ui-sandbox-seam}.md
    - examples/effect-ui-newsroom/test/Bundle.test.ts

key-decisions:
  - "The neutral seam is the union of what the island needs from both bindings: yourself() (the page's own subject, so the sandbox starts as them), subscribe(listener) (an end the page makes runs the one end) and reask(key) (a held Rechecking question is asked again once it has an answer). Decided autonomously from carry note (a)."
  - "Controller commands return Effects, because the Effect UI seam's enter is genuinely asynchronous (WebCrypto key minting); plan 25's panel runs them (Effect.runFork)."
  - "A Rechecking hold in either binding reads Pending, not Rechecking, on a gate: a sandbox answer is a seed without a covering subject key (INV-QD-463). The first ask was answered and the next is held, which the lane shows; tests pin that reading."
  - "The React reask can only use the override's whole-set atoms.invalidate (all seeded question atoms share one reactivity key), so a re-ask is coarse; the Effect UI seam re-asks per entry by polling peek every 5 ms until the entry holds a settled decision, then invalidating it."
  - "@qadi/effect-ui is reached from src/effect-ui and test/effect-ui only, the root only, as an optional peer; gate 14 check 3k enforces both the manifest and the closure."
  - "The newsroom's production-bundle check passes resolve.conditions for the production mode explicitly: under vitest NODE_ENV=test makes Vite resolve the development condition, which a shell build never does."

patterns-established:
  - "a test of the controller is run over a stub seam that records its entries and lets the test run a guard in the layer last entered (support/stubSeam.ts, support/askedIn.ts)"

duration: ~80min
completed: 2026-12-10
status: complete
---

# Phase 126 Plan 24: The island's sandbox controller wired to both bindings Summary

**A sandbox controller in `@qadi/devtools-ui` starts a page as itself on fixtures, enters subjects, sources, faults and holds, and ends through one function on every path, over a seam that `QadiDevtools` adapts from the React provider and `devtoolsMount` adapts from `sandboxSeamOf(gates)`, with `@qadi/effect-ui` an optional peer that gate 14 holds.**

## Performance

- **Duration:** about 80 min (05:45 to 07:05 UTC)
- **Tasks:** 3
- **Files:** 56 changed, 1968 insertions, 160 deletions

## Accomplishments

- React page sandboxed end to end through `QadiDevtools`: a guard allowed by the page reads denied after `start` as yourself, a fault on the attribute port reads failed, the lane's origin reads `yourself (u1)`, and `reset` restores the allowed render with no fault armed.
- Effect UI page sandboxed through `devtoolsMount`: `start` and a role subject render the sandbox's verdict with the host's evaluation asked nothing, `reset` restores the page, and a Pending hold, a Rechecking hold and a pure-role hold each hold until released, in both bindings.
- Five end paths (Reset, dock unmount, `subjectKey` change, a reload as a fresh mount, scope close), one case each, every one leaving the binding left once, every fault disarmed and the held guard settled.
- Both page storages seeded with known text are byte-identical after a session that starts, views a subject, arms every fault, holds two questions, releases one and resets.
- The dock's tabs (click and arrow keys), the strip's Reset control and the fault list stay operable with every port faulted and two holds.
- `candidateSubjectOf` is published; `sandboxLayer`'s return type is pinned assignable to both seams' `enter`.
- `@qadi/effect-ui` is an optional peer; `devtools-ui-imports` admits it only in `src/effect-ui/` and `test/effect-ui/` (root only), planted refusals in `dock/`, `state/`, `sandbox/`, `react/`, a loose `src/` file and a deep path; gate 14 check 3k passes with the root and `./react` loaded under a hook refusing it, under both conditions.

## Task Commits

1. **Task 1: A React page sandboxed end to end through QadiDevtools** - `da64132fb` (feat, tracer; verified end to end before expansion)
2. **Task 2: Effect UI wrapper, optional peer, holds in both bindings, import row, gate 14** - `a662fa50a` (feat)
3. **Task 3: Ends, persistence of nothing, operability, traceability** - `226942305` (test)

**Plan metadata:** the docs commit that carries this file, STATE.md and ROADMAP.md.

## Verification

- `pnpm vitest run --project devtools-ui --project react --project effect-ui --project devtools --maxWorkers=6`: 415 files passed, 3 skipped; 6442 tests passed. The devtools-ui project alone is green.
- `pnpm exec tsc -b tsconfig.json` and `pnpm exec tsc -p tsconfig.test.json`: clean (`.stryker-tmp` ignored).
- `node scripts/check-house-style.mjs`: 1180 file(s) clean.
- `pnpm test:tstyche` for `devtools-ui`, `effect-ui`, `devtools` and `react`: all passed in both passes.
- `pnpm build`, then `node scripts/surface-diff.mjs compare` against `126-surface-base.json`: no `KIND` or `ENTRY` line; the 72 `ADDED` and 2 `REMOVED` lines equal `126-surface-expected.txt`.
- `node scripts/check-package-install.mjs` (gate 14, which `pnpm spec:package` runs): 11 packages pack, resolve and authorize; checks 3e, 3h, 3k pass.
- `bash spec/scripts/verify-traceability.sh --strict`: 21 PASS, 0 FAIL. `node scripts/spec-revise.mjs --check`, `node scripts/check-dod-table.mjs` and `node scripts/check-api-surface.mjs` pass.
- `examples/effect-ui-newsroom/test/Bundle.test.ts` (5 tests) passes, run from the example's own vitest config.
- Not run: Stryker on `SandboxController.ts` (it is in `stryker.devtools-ui.mjs`'s `mutate`; `pnpm mutation` is part of `pnpm check` and is not run by plans), `pnpm check`, `pnpm example`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The seam needed members the plan did not list**
- **Found during:** Task 1 and 2 (carry note (a))
- **Issue:** a controller cannot know who the page is, hear an end the page makes or re-ask a held `Rechecking` question through `enter`/`leave`/`active` alone.
- **Fix:** `yourself`, `subscribe`, `reask` on both bindings' seams; `candidateSubjectOf` published so the controller hands a binding the subject the Simulator evaluates; spec, overview, ADR-QD-248, CCR-QD-568, changesets and the surface list state them.
- **Files modified:** `packages/react/src/{SandboxSeam,SandboxSeamLive,QadiProvider.tsx}`, `packages/effect-ui/src/{SandboxSeam,SandboxSeamLive,DecisionLayer}.ts`, `packages/devtools/src/index.ts`
- **Commit:** `da64132fb`, `a662fa50a`

**2. [Rule 1 - Bug] `useDecisionSuspense` read the host registry while an override was set**
- **Fix:** it reads the override's outcome through `sandboxedDecision` (`SandboxRead.ts`), suspending on a pending or re-checking answer until the override answers or ends; tested in `packages/react/test/SandboxSeam.test.tsx`.
- **Commit:** `da64132fb`

**3. [Rule 1 - Bug] A Rechecking hold's first ask found no hold**
- **Issue:** the controller held the entry only after the binding returned, but a guard may ask the moment the override is set.
- **Fix:** `enter` holds the next state before handing the binding its layer and restores the previous one on a refusal.
- **Commit:** `a662fa50a`

**4. [Rule 3 - Blocking] Gate 14 check 3h drove a synchronous controller, and the live module loads two files**
- **Fix:** the probe builds the controller as an Effect over a real model and no seam and expects `NoBinding`; the live module's files are `SandboxController.js` and `SandboxLive.js`, never the off one.
- **Commit:** `a662fa50a`

**5. [Rule 1 - Bug] The newsroom's production-bundle check resolved `development` under vitest**
- **Issue:** vitest sets `NODE_ENV=test`, so Vite's `development|production` condition resolved `development` and the production client bundle took the live sandbox once `Mount.ts` reached `#sandbox`. A shell build has no `NODE_ENV` and resolves `production`.
- **Fix:** `clientCode("production")` passes `resolve.conditions` explicitly; the assertions are unchanged.
- **Files modified:** `examples/effect-ui-newsroom/test/Bundle.test.ts`
- **Commit:** `a662fa50a`

**6. [Rule 3 - Blocking] A workspace link and a hand-edited lockfile**
- **Issue:** `pnpm install --lockfile-only --offline` moved `effect` from 4.2.0 to 4.2.1 across the lockfile, and `pnpm pack` needs `packages/devtools-ui/node_modules/@qadi/effect-ui`.
- **Fix:** reverted the lockfile and added the one `@qadi/effect-ui` importer entry by hand; made the gitignored workspace symlink by hand, as `pnpm install` would.
- **Commit:** `a662fa50a`

**7. [Rule 1 - Bug] A first `tsc -b` emitted 68 build artifacts into `packages/effect-ui/src/`**
- **Fix:** added the project reference in `packages/devtools-ui/tsconfig.src.json` and deleted exactly the emitted untracked files; no `git clean`.

**8. `sink-deliver-once` refused `overrides.record(`**
- **Fix:** the service method is `track`.

### Owner-approved expectation changes

Standing item (8) (a pre-phase pin that only adds a planned new member to a closed set):
- `packages/devtools-ui/test/host-kinds/HostKinds.test.tsx` (created `ecf27a8a5`): each wrapper's closed set of allowed reaches gains `./ReactSandboxSeam.ts` and `./EffectUiSandboxSeam.ts`, with the test titles that name them.
- `packages/devtools-ui/test/react/QadiDevtools.test.tsx` (created `09d96812a`): the mock of `MountDevtools.ts` wraps `mountDevtoolsWith` as well as `mountDevtools` with the same configure-counting helper, because the wrapper now mounts through `mountDevtoolsWith`; no `configured.calls` expectation changed.

Item (6) (`sandboxSeamOf` plus the optional peer): the `devtools-ui-imports` row for `src/effect-ui/` and `test/effect-ui/` admits `@qadi/effect-ui`, and gate 14 gains check 3k.

### Plan-directed updates of tests written in this phase

- `packages/devtools-ui/test/sandbox/SandboxLive.test.ts` and `SandboxOff.test.ts` (created `c5de8bfe3`, plan 21): rewritten for the Effect-returning, per-run controller API this plan introduces (`sandboxController({ model, seam })` in a scope; every command an Effect; the off module still refuses every command with `NotDevelopment` and touches nothing).
- `packages/react/test/SandboxSeamOff.test.ts` (created `476155675`, plan 22): `sandboxSlot(() => undefined)`, the mechanical signature change that gives the slot the page's `yourself`.
- `examples/effect-ui-newsroom/test/Bundle.test.ts` (the sandbox tests created by plan 21, `a34211bb1`): the `clientCode` resolution fix in deviation 5; no assertion changed.

## Issues Encountered

None open. Plan 24's remaining risk is listed under "Next Phase Readiness".

## Known Stubs

None. Plan 21's stub (the live controller's `Done` answers) is resolved by this plan.

## Threat Flags

None beyond the plan's register. T-126-93 (no storage module in the controller; the byte-identity test over both storages), T-126-94 (one `end`, five paths tested, the scope finalizer runs it), T-126-95 (`IslandOptions.sandboxSeam` is package-private and filled only through `mountDevtoolsWith`; `Options.ts` holds no such member, so `MountDevtoolsOptions` stays at seventeen options) and T-126-SC (no package installed; `@qadi/effect-ui` is a workspace package) are mitigated as planned.

## Next Phase Readiness

For plan 25 and later:
- The controller exposes no state store; the panel may add one. Every command returns an `Effect`; the panel runs them (`Effect.runFork`). `sessions.sandbox` is per run and rebuilt on a new `subjectKey`; the lane survives a reset.
- `controller.build` is `qadi-sandbox-live` or `off`; plan 25 writes it as `data-qd-sandbox-build` and points `Bundle.test.ts`'s development twin at the newsroom's own development build.
- `start` while started is a no-op `Done`. The refusal union is `NotDevelopment | NoBinding | NotStarted | SubjectUnknown | KeyOnly | SubjectRefused | KeyNotMinted | FaultsRefused`.
- `listHolds(holds, registered)` is a root export the panel calls (plan 20).
- A Rechecking hold reads Pending on a gate in both bindings (INV-QD-463); the lane shows its first answer. React's re-ask is coarse (the whole override); Effect UI's is per entry.
- Plan 34 writes AGENTS.md section 13b and ADR notes for `#sandbox`; this plan only touched section 16's optional-peer wording.
- Not run: Stryker on the controller, and `pnpm check`. Their first run is the risk to watch.

## Self-Check: PASSED

- All created files exist, checked with `[ -f ]`; the commits `da64132fb`, `a662fa50a` and `226942305` are ancestors of HEAD.
