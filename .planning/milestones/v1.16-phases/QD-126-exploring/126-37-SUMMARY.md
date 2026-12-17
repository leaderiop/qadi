---
phase: QD-126-exploring
plan: 37
subsystem: devtools-ui
tags: [sandbox, port-faults, development-only, gate-14, gap-closure]
requires:
  - phase: QD-126-exploring
    provides: the `#sandbox` development condition, the model's one faults store (plans 18-26)
provides:
  - "`FaultArming` on the run's sandbox controller: `Armable { session }` (live module) or `Refused { reason: NotDevelopment }` (off module)"
  - "The Simulator, Access and Sandbox tabs draw the fault disclosure and list only from `Armable`"
  - "Gate 14 check 3h reads the packed controller's `faults._tag` under both conditions"
affects: [plan 38 (browser proof, spec record), 126-surface-expected.txt (unchanged)]
actuals:
  tokens: 21000
  tasks: 3
  commits: 4
plan_head_before: 4c1d6329fe12110a6e7927eb66781de3458b8a36
plan_head_after: 19b4f315d8e59afc496a111f14ee226878ea21cf
tech-stack:
  added: []
  patterns: ["a capability the renderer needs is a closed member of the `#sandbox`-resolved controller, never a read of the model's store"]
key-files:
  created: [packages/devtools-ui/test/dock/FaultsAbsent.test.ts]
  modified:
    - packages/devtools-ui/src/sandbox/SandboxService.ts
    - packages/devtools-ui/src/sandbox/Sandbox.ts
    - packages/devtools-ui/src/sandbox/SandboxOff.ts
    - packages/devtools-ui/src/sandbox/SandboxLive.ts
    - packages/devtools-ui/src/sandbox/SandboxController.ts
    - packages/devtools-ui/src/dock/Shell.tsx
    - packages/devtools-ui/src/dock/panels/Simulator.tsx
    - packages/devtools-ui/src/dock/panels/AccessPanel.tsx
    - packages/devtools-ui/src/dock/panels/SandboxPanel.tsx
    - packages/devtools-ui/src/dock/panels/FaultList.tsx
    - packages/devtools/src/model/FaultsSession.ts
    - scripts/check-package-install.mjs
key-decisions:
  - "Fault arming rides on the existing `#sandbox` resolution (a `faults: FaultArming` member of the controller); the headless `@qadi/devtools` FaultsSession refuses nothing and only its doc changed"
requirements-completed: [DVEXR-04]
duration: 45min
completed: 2026-12-10
status: complete
---

# Phase 126 Plan 37: Port faults development-only Summary

**Port faults are armed only through the `#sandbox`-resolved controller's `Armable` arming: a production dock draws no fault control on any tab and arms nothing, proven by a whole-dock test and gate 14 on the packed tarball.**

## Performance

- **Duration:** about 45 min
- **Tasks:** 3 (plus one type-only follow-up commit)
- **Files modified:** 19 (one created)

## Accomplishments

- `FaultArming` (`Armable { session } | Refused { reason: "NotDevelopment" }`) is a member of `SandboxController`; `SandboxLive.ts` hands the model's own `faults` store, `SandboxOff.ts` refuses. It is exported from `Sandbox.ts` only, in no barrel.
- `Shell.tsx` hands the Simulator and the Access tab `sessions.sandbox.faults`; the Simulator, Access toolbar and Sandbox tab draw `Show port faults` and the list only from `Armable`, over `faults.session` (the one store, three places). The Strip still reads the model's store for its summary and `Reset faults`, which only disarm.
- `FaultsAbsent.test.ts` mounts a whole dock over the off controller (`vi.mock` of `Sandbox.ts` to `SandboxOff.ts`), checks the controls are drawn (`qadi-simulator-policy`, `qadi-access-toolbar`), visits every tab, finds no fault testid and `qadi-strip-reset-faults`, sees `qadi-sandbox-production`, and an empty fault set.
- Gate 14 check 3h's probe reads `controller.faults._tag`: `Refused` under the default conditions, `Armable` under `--conditions=development`.
- Words: changeset, devtools-ui README, website page (same sentence) and `spec/devtools-spec/02-screens.md` (0.28, bumped by hand because `spec-revise.mjs` does not read the `(draft)` header) say faults are development-only.

## Red run (before the change)

`FaultsAbsent.test.ts` with only its Simulator test: first run failed at `dock.sessions.sandbox.faults` (`undefined`, the mock had taken: `build` was `"off"`); with that line removed the same dock failed `expect(faultControls(dock)).toEqual([])` with `qadi-faults-toggle` and `qadi-faults-summary` drawn. Green after the change.

