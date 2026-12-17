---
phase: QD-123-presets-and-production
plan: 10
subsystem: devtools-ui
tags: [react, provider, preset, subject-key, import-rule]
status: complete

requires:
  - phase: QD-123-presets-and-production
    provides: "`MountDevtoolsOptions.subjectKey` and the subject-keyed rebuild (plan 09), the thirteen public options and `open()` (plan 08), ADR-QD-245 and the id ledger (plan 01)"
provides:
  - "`@qadi/react`'s `useProvidedDevtoolsFeed(): ProvidedDevtoolsFeed | undefined`, the non-throwing read of the provider's `gates`, `questions`, `onInvalidate`, `diagnostics: { layer }` and `subjectKey`"
  - "`QadiDevtools` reads the enclosing provider and overlays every prop that is not `undefined`, so `<QadiDevtools url=\"/api\" />` inside a provider is the whole React setup and a subject change rebuilds the dock"
  - "`@qadi/react` an optional peer (and dev dependency) of `@qadi/devtools-ui`, used only by `./react`"
  - "`devtools-ui-imports` counts `@qadi/react` as React: admitted in `src/react/`, `test/react/` and `test/host-kinds/` only, with planted violations"
affects: [123-12, 123-16, 123-19, 123-20]

actuals:
  tokens: 38000
  tasks: 3
  commits: 3
plan_head_before: 52935d732a3fd187787fb80c0be4c8c8dc086a53
plan_head_after: ecdb252b813cadf6e5f06372672619557b3aae74

tech-stack:
  added: []
  patterns:
    - "A hook with and without a provider: read the context or `null`, then call every hook unconditionally, reading a module-scope `const` atom in place of the provider's when there is none, and memoise the returned object"
    - "A wrapper's options memoised on (own props, provided feed), so the identity comparison before `configure` holds on a re-render that changes neither"

key-files:
  created:
    - packages/devtools-ui/test/support/streams.ts
  modified:
    - packages/react/src/DevtoolsFeed.ts
    - packages/react/src/QadiProvider.tsx
    - packages/react/src/index.ts
    - packages/react/test/DevtoolsFeed.test.tsx
    - packages/react/test/surface.test.ts
    - packages/devtools-ui/package.json
    - packages/devtools-ui/tsconfig.src.json
    - packages/devtools-ui/vitest.config.ts
    - packages/devtools-ui/src/react/QadiDevtools.tsx
    - packages/devtools-ui/test/react/QadiDevtools.test.tsx
    - packages/devtools-ui/test/host-kinds/HostKinds.test.tsx
    - packages/devtools-ui/test/SubjectRebuild.test.ts
    - scripts/check-house-style.mjs
    - spec/overview.md
    - pnpm-lock.yaml

key-decisions:
  - "The merge is shallow, field by field with `??`: an explicit `diagnostics` prop replaces the provider's `{ layer }` whole, as the plan's 'an explicit prop that is not undefined wins' states"
  - "`useProvidedDevtoolsFeed` does not call `useInvalidate` (it throws outside a provider); it mounts and writes the provider's `invalidate` atom itself, the same two calls"
  - "The feed object is memoised on gates, atoms, onInvalidate, the diagnostics object and the subject key, so a subject with the same id and other attributes re-renders the wrapper without a `configure`"

requirements-completed: [DVPRE-02, DVPRE-05]

duration: 8 min
completed: 2026-12-07

