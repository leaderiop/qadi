---
phase: QD-122-dock-island
plan: 12
subsystem: devtools-ui
tags: [island, house-style, import-rule, gate-13, gate-14, peer-range, named-barrel, public-package]

requires:
  - phase: QD-122-dock-island
    provides: "the private @qadi/devtools-ui package, its root barrel in NAMED_BARRELS and the Options types (plan 08); ADR-QD-242 and the ledger ids (plan 01)"
provides:
  - "devtools-ui-imports: a syntax-tree rule over packages/devtools-ui/{src,test} with six directory rows, 39 plants and an empty-walk and scan-failure check"
  - "packages/devtools/src/ in effect-ui-imports' sibling list, so the headless model reaches no effect/ui*"
  - "@qadi/devtools-ui public: surface.test.ts, surface.tst.ts, an overview section, a code-fence path, gate 13 and gate 14 coverage"
  - "gate 14's peer-range probe and its TYPES_ONLY_ROOTS list"
affects: [QD-122 plan 17 (adds the renderer row and mountDevtools, which removes the TYPES_ONLY_ROOTS entry), plan 24 (the renderer row's plants), plan 25 (./react and ./effect-ui entry points), plan 35 (AGENTS.md section 13b)]

actuals:
  tokens: 24000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "a row table sorted longest prefix first, so first-match-wins is the most specific row by construction"
    - "a test is held to the row of the source directory it sits beside, plus the testing modules and @testing-library/react"
    - "an exemption list checked in both directions (TYPES_ONLY_ROOTS), as the repository's budgets are"

key-files:
  created:
    - packages/devtools-ui/test/surface.test.ts
    - packages/devtools-ui/test/surface.tst.ts
    - .planning/phases/QD-122-dock-island/122-12-base.sha
  modified:
    - scripts/check-house-style.mjs
    - scripts/check-package-install.mjs
    - scripts/lib/extract-code-fences.mjs
    - packages/devtools-ui/package.json
    - spec/overview.md
    - spec/README.md
    - spec/decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md

key-decisions:
  - "The rule reads the island's directories through one sorted row table; the general src row also covers src/dock/ until plan 17 adds the renderer row, so no renderer code can land before the verdict"
  - "gate 14 lists @qadi/devtools-ui in TYPES_ONLY_ROOTS: its root has no runtime value until the mount is named, and check 3 refuses a root with none; the list fails in both directions"
  - "gate 14's link() falls back to the declaring package's own node_modules, because react-dom is declared by the island alone and is not at the repository root"
  - "The peer-range probe passes when the island's peer range is a plain ~X.Y.Z that admits the effect the sandbox resolved; its reading runs against seven planted cases first"

requirements-completed: []

duration: 35 min
completed: 2026-12-06
plan_head_before: 38615eea803639386d97b6be4a1fee60ff56bcd5
plan_head_after: 26fe45da21ede80477bd2dcb23a494bd00dfc664
commits: 3
status: complete
---

# Phase QD-122 Plan 12: The island's closed import set and its public gates Summary

**`devtools-ui-imports` closes the island's import set from the syntax tree (state and lens reach neither React nor `effect/ui*`, the React wrapper reaches `react` only, the Effect UI wrapper `effect/ui` only) with 39 plants, and `@qadi/devtools-ui` is now public, documented, packed, installed and peer-range probed by gates 13 and 14.**

## Accomplishments

- **Task 1 (tracer):** the rule, its row table, the scratch-copy self-test, the empty-walk and `[devtools-ui-imports-scan]` failures, with the `src/state/` row and two plants. A bare `react` import appended to `packages/devtools-ui/src/state/Shell.ts` made `node scripts/check-house-style.mjs` exit 1 with `packages/devtools-ui/src/state/Shell.ts:249  [devtools-ui-imports] import of \`react\`: this directory reaches no react*, no effect/ui*`; reverted, and the tree is clean again.
- **Task 2:** every non-renderer row, the sibling list, and the plants.
- **Task 3:** barrel, surface tests, overview section, gates 13 and 14, the probe, the ADR section, and `private` removed.

## Rows of `DEVTOOLS_UI_ROWS` (longest prefix first)

| Prefix | Reaches | Refused |
| ------ | ------- | ------- |
| `src/state/` | neither family | any `react`, `react-dom` or path under either; any `effect/ui*` |
| `src/lens/` | neither family | as `src/state/` |
| `src/react/` | `react` only of its family | `react-dom*`, `react/*`; any `effect/ui*` |
| `src/effect-ui/` | `effect/ui` only of its family | `effect/ui/*`; any `react*` |
| `src/` (also `src/dock/`) | neither family | as `src/state/` |
| `test/` | the row of the mirrored `src/` directory, plus `effect/ui/testing`, `effect/ui/html/testing`, `@testing-library/react` | as that row, minus those three |

A non-literal specifier is refused in every row. A file outside every row (`spike/`) is not judged.

## Plants (expected outcome)

- state: `useState` from `react` (refused); `import type` of `react` (refused); `react-dom/server` (refused); `effect/ui` (refused); `export … from` `react` (refused); `from` and `"react"` on two lines (refused); `require("react")` (refused); `import("react")` type (refused); triple-slash `react` reference (refused); `effect/Effect` namespace import (allowed); `effect/uikit` (allowed, adjacency); a file with only `export const none = 1;` (allowed, empty); a comment and a string naming `react` (allowed); `react-is` (allowed); `import(name)` (refused).
- lens: `react` (refused); `effect/ui` (refused); `effect/Effect` (allowed).
- react: `react` (allowed); `react-dom/server` (refused, adjacency); `react-dom` (refused); `effect/ui` (refused); `import(name)` (refused).
- effect-ui: `effect/ui` (allowed); `effect/ui/kit` (refused); `react` (refused); `import(name)` (refused).
- src general: `react` (refused); `effect/ui` (refused, ordering twin of the effect-ui allow); `import(name)` (refused); `react` and `effect/ui` in `src/dock/` (refused).
- ordering: `react` in `src/state/P.ts` refused although the `src/react/` row allows it; `effect/ui` allowed in `src/effect-ui/` and refused in `src/`.
- test: `effect/ui/testing`, `effect/ui/html/testing` and `@testing-library/react` (allowed); `effect/ui/html` (refused); `react` in `test/state/` (refused) and in `test/react/` (allowed); `import(name)` (refused).
- sibling: `import type { Query } from "effect/ui"` in `packages/devtools/src/P.ts` (refused).

## Peer-range probe, printed by `pnpm spec:package`

```
@qadi/devtools-ui peer effect ~4.2.0
@qadi/devtools peer effect ^4.0.0
package-install: 11 package(s) pack, resolve and authorize (671 runtime export(s))
```

The installed `effect` is 4.2.0. The result and the reason the separate package stands are in ADR-QD-242's new "Peer-range probe" section (Rev 1.2). `private` is removed: `node -e 'process.exit(require("./packages/devtools-ui/package.json").private === undefined ? 0 : 1)'` exits 0.

## Verification (repo-wide, exit codes)

| Command | Exit |
| ------- | ---- |
| `pnpm typecheck` | 0 |
| `pnpm exec vitest run` (10106 tests) | 0 |
| `pnpm test:tstyche` (108 files, both passes) | 0 |
| `node scripts/check-house-style.mjs` (833 files clean) | 0 |

Also 0: `pnpm vitest run --project devtools-ui`, `pnpm lint`, `pnpm circular`, `pnpm spec:api` (1155 exports, 11 packages), `pnpm spec:package`, `pnpm spec:gates`, `pnpm spec:claims`, `node scripts/check-doc-examples.mjs` (126 blocks), `node scripts/spec-revise.mjs --check` and `verify-traceability.sh --strict` (PASS 21). T-122-SC: `git diff 38615eea8 -- pnpm-lock.yaml` adds no `resolution: {integrity` line.

## Deviations from Plan

**1. [Rule 3 - Blocking] gate 14 refused a root with no runtime value.**
- **Found during:** Task 3. Check 3 fails a package whose import "provided no runtime exports", and the island's root names types only until plan 17 names `mountDevtools`.
- **Fix:** `TYPES_ONLY_ROOTS`, one entry with its reason, checked in both directions (a root that gains a value fails until it leaves the list), the repository's budget discipline. No existing check was relaxed for any other package.
- **Files:** `scripts/check-package-install.mjs`. **Commit:** 26fe45da2.

**2. [Rule 3 - Blocking] the sandbox could not resolve `react-dom`.**
- **Found during:** Task 3. `link()` reads only the repository root's `node_modules`, and `react-dom` is hoisted nowhere because only the island declares it.
- **Fix:** `link()` falls back to the declaring package's own `node_modules`. **Files:** `scripts/check-package-install.mjs`. **Commit:** 26fe45da2.

**3. The root row in the "Entry points" table was not added.** Gate 13 refuses a row for a package's root (`"Entry points" lists @qadi/devtools-ui, which no package.json exports`): the table lists non-root entry points only, as its own text says ("the root `.`, and the subpaths named here"). The root is documented by the new `### \`@qadi/devtools-ui\`` section and the Packages table. Plan 25 adds `./react` and `./effect-ui` rows when those subpaths exist. Relaxing the gate was not an option.

**4. The barrel's `NAMED_BARRELS` entry already existed** (plan 08 added it), so Task 3's first edit was a no-op; its planted barrel self-tests already cover it.

## Known Stubs

None. The surface test's value list is empty by design and says why.

## Threat Flags

None. T-122-29 is mitigated by the syntax-tree reading, the non-literal refusal, the empty-walk and scan-failure checks and the plants; T-122-30 by the tilde range and the probe; T-122-31 by gate 14's check 3c, which ran over 304 packed declaration files and found no escape.

## Self-Check: PASSED

- Files exist: `packages/devtools-ui/test/surface.test.ts`, `packages/devtools-ui/test/surface.tst.ts`, `.planning/phases/QD-122-dock-island/122-12-base.sha`.
- Commits `37f51ed28`, `b11eb1b41` and `26fe45da2` are ancestors of HEAD; `git rev-list --count 38615eea8..26fe45da2` prints 3.
