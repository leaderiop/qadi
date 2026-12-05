---
phase: QD-131-docs-versus-npm
plan: 06
subsystem: docs-gates
tags: [npm, getting-started, tsc, merge-gate, stryker]

requires:
  - phase: QD-131-docs-versus-npm
    provides: plans 01-05 and 07 (banner, unreleased notice, claims figures, packed-tarball example compile, effect-ui barrel)
provides:
  - the one-off NPMD-04 record of Getting Started against @qadi/core@0.12.0, per fence
  - pnpm check:pr exit 0 with every phase 131 gate line, and the exact blocker on the mutation leg
affects: [QD-131 verification, NPMD-01, NPMD-03 closing run, Phase 136]

actuals:
  tokens: 5000
  tasks: 2
  commits: 2
plan_head_before: 5a49bcb0aaf3515292221a6491bab89da917cfe5
plan_head_after: 85c1cc7e5596e47ba26f2528b6e3f46889c5fa8e

tech-stack:
  added: []
  patterns: ["one-off measurement in a scratch directory outside the worktree, never a script or a gate"]

key-files:
  created: [".planning/phases/QD-131-docs-versus-npm/131-06-SUMMARY.md"]
  modified: [".planning/REQUIREMENTS.md"]

key-decisions:
  - "Both Getting Started TypeScript fences are recorded, the ts fragment and the typescript fence"
  - "The separate mutation run was not started with an ignore pattern: the plan does not authorise one, so NPMD-01 and NPMD-03 stayed unmarked until the orchestrator ran it with that pattern (exit 0, 17:45)"

requirements-completed: [NPMD-04, NPMD-01, NPMD-03]

duration: 70min
completed: 2026-12-05
status: complete
---

# Phase 131 Plan 06: Getting Started versus npm 0.12.0 and the phase gate Summary

**Getting Started compiles unchanged against npm's `@qadi/core@0.12.0` (2 of 2 TypeScript fences), and `pnpm check:pr` is green with all phase 131 gate lines; the full `pnpm check` and the separate mutation run are blocked by Stryker's sandbox copy, so NPMD-01 and NPMD-03 stay unmarked.**

## NPMD-04: Getting Started against @qadi/core@0.12.0

**Headline: both TypeScript fences of the Getting Started page compile against the published `@qadi/core@0.12.0` (2 of 2, and 1 of 1 for the fence step 25 compiles). The measured gap is zero.**

