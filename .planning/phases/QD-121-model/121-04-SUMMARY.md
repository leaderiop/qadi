---
phase: QD-121-model
plan: 04
subsystem: react
tags: [gate-registry, react, core-contract, api-surface, package-install]

requires:
  - phase: QD-121-model
    provides: "plan 03's core GateRegistry.ts (makeGateRegistry, gateWriterFor, GatePolicy, GateInstance, GateKind) and ADR-QD-239 / CCR-QD-538"
provides:
  - "@qadi/react registers core's GateInstance (binding react, GatePolicy.Body) in a registry core's makeGateRegistry built, with react's own DeveloperSignals reporters"
  - "@qadi/react no longer exports makeGateRegistry, GateRegistryOptions, GateInstance, GateKind, GateRegistry or GateRenderState"
  - "react's overview rows for the six names removed (spec/overview.md Rev 1.200), CCR-QD-538 row extended (spec/README.md Rev 1.564)"
affects: [QD-121 plan 05 (devtools reads core's contract and restores the red consumers), 06 (devtools tests), 20 (surface compare)]

requirements-completed: [DVMOD-05]

actuals:
  tokens: 80000
  tasks: 3
  commits: 3

plan_head_before: fd91060aca9c85e832425a510d622772900e2969
plan_head_after: 6fcdfcdd5278d16b1ae2f97d8555aa7da4ced54c

tech-stack:
  added: []
  patterns:
    - "A binding builds its registry with core's makeGateRegistry and hands it reporters it resolved itself; an absent reporter is left out of the options object (exactOptionalPropertyTypes)"

key-files:
  created:
    - .planning/phases/QD-121-model/121-04-base.sha
  modified:
    - packages/react/src/GateWriter.ts
    - packages/react/src/QadiAtoms.ts
    - packages/react/src/QadiProvider.tsx
    - packages/react/src/useGate.ts
    - packages/react/src/InstrumentationPlan.ts
    - packages/react/src/DevtoolsFeed.ts
    - packages/react/src/DeveloperSignals.ts
    - packages/react/src/hooks.ts
    - packages/react/src/index.ts
    - spec/overview.md
    - spec/README.md

key-decisions:
  - "react builds the atom set's registry with core's public makeGateRegistry and leaves a reporter out of the options object when its signal does not speak, because core's GateRegistryOptions does not accept an explicit undefined (exactOptionalPropertyTypes) and core's own type is plan 03's surface"
  - "gate 14 needed no edit: the react consumer imports none of the six names, and the GateRegistryOptions probes it carries are core's"
  - "No compiled doc fence names a removed react export (every match in 09-react.md, 19-hydration.md and react/hooks.md is a ts listing or a requirement fence), so none of the three documents changed"

duration: 14 min
completed: 2026-12-05
status: complete
---

# Phase QD-121 Plan 04: React writes core's gate registry Summary

**`@qadi/react` registers core's `GateInstance` (`binding: "react"`, `GatePolicy.Body`) in a registry built by core's `makeGateRegistry` with react's own developer-signal reporters, exports none of the six moved names, and passes its suite, core's, tstyche, lint, gates 13 and 14; two website fences and two example/feature consumers wait for plan 05.**

## Tasks and commits

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 (tracer) | `e1f755c9` | `GateWriter.ts` keeps `KIND_FACTS`, `reconcile` and their types, over core's contract; `reconcile` registers `binding: "react"` with `GatePolicy.Body({ policy })`; the atom set builds its registry with core's `makeGateRegistry`; the barrel loses the six names; the end-to-end case in `GateWriter.test.tsx` |
| 2 | `bc2d8406` | `DeveloperSignals.ts` loses its two `makeGateRegistry` entries; every remaining react test re-pointed; store cases core owns removed; approved expectation changes (below) |
| 3 | `6fcdfcdd` | `spec/overview.md` Rev 1.200 (three react rows removed, the `GateState` row's react clause removed), `spec/README.md` Rev 1.564 (CCR-QD-538 row) |

The tracer verify (`GateWriter.reconcile.test.ts`, `GateWriter.test.tsx`) passed before expansion: a `<Can>` under an instrumented atom set appears in `atoms.gates.instances()` with `binding: "react"` and a `GatePolicy.Body` of its policy (`DVMOD-05 a mounted <Can> is core's GateInstance...`).

## Expectation changes

Every change is (file, title, old, new, approval row). Values not listed are byte for byte as before.

**Row 3.** `packages/react/test/GateWriter.reconcile.test.ts`, "registers the policy and resource its identity carries": `[{ policy, resource }]` becomes `[{ policy: GatePolicy.Body({ policy }), resource }]`. The recording double records no `binding` (no row reads it); the binding is asserted by the new end-to-end case in `GateWriter.test.tsx`.

**Row 4.** `packages/react/test/DecisionOutcome.tst.ts`: the pin `expect<GateRenderState>().type.toBe<GateState>()` and its import are deleted. Consequence of the deletion, not listed in the row: the test title "a gate's render state is core's GateState, and core's states are the outcome's tags, both ways" becomes "core's GateState is the outcome's tags, both ways", and the file's first doc line says the same. The other three pins are unchanged.

**Row 5.** `packages/react/test/DeveloperSignals.test.ts`: the two `entryPoints` rows (`GateIdCollision` and `GateListenerThrew` under `makeGateRegistry`) removed; the two `makeGateRegistry: { option: ... }` entries of the signal table removed; "GateListenerThrew" in the default-speaks block, `reporterFor(SIGNALS.GateListenerThrew, "makeGateRegistry", undefined)` becomes `..., "makeQadiAtoms", undefined)` with the same expected text; the production `reporterFor(SIGNALS.GateIdCollision, "makeGateRegistry", undefined)` `toBeUndefined` assertion removed. `packages/react/test/DeveloperSignals.tst.ts`: the pin naming `"makeGateRegistry"` removed. **Consequence not listed in the row:** the same file's pin "ReporterName is every option an entry point reports under, written out" loses `"onIdCollision"` and `"onListenerThrew"`, because `ReporterName` is read off the signal table and the two entries that named them are gone (the exact shape the decision states: react has no `makeGateRegistry` entry).

**Row 6, react part.** `packages/react/test/surface.test.ts`: `"makeGateRegistry"` removed from the value list.

**Row 14.**
- `packages/react/test/GateRegistry.store.test.ts`: every case plan 03 copied to core is deleted (snapshot, subscribing, interleaving, the reference model, scope, writer reachability, the listener-throw reporting cases, `onIdCollision` supply). Removed because a `makeQadiAtoms` sibling pins the same behaviour: "a throwing onListenerThrew is named onListenerThrew in development" and "in production", "a throwing onIdCollision on makeGateRegistry is named onIdCollision in development" and "in production". Re-pointed to `makeQadiAtoms(EvaluationServicesNone).gates`, same title, same expected words: "with no reporter, warns once in development, in the exact words", "with no reporter, says nothing in production", "a registry built with no options warns once per colliding id in development", "says nothing in production unless onIdCollision is supplied" (its supplied half is `makeQadiAtoms(..., { onGateIdCollision })`). The file's header comment says what stays and why.
- `packages/react/test/DeveloperSignalReporters.test.tsx`: the `makeGateRegistry: onIdCollision` describe (one case, "three registrations of one id with no reporter warn once in development, in the exact words") removed, its sibling "three registrations of one gate id with no reporter warn once in development" pins the same through `makeQadiAtoms`; "a registry built in development keeps its console default after the environment turns to production" removed, its sibling "an atom set built in development keeps its console default..." pins it; "a registry built in production stays silent after the environment turns to development" re-pointed to `makeQadiAtoms(EvaluationServicesNone).gates`, same title and expected `[]`. The two header comments no longer name `makeGateRegistry`.

**Row 15.** The `instance` fixture literal in `GateRegistry.store.test.ts` and in `DeveloperSignalReporters.test.tsx` gains `binding: "react"` and `GatePolicy.Body({ policy: canRead })`; every value kept. `support/gates.ts` and `support/trees.tsx` hold no instance literal, so they changed only their `GateRegistry` import (to `@qadi/core`).

**Changes outside the listed rows, for the orchestrator to confirm.** All are the mechanical consequence of core's `GateInstance` shape, and none loosens an assertion:
1. `packages/react/test/GateRegistry.test.tsx`, "records a Can with its policy and what it rendered", "two atom sets do not share guards", "GR-S1 under StrictMode, an instrumented gate whose policy changes re-registers once, keeps its id and leaves one entry": each read `instance.policy` and compared it to the policy body by identity. The registered instance now carries `GatePolicy.Body({ policy })`, the same reason as row 3. A `bodyOf` helper reads the body of a `Body` (and answers `undefined` otherwise), so the assertions are `toBe(canRead)`, `toEqual([canRead])`, `toEqual([isAdmin])` and `toBe(canWrite)` as before, identity strength kept.
2. `packages/react/test/GateRegistry.test.tsx`, "carries the marker element for a Can" and "marks a guard that rendered NOTHING...": `element` is `object | undefined` in core, so the two reads go through a `firstElement()` helper that narrows with `instanceof Element` (a type adaptation; the expected values are unchanged and the narrowing makes the assertion stricter).
3. `packages/react/test/GateWriter.reconcile.test.ts`: the `Call` tuple's element type `Element | undefined` becomes `object | undefined` (type only).
4. Tests that built a registry with react's `makeGateRegistry()` now import core's. Core's registry reports nothing by default where react's warned in development; no remaining test relied on that warning (the suite is green), and the warning cases are the row 14 ones above.

## Deviations from Plan

**1. [Rule 3 - Blocking] Reporters are left out of the options object, not passed as `undefined`.**
- **Found during:** Task 1
- **Issue:** Core's `GateRegistryOptions` declares `onIdCollision?: (id: string) => void` and the repo compiles with `exactOptionalPropertyTypes`, so `{ onIdCollision: reporterFor(...) }` (which may be `undefined`) is TS2379.
- **Fix:** `QadiAtoms.ts` resolves both reporters first and spreads each only when defined. Core's type is plan 03's surface and was not changed.
- **Files modified:** `packages/react/src/QadiAtoms.ts`

**2. Acceptance criterion `grep -c -w -e GateRenderState -e GateRegistryOptions scripts/check-package-install.mjs` prints 0 cannot hold.** The script carries `GateRegistryOptions` three times as a probe of `@qadi/core`'s export (plan 03). No react probe of any of the six names exists in it (`GateRenderState` prints 0), so step (2) of task 3 had nothing to remove and `scripts/check-package-install.mjs` is unchanged.

**3. Acceptance criterion `git grep -n "GateRenderState" -- packages/react` prints nothing cannot hold.** `packages/react/CHANGELOG.md:138` records history and is not edited. `packages/react/src` and `packages/react/test` print nothing.

**4. The three doc files in the plan's file list needed no edit.** `spec/behaviors/09-react.md`, `spec/behaviors/19-hydration.md` and `apps/website/.../react/hooks.md` name the moved names only in `ts` listings and requirement fences (checked fence by fence), which keep their text; their prose is plan 20's.

**5. Gate 14's `spec:package` count moved from 625 to 624 runtime exports**, which is `makeGateRegistry` leaving `@qadi/react`.

**Total deviations:** 1 auto-fixed (blocking), 4 notes. **Impact:** none on scope.

## Planned red, for plans 05 and 06

Everything else in the plan's verify list passes. These are red and only these:

1. `features/features/gate-instances/gate-instances.steps.test.ts` (planned). `pnpm exec tsc -p tsconfig.test.json --noEmit` prints one error: `features/features/gate-instances/gate-instances.steps.test.ts(85,9): error TS2322: Type 'readonly GateInstance[]' is not assignable to type 'readonly GateInstanceLike[]'` (policy `GatePolicy` vs devtools' `Policy`). Nothing else fails in that project. The BDD scenario itself was not run.
2. `examples/nextjs-newsroom` (planned, wider than the plan says). `pnpm exec tsc --noEmit -p tsconfig.json` in `examples/nextjs-newsroom` fails with `src/client/Dock.tsx(165,8): error TS2322 ... 'readonly GateInstance[]' is not assignable to type 'readonly GateInstanceLike[]'`. The plan named only `test/dock-wiring.test.tsx`; the source `src/client/Dock.tsx` also hands `atoms.gates` to the dock, so plan 05 edits (or only retypes) both. `dock-wiring.test.tsx` was not run.
3. `pnpm spec:website-examples` (NOT planned; the plan lists it as green). `website-doc-examples: 105 block(s) extracted, compilation FAILED`, two blocks, the same cause as the two above: `apps_website_src_content_docs_docs_packages_devtools_md_1.tsx(18,11): error TS2322` (`gates: GateRegistry` to `DevtoolsDockProps`) and `apps_website_src_content_docs_docs_reference_upgrading_md_19.ts(8,9): error TS2322: Type 'GateRegistry' is not assignable to type 'GateRegistryLike'`. Both fences are correct for the end state (a react registry handed to the dock) and become green when plan 05 retypes the dock's input to core's `GateRegistry`; editing the fences now would only hide a real coupling. Plan 05 must re-run `pnpm spec:website-examples`.

Not touched, by the plan's prohibition: `packages/devtools/**`, `examples/**`, `features/**`. `git diff <base> -- packages/devtools examples features` and `git status --porcelain` for them print nothing.

## Verification

All pass at `6fcdfcdd` unless listed above: `pnpm exec tsc -b tsconfig.json`; `pnpm vitest run --project react` (960 tests); `pnpm vitest run --project core` (114 files, 4408 tests); `pnpm test:tstyche packages/react packages/core` (61 files); `pnpm lint` (exit 0, warnings only in untracked `.codex`); `pnpm circular`; `node scripts/check-house-style.mjs` (759 files clean); `pnpm spec:api` (1069 exports documented); `pnpm spec:package` (10 packages, 624 runtime exports); `pnpm spec:examples` (126 blocks); `node scripts/spec-revise.mjs --check`; `bash spec/scripts/verify-traceability.sh --strict` (21 pass); `node scripts/check-dod-table.mjs`. `git diff <base> -- pnpm-lock.yaml '*package.json'` is empty and nothing was installed. `pnpm spec:website-examples` fails as stated above.

`pnpm check` and `pnpm check:pr` were not run; plan 20 runs `check:pr`.

## Known Stubs

None.

## Threat Flags

None. T-121-08 is mitigated: the atom set hands core's registry the same resolved `DeveloperSignals.ts` reporters, and the warning words are pinned by the re-pointed row 14 cases and `DeveloperSignals.test.ts`. T-121-SC: nothing installed, lockfile and manifests unchanged.

## Self-Check: PASSED

- `packages/react/src/GateWriter.ts`, `packages/react/src/QadiAtoms.ts` and `.planning/phases/QD-121-model/121-04-base.sha` exist.
- Commits `e1f755c9`, `bc2d8406` and `6fcdfcdd` are ancestors of HEAD; `git rev-list --count` from `plan_head_before` is 3.
- `grep -c 'binding: "react"' packages/react/src/GateWriter.ts` prints 1; the barrel names none of the six moved names.

## Orchestrator confirmation (2026-12-05)

The four "changes outside the listed rows" above are confirmed under the standing rule recorded in 121-CONTEXT.md's
"Owner approvals" (a type or shape pin may change only to the exact shape a decision states): each adapts a read or a
type to core's `GateInstance` shape (D-01) or follows a row's own deletion (rows 4 and 5), and every compared value is
kept at the same strength. No assertion was loosened, so none needed a new owner question. The unplanned red
`pnpm spec:website-examples` (two fences, `devtools.md` block 1 and `reference/upgrading.md` block 19) is handed to
plan 05 with the planned red.
