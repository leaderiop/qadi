---
phase: QD-126-exploring
plan: 28
subsystem: devtools-ui
tags: [sandbox, view-as, candidates, who-can-grant, operator, seed-rule, route-list]
status: complete

requires:
  - phase: QD-126-exploring
    provides: plan 24's SandboxController (setSubject, end, events), plans 22 and 23's seeds, plan 20's sandboxLayer and SandboxOrigin, plan 10's CandidateSubject, plan 6's grants store
provides:
  - "view-as, headless: SandboxController.setSubject(candidate, pin?) over every CandidateSubject; a Directory candidate is refused with DirectoryNotGranted unless grants.whoCan is Granted, and a later withdrawal ends the sandbox through the one end and says it once (SandboxEvent Withdrawn, sandboxText.withdrawnAnnounced)"
  - "Sandbox.pin: the label of the pin a Typed subject was chosen from, phrased `{id} (pin: {label})` by subjectPhraseOf (banner, strip, lane origin, announcement)"
  - "SandboxInputs.operator: the mount's subjectKey, handed to every lane origin (`this page` when absent)"
  - "SandboxLayerOptions.build: the controller's count of layers built, in the evaluation ids (`sandbox-{n}-{k}`), so lane entries of two subjects never share an id across a switch, hold or fault"
  - "Show sandbox lane now also sets the Log's source to the sandbox lane (carry note for plan 28)"