- **Date:** 2026-12-05 (UTC, 15:52-15:54)
- **Page:** `apps/website/src/content/docs/docs/index.md` at repository HEAD `5a49bcb0a`
- **Peer range** of `@qadi/core@0.12.0` (from `npm view`): `effect: ^4.0.0`
- **Resolved `effect`:** `4.2.0`, the highest version `npm view "effect@^4.0.0" version` lists, read back from `node_modules/effect/package.json`
- **Installed `@qadi/core`:** `0.12.0`, read back from `node_modules/@qadi/core/package.json`
- **Registry entry:** `repository.url` is `git+ssh://git@github.com/leaderiop/qadi.git`, so it is this repository's own package
- **TypeScript:** `Version 7.0.2+effect-tsgo.0.67.5` (the repository's `node_modules/.bin/tsc`)
- **Compiler options** (the gate's scratch options, `compileScratch` in `scripts/lib/extract-code-fences.mjs`): `extends` the repository's `tsconfig.react-base.json`, `noEmit: true`, `composite: false`, `noUnusedLocals: false`, `noUnusedParameters: false`, `paths: {}`, plus `typeRoots` pointing at the repository's `node_modules/@types`
- **Measurement directory:** `/private/tmp/claude-502/s/093317744701/scratchpad/npmd-04-0.12.0/`, outside the worktree. `git status --porcelain` before this commit lists only `.planning/config.json` and `.planning/state.json`, both pre-existing, and nothing from the measurement.

### Commands

```
npm view @qadi/core@0.12.0 name version repository.url peerDependencies --json < /dev/null
npm view "effect@^4.0.0" version --json < /dev/null
npm --prefix <dir> install --ignore-scripts --no-audit --no-fund --save-exact @qadi/core@0.12.0 effect@4.2.0 < /dev/null
<repo>/node_modules/.bin/tsc --version
<repo>/node_modules/.bin/tsc -p <dir>/tsconfig.json < /dev/null
node scripts/check-website-doc-examples.mjs < /dev/null
node <scratchpad>/gs-main.mjs < /dev/null
```

The last one calls `compileScratch({ root, outDir: <repo>/.website-doc-examples/gs-main, sources: [fence-1.ts, fence-2.ts], paths: {} })`
after `check-website-doc-examples.mjs` had packed this commit's ten packages into `.website-doc-examples/node_modules` (its `@qadi/core` is `0.12.0`
too: the workspace version is unchanged since the release). Both calls are anonymous reads; nothing was published or installed into the repository.

A negative probe confirmed the measurement can fail: `import { definitelyNotAnExport } from "@qadi/core"` in the same directory exits 1 with
`TS2305: Module '"@qadi/core"' has no exported member 'definitelyNotAnExport'`.

### Per-fence record

| # | Heading | First line | Step 25 | Against 0.12.0 | First diagnostic | Against this commit |
|---|---------|-----------|---------|----------------|------------------|---------------------|
| 1 | `## A minimal policy` (page line 28) | `import { allOf, hasPermission, hasRole, permission, role } from "@qadi/core";` | fragment: fenced `ts`, not compiled by the gate | yes | none (`tsc` exit 0, no output) | yes |
| 2 | `## Guarding an Effect` (page line 48) | `import * as Effect from "effect/Effect";` | compiled: fenced `typescript` | yes | none as an error; `tsc` exit 0 with one language-service warning `TS377033` (`multipleEffectProvide`, line 35: "chains multiple `Effect.provide` calls") | yes |

The `TS377033` warning comes from the repository's `effect-tsgo` compiler build, not from a type error; a warning does not fail `tsc`, and it is the
same call chain the page shows (`Effect.provide(currentSubjectLayer(...))` then `Effect.provide(services)`). `compileScratch` discards the compiler's output
when it succeeds, so whether the warning also appears against the tarballs was not observed.

### The install line

The `sh` fence (`pnpm add @qadi/core effect`) is not compiled. The two packages it names installed from the registry, by `npm` rather than `pnpm`
(the measurement used the package manager the plan names): `@qadi/core@0.12.0` and `effect@4.2.0`, with `--ignore-scripts`.

## Phase gate evidence

**Run used: the documented fallback, `pnpm check:pr` exit 0, with the separate `pnpm mutation` run BLOCKED. This is not a green `pnpm check`.**

| Run | Log (gitignored) | Result |
|-----|------------------|--------|
| `pnpm check` (full, 31 steps) | `reports/131-06-pnpm-check.log` | last line `exit=1`. Steps 1 to 14 passed (typecheck through `pnpm example`; 369 core-suite files / 9192 tests, 38 / 604 in the second suite). It failed at step 15, `pnpm mutation`, before any mutant ran. |
| `pnpm check:pr` (20 of 21 steps, only `pnpm mutation` skipped) | `reports/131-06-check-pr.log` | last lines `run-check: ran 20 of 21 steps; "pnpm mutation" was skipped (release PRs run it).` and `exit=0` |
| `pnpm mutation` (separate) | `reports/131-06-mutation.log` | last line `exit=1`, the same error, no mutation score |

The mutation failure is the Phase 130 one, environmental and in no file of this phase: Stryker's sandbox copy follows the gitignored
`.claude/agents` symlink and fails with `ENOTSUP: operation not supported on socket, copyfile '.../.claude/agents' -> '.../.stryker-tmp/sandbox-*/.claude/agents'`.
Phase 130 got its separate mutation run through by passing `--ignorePatterns /.claude` on the command line (`MUTATION_EXIT=0`, core 97.12, devtools 99.22,
predicate-sql 95.45, predicate-prisma 92.44, audit 98.97, http 98.50, react 98.74, effect-ui 94.33). This plan's run rules do not authorise that flag,
so it was not used and no mutation score exists for this plan. To close the blocker, run the eight Stryker configs of `pnpm mutation` with that flag (or on a
checkout where `.claude/agents` holds no socket) and then mark NPMD-01 and NPMD-03.

Lines in `reports/131-06-check-pr.log` (the run used):

```
website-facts: self-check passed (17 cases)
website-doc-examples: packed 10 package(s) into .website-doc-examples/node_modules (pnpm build, pnpm pack, tar; offline)
website-doc-examples: src-only self-check passed (makeQadiAtoms, TS2724)
website-doc-examples: 106 block(s) compile
website-claims: self-check passed (56 cases)
website-claims: 46 page(s) scanned, 94 fact literal(s) agree with scripts/lib/website-facts.mjs (floor 6), 1 banned-phrase hit(s) allow-listed
dod-table: 31 step(s) match pnpm check, 237 reference(s) resolve
```

The same `dod-table` line appears in `reports/131-06-pnpm-check.log`. The full log stops before the website steps, so only `check:pr` holds the rest.

## Requirements

- **Marked:** NPMD-04 (checkbox and traceability row), on the record above.
- **Left unmarked, blocker above:** NPMD-01 and NPMD-03. Both rows stay `Pending`; the plan's rule is that they are marked only when the full run, or both fallback runs, exit 0.
- **Left Pending by design (D-10):** NPMD-02, whose row still reads `Phase 131 (package pages), Phase 136 (upgrade notes, install-line rule)`.

## Commits of phase 131

Phase 131 code and docs commits, oldest first (planning-only commits, `docs(131):`, are listed where they set a decision):

- `65f5cc643` docs(131): context, 18 decisions; `9d044b70b` UI contract; `2bce2a977` phase plan
- Plan 01: `687b6f7b8` feat banner, `edd7a4f78` test planted cases, `0453b47b9` summary, `1247a71c6` state and roadmap
- Plan 02: `cfc02b79c` feat pack sandbox and resolution parameter, `4ed0c92b9` pack cost recorded, `f5871e206` summary
- `c693b3ce7` docs(131): D-19 withdraws the contingency
- Plan 03: `b5510375c` feat unreleased pages, `7b5f421e7` feat banner and notice look, `01900ebf9` summary
- Plan 04: `6ec373dc3` feat claims gate figures, `2757e9d11` test planted cases, `65babe544` summary, `c9ce412d1` state and roadmap
- Plan 07: `25df2730e` fix effect-ui root names, `a7816202f` overview revision and CCR, `f30bbe31d` summary, `14792ed94` state and roadmap
- Plan 05: `ef2e9dd30` feat packed-tarball compile, `01ca6a0ec` test src-name refusal, `3e4f363f5` DoD rows and CCR, `0cae4d405` summary, `5a49bcb0a` state and roadmap
- Plan 06: `a10c3dff2` docs the Getting Started gap measured (Task 1); Task 2's commit carries this gate section (see git log for its hash)

## Task Commits

1. **Task 1: Getting Started compiled against @qadi/core@0.12.0** - `a10c3dff2` (docs)
2. **Task 2: merge gate evidence and requirements** - the `docs(131-06): phase gate evidence and requirements marked` commit that adds this section

`plan_head_after` in the frontmatter is the Task 2 commit; the closing STATE and ROADMAP commit follows it.

## Deviations from Plan

### Blockers

**1. [Blocked - environmental] The mutation leg cannot run (Task 2)**
- **Found during:** Task 2, `pnpm check` step 15 and the separate `pnpm mutation`
- **Issue:** Stryker `ENOTSUP` on `.claude/agents` (a symlink to a directory holding a socket), as in Phase 130
- **Fix:** none applied. The documented `--ignorePatterns /.claude` workaround is not authorised by this plan, and the fix touches harness setup outside the plan's files
- **Effect:** NPMD-01 and NPMD-03 are not marked; `pnpm check:pr` is the evidence for every other step
- **Resolved 2026-12-05 17:45 (orchestrator):** the eight Stryker configs ran with `--ignorePatterns /.claude`, the
  Phase 130 evidence form the owner accepted (`check:pr` plus a separate mutation run): `MUTATION_EXIT=0` after 2300 s,
  core 97.10, devtools 99.33, predicate-sql 95.45, predicate-prisma 92.44, audit 98.97, http 98.50, react 98.74,
  effect-ui 94.33, each at or above the break threshold 80 (`reports/131-06-mutation-ignore-claude.log`). With
  `check:pr` exit 0, all 31 `pnpm check` steps have now passed; the end-to-end step 25 rerun after the review fixes
  printed `106 block(s) compile`. NPMD-01 and NPMD-03 are marked on that evidence. This is still not one green
  `pnpm check` invocation.

### Notes

- No `[ASSUMED]` package was fetched: only `@qadi/core@0.12.0` and `effect@4.2.0`, both [VERIFIED-REPO], with `--ignore-scripts`, into a directory outside the worktree.
- The scratch directory also holds `probe.ts`, `tsconfig-probe.json` and `package-lock.json`, all outside the repository; the negative probe is the only addition to the plan's procedure.
- `.website-doc-examples/gs-main` (gitignored) now holds the two fences compiled against the tarballs.

**Total deviations:** 1 blocker (environmental), 3 notes. **Impact:** NPMD-04 is complete; the phase gate evidence is short of the plan's bar by exactly the mutation leg.

## Issues Encountered

Only the mutation blocker above. `pnpm check:pr` needed no rerun and no test was edited.

## Known Stubs

None.

## Next Phase Readiness

- Phase 131 can be verified with `pnpm check:pr` exit 0 plus this record. NPMD-01 and NPMD-03 close once a mutation run exits 0 with the Phase 130 workaround (or a clean checkout) and the two rows are flipped.
- The measured gap for the page that every newcomer reads first is zero, which is the figure a later "docs track main" claim can rest on.

## Self-Check: PASSED

- `131-06-SUMMARY.md` exists; `a10c3dff2` is an ancestor of HEAD
- Task 1 verify commands: section heading count 1, fence rows 2, record lines 8 (at least 5), `[x] NPMD-04` 1
- NPMD-02 checkbox still `[ ]` and its row unchanged; `git status --porcelain` showed no path from the measurement directory
- Task 2 verify: the three `check:pr` gate lines and the `dod-table: 31 step(s) ... 237 reference(s)` line are present; `reports/131-06-pnpm-check.log` ends `exit=1` (documented fallback applies, mutation blocked)

---
*Phase: QD-131-docs-versus-npm*
*Completed: 2026-12-05*
