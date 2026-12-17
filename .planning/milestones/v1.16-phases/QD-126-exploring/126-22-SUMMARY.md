---
phase: QD-126-exploring
plan: 22
subsystem: react
tags: [sandbox, imports-condition, provider, atom-registry, seed-rule, gate-14]

requires:
  - phase: QD-126-exploring
    provides: plan 21's #sandbox condition shape, the sandbox-dev-only rule and gate 14's check 3h, which this plan copies for @qadi/react
provides:
  - "@qadi/react imports[#sandbox]: lib/SandboxSeamLive.js under development, SandboxSeamOff.js under every other condition, types to the off module, bun's development and default to the source files; QadiProvider.tsx is the one file that names the specifier"
  - "SandboxSeam.ts (package-private types: SandboxSeam enter/leave/active, SandboxEntry, SandboxOverride, SandboxSlot, SandboxSlotOf, SandboxSeamBuild), SandboxSeamLive.ts (build qadi-sandbox-live, a slot per provider) and SandboxSeamOff.ts (build off, no slot)"
  - "the provider renders its guards from an override atom set in a registry of its own while one is set; guards keep their host read mounted and keep registering with the host's gate registry; the override ends on leave, on a subject id change and on unmount, each disposing its registry"
  - "ProvidedDevtoolsFeed.sandbox: SandboxSeam | undefined, undefined outside development; no export added to @qadi/react"
  - "gate 14 check 3i: the packed @qadi/react loads SandboxSeamOff.js alone by default and SandboxSeamLive.js alone under development, and no static closure of its entry point holds the sentinel"
  - "listHolds(holds, registered) published from @qadi/devtools (the orchestrator's autonomous decision for the Sandbox tab's hold list)"