coverage:
  - id: D1
    description: "Inside an instrumented provider, `useProvidedDevtoolsFeed` returns the provider's registry as `gates`, `atoms.asked` as `questions` and the subject's id as `subjectKey`, and `<QadiDevtools />` with no prop lists the provider's guard in the Guards tab"
    requirement: DVPRE-02
    verification:
      - kind: unit
        ref: "packages/react/test/DevtoolsFeed.test.tsx#inside an instrumented provider, gates is the provider's registry and subjectKey the subject's id"
        status: pass
      - kind: unit
        ref: "packages/devtools-ui/test/react/QadiDevtools.test.tsx#lists the provider's guard in the Guards tab with no prop given"
        status: pass
    human_judgment: false
  - id: D2
    description: "Outside a provider the hook returns undefined with no error and stable hook order; the same object across a re-render; a new key for a new subject; `onInvalidate` writes the provider's invalidate atom"
    requirement: DVPRE-02
    verification:
      - kind: unit
        ref: "packages/react/test/DevtoolsFeed.test.tsx#useProvidedDevtoolsFeed reads the enclosing provider (ADR-QD-245, DVPRE-02)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Explicit gates win, a prop given as undefined keeps the provider's, props alone outside a provider, a provider subject switch empties the open log before the next subject's record, and a re-render with the same props configures nothing"
    requirement: DVPRE-02
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/react/QadiDevtools.test.tsx#explicit props over the provider (ADR-QD-245, DVPRE-02)"
        status: pass
    human_judgment: false
  - id: D4
    description: "`devtools-ui-imports` refuses `@qadi/react` outside the React rows (planted in src/state and src/dock) and admits it in src/react and test/react; the host-kinds test reads the wrapper's imports as react and @qadi/react; the hook is in the barrel, the value pin and two overview rows"
    requirement: DVPRE-05
    verification:
      - kind: other
        ref: "node scripts/check-house-style.mjs; pnpm spec:api; node scripts/spec-revise.mjs --check"
        status: pass
      - kind: unit
        ref: "packages/devtools-ui/test/host-kinds/HostKinds.test.tsx#src/react/QadiDevtools.tsx reaches `react`, `@qadi/react`, ../MountDevtools.ts and types of ../Options.ts"
        status: pass
    human_judgment: false
---

# Phase 123 Plan 10: The React preset reads the provider Summary

**`<QadiDevtools url="/api" />` inside a `QadiProvider` is the whole React setup: the wrapper reads the provider's gates, questions, invalidation, diagnostics layer and subject key through `@qadi/react`'s new non-throwing `useProvidedDevtoolsFeed`, an explicit prop still wins, and a subject change rebuilds the dock with no host code.**

## Performance

- **Duration:** about 8 min (measured from the recorded start)
- **Started:** 2026-12-07T09:58:05Z
- **Completed:** 2026-12-07T10:06:00Z
- **Tasks:** 3 (one tracer, one TDD, one auto)
- **Files modified:** 16 (1 created, 15 modified)

## Accomplishments

- `useProvidedDevtoolsFeed` and `ProvidedDevtoolsFeed` in `@qadi/react`'s `DevtoolsFeed.ts`, over a package-private `useOptionalQadiContext` in `QadiProvider.tsx`. Every hook runs whether or not there is a provider; outside one it returns `undefined` and throws nothing.
- `QadiDevtools` memoises its options as the provider's feed overlaid by every prop that is not `undefined`, so `configure`'s identity check still skips a re-render that changed nothing.
- `@qadi/devtools-ui` declares `@qadi/react` an optional peer (`workspace:^`, `peerDependenciesMeta` optional) and a dev dependency, with a tsconfig reference and a vitest source alias.
- `devtools-ui-imports` counts `@qadi/react` as React. Four new plants: refused in `src/state` and `src/dock`, admitted in `src/react` and `test/react`.
- `spec/overview.md` 1.228: rows for the hook and its type, and the `QadiDevtools` row says how it reads the provider.

## Task Commits

1. **Task 1 (tracer): one provider end to end**: `5c1aeb41a` (feat)
2. **Task 2: explicit-wins, undefined, no provider, subject switch, identical re-render**: `b54e15248` (test)
3. **Task 3: the import rule's React row, host-kinds expectation, overview rows**: `ecdb252b8` (feat)

## TDD (Task 2)

- RED: not observed. The tracer's implementation in Task 1 already made all eight new cases (three hook cases, five wrapper cases) pass when they were first run, the same thing plan 09 saw. This is an `execute` plan with one TDD task, not a `type: tdd` plan, so the `tdd-red-evidence` classifier was not run. To show the cases are not vacuous, I made four mutations to `QadiDevtools.tsx`, and each one failed exactly its own case: provider gates winning over the prop, a plain `{ ...provided, ...props }` spread (undefined hides the provider's value), no `useMemo` (a re-render configures), and no `subjectKey` forwarded (the log is not emptied on a switch). Each mutation was reverted.
- GREEN: no implementation change was needed, so there is no `feat` commit after the `test` commit.
- REFACTOR: none.