affects: [QD-126 plan 29 (the Sandbox tab's subject select calls setSubject and shows sandboxText.tab.directoryNotGranted), plan 34 (UI-SPEC announcement row for the withdrawal, ADR-QD-248 wording)]

requirements-completed: [DVEXR-03]

actuals:
  tokens: 16800
  tasks: 3
  commits: 5

plan_head_before: b9d5b93f8168c6ca1448464f084800b6fee14c2d
plan_head_after: 81000cfc6
commits: 5

tech-stack:
  added: []
  patterns:
    - "a view-as switch is the controller's one enter with a new subject: a fresh override per binding (a new registry in React, a new HMAC key in Effect UI) and a fresh sandboxLayer carrying its own build number"
    - "the controller re-reads the who-can grant inside its lock when the grants store moves, so a switch in flight and a withdrawal cannot interleave"

key-files:
  created:
    - packages/devtools/test/model/Sandbox.viewas.test.ts
    - packages/devtools-ui/test/react/ViewAsReact.test.tsx
    - packages/devtools-ui/test/effect-ui/ViewAsEffectUi.test.ts
  modified:
    - packages/devtools/src/model/Sandbox.ts
    - packages/devtools/src/model/SandboxText.ts
    - packages/devtools-ui/src/sandbox/SandboxController.ts
    - packages/devtools-ui/src/sandbox/SandboxService.ts
    - packages/devtools-ui/src/state/SandboxAnnouncements.ts
    - packages/devtools-ui/src/state/SandboxView.ts
    - packages/devtools-ui/src/dock/panels/SandboxPanel.tsx
    - packages/devtools-ui/src/dock/Shell.tsx
    - packages/devtools-ui/src/Mount.ts
    - packages/devtools/test/server/DevtoolsRouteList.test.ts
    - spec/behaviors/40-devtools-exploring.md
    - spec/traceability.md

key-decisions:
  - "DirectoryNotGranted is a closed SandboxRefusal member with its own sentence (`Directory subjects need the who-can permission, which this viewer does not hold.`), decided autonomously"
  - "The withdrawal is its own event, Withdrawn, with the sentence the plan flagged (`Sandbox ended: the who-can permission was withdrawn.`), so it is not read as the page's subject changing"
  - "A pin's subject stays a Typed candidate; the label rides on Sandbox.pin rather than a new CandidateSubject member, so the closed union and every matrix and who-can match stay as they are"
  - "Evaluation ids carry the build number of their layer: a rebuilt layer restarted the id counter, so alice's and bob's lane entries were both `sandbox-1`"

requirements-covered: [DVEXR-03]

coverage:
  - id: D1
    description: "View-as chooses the sandbox's subject among candidates, switches to a fresh override each time, and names the subject's phrase and the operator on every lane origin"
    requirement: DVEXR-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/Sandbox.viewas.test.ts"
        status: pass
      - kind: integration
        ref: "packages/devtools-ui/test/react/ViewAsReact.test.tsx#viewing a React page as a declared role"
        status: pass
      - kind: unit
        ref: "packages/devtools-ui/test/sandbox/SandboxController.test.ts#view-as"
        status: pass
    human_judgment: false
  - id: D2
    description: "Switching alice to bob with bob's question held leaves no alice verdict on a bob guard, in React and Effect UI"
    requirement: DVEXR-03
    verification:
      - kind: integration
        ref: "packages/devtools-ui/test/react/ViewAsReact.test.tsx#switching the subject on a React page"
        status: pass
      - kind: integration
        ref: "packages/devtools-ui/test/effect-ui/ViewAsEffectUi.test.ts#switching the subject on an Effect UI page"
        status: pass
    human_judgment: false
  - id: D3
    description: "A seed of the real user is never read for a view-as subject with identical grants, in React and Effect UI"
    requirement: DVEXR-03
    verification:
      - kind: integration
        ref: "packages/devtools-ui/test/react/ViewAsReact.test.tsx#a seed of the real user viewed as a subject with identical grants"
        status: pass
      - kind: integration
        ref: "packages/devtools-ui/test/effect-ui/ViewAsEffectUi.test.ts#a seed of the real user viewed as a subject with identical grants"
        status: pass
    human_judgment: false
  - id: D4
    description: "A directory subject needs the who-can grant, and the grant's withdrawal ends the sandbox once and announces it"
    requirement: DVEXR-03
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/sandbox/SandboxController.test.ts#view-as"
        status: pass
      - kind: automated_ui
        ref: "packages/devtools-ui/test/dock/SandboxFocus.test.ts#a who-can grant withdrawn from a sandbox deciding as a directory subject"
        status: pass
    human_judgment: false
  - id: D5
    description: "No server route, for a GET or a POST, names view-as, a sandbox, an impersonation or a subject, under both builders and both prefixes"
    requirement: DVEXR-03
    verification:
      - kind: integration
        ref: "packages/devtools/test/server/DevtoolsRouteList.test.ts"
        status: pass
    human_judgment: false
  - id: D6
    description: "Show sandbox lane opens the Log on the sandbox lane source"
    requirement: DVEXR-03
    verification:
      - kind: automated_ui
        ref: "packages/devtools-ui/test/dock/SandboxSections.test.ts#the lane line"
        status: pass
    human_judgment: false

duration: 25min
completed: 2026-12-10
---

# Phase 126 Plan 28: View-as, headless Summary

**View-as over every candidate subject with a fresh override per switch, directory subjects behind the who-can grant (and ended, announced once, on its withdrawal), the operator and a build number in every lane origin and id, and a route-list test proving no server surface exists for it.**

## Performance

- **Duration:** 25 min
- **Started:** 2026-12-10T08:31:33Z
- **Completed:** 2026-12-10T08:57:00Z
- **Tasks:** 3 (plus one carry-note fix and one spec commit)
- **Files modified:** 21

## Accomplishments

- `setSubject(candidate, pin?)` accepts a declared role, no role, a typed subject, a pin's subject (`{id} (pin: {label})`) and a directory subject only while `grants.whoCan` is `Granted`; a refused directory subject enters nothing.
- A withdrawal of the who-can grant while sandboxed as a directory subject ends the sandbox through the controller's one end (faults disarmed, latches opened, seam left) and announces `Sandbox ended: the who-can permission was withdrawn.` once; a sandbox deciding as any other subject is not ended.
- Every lane origin names the view-as phrase and the operator: the mount's `subjectKey` (the provider's subject id in React), `this page` otherwise.
- The switch and seed cases pass in both bindings through the real controller: with bob's question held, no alice verdict renders or registers on bob's guard; with a hydrated seed of the real user and a twin subject, the guard reads `Pending` and then the sandbox's own verdict, and the seed's decision id never reaches the registry.
- The route list has no path for view-as, a sandbox, an impersonation or a subject, and each such path answers 404 to a GET and a POST.

## Task Commits

1. **Task 1: view a React page as a declared role (tracer)** - `77fcdc4e5` (feat)
2. **Task 2: no leak on a switch, no seed read, directory behind the grant** - `a4df8767d` (feat)
3. **Task 3: no server route for view-as or the sandbox** - `e977a4e77` (test)
4. **Carry note for plan 28: `Show sandbox lane` sets the Log's source** - `6c9e1ac30` (fix)
5. **Spec: BEH-QD-1041 as built, traceability rows** - `81000cfc6` (docs)

**Tracer gate:** the tracer's `<verify>` (the two vitest files and `tsc -b packages/devtools-ui`) was re-run before expansion and passed.

## Files Created/Modified

- `packages/devtools/src/model/Sandbox.ts` - `Sandbox.pin`, the pin phrase, `SandboxLayerOptions.build` and `operator?: string | undefined`
- `packages/devtools/src/model/SandboxText.ts` - `withdrawnAnnounced`, `tab.directoryNotGranted`
- `packages/devtools-ui/src/sandbox/SandboxController.ts` - the pin, the operator, the build count, the directory grant check and the withdrawal path
- `packages/devtools-ui/src/sandbox/SandboxService.ts` - `DirectoryNotGranted`, `Withdrawn`, `SandboxInputs.operator`, `setSubject`'s `pin`
- `packages/devtools-ui/src/state/SandboxView.ts`, `SandboxAnnouncements.ts` - the closed rows for the new refusal and event
- `packages/devtools-ui/src/dock/panels/SandboxPanel.tsx`, `Shell.tsx` - `Show sandbox lane` sets the lane source
- `packages/devtools-ui/src/Mount.ts` - hands the run's `subjectKey` to the controller as the operator
- `packages/devtools/test/server/DevtoolsRouteList.test.ts` - the extended route case (see deviation 1)
- the three new test files, `spec/behaviors/40-devtools-exploring.md` (1.12) and `spec/traceability.md` (1.507)

## Decisions Made

See `key-decisions`. All four were made autonomously (owner rule: pick the most complete, clean option).

## Owner-approved expectation changes and plan-directed updates

- No pre-phase expectation changed.
- Plan-directed updates of tests written in this phase: `packages/devtools-ui/test/state/SandboxView.test.ts` (created in `9037a8d1d`, plan 25): its refusal list and expected rows gain `DirectoryNotGranted`, a planned member added to a closed union (item 8); `packages/devtools-ui/test/dock/SandboxSections.test.ts` (plan 25): the production-build case builds the lane session the panel now takes, and the lane-line case also asserts the Log's `Sandbox lane` segment is pressed; `packages/devtools/test/server/DevtoolsRouteList.test.ts` (created in `be82020a5`, plan 05): extended, nothing weakened.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The route-list case lives in `packages/devtools/test/server/DevtoolsRouteList.test.ts`, not `packages/http/test/`**
- **Found during:** Task 3
- **Issue:** the plan names `packages/http/test/DevtoolsRouteList.test.ts`, which does not exist; plan 05 already put the route-list test (it lists both `devtoolsRoutes` and `devtoolsServer`, every option on) in `packages/devtools/test/server/`, and `@qadi/http` does not depend on `@qadi/devtools`, so a file in http cannot import `devtoolsServer`.
- **Fix:** extended the existing test: the check also reads an `impersonat` substring and an `as` or `subject` segment (leading underscores read away), and each such path is requested with GET and POST and must answer 404.
- **Files modified:** `packages/devtools/test/server/DevtoolsRouteList.test.ts`
- **Committed in:** `e977a4e77`

**2. [Rule 1 - Bug] A rebuilt sandbox layer restarted its evaluation-id counter**
- **Found during:** Task 2 (the alice-to-bob switch test)
- **Issue:** `evaluationIdSequential("sandbox")` counts from 1 in every layer, so alice's and bob's lane entries were both `sandbox-1`; a switch, hold or fault rebuilds the layer, so the lane held repeated ids and the dock's selection key (`tag|environment|evaluationId|at`) could collide for two entries of the same millisecond.
- **Fix:** `SandboxLayerOptions.build`, which the controller counts per layer it builds; the id prefix is `sandbox-{build}`. Absent, the ids are `sandbox-1`, `sandbox-2` as before.
- **Files modified:** `Sandbox.ts`, `SandboxController.ts`, `SandboxController.test.ts` (no two lane entries share an id)
- **Committed in:** `a4df8767d`

**3. [Rule 2 - Missing critical] The carry note for plan 28: `Show sandbox lane` only switched tab**
- **Fix:** `SandboxPanel` takes the dock's `LaneSession` and calls `lane.show("lane")` before opening the Log; tests updated as above.
- **Committed in:** `6c9e1ac30`

---

**Total deviations:** 3 auto-fixed (1 blocking, 1 bug, 1 missing critical)
**Impact on plan:** none of them widens the plan's scope beyond view-as and its tests; (2) is a correctness gap the switch made routine.

## Issues Encountered

- `pnpm exec tsc -p tsconfig.test.json` (the second half of `pnpm typecheck`) is red on four test files this plan did not touch, all from earlier plans of this phase: `devtools-ui/test/dock/LaneLog.test.ts:159`, `devtools-ui/test/state/InspectorView.test.ts:136` and `devtools/test/model/RawRecord.test.ts:48` build a `FaultSet` from `HashMap<string, ...>` where the key type is the closed port-name union, and `devtools-ui/test/dock/Shell.test.ts:583` renders `Dock` without the `lane` prop plan 27 made required. Logged in `deferred-items.md`; no file of this plan has a type error.
- The surface compare (`scripts/surface-diff.mjs`) was not run: this plan adds no root name (only an optional field of the existing `Sandbox` type, a refusal and an event member). Plan 36's compare covers it.

## Verification

- `pnpm vitest run --project devtools --maxWorkers=6` (3271 passed), `pnpm vitest run --project devtools-ui --maxWorkers=6` (2112 passed, run before the carry-note change; `test/dock` re-run after it: 462 passed)
- `pnpm test:tstyche packages/devtools` and `packages/devtools-ui`, both passes: green
- `node scripts/check-house-style.mjs`: clean; `node scripts/spec-revise.mjs --check`, `node scripts/check-dod-table.mjs`, `node scripts/check-doc-examples.mjs`: clean
- `bash spec/scripts/verify-traceability.sh --strict`: PASS 21, FAIL 0, SKIP 0
- The plain-page e2e was not run: the plan changes no production path (the Sandbox tab and its lane button are development-only).

## Known Stubs

None.

## Next Phase Readiness

Plan 29 builds the Sandbox tab's subject select over `setSubject(candidate, pin?)`: it shows `sandboxText.tab.directoryNotGranted` through `refusalLine("DirectoryNotGranted")` and gives `Yourself` its command. Plan 34 adds the UI-SPEC announcement row for `withdrawnAnnounced` and the ADR-QD-248 wording for the build number in the ids.

## Self-Check: PASSED
