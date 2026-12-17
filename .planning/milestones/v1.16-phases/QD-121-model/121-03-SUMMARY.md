---
phase: QD-121-model
plan: 03
subsystem: core
tags: [gate-registry, core, house-style, api-surface, package-install]

requires:
  - phase: QD-121-model
    provides: "plan 01's ADR-QD-239 (the gate registry contract in core) and CCR-QD-538 (ccr-surface) from the id ledger"
provides:
  - "packages/core/src/GateRegistry.ts: the registry contract, store, ES-private writer slot, GatePolicy, GateBinding and gateKeyOf"
  - "eleven names exported from the @qadi/core root, each with an overview row and a packed-artifact probe"
  - "house-style rule gate-registry-leaf, and react-free-write-side repointed to GateRegistry.ts and GateWriter.ts"
  - "121-surface-base.json, the phase's before-surface"
affects: [QD-121 plans 04 (react re-points), 05 (devtools reads the contract), 08 (effect-ui registration), 20 (surface compare)]

requirements-completed: [DVMOD-05]

actuals:
  tokens: 77000
  tasks: 3
  commits: 3

plan_head_before: daebf570229ff83798c9b0f0842a84e795c595d4
plan_head_after: c854aa3804b84856d4072f49788a15a45094da58

tech-stack:
  added: []
  patterns:
    - "A registry owns its writer in an ES private slot, reached only through gateWriterFor; no module-scope table"
    - "A leaf module's import list is held three ways: a per-line allow-list, a whole-file text reading and a syntax-tree reading"

key-files:
  created:
    - packages/core/src/GateRegistry.ts
    - packages/core/test/GateRegistry.test.ts
    - packages/core/test/GateRegistry.store.test.ts
    - packages/core/test/GateRegistry.tst.ts
    - .planning/phases/QD-121-model/121-surface-base.json
    - .planning/phases/QD-121-model/121-03-base.sha
  modified:
    - packages/core/src/index.ts
    - packages/core/test/surface.test.ts
    - scripts/check-house-style.mjs
    - scripts/check-package-install.mjs
    - spec/overview.md
    - spec/README.md
    - AGENTS.md

key-decisions:
  - "gateKeyOf is the policy's eight-digit hash, a colon and the resource's canonical key, with the empty string for an absent resource; a test pins that canonicalKey never answers the empty string for a resource, so absent cannot equal any present resource"
  - "A reporter makeGateRegistry is handed is wrapped in a try/catch that drops what it throws, because core has no console; absent reporters report nothing"
  - "UNKEYABLE_HASH stays private to PolicyCatalog.ts; GateRegistry.ts keeps its own one-line copy, so PolicyCatalog's export list is unchanged"

duration: 35 min
completed: 2026-12-05
status: complete
---

# Phase QD-121 Plan 03: The gate registry contract in core Summary

**`@qadi/core` now exports the gate registry contract (`makeGateRegistry`, `gateWriterFor`, `gateKeyOf`, `GatePolicy` and seven types) from one leaf module, where a React body and an Effect UI reference to the same policy on the same resource join by one key; a new `gate-registry-leaf` rule holds the module's imports, and gates 13 and 14 pass.**

## Surface snapshot

`.planning/phases/QD-121-model/121-surface-base.json` was taken after `pnpm build` and before the first source edit: **`phase_base` = `daebf570229ff83798c9b0f0842a84e795c595d4`**, 1069 exports over 11 entries. Plan 20 diffs the surface and `packages/*/package.json` against it.

## Tasks and commits

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 (tracer) | `006027a2` | surface snapshot; `GateRegistry.ts`; barrel value and type groups; surface list; the tracer test (register a react body and an effect-ui ref, read both back, one key) |
| 2 | `327a72d3` | `GateRegistry.store.test.ts` (24 moved cases), key and containment cases, positive type pins; `gate-registry-leaf`, `react-free-write-side` repointed; AGENTS.md sections 9 and 13 |
| 3 | `c854aa38` | eleven `spec/overview.md` rows (Rev 1.199), CCR-QD-538 row (`spec/README.md` Rev 1.563), gate 14 probes and consumer |

## Store cases moved from react (title only, values unchanged)

The snapshot: "is the same reference until something changes", "is a new reference after a change", "starts empty". Subscribing: "tells a subscriber on register, update and unregister", "does not notify for an unchanged state", "stops telling a subscriber that unsubscribed", "a listener that throws makes none of register, update or unregister throw". A listener that throws is reported, once per registry: "onListenerThrew is told the first value thrown, once, however many listeners and changes throw", "a value that is not an Error, even undefined, is what onListenerThrew is told", "two registries each report their own first throw", "a registry whose listeners do not throw reports nothing". Interleaving: "an update firing after the matching unregister stays a no-op", "unregister still evicts after an update replaced the stored object (regression)", "unregister is idempotent", "a stale handle's update after a same-id re-registration does not touch the new entry", "re-registering an id after an unregister resurrects it cleanly", "of two updates, the last wins", "a stale handle's unregister after a newer same-id registration does not evict it". Scope and collisions: "two registries are independent", "disambiguates a colliding id and reports it once per id", "a disambiguated entry updates and unregisters under its own handle", "a hand-built registry has no writer", "a registry's writer is reachable by neither names nor symbols". The reference model: "instances() equals the model's live handles, and ids stay pairwise distinct".