## Verification

- `pnpm vitest run --project react --maxWorkers=6`: 55 files, 970 tests pass.
- `pnpm vitest run --project devtools-ui --maxWorkers=6`: 81 files, 1095 tests pass.
- `node scripts/check-house-style.mjs` (887 files), `pnpm spec:api` (1167 exports), `node scripts/spec-revise.mjs --check`, `pnpm typecheck`, `pnpm exec tsc -b packages/react packages/devtools-ui` and `pnpm circular` are all clean.
- Tracer gate (auto mode): Task 1's verify was re-run before expansion. As a mutation check, dropping the provider read made the Guards case fail (0 instead of 1).
- Plant check: with `@qadi/react` taken out of `underReact`, the gate fails on the two refused plants.
- Acceptance: `peerDependenciesMeta['@qadi/react'].optional === true`; `git grep 'from "@qadi/react' -- packages/devtools/src` prints nothing; `@qadi/react` appears on 16 lines of `check-house-style.mjs`; `useProvidedDevtoolsFeed` appears in the barrel, the value pin and the overview.

## Owner-approved expectation changes

- `packages/devtools-ui/test/host-kinds/HostKinds.test.tsx`: the React wrapper's allowed set is now `react` and `@qadi/react` (it was `react` alone), and the title names both. The plan marks this change "owner-approved 2026-12-07". No other existing expectation changed. The `surface.test.ts` value list gained a line, which is a new public name, not a changed expectation.

## Decisions Made

- The merge is shallow: an explicit `diagnostics` prop replaces the provider's `{ layer }` entirely instead of being merged field by field.
- The hook mounts and writes `atoms.invalidate` itself, because `useInvalidate` throws outside a provider.
- The feed is memoised on its fields, so when a subject keeps its id but changes other attributes, the wrapper re-renders without calling `configure`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The barrel lines and the value pin moved from Task 3 to Task 1**
- **Found during:** Task 1
- **Issue:** `QadiDevtools` imports `useProvidedDevtoolsFeed` from `@qadi/react`'s root, so `tsc` failed until the barrel exported it, and the react surface test would have been red at the Task 1 commit.
- **Fix:** I added the barrel's value and type lines and the `surface.test.ts` line in Task 1. Task 3 kept the overview rows and the import rule.
- **Commit:** `5c1aeb41a`

**2. [Rule 1 - Test] The explicit-gates case reads the subscription, not a guard count**
- **Found during:** Task 2
- **Issue:** The Guards tab lists a guard only when it is joined to an asked question, so a double's guards with the provider's questions showed 0 rows whichever registry won.
- **Fix:** The case now checks that the dock subscribed to the explicit registry (`listeners() === 1`) and that the provider's guard is not listed. The provider-wins mutation fails it.
- **Commit:** `b54e15248`

**3. [Rule 3 - Reuse] The scripted stream stub moved to `test/support/streams.ts`**
- **Found during:** Task 2
- **Issue:** The subject-switch case needs the same `fetch` stub, event stream and held answer that `SubjectRebuild.test.ts` defines locally.
- **Fix:** I moved them, unchanged, into `test/support/streams.ts`. Both files import from there. `SubjectRebuild.test.ts`'s cases are untouched and still pass.
- **Commit:** `b54e15248`

**Total deviations:** 3 auto-fixed (2 Rule 3, 1 Rule 1). **Impact:** all of the plan's truths hold; the extra file is test support only.

## Issues Encountered

None.

## Known Stubs

None.

## Next Phase Readiness

- Plan 16 can drop the Next example's `useDevtoolsFeed` spread, its subject memo and `Dock.tsx` in favour of `<QadiDevtools url="/api" />`.
- AGENTS.md section 13b still says `react/` reaches `react` only and does not mention the new `@qadi/react` row. Plan 19 updates it.
- Gate 14 (`check-package-install.mjs`) was not run. Its sandbox already installs `@qadi/react`, so the packed wrapper's new peer should resolve there.

---
*Phase: QD-123-presets-and-production*
*Completed: 2026-12-07*

## Self-Check: PASSED
