---
phase: QD-123-presets-and-production
plan: 12
subsystem: devtools-ui
tags: [on-demand-mount, imports-condition, probe, dynamic-import, onLoad]
status: complete

requires:
  - phase: QD-123-presets-and-production
    provides: "`fetchDiagnostics` and its closed `RemoteDiagnostics` (plan 04), the eager mount's data path and `open()` (plans 07-09), both wrappers (plans 10, 11), ADR-QD-245 (plan 01)"
provides:
  - "`#mount` in `@qadi/devtools-ui`'s `imports`, keys in the order `types`, `bun`, `development`, `default`: `development` yields the eager mount, every other condition the on-demand one"
  - "`mount/OnDemand.ts`: draws nothing, holds the chord listener and its handle; the chord or `open()` probes `<url>/__diagnostics` with `fetchDiagnostics` and only a `Read` answer starts the one string-literal `import(\"./Eager.ts\")`"
  - "`mount/Eager.ts`: the eager `mountDevtools` and the package-private `mountOpened`, which opens the shell before the first render and focuses the selected tab only if focus has not moved"
  - "`MountRecord.ts`: the one module-scope `const` `WeakMap` of mounted elements, shared by both mounts"
  - "`DevtoolsLoad` (`Loaded`, `Refused { status }`, `Failed { stage: \"probe\" | \"chunk\" }`) and the `onLoad` option, public, pinned and in `spec/overview.md` 1.230"
affects: [123-13, 123-14, 123-15, 123-16, 123-17, 123-18]

actuals:
  tokens: 60000
  tasks: 3
  commits: 3
plan_head_before: fe08ef3bc83a79f1d38b2e78d1463f535da5188d
plan_head_after: d645bba4c80d52cccbacc8c9f216a591441cb0d9

tech-stack:
  added: []
  patterns:
    - "A conditional `imports` entry for an internal seam, re-exported through a const annotated with the public signature so no declaration names the specifier"
    - "A mount factory over a `load` thunk (`makeOnDemandMount(load)`), so the one literal `import()` stays in a one-line binding and a test can count loads"
    - "The on-demand handle gives way to the loaded island's own handle: it releases its listener and record, the island takes both, and the outer handle forwards to it"

key-files:
  created:
    - packages/devtools-ui/src/MountRecord.ts
    - packages/devtools-ui/src/mount/OnDemand.ts
    - packages/devtools-ui/src/mount/Eager.ts
    - packages/devtools-ui/test/OnDemand.test.ts
  modified:
    - packages/devtools-ui/package.json
    - packages/devtools-ui/vitest.config.ts
    - packages/devtools-ui/src/MountDevtools.ts
    - packages/devtools-ui/src/Mount.ts
    - packages/devtools-ui/src/Options.ts
    - packages/devtools-ui/src/index.ts
    - packages/devtools-ui/src/effect-ui/DevtoolsMount.ts
    - packages/devtools-ui/test/Options.test.ts
    - packages/devtools-ui/test/surface.tst.ts
    - spec/overview.md

key-decisions:
  - "The record's type is `WeakMap<Element, DevtoolsHandle>`, and the two types the on-demand mount knows of the eager module (`OpenedHandle`, `OpenedMount`) live in `MountRecord.ts`, so `OnDemand.ts` names nothing of `Eager.ts` statically, not even as a type, and `madge` finds no cycle"
  - "The loaded dock's handle replaces the on-demand one in the record: `OnDemand.ts` deletes its record and releases its chord listener before `mountOpened`, and re-records itself and re-arms the listener if `mountOpened` throws, so a refused load leaves a working Dormant mount"
  - "`mountOpened` opens the shell before the first render, so no pill is drawn and the shell's arrival focus (which a first render never moves) does not fire; the selected tab takes focus a frame later only while `focusIf()` still holds (focus on the element that held it at the chord, or on `body`)"
  - "A model that refuses the options at load (a throw from `mountOpened`) reports `Failed { stage: \"chunk\" }` and leaves the mount Dormant, since the dock did not open"
  - "A host's `onLoad` that throws is ignored, so a callback cannot strand the mount in Probing"
  - "The BDD runner needed no `development` condition: the devtools screens feature passed on the resolved mount unchanged, so `features/vitest.config.ts` is untouched"

requirements-completed: []

duration: 10 min
completed: 2026-12-07

