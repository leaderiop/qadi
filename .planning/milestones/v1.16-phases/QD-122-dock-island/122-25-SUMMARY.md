---
phase: QD-122-dock-island
plan: 25
subsystem: devtools-ui
tags: [wrapper, react, effect-ui, mount, entry-points, gate-13, gate-14, host-kinds, house-style]

requires:
  - phase: QD-122-dock-island
    provides: "mountDevtools (plan 17), the devtools-ui-imports rule and its renderer row (plans 12, 17, 24), the BEH ids reserved by plan 01 (BEH-QD-955, BEH-QD-956)"
provides:
  - "@qadi/devtools-ui/react: QadiDevtools and QadiDevtoolsProps, a thin React wrapper over mountDevtools"
  - "@qadi/devtools-ui/effect-ui: devtoolsMount, an effect/ui Mount over mountDevtools"
  - "the host-kinds invariant test: every host kind mounts through mountDevtools, and each wrapper imports only its framework, the one mount and the option types"
  - "the Mount canary, and the test rows of devtools-ui-imports for test/react, test/effect-ui and test/host-kinds"
  - "both subpaths in gate 13 (overview Entry points and export rows), gate 14 (a .tsx and a .ts consumer) and the doc-fence map"
affects: [QD-122 plan 30 (documents devtoolsMount's shape), plan 35 (AGENTS.md section 13b)]

key-files:
  created:
    - packages/devtools-ui/src/react/QadiDevtools.tsx
    - packages/devtools-ui/src/react/index.ts
    - packages/devtools-ui/src/effect-ui/DevtoolsMount.ts
    - packages/devtools-ui/src/effect-ui/index.ts
    - packages/devtools-ui/test/react/QadiDevtools.test.tsx
    - packages/devtools-ui/test/effect-ui/DevtoolsMount.test.ts
    - packages/devtools-ui/test/effect-ui/Mount.canary.test.ts
    - packages/devtools-ui/test/effect-ui/support.ts
    - packages/devtools-ui/test/host-kinds/HostKinds.test.tsx
    - .planning/phases/QD-122-dock-island/122-25-base.sha
  modified:
    - packages/devtools-ui/package.json
    - packages/devtools-ui/test/surface.test.ts
    - packages/devtools-ui/test/surface.tst.ts
    - scripts/check-house-style.mjs
    - scripts/check-package-install.mjs
    - scripts/lib/extract-code-fences.mjs
    - spec/overview.md
    - vitest.config.ts

key-decisions:
  - "devtoolsMount is the Mount.Factory itself, issued as devtoolsMount({ options }) with options declared as one guarded arg (Schema.declare over Predicate.isObject) and compared by identity, not a factory over closed-over options"
  - "The static host-kinds check reads imports by running scripts/lib/signature-leaf-scan.mjs as a child process, because typescript 7 has no in-process parse a test can call"
  - "Tests in test/react, test/effect-ui and test/host-kinds are held to their own rows, which the test extras do not widen; no other test directory gains the host-kinds union"

patterns-established:
  - "A wrapper over the island is one file that imports its framework, ../MountDevtools.ts and type-only ../Options.ts, and the host-kinds test fails on any other reach"

metrics:
  duration: "about 70 minutes"
  completed: 2026-12-06

actuals:
  tokens: 40000
  tasks: 3
  commits: 4

status: complete
commits: 4
plan_head_before: 0d140fe011d79ec45762611ba5882e36e56e021e
plan_head_after: aedd798625eeb50137d2ad913578bfd0ed919139
---

# Phase QD-122 Plan 25: The two thin wrappers and the host-kinds invariant Summary

**`<QadiDevtools>` (React, `@qadi/devtools-ui/react`) and `devtoolsMount` (an `effect/ui` `Mount`, `@qadi/devtools-ui/effect-ui`) each only forward to `mountDevtools`, and a host-kinds test proves a plain mount, a React render and an Effect UI element all go through the one mount record.**

The plan is renderer-agnostic. The verdict is `react` and `effect-ui` is struck for the dock's own renderer, but both wrappers are written: a host picks its framework, and the dock inside is the same one.

## What was built

**`QadiDevtools`** (`src/react/QadiDevtools.tsx`, `"use client"`): renders one `div`, sets `display: contents` with `style.setProperty`, mounts in a layout effect with an empty dependency list and returns the handle's `unmount` as its cleanup, and configures in an effect keyed on the props. No state (`grep -c useState` prints 0). Two refs hold the props the island was last handed and the latest props, so a remount (StrictMode, `Activity`) reads the props of now and a render that changed nothing configures nothing.

**`devtoolsMount`** (`src/effect-ui/DevtoolsMount.ts`), the shape and why. `Mount.make("QadiDevtools", { args: { options } }, run)` with `options` declared as `Schema.declare((u): u is MountDevtoolsOptions => Predicate.isObject(u))`. The framework's own guidance for args that are callbacks or registries is a declared schema compared by identity, which `MountDevtoolsOptions` is (it holds `onInvalidate`, a source, a registry). So no closure-factory was needed: `devtoolsMount` is the `Mount.Factory`, issued as `devtoolsMount({ options })` and given to `h.div.onMount(...)`. A test can name it with `expectMount(devtoolsMount({ options }))`, which a closure-factory would also allow but with an arg the log could not show. The body acquires `mountDevtools(node, options)` with `Effect.acquireRelease` (release `unmount`) and runs `Stream.runForEach(changes, ...)`, skipping the arg identical to the one last applied (`changes` starts a reader with the args of now). It ends in `Component.noop`. `Mount.make` types the body's requirement as `Scope`, so the body is `Effect.scoped`: interruption on the element's scope closing releases it. Plan 30 documents this shape.

**Gates and entry points.** `exports` gained `./react` and `./effect-ui` in the root's shape; both barrels are in `NAMED_BARRELS` and the coverage `exclude` list; `spec/overview.md` has two Entry points rows and three export rows (revision 1.219, citing BEH-QD-955 and BEH-QD-956); `extract-code-fences.mjs` maps both subpaths.

**Gate 14 consumer lines added** (`scripts/check-package-install.mjs`, after `consumer.ts` is written; both type-check against the packed declarations through the sandbox tsconfig, which gained `jsx: "react-jsx"` and two entries in `files`):

- `consumer-react.tsx`: `import { QadiDevtools } from "@qadi/devtools-ui/react"`, `QadiDevtoolsProps` assigned from and back to `MountDevtoolsOptions`, then `<QadiDevtools {...back} />` and `<QadiDevtools />`.
- `consumer-effect-ui.ts`: `import { devtoolsMount } from "@qadi/devtools-ui/effect-ui"`, an `Html.component` whose view is `h.div.onMount(devtoolsMount({ options }))`.

Both were proven to fail: a bad `placement` and `options: 3` each produced a type error and exit 1, then were restored.

**The `devtools-ui-imports` test rows.** `test/react/` reaches the React family and `@testing-library/react` and no `effect/ui*`; `test/effect-ui/` reaches `effect/ui`, `effect/ui/testing`, `effect/ui/html` and `effect/ui/html/testing` and no React; `test/host-kinds/` reaches `react`, `react-dom/client`, `@testing-library/react` and those four modules, and nothing else. A test in one of the three is held to its row alone (the test extras do not widen it). Sixteen new plants cover each row in both directions, including the union refused in `test/state/` and in `test/dock/`.

## Tests

| File | Cases |
| ---- | ----- |
| `test/react/QadiDevtools.test.tsx` | one host with an open root and `display: contents`; a changed prop reaches the model (rows 1 to 2); unmount removes the host and the element mounts again; StrictMode ends with one host; a second mount is refused |
| `test/effect-ui/DevtoolsMount.test.ts` | one host after commit; a changed arg reaches the model; scope close removes the host; a second mount is refused |
| `test/effect-ui/Mount.canary.test.ts` | body runs with the node connected, `changes` starts with the args of now and carries a change, the body's scope releases on scope close |
| `test/host-kinds/HostKinds.test.tsx` | one case per host kind (plain, React, Effect UI), one static case per wrapper, and a plant proving the reading sees a stray reach |

Mutation checks: dropping the `configure` forward failed the React and the Effect UI "changed prop" cases; dropping the `unmount` release failed the Effect UI scope-close case. Both were restored.

## Verification

| Command | Exit |
| ------- | ---- |
| `pnpm typecheck` | 0 |
| `pnpm exec vitest run` (479 files, 10,843 tests) | 0 |
| `pnpm test:tstyche` | 0 |
| `node scripts/check-house-style.mjs` | 0 |
| `pnpm spec:api` | 0 |
| `pnpm spec:package` | 0 |
| `pnpm test:bdd` | 0 |
| `pnpm lint`, `pnpm circular`, `pnpm build` | 0 each |
| `node scripts/check-doc-examples.mjs`, `node scripts/spec-revise.mjs --check`, `bash spec/scripts/verify-traceability.sh --strict` | 0 each |
| `pnpm vitest run --project devtools-ui` (76 files, 1,015 tests) | 0 |

`git diff --stat -- pnpm-lock.yaml` is empty. No package was installed.

## Deviations from Plan

**1. [Rule 3 - Blocking] The named `effect/ui` import exemption now covers `packages/devtools-ui/`.** `no-named-effect-submodule-import` exempted `effect/ui` and `effect/ui/testing` for `packages/effect-ui/` alone, so the wrapper's `import { Mount } from "effect/ui"` (the form AGENTS.md section 1 states for the guide) was refused. The exemption is the same two specifiers and now two package roots, with four new plants (devtools-ui allowed for both, `effect/ui/html` and `effect/Effect` still refused there). `effect/ui/html` is namespace-imported in the tests, as `@qadi/effect-ui`'s hydration tests do. Commit `ecf27a8a5`.

**2. [Rule 3 - Blocking] `mountDevtools`'s wrapper body is `Effect.scoped`.** `Mount.make` infers the body's requirement as `Scope`, so the factory could not be given to `onMount` until the body supplied its own scope. Interruption on the element's scope closing releases it, which the canary and the scope-close test pin.

**3. [Rule 3 - Blocking] The static check runs the scan as a child process.** The plan's static case reads imports from a syntax tree; the installed `typescript` is 7.0.2, whose only API is the unstable out-of-process one, so the test runs `scripts/lib/signature-leaf-scan.mjs` over a scratch copy of each wrapper, as the house-style rules do. It carries a plant showing the reading flags a stray reach, so an empty answer cannot be the scan failing.

**4. Interpretation: the wrapper's allowed-import set.** The plan lists `effect/Effect` for the acquire; `DevtoolsMount.ts` also imports `effect/Predicate` (the guard), `effect/Schema` (`Schema.declare`) and `effect/Stream` (`changes`). The static case allows exactly those five effect specifiers and still refuses any other reach.

**5. Interpretation: the Task 1 commit holds the test rows for `test/effect-ui` and `test/host-kinds`.** The plan puts them in Task 2, but they are one table in one rule, so adding all three rows once kept the rule consistent; the `src/effect-ui` barrel and coverage-exclude entries stayed in Task 2, since a listed barrel that does not exist fails `named-barrel`.

**6. Interpretation: gate 14 type-checks the wrappers and does not run them.** The plan asks for a type-checked consumer of each wrapper; a run needs a React or an Effect UI host, and check 3d already runs the one mount both wrappers forward to. A wrapper run would be a new heavy probe the plan does not ask for.

## Known Stubs

None.

## Threat Flags

None new. T-122-57: the host-kinds test proves each wrapper goes through the same mount record and imports only `mountDevtools` and option types. T-122-58: layout-effect mount with cleanup and the `WeakMap` refusal; StrictMode ends with one host (tested). T-122-59: the two wrappers are separate subpaths with closed test and source rows, and gate 14 type-checks each consumer. T-122-SC: lockfile diff empty.

## Self-Check: PASSED

- Files: `QadiDevtools.tsx`, `src/react/index.ts`, `DevtoolsMount.ts`, `src/effect-ui/index.ts`, `HostKinds.test.tsx`, `Mount.canary.test.ts`, `122-25-base.sha` exist.
- Commits `09d96812a`, `ecf27a8a5`, `e8fb50576` and `aedd79862` are ancestors of HEAD.