affects: [QD-126 plans 23 to 26 and 32 to 36 (the Effect UI seam, the controller over both seams, the Sandbox tab and its hold list, the examples' production e2e, the AGENTS.md and ADR notes for #sandbox)]

requirements-completed: [DVEXR-03, DVEXR-04]

actuals:
  tokens: 137000
  tasks: 3
  commits: 3

plan_head_before: b9f09262c62909547ec4180201d768604b7712fb
plan_head_after: 7bb865a1dee47ab9dc1bc97ba137e397eced0b07

tech-stack:
  added: []
  patterns:
    - "a development-only slot chosen by a package imports condition, with a type-identical off module and one file that names the specifier (as #mount, #timeTravel and the island's #sandbox)"
    - "an override read from a registry that is not the context's through a one-atom external-store hook, called on every render so the hook order never depends on whether an override is set"
    - "a per-package #sandbox resolution in a vitest config that loads another package's source (a resolveId plugin keyed on the importer)"

key-files:
  created:
    - packages/react/src/SandboxSeam.ts
    - packages/react/src/SandboxSeamLive.ts
    - packages/react/src/SandboxSeamOff.ts
    - packages/react/test/SandboxSeam.test.tsx
    - packages/react/test/SandboxSeamOff.test.ts
    - packages/react/test/SandboxSeed.test.tsx
    - .changeset/react-sandbox-seam.md
  modified:
    - packages/react/package.json
    - packages/react/src/QadiProvider.tsx
    - packages/react/src/useGate.ts
    - packages/react/src/DevtoolsFeed.ts
    - packages/react/vitest.config.ts
    - packages/devtools-ui/vitest.config.ts
    - packages/devtools/src/index.ts
    - packages/devtools/test/surface.test.ts
    - scripts/check-package-install.mjs
    - spec/overview.md
    - spec/README.md
    - spec/traceability.md
    - spec/decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md
    - .planning/phases/QD-126-exploring/126-surface-expected.txt
    - .changeset/devtools-exploring.md

key-decisions:
  - "The override's change signal is a small external store on the slot read with useSyncExternalStore in the provider, not an atom read with useAtomValue: the library hook reads the context's registry (the host's), so an atom there would write a node into the host registry, and the provider cannot read the context it provides itself"
  - "A guard reads two registries while overriding: its host group through the library hook (kept mounted, so leaving re-asks nothing) and the override's group through useRegistryValue; the guard's registered identity keeps the host's atom, so registration is stable across enter and leave while the state it records is the one it renders"
  - "The slot's state is the closure of one slot per provider; leave, a subject id change and unmount all go through the one leave, and a second enter replaces and disposes the first; the registry is disposed after listeners are told, in a finally"
  - "useDecisionSuspense keeps reading the host's answer while an override is set: a suspending read cannot render two registries, and the plan names no suspending surface; every other guard kind reads through useGates and follows the override"
  - "ProvidedDevtoolsFeed.sandbox is a required member typed T | undefined, so a hand-built feed states it (the packed consumer's fixture now does)"
  - "listHolds is published from @qadi/devtools as a root value rather than carried on a model member: no public member holds the hold list, and the dock must not order it (INV-QD-478); decided autonomously on the orchestrator's carry note"

patterns-established:
  - "an override registry is probed through a layer that captures AtomRegistry and a read that throws once the registry is disposed: a node dropped for want of a reader proves nothing about disposal"

duration: 22min
completed: 2026-12-10
status: complete
---

# Phase 126 Plan 22: The React sandbox seam Summary

**`@qadi/react`'s provider decides its guards from an override atom set in a registry of its own, through a development-only `#sandbox` slot that production resolves to nothing, with every end path disposing the registry and a seed of the real subject never read, each proved by a test and by gate 14 under both conditions.**

## Performance

- **Duration:** 22 min
- **Started:** 2026-12-10T04:30:31Z
- **Completed:** 2026-12-10T04:53:00Z
- **Tasks:** 3
- **Files modified:** 22

## Accomplishments

- A guard on `hasRole("editor")` over a counting host layer renders the override's verdict after `enter`, the host's again after `leave`, with the host's evaluation count unmoved and the host's subject atom never written; the guard keeps registering with the host's gate registry, now in the override's state.
- Leave, a provider subject id change (a same-id attribute change keeps it), the provider's unmount and a second `enter` each dispose the override's registry; two providers hold two overrides.
- A hydrated allow of the real subject, a sandbox entered as that same subject with identical grants: the guard reads `Pending`, then the sandbox's own denial, and the seed's decision id never reaches it.
- `SandboxSeamOff.ts` answers no slot and a provider built with it puts `sandbox: undefined` on its feed; gate 14 (`node scripts/check-package-install.mjs`) check 3i proves the packed default loads the off module alone and `--conditions=development` the live one alone, and that no static closure of the entry point holds `qadi-sandbox-live`.
- `listHolds` is published (the orchestrator's autonomous decision), with its overview row, expected-surface line, ADR-QD-248 Surface entry, CCR-QD-568 row text, surface pin, packed-consumer call and changeset line.

## Task Commits

1. **Task 1: One guard decided by an override end to end** - `1c96f2961` (feat, tracer; verified end to end before expansion)
2. **Task 2: Every end path, the off module, the seed** - `476155675` (test)
3. **Task 3: Gate 14 under both conditions, the feed's row, the changeset, listHolds** - `7bb865a1d` (feat)

**Plan metadata:** the docs commit that carries this file, STATE.md and ROADMAP.md.

## Seen failing first

- Removing the provider's `leave` cleanup failed the subject-id and unmount tests (2 failed); removing the registry `dispose` failed four tests once the probe read a disposed registry (it passed all 8 while the probe counted layer finalizers, which also run when an idle node is dropped, so the probe was rewritten before the commit).
- Gate 14's first run failed on the packed consumer's hand-built `ProvidedDevtoolsFeed` (TS2741, `sandbox` missing); its probe 3i then passed on the rerun.
- The seed test reads `pending` and then `denied` where the host's seed said `allowed`, so a seed read for the sandbox subject shows as `allowed` and fails it; no mutation of that path was run.

## TDD note (Task 2)

The tracer commit built every end path (the slot's disposal, the provider's one cleanup, the off module), so Task 2's new tests passed on first run: there was no RED to commit, and the tests above were checked to be able to fail by the two mutations listed. This is recorded as `unexpected_green` for the RED step, deliberately, not as a missing step.

## Files Created/Modified

See the frontmatter. In short: three package-private slot modules and the provider, hook and feed edits in `packages/react/src`; three test files; `check-package-install.mjs` (check 3i, the consumer fixture, `listHolds`); the spec rows, traceability, ADR-QD-248 Surface entry and CCR-QD-568 row text; two changesets.

## Decisions Made

See `key-decisions`. The two that change a reading of the plan: the override's signal is an external store (not an atom), and `useDecisionSuspense` is not overridden.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `@qadi/devtools-ui`'s vitest config could not serve two `#sandbox` entries**
- **Found during:** Task 1 (the devtools-ui React tests failed once `QadiProvider.tsx` imported `#sandbox`)
- **Issue:** the suite loads `@qadi/react` source through an alias and aliased `#sandbox` to the island's own live module, so react's provider received the island's controller module and crashed
- **Fix:** a `resolveId` plugin in `packages/devtools-ui/vitest.config.ts` resolves `#sandbox` by importing package (react source gets `SandboxSeamLive.ts`, everything else the island's `SandboxLive.ts`)
- **Files modified:** `packages/devtools-ui/vitest.config.ts`
- **Verification:** `packages/devtools-ui/test/react` and `test/sandbox` pass; the whole devtools-ui suite (137 files, 1937 tests before; 195 files, 2918 tests with react) is green
- **Committed in:** `1c96f2961`

**2. [Rule 1 - Bug] Gate 14's packed consumer built a `ProvidedDevtoolsFeed` without `sandbox`**
- **Found during:** Task 3 (first gate 14 run)
- **Fix:** the fixture states `sandbox: undefined` and asserts it
- **Files modified:** `scripts/check-package-install.mjs`
- **Committed in:** `7bb865a1d`

### Plan departures

- **The override's signal is a store, not an atom** (see key-decisions): the plan's "an `Atom.make` of the override, read with `useAtomValue`" would put a control node in the host registry, which the plan's own truth 3 forbids.
- **Task 2's `SandboxSeamLive.ts` and `QadiProvider.tsx` edits** were already made in Task 1 (the provider's one cleanup and the slot's disposal are the tracer's), so Task 2 changed tests only.
- **The orchestrator's hold-list decision** (carry note naming this plan) is built here, in Task 3, though the plan's file list does not name `@qadi/devtools`: no public model member can carry the list, so `listHolds` is published by the reviewed edit the note describes, decided autonomously (surface compare below).

**Total deviations:** 2 auto-fixed (1 blocking, 1 bug), 3 plan departures, all recorded.

## Owner-approved expectation changes

- **Item (4):** `@qadi/react` gains an `imports` field and a development-conditioned module (`packages/react/package.json`).
- **Item (8) (a pre-phase fixture that only adds a planned member):** the packed consumer's `ProvidedDevtoolsFeed` literal in `scripts/check-package-install.mjs` gained `sandbox: undefined`; nothing was weakened. No test present at the phase base commit was changed otherwise.
- **Plan-directed update of a test written in this phase:** `packages/devtools-ui/vitest.config.ts`'s `#sandbox` alias, added by plan 21 in commit `c5de8bfe3`, became the importer-keyed plugin above.

## Issues Encountered

- A probe that counted the override layer's finalizers could not tell disposal from the idle removal of a node nothing reads, so it passed with the disposal removed; replaced by a layer that captures the override's `AtomRegistry` and a read that throws once it is disposed.

## Known Stubs

None. `SandboxSeam` has no change signal for the island (see below); it is an absent capability the next plan adds, not a stub in this plan's files.

## Threat Flags

None beyond the plan's register (T-126-85 to T-126-88): the feed's seam is the planned surface, development only. `useRegistryValue` reads only a registry the slot built.

## Gates run

- `pnpm vitest run --project react --project devtools-ui --maxWorkers=6`: 195 files, 2918 tests pass; the first-step full devtools-ui run was green before any change (137 files, 1937 tests).
- `pnpm exec tsc -b tsconfig.json` and `pnpm exec tsc -p tsconfig.test.json`: clean. `pnpm test:tstyche packages/react`, `packages/devtools` and `packages/devtools-ui`: pass.
- `node scripts/check-house-style.mjs` (no pipe): 1160 files clean. `pnpm lint`'s oxlint: only warnings in files this plan did not write (one in `check-package-install.mjs` line 969, older). `pnpm circular`: none.
- `node scripts/check-package-install.mjs` (gate 14): all 11 packages pack, resolve and authorize, including check 3i.
- `node scripts/check-api-surface.mjs`: 1361 exports documented. `node scripts/spec-revise.mjs --check`, `node scripts/check-dod-table.mjs`, `node scripts/check-devtools-claims.mjs`, `bash spec/scripts/verify-traceability.sh --strict` (PASS 21, FAIL 0): pass.
- Surface compare (`node scripts/surface-diff.mjs compare` against `126-surface-base.json`, both streams captured): no `KIND` or `ENTRY` line, and every difference is in `126-surface-expected.txt`; the only expected line not yet present is `@qadi/effect-ui sandboxSeamOf` (plan 23). `@qadi/react` shows no difference.
- Not run: `pnpm coverage` (the per-file figures for the new modules were not read; the three new test files drive every branch of the slot and the off module), `pnpm mutation`, the examples' e2e.

## Notes for later plans

- **Plan 23 (Effect UI seam):** copy check 3i (a probe file inside the installed package, plus a closure walk with `#sandbox` read as its default). `packages/devtools-ui/vitest.config.ts` now resolves `#sandbox` by importer; if the devtools-ui suite starts loading `@qadi/effect-ui` source through an alias, add that importer's branch there.
- **Plan 24 (controller over both seams):** the React seam is `enter({ layer, subject })` (synchronous, replaces an override), `leave()` and `active()`, on `ProvidedDevtoolsFeed.sandbox`. It has **no change signal**: an override ended by a subject id change or an unmount is learnt only by polling `active()`, so the "an end by a subject change is announced once" requirement needs a subscription (or an `onEnd` argument) added to the seam. A `Rechecking` hold needs the binding to re-ask the question; this seam exposes no re-ask yet. `QadiContextValue` is unchanged: the seam reaches the island through `useProvidedDevtoolsFeed` only.
- **Plan 24/25 (hold list):** `listHolds(holds, registered)` is now a root value of `@qadi/devtools`; the panel and controller should call it and not order holds themselves.
- **useDecisionSuspense** ignores the override (see decisions); say so in the Sandbox tab's copy or in BEH-QD-1034's note if a page uses it.
- **Plan 34:** the AGENTS.md section 13b, ADR-QD-242 and ADR-QD-245 notes for `#sandbox` are still owed; this plan wrote only ADR-QD-248's Surface line.

## Next Phase Readiness

Ready for plan 23. No blocker; the open items are the seam's missing change signal and re-ask, both named for plan 24.

## Self-Check: PASSED

All created files exist, the three commits are ancestors of HEAD, `git grep -n '"#sandbox"' -- packages/react/src` prints only `QadiProvider.tsx`, `grep sandbox packages/react/src/index.ts` prints nothing, and `SandboxSeamOff.js` appears in gate 14's probe expectation.

---
*Phase: QD-126-exploring*
*Completed: 2026-12-10*