coverage:
  - id: D1
    description: "A 200 loads the chunk once and opens the dock Expanded with no pill, after the probe and not before; nothing is on the page before the chord"
    requirement: DVPRE-03
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/OnDemand.test.ts#DVPRE-03: draws nothing before the chord, then a 200 loads the chunk once and opens the dock Expanded"
        status: pass
    human_judgment: false
  - id: D2
    description: "A 403 loads nothing and reports `Refused { status: 403 }`; an unreachable route is `Failed` at the probe; a rejected import is `Failed` at the chunk and the next chord probes again; without `url` nothing is requested"
    requirement: DVPRE-03
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/OnDemand.test.ts#DVPRE-03: a 403 loads nothing, leaves the host empty and tells onLoad Refused with the status"
        status: pass
      - kind: unit
        ref: "packages/devtools-ui/test/OnDemand.test.ts#DVPRE-03: an unreachable route is Failed at the probe and loads nothing"
        status: pass
      - kind: unit
        ref: "packages/devtools-ui/test/OnDemand.test.ts#DVPRE-03: a rejected import is Failed at the chunk, leaves the host empty, and the next chord probes again"
        status: pass
      - kind: unit
        ref: "packages/devtools-ui/test/OnDemand.test.ts#DVPRE-03: without a url the chord and open() do nothing and no request is made"
        status: pass
    human_judgment: false
  - id: D3
    description: "The default resolution of the package is the on-demand mount, the emitted declarations name no `#mount`, and the emitted on-demand module holds the literal `import(\"./Eager.js\")`; the 122 suite still runs on the eager mount"
    requirement: DVPRE-03
    verification:
      - kind: other
        ref: "pnpm build; grep -rn '#mount' packages/devtools-ui/lib --include=*.d.ts (nothing); grep -n 'import(\"./Eager.js\")' packages/devtools-ui/lib/mount/OnDemand.js; the `imports` key-order node check; pnpm vitest run --project devtools-ui; pnpm test:bdd"
        status: pass
    human_judgment: false
  - id: D4
    description: "`DevtoolsLoad` and `onLoad` are public, exactly pinned, documented, and `onLoad` is refused unless it is a function"
    requirement: DVPRE-03
    verification:
      - kind: other
        ref: "pnpm test:tstyche packages/devtools-ui; pnpm spec:api; node scripts/spec-revise.mjs --check; node scripts/check-house-style.mjs"
        status: pass
      - kind: unit
        ref: "packages/devtools-ui/test/Options.test.ts#refuses an onLoad that is not a function and accepts one that is (ADR-QD-245, DVPRE-03)"
        status: pass
    human_judgment: false
---

# Phase 123 Plan 12: Production loading Summary

**`@qadi/devtools-ui` resolves an on-demand mount by default and the eager one only under `development`: the on-demand mount draws nothing, probes the diagnostics route on the chord, and runs one string-literal `import()` of the dock only after an exact decodable 200, telling `onLoad` every outcome.**

## Performance

- **Duration:** about 10 min (estimated; the start time was not recorded)
- **Completed:** 2026-12-07T10:26Z
- **Tasks:** 3 (one tracer, two auto)
- **Files modified:** 14

## Accomplishments

- `OnDemand.ts` keeps a four-state closure (Dormant, Probing, Loading, Loaded) and the chord listener in a scope of its own. A chord or `open()` outside Dormant is ignored, so one request is in flight. A refusal or failure returns it to Dormant and the next chord probes again.
- `Eager.ts` is the old `MountDevtools.ts` plus `mountOpened`. `Mount.ts`'s `IslandHandle` gained `isOpen()`; `SELECTED_TAB` is exported for the focus step; `MOUNTED` moved to `MountRecord.ts` unchanged.
- `package.json` carries `imports["#mount"]` with keys `types`, `bun` (an object with `development` and `default`), `development`, `default`. `MountDevtools.ts` imports it and re-exports a const annotated with the public signature. The package's vitest config aliases `#mount` to the eager source.
- `DevtoolsLoad` is exported type-only from the barrel; `onLoad` is the fourteenth option, validated as a function and ignored by the model.

## Task Commits

1. **Task 1 (tracer): a 200 loads the chunk once and opens the dock, a 403 loads nothing**: `84abcddd3` (feat)
2. **Task 2: the `#mount` condition, the annotated binding, the test alias**: `f2a022d02` (feat)
3. **Task 3: `DevtoolsLoad` public and pinned, the overview rows**: `d645bba4c` (docs)

## Tracer gate

Auto mode: Task 1's verify (the on-demand tests, `tsc -b packages/devtools-ui`, `check-house-style`) passed before Task 2 started, and the whole `devtools-ui` suite (1103 tests) was green on the eager mount.

## Owner-approved expectation changes

None of the plan's marked ones applied: the BDD run passed without the `development` condition, so `features/vitest.config.ts` is unchanged.