Not moved (they test react's `DeveloperSignals` defaults and naming, owner approval row 14, applied in plan 04): the development-warning and production-silence cases, "an atom set's registry reports through onGateListenerThrew", the per-environment throwing-reporter cases, the two `console.warn` collision cases and the "a throwing collision reporter is named by the option it was passed through" block. React's file is untouched.

## Expectation changes

None. No existing test, expectation or pin was edited. The moved cases are new copies in core.

## Deviations from Plan

**1. [Rule 1 - Bug] The barrel's type group omits `GatePolicy`.**
- **Found during:** Task 1
- **Issue:** The plan lists `GatePolicy` in both the value group and the type group. `GatePolicy` is a value and a type under one name, so `export { GatePolicy }` already exports both meanings and a second `export type { GatePolicy }` is TS2300 (duplicate identifier).
- **Fix:** The value group names `GatePolicy`; the type group lists the other seven types. Gate 13 reads the built declarations and finds the name once, with its row.
- **Files modified:** `packages/core/src/index.ts`

**2. [Rule 3 - Blocking] The type group sits before the `GateState.ts` groups.**
- **Found during:** Task 1
- **Issue:** The plan says to add the groups after `GateState.ts`'s. The `named-barrel` rule orders groups by module path, and `./GateRegistry.ts` sorts before `./GateState.ts` (`R` before `S`).
- **Fix:** The new groups sit immediately before `GateState.ts`'s.
- **Files modified:** `packages/core/src/index.ts`

**3. [Rule 3 - Blocking] The syntax-tree scan block of `check-house-style.mjs` became a function.**
- **Found during:** Task 2
- **Issue:** The block was inline code bound to `signature-row-leaf`. A second leaf needs the same reading, and `scripts/lib/signature-leaf-scan.mjs` already takes no allow-set (the parent decides), so no change to the scan was needed.
- **Fix:** The block is `scanLeafSyntax({ rule, mayHold, plants, allowedText })`, called once for `signature-row-leaf` with its original predicate, plants and message text, and once for `gate-registry-leaf`. The text reader `signatureLeafReaches` is `leafReaches(source, allowed)` plus a one-line caller. `signature-row-leaf`'s behaviour is identical; the house-style run is clean before and after.
- **Files modified:** `scripts/check-house-style.mjs`

**4. Acceptance criterion 4 of task 1 counts import lines.** `grep -v '^\s*//\|^\s*\*' GateRegistry.ts | grep -c "switch (\| as \|: any\|\bany\b"` prints 4 because the four `import * as X from "effect/X"` lines contain ` as `. The file holds no `switch`, `any` or type assertion (checked by hand with `import` lines excluded).

**5. The gate-14 consumer builds its writer through a guard.** The first probe version annotated `GateWriter | undefined`, which the guard does not count as a declared value of `GateWriter`; the consumer now narrows with a `throw` and annotates `GateWriter` and `GateHandle` directly.

**Total deviations:** 3 auto-fixed (1 bug, 2 blocking), 2 notes. **Impact:** none on scope or behaviour.

## Verification

All pass at `c854aa38`: `pnpm vitest run --project core` (114 files, 4408 tests), `pnpm test:tstyche` (107 files, both passes), `pnpm typecheck`, `pnpm lint` (no errors), `pnpm circular`, `node scripts/check-house-style.mjs` (759 files clean, with the new self-tests), `pnpm spec:api` (1075 exports documented), `pnpm spec:package` (10 packages, 625 runtime exports), `node scripts/spec-revise.mjs --check`, `bash spec/scripts/verify-traceability.sh --strict` (21 pass), `node scripts/check-dod-table.mjs`, `node scripts/check-doc-examples.mjs`. `git diff <base> -- pnpm-lock.yaml` is empty and no package.json changed. A planted `import { walk } from "./Walk.ts"` in `GateRegistry.ts` and a planted core importer of `./GateRegistry.ts` were each refused (reverted, not committed).

`pnpm check` and `pnpm check:pr` were not run; plan 20 runs `check:pr`.

## Known Stubs

None.

## Threat Flags

None. T-121-05 is accepted and pinned (`gateWriterFor` answers `undefined` for `{}`, `[]`, a function and a spread copy of a real registry). T-121-06 is mitigated by the `contained` reporter wrapper, pinned by "leaves register, update and unregister not throwing, and the writes standing" and "reports nothing by default, whatever collides or throws". T-121-07 is mitigated by `gateKeyOf` answering `none` for an unkeyable policy or resource, pinned for a `#00000000` ref, a body with a function value, a function-valued resource and a cyclic one. T-121-SC: nothing installed.

## Self-Check: PASSED

- `packages/core/src/GateRegistry.ts`, the three test files and `121-surface-base.json` (with `phase_base` and `head`) exist.
- Commits `006027a2`, `327a72d3` and `c854aa38` are ancestors of HEAD; `git rev-list --count` from the base is 3.
- Every `it(` title in `GateRegistry.store.test.ts` appears verbatim in react's file.
- `buildGateRegistry` and `GateRenderState` appear nowhere in `packages/core/src/index.ts`; `packages/react/src` and `packages/devtools/src` are unchanged.