## Task Commits

1. **Task 1 (tracer): FaultArming and the Simulator** - `ae5febca8` (feat)
2. **Task 2: Access and Sandbox tabs, every tab of the off dock** - `6cc80eb82` (feat)
3. **Follow-up: `Built` type in SandboxEnds.test.ts omits `faults`** - `654abeac3` (fix, type only)
4. **Task 3: gate 14 arming read, package words** - `19b4f315d` (feat)

## Decisions Made

- Arming is a controller member, not an `imports` condition on `@qadi/devtools`: the headless model holds no seam (ADR-QD-248 and INV-QD-501 get this recorded by plan 38). `FaultsSession.ts` gained a doc paragraph only.
- The panels compute `armed` (the store or `undefined`) outside the JSX, because `dock-panel-words` reads a string literal in a JSX `&&` operand as an English word.

## Deviations from Plan

**1. [Rule 3 - Blocking] `SandboxEnds.test.ts`'s `Built` type** - found during Task 3's `pnpm typecheck` (tsc on the test project): `Omit<SandboxController, "build">` no longer matched `makeSandboxController`'s return type. Changed to `Omit<SandboxController, "build" | "faults">`; no assertion changed. Plan-directed update of a test written in this phase (created in `226942305`). Commit `654abeac3`.

**2. [Rule 3 - Blocking] panel JSX form** - `dock-panel-words` flagged `faults._tag === "Armable" && …` inside JSX in `AccessPanel.tsx` and `SandboxPanel.tsx`; both compute `armed` before the return. Behaviour as planned. Commit `6cc80eb82`.

**3. Spec revision by hand** - `node scripts/spec-revise.mjs <doc> "<entry>"` answers "no Revision / Change History rows" for `02-screens.md` (`0.27 (draft)`), so the plan's fallback was used: Revision 0.28 (draft) and a prepended 0.28 entry; `spec-revise.mjs --check` passes.

**Total deviations:** 3 (2 Rule 3, 1 plan-directed fallback). **Impact:** none on scope.

## Owner-approved expectation changes

None: no pre-phase expectation changed. The only existing test file edited beyond additions is `SandboxEnds.test.ts` (plan-directed type update above); `SandboxOff.test.ts` and `SandboxLive.test.ts` were written in this phase and gained the `faults` key and assertions.

## Gates run

| Gate | Exit |
| ---- | ---- |
| `pnpm typecheck` (after the `Built` fix) | 0 (first run 1, the `Built` type errors above) |
| `pnpm build` | 0 |
| `pnpm spec:package` (gate 14, `node scripts/check-package-install.mjs`) | 0; check 3h line: "the default conditions load SandboxOff.js, refuse and refuse fault arming, --conditions=development loads SandboxLive.js, carries the sentinel and arms faults" |
| `pnpm lint` | 0 |
| `pnpm circular` | 0 |
| `pnpm test:tstyche` | 0 |
| `pnpm spec:api` | 0 |
| `pnpm spec:claims` | 0 |
| `pnpm spec:gates` | 0 |
| `node scripts/spec-revise.mjs --check` | 0 |
| `node scripts/check-house-style.mjs` | 0 (1213 files clean) |
| `vitest --project devtools --maxWorkers=6` | 0 |
| `vitest --project devtools-ui --maxWorkers=6` | 1 on first run: `ported/DiagnosticsScreens.test.ts` D9 (`no qadi-diagnostics-starting`), a timing test under host load, unrelated to faults; re-run in isolation with `test/sandbox`: 6 files / 57 tests pass. The other 159 files / 2208 tests passed. |

## No surface change

No exported name or exported type shape of any package moved (`pnpm spec:api` green; `FaultArming` is in no barrel), so `126-surface-expected.txt` needs no re-baseline.

## Expected red left for plan 38

`examples/plain-page/e2e/access.spec.ts`'s "port faults on the matrix" test arms a fault in the production build, which is now refused. Not run here; plan 38 replaces it.

## Issues Encountered

D9 flake above; not reproduced in isolation.

## Next Phase Readiness

Plan 38 states the behaviour, the invariant and the traceability, replaces the plain page's fault spec and adds the browser proof in the three examples. Carry note for plan 38: the `Shell` run controller is `sessions.sandbox`; development specs in the Next and Effect UI examples that arm faults do so from the Simulator, Access or Sandbox tab, all of which still draw them under `development`.

## Self-Check: PASSED

Created and commits verified below.