Plan-directed pin extensions, reported so the owner can see them (additive: every existing assertion keeps its meaning):

- `surface.tst.ts`: the `MountDevtoolsOptions` exact-keys pin gains `"onLoad"` (the plan's Task 3 says so; title thirteen to fourteen).
- `surface.tst.ts`: the `devtoolsMount` args pin gains `"onLoad"` as well (not named by the plan; it follows from the wrapper's mapped-type check, see Deviation 1). Title thirteen to fourteen.

## Decisions Made

See `key-decisions` in the frontmatter.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The Effect UI wrapper's mapped type demanded an `onLoad` arg**
- **Found during:** Task 1 (`tsc -b packages/devtools-ui`)
- **Issue:** `DevtoolsMount.ts` annotates its args with a mapped type over `MountDevtoolsOptions`' keys (plan 11), so adding `onLoad` to the options was a compile error there. The plan's file list did not name that file.
- **Fix:** one arg line, `onLoad: arg<"onLoad">(Predicate.isFunction)`. The wrapper forwards it like every option; the Effect UI mount only ever reaches the on-demand mount through `mountDevtools`, so it needs no other change. The matching exact-keys pin in `surface.tst.ts` got `"onLoad"` in Task 3.
- **Files modified:** `packages/devtools-ui/src/effect-ui/DevtoolsMount.ts`, `packages/devtools-ui/test/surface.tst.ts`
- **Commits:** `84abcddd3`, `d645bba4c`

**2. [Rule 1 - Plan text] Acceptance grep over-matches `../MountRecord.ts`**
- **Found during:** Task 1
- **Issue:** the criterion `grep -n -E "from \"(\./Eager|\.\./Mount|\.\./dock)"` (no closing quote) prints `from "../MountRecord.ts"`, which the plan itself requires `OnDemand.ts` to import. Its intent is `../Mount.ts`, the island.
- **Fix:** none needed in code; with the quote closed (`\.\./Mount\.ts"`) the grep prints nothing. `OnDemand.ts` imports no `Eager`, `Mount.ts` or `dock` module, statically or as a type.
- **Commit:** `84abcddd3`

**3. [Rule 2 - Missing critical] `onLoad` validation and a throwing callback**
- **Found during:** Task 1
- **Issue:** the plan says `onLoad` is "validated as a function"; the model also had to be kept from receiving it, and a host callback that throws would otherwise end the probe fiber with the state stuck in Probing.
- **Fix:** `validateMountOptions` refuses a non-function (tested in `Options.test.ts`), `modelInputsOf` drops `onLoad`, and `report` swallows a callback's defect.
- **Commit:** `84abcddd3`, `d645bba4c`

**Total deviations:** 3 (one blocking fix in a plan-11 file, one plan-text note, one added validation). **Impact:** none on the plan's truths.

## Verification

`bash -c 'pnpm build && pnpm vitest run --project devtools-ui --maxWorkers=6 && pnpm test:bdd && pnpm test:tstyche packages/devtools-ui && pnpm spec:api && node scripts/check-house-style.mjs && pnpm typecheck && pnpm circular'` exits 0: 82 files and 1104 tests in `devtools-ui`, 608 BDD tests, 12 tstyche tests (both passes), 1168 documented exports, 891 files clean in house style, no cycle. The `imports` key-order node check exits 0.

## Threat Flags

None beyond the plan's register. T-123-32 (default resolves on-demand, key order asserted), T-123-06 (one literal `import()`, no static import of the eager module, asserted by grep), T-123-33 (`fetchDiagnostics`' exact 200) and T-123-12 (every outcome to `onLoad`, nothing printed) are mitigated as the plan states. Gate 14's check of both resolutions and the sentinel checks are plans 14, 15, 17 and 18.

## Issues Encountered

None.

## Known Stubs

None.

## Next Phase Readiness

- Plan 13 owns the idempotency and concurrency edges (a repeated `open()`, a second chord during a probe, an unmount mid-probe) and the subject change under the on-demand mount. This plan ignores a chord outside Dormant, interrupts an in-flight probe on `unmount`, and forwards `configure` to the loaded island; `configure` before the load only stores the options, and a changed `subjectKey` after the load reaches the island's own rebuild, not a re-probe.
- `OnDemand.ts` holds the host's `options` object while Dormant (needed to hand them to the dock at the 200); it holds no record or decision.
- The `development` condition under `next dev` is the plan's flagged assumption; phase 128 measures it.

---
*Phase: QD-123-presets-and-production*
*Completed: 2026-12-07*

## Self-Check: PASSED
