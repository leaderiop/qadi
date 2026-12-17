---
phase: QD-123-presets-and-production
plan: 11
subsystem: devtools-ui
tags: [effect-ui, preset, flat-args, questions-derivation, subject-key]
status: complete

requires:
  - phase: QD-123-presets-and-production
    provides: "`MountDevtoolsOptions` with thirteen options and `subjectKey`'s rebuild (plans 08, 09), the React preset's forwarding (plan 10), ADR-QD-245 (plan 01)"
provides:
  - "`devtoolsMount({ url, gates, subjectKey })`: the Effect UI mount takes the thirteen options as flat optional args plus `catalog`, and a mapped type ties the field names to `MountDevtoolsOptions`' keys"
  - "Given `gates` and `catalog` and no `questions`, the mount derives the asked questions from the registry (refs resolved through `catalog.resolve`, unresolvable ones skipped, one question per `gateKeyOf` key); an explicit `questions` wins"
  - "A changed arg, `subjectKey` included, reaches the island's `configure` through `changes`, so a subject switch rebuilds the dock"
  - "`surface.tst.ts` pins the args exactly; `spec/overview.md` 1.229 rewrites the `devtoolsMount` row"
affects: [123-16, 123-18, 123-19, 123-20]

actuals:
  tokens: 30000
  tasks: 2
  commits: 2
plan_head_before: 7d92f93f5fca02ccefb9e8b645980d3b3958438d
plan_head_after: e7288c8fbbea5feb9bcb2200a4f41881f15cb141

tech-stack:
  added: []
  patterns:
    - "A mount's args built by one helper per option and annotated by a mapped type over the options' keys: a missing field is a missing property and an extra one an excess property, both compile errors"
    - "Args compared by identity as a whole (entries by `Object.is`), then the options rebuilt once, so a derived `questions` thunk is new only when an arg changed"

key-files:
  created: []
  modified:
    - packages/devtools-ui/src/effect-ui/DevtoolsMount.ts
    - packages/devtools-ui/test/effect-ui/DevtoolsMount.test.ts
    - packages/devtools-ui/test/host-kinds/HostKinds.test.tsx
    - packages/devtools-ui/test/surface.tst.ts
    - spec/overview.md

key-decisions:
  - "The derivation stays inline in `DevtoolsMount.ts` as a module-private function, as the plan flagged, so the wrapper is still one file; it reaches `@qadi/core` and `effect/Option`"
  - "The `catalog` arg is typed `Pick<PolicyCatalog<Readonly<Record<string, Policy>>>, 'resolve'>`: a catalog typed by its own names does not assign to the wide `PolicyCatalog` (its generic `ref` is invariant in the names), and `resolve` is all the derivation reads, so every `PolicyCatalog` is accepted"
  - "A guard per arg is `Predicate.isString`, `isNumber`, `isFunction`, `Effect.isEffect` or `isObject`, each wrapped in one generic helper whose `K` types the declared schema as `NonNullable<MountDevtoolsOptions[K]>`"

requirements-completed: [DVPRE-02, DVPRE-05]

duration: 5 min
completed: 2026-12-07

coverage:
  - id: D1
    description: "`devtoolsMount({ gates, catalog })` lists one question for two gates that ask the same reference of the same resource and none for an unresolvable reference; an explicit `questions` is listed instead"
    requirement: DVPRE-02
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/effect-ui/DevtoolsMount.test.ts#devtoolsMount derives the questions from the registry and a catalog (ADR-QD-245, DVPRE-02)"
        status: pass
    human_judgment: false
  - id: D2
    description: "A changed `subjectKey` arg empties the open dock's log before the next subject's first record, and the four existing mount cases hold on the flat call"
    requirement: DVPRE-02
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/effect-ui/DevtoolsMount.test.ts#devtoolsMount forwards a changed subjectKey, so the dock rebuilds (ADR-QD-245, DVPRE-02)"
        status: pass
      - kind: unit
        ref: "packages/devtools-ui/test/effect-ui/DevtoolsMount.test.ts#devtoolsMount (DVISL-08)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The args are exactly the thirteen options plus `catalog`, and the wrapper's import expectation names what it reaches"
    requirement: DVPRE-05
    verification:
      - kind: other
        ref: "pnpm test:tstyche packages/devtools-ui; pnpm spec:api; node scripts/spec-revise.mjs --check; node scripts/check-house-style.mjs"
        status: pass
      - kind: unit
        ref: "packages/devtools-ui/test/host-kinds/HostKinds.test.tsx#src/effect-ui/DevtoolsMount.ts reaches `effect/ui`, the effect modules its body is written in, `@qadi/core`, ../MountDevtools.ts and types of ../Options.ts"
        status: pass
    human_judgment: false
---

# Phase 123 Plan 11: The Effect UI preset Summary

**`devtoolsMount({ url, gates, subjectKey })` is an Effect UI host's whole dock setup: the mount takes the thirteen options as flat args plus a `catalog`, derives the asked questions from the gate registry and the catalog, and forwards a changed `subjectKey` so the dock rebuilds.**

## Performance

- **Duration:** about 5 min (measured from the recorded start)
- **Started:** 2026-12-07T10:08:00Z
- **Completed:** 2026-12-07T10:13:10Z
- **Tasks:** 2 (one tracer, one auto)
- **Files modified:** 5

## Accomplishments

