---
phase: QD-131-docs-versus-npm
plan: 06
status: in-progress
---

# Phase 131 Plan 06: Getting Started versus npm 0.12.0 and the phase gate Summary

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

<!-- gsd:write-continue -->