- `DevtoolsMount.ts` has one optional arg per `MountDevtoolsOptions` key, built by one helper and annotated by a mapped type over those keys, plus `catalog`. Each arg is a `Schema.declare` with the narrowest runtime guard.
- The example's `questionsOf` moved in as a module-private function: `GatePolicy.$is("Ref")`, `catalog.resolve`, `gateKeyOf` dedupe. It runs only when `gates` and `catalog` are given and `questions` is not.
- The body compares args by identity as a whole and calls `configure` with the rebuilt options when any changed.
- Tests: a registry with two same-question gates and one unresolvable ref lists one question; explicit `questions` lists two; a changed `subjectKey` empties the open log before the next subject's record.
- `surface.tst.ts` pins the args' keys and the types of four of them; `spec/overview.md` 1.229 rewrites the `devtoolsMount` row.

## Task Commits

1. **Task 1 (tracer): flat args and the questions derivation end to end**: `df8006031` (feat)
2. **Task 2: subject arg test, import expectation, shape pin, overview row**: `e7288c8fb` (test)

## Tracer gate

Auto mode: Task 1's verify (`vitest --project devtools-ui packages/devtools-ui/test/effect-ui`, `tsc -b packages/devtools-ui`, `check-house-style`) passed before Task 2 started. As a mutation check, replacing the `seen.has(key)` dedupe with a never-true test made the one-question case fail; it was reverted.

## Owner-approved expectation changes

All approved 2026-12-07 (the plan's flagged assumptions).

- `DevtoolsMount.test.ts`: the four existing cases' call shape went from `devtoolsMount({ options: {...} })` to the flat form; titles and assertions are unchanged (`git diff` of the base shows no removed `it.effect(` title).
- `HostKinds.test.tsx`: the Effect UI case calls `devtoolsMount({})`, and the wrapper's allowed set gained `@qadi/core` and `effect/Option`, named in the title.

## Decisions Made

- The derivation stays in `DevtoolsMount.ts`, so the wrapper remains one file.
- `catalog` is typed by the one member the derivation reads (`resolve`), because a catalog typed by its own names is not assignable to the wide `PolicyCatalog`.
- One generic helper builds every arg's guarded schema, so `ReturnType<typeof arg<K>>` is what the mapped annotation requires per key.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Test] The old `surface.tst.ts` pin of `devtoolsMount({ options })` was replaced, not added beside**
- **Found during:** Task 2
- **Issue:** `surface.tst.ts` held a positive pin, "devtoolsMount is issued with the island's options as its one arg", with `{ options: {} }`. The flat call shape the plan and the owner-approved D-10 require makes that pin false, so it had to go for the shape pin the plan asks for in the same task. It is not on the plan's explicit approved list (which names `DevtoolsMount.test.ts` and `HostKinds.test.tsx`), so I am reporting it: the replacement is two tests, one exact-args pin and one set of positive call pins.
- **Fix:** replaced it with the exact args pin and positive call pins; no negative callable pin was added, so `NOT_CALLABLE_PIN_BUDGET` is untouched.
- **Files modified:** `packages/devtools-ui/test/surface.tst.ts`
- **Commit:** `e7288c8fb`

**2. [Rule 1 - Test] A gate's `Ref` takes a branded reference**
- **Found during:** Task 2 (`pnpm typecheck`)
- **Issue:** `GatePolicy.Ref` takes a `PolicyRefWire`, so a literal `"unknown#00000000"` did not typecheck.
- **Fix:** the unresolvable ref is `definePolicies({ canWrite }).ref("canWrite")`, a ref another catalog issued, so no cast is needed.
- **Files modified:** `packages/devtools-ui/test/effect-ui/DevtoolsMount.test.ts`
- **Commit:** `e7288c8fb`

**Total deviations:** 2 (both Rule 1, test side; the surface pin is reported to the owner above). **Impact:** none on the plan's truths.

## Verification

- `pnpm vitest run --project devtools-ui --maxWorkers=6`: 81 files, 1098 tests pass.
- `pnpm test:tstyche packages/devtools-ui` (both passes), `pnpm spec:api` (1167 exports), `node scripts/spec-revise.mjs --check`, `node scripts/check-house-style.mjs` (887 files), `pnpm typecheck` and `pnpm exec tsc -b packages/devtools-ui` are clean.
- Acceptance: `grep "options: OptionsArg"` prints nothing, `gateKeyOf` appears twice in the wrapper, no existing case title was removed, and `grep "options: {"` over `HostKinds.test.tsx` and `DevtoolsMount.test.ts` prints nothing.

## Threat Flags

None. T-123-31 (`subjectKey` forwarded through `changes`, rebuild tested) and T-123-23 (each arg's `Schema.declare` guard) are mitigated as the plan states.

## Issues Encountered

None.

## Known Stubs

None.

## Next Phase Readiness

- Plan 18 can drop the newsroom example's `devtoolsOptionsOf` and `questionsOf` for `devtoolsMount({ url, gates, catalog, subjectKey })`.
- AGENTS.md section 13b still says `effect-ui/` reaches `effect/ui` only and does not mention that the wrapper now reaches `@qadi/core`; the `devtools-ui-imports` rule already admits it. Plan 19 can update the wording.

---
*Phase: QD-123-presets-and-production*
*Completed: 2026-12-07*

## Self-Check: PASSED
