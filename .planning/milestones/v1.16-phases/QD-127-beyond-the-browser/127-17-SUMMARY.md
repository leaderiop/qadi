---
phase: QD-127-beyond-the-browser
plan: 17
subsystem: cli
tags: [vite, devtools-ui, island, session, bundle-sentinel, gate-14, cli-imports]

requires:
  - phase: QD-127-beyond-the-browser
    provides: "plan 16's `upstreams` mount option; plan 09's `cli-imports` rule; plan 10's gate 14 check 3l; `cliText`, `CatalogueWire` and `sourceFromStream` from earlier plans"
provides:
  - "packages/cli/island/: the served page's entry (`index.html`, `main.ts`), `Session.ts` (`readSession`, `sessionHeaders`, `SESSION_HEADER`, `NoSession`), `IslandConfig.ts` (`IslandConfig`, `decodeIslandConfig`)"
  - "`pnpm --filter @qadi/cli build:island` builds it with Vite 8.1.5 under the production condition into packages/cli/island-dist/ and ends with the bundle sentinel; the root `build` runs it after `tsc -b tsconfig.build.json`; `island-dist` is in `files`"
  - "the `island/` row of `cli-imports` with 16 plants, and check 3l's asset check in gate 14 with 7 planted references"
  - "cliText.page: the page's two refusal sentences, in @qadi/devtools"
affects: [127-18, 127-19, 127-30, 127-35, 127-38]

actuals:
  tokens: 60000
  tasks: 3
  commits: 6

tech-stack:
  added: ["vite 8.1.5, react and react-dom (catalog) as @qadi/cli devDependencies; all already in the lockfile"]
  patterns:
    - "the island is a composite emit-declarations-only project in the root `tsc -b` graph, so `pnpm typecheck` keeps its two steps"
    - "a page asset check reads `src` and `href` from the packed index.html and proves its own reading on planted references before the real one"

key-files:
  created:
    - packages/cli/island/index.html
    - packages/cli/island/main.ts
    - packages/cli/island/Session.ts
    - packages/cli/island/IslandConfig.ts
    - packages/cli/island/vite.config.ts
    - packages/cli/island/tsconfig.json
    - packages/cli/test/island/Session.test.ts
    - packages/cli/test/island/IslandConfig.test.ts
  modified:
    - package.json
    - tsconfig.json
    - packages/cli/package.json
    - pnpm-lock.yaml
    - .gitignore
    - vitest.config.ts
    - stryker.cli.mjs
    - scripts/check-mutation-files.mjs
    - scripts/check-house-style.mjs
    - scripts/check-package-install.mjs
    - AGENTS.md
    - packages/devtools/src/model/CliText.ts
    - packages/devtools/test/model/CliText.test.ts
    - packages/devtools/test/surface.tst.ts

key-decisions:
  - "The island's type check is a project reference in the root tsconfig.json, not a `tsc -p` appended to `typecheck`: `node scripts/check-dod-table.mjs` expands `typecheck` into its `&&` steps, so a third step renumbered the definition-of-done table and 258 references"
  - "The page's `source` holds upstreams 1 to n-1: the mount streams its own `url` (upstream 0) and merges it with `source`, so a source over every upstream would open upstream 0's stream twice"
  - "`build:island` ends with `node ../../scripts/check-bundle-sentinel.mjs island-dist`, so every build, prepack and gate 14 enforces the production-condition proof instead of one manual command"
  - "The page's refusal words (`cliText.page.noSession`, `configUnavailable`) live in @qadi/devtools; a config that does not decode reuses `cliText.refusals.malformed`"

patterns-established:
  - "Browser code under packages/cli/island is held by its own cli-imports row: effect/*, the three Qadi roots, relative paths inside island/, vite in vite.config.ts alone"

requirements-completed: [DVCLI-03, DVCLI-04]

duration: 25min
completed: 2026-12-11
status: complete
plan_head_before: fdebb7822487ea6556db326ebca3e36efc23bcdd
plan_head_after: 09f89e7f62d731286097eb6deecb3b39b1131e95
commits: 6

coverage:
  - id: D1
    description: "`build:island` emits island-dist/ (index.html, manifest, hashed chunks) under the production condition, and the root build runs it after tsc -b"
    requirement: DVCLI-03
    verification:
      - kind: integration
        ref: "pnpm build && node scripts/check-bundle-sentinel.mjs packages/cli/island-dist"
        status: pass
    human_judgment: false
  - id: D2
    description: "The built asset holds the renderer only behind a dynamic import and no sandbox, fault or recorder live module; index.html names only files inside island-dist"
    requirement: DVCLI-03
    verification:
      - kind: integration
        ref: "node scripts/check-bundle-sentinel.mjs island-dist (run by build:island)"
        status: pass
      - kind: integration
        ref: "node scripts/check-package-install.mjs (check 3l island asset check)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The session secret is read from the fragment once, the address is cleaned with one replaceState, no storage is touched, one header is sent"
    requirement: DVCLI-03
    verification:
      - kind: unit
        ref: "packages/cli/test/island/Session.test.ts"
        status: pass
    human_judgment: false
  - id: D4
    description: "The config body decodes strictly through untrustedDecoder: two labels and a catalogue decode; unknown keys, non-string labels and refused catalogues do not"
    requirement: DVCLI-03
    verification:
      - kind: unit
        ref: "packages/cli/test/island/IslandConfig.test.ts"
        status: pass
    human_judgment: false
  - id: D5
    description: "cli-imports holds island/ to a closed set with planted react, wrapper-subpath, node:*, server-preset and vite reaches; gate 14 refuses an asset on another origin, outside island-dist or missing"
    requirement: DVCLI-04
    verification:
      - kind: integration
        ref: "node scripts/check-house-style.mjs"
        status: pass
      - kind: integration
        ref: "node scripts/check-package-install.mjs"
        status: pass
    human_judgment: false
  - id: D6
    description: "The served page in a browser: the on-demand mount loads after the proxied 200, the Sandbox tab shows its one sentence, no secret reaches storage or the URL"
    requirement: DVCLI-03
    verification: []
    human_judgment: true
    rationale: "A browser proof needs the proxy (plan 18/19) to serve the page; plan 30 owns it. This plan proves the asset's content (sentinel) and the session read in unit tests only."
---

# Phase 127 Plan 17: The island asset Summary

**The CLI ships its own production dock page: a Vite 8.1.5 build of a small entry that reads the session from the link's fragment, loads the proxy's config strictly and mounts the on-demand dock over merged upstreams, checked by the bundle sentinel, by gate 14 in the packed tarball and by a closed import row.**

## Performance

- **Duration:** about 25 min (host load average above 20 for most of it)
- **Started:** 2026-12-11T03:11Z
- **Completed:** 2026-12-11T03:37Z
- **Tasks:** 3
- **Files modified:** 22 (8 created)

## Accomplishments

- `packages/cli/island/` builds to `packages/cli/island-dist/`: `index.html` (one module script, a color-scheme meta, no inline script or style), a 6 kB entry chunk, a 360 kB shared chunk and the 681 kB dock chunk behind a dynamic import. `node scripts/check-bundle-sentinel.mjs` over it passes: the renderer is outside the entry's static closure and no `qadi-sandbox-live` string is present.
- `Session.ts` reads `#s=<secret>` (header-safe alphabet, 1 to 128 characters), drops the fragment with one `replaceState` to the same path and query, and `sessionHeaders` answers exactly `x-qadi-session`. `IslandConfig.ts` is the one wire for `/qadi-cli/config`, decoded through core's `untrustedDecoder` with unknown keys refused. `main.ts` sets the title from `cliText.pageTitle(n)`, mounts with `url` `/u/0`, the session headers, the other upstreams as `source`, the catalogue and the labels as `upstreams`, and opens the dock when `onLoad` says `Loaded`.
- `cli-imports` gained the `island/` row (16 plants, each refused or accepted as planted); gate 14 check 3l now finds `island-dist/index.html` and the files it names in the tarball (the real run names 2) and refuses another origin, a path outside `island-dist` and a missing file, proven on 7 planted references first. AGENTS.md section 13c states the page rule.
- `Session.ts` is held in `stryker.cli.mjs` (`perFileFloor`, `mutate`) and `EXPECTED_FLOOR` at 100% (12 of 12 mutants); the full `stryker run stryker.cli.mjs` was re-run so `node scripts/check-mutation-files.mjs` finds it (score 95.56 overall).

## Task Commits

1. **Task 1: the asset end to end (tracer)** - `562bbe71b` (feat); the typecheck wiring was reworked in `f325038cb` (refactor) and the sentinel moved into `build:island` in `09f89e7f6` (fix)
2. **Task 2: the session read and config decode, unit-tested** - `c4e3874b6` (test)
3. **Task 3: import row, gate 14 asset check, section 13c** - `21df264d2` (feat)

Also: `ddf92f9d5` (test) updates the `cliText` key pin for the `page` group. **Plan metadata:** the docs commit that carries this file.

## Files Created/Modified

See `key-files`. Generated and ignored: `packages/cli/island-dist/` (build output, shipped through `files`) and `packages/cli/.island-types/` (declaration output of the typecheck project).

## Lockfile change

`pnpm install --prefer-offline` added the CLI importer's four devDependencies (`@qadi/devtools-ui` as `link:../devtools-ui`, `react` 19.3.1, `react-dom` 19.3.1, `vite` 8.1.5 with the `@types/node@25.9.5` peer variant the CLI's vitest already used). No new package name or version entered the lockfile. pnpm also deduplicated three existing entries as a side effect: `picomatch@4.0.5` was folded into `4.0.7` (with `fdir` and `tinyglobby` following) and one optional `@napi-rs/wasm-runtime@1.2.4` variant became the already present `1.2.7`. 34 changed lines in all.

## Decisions Made

- **Which typecheck wiring (recorded as the plan asked).** A reference in the root `tsconfig.json` to a composite, `emitDeclarationOnly` island project (`outDir` `packages/cli/.island-types`, outside the walked `island/`), so `pnpm typecheck` checks it with `tsc -b`. A `tsc -p` appended to `typecheck` was tried first and rejected: `node scripts/check-dod-table.mjs` expands `typecheck` into its `&&` steps, so a third step shifted every step number and produced 258 drifts in the definition-of-done table and its references. The cost of the reference form is that `IslandConfig` is annotated against a written interface, because declaration emit cannot name the catalogue codec's `RoleWireType`; the compiler checks the schema against the interface.
- **`source` excludes upstream 0.** See deviation 1.
- **`vite.config.ts` uses `import.meta.dirname`** so the island row can refuse `node:*` everywhere, the config included; `vite` is allowed in that file alone.
- **Coverage.** The root `vitest.config.ts` includes `packages/cli/island/**/*.ts`, excludes `main.ts` and `vite.config.ts` (browser wiring and build config), and adds a 90% row for `packages/cli/island/**`; `Session.ts` and `IslandConfig.ts` are 100% covered. Fully covered files print no row in the text table, which is why they do not appear there.
- **`IslandConfig.ts` is not in the mutation floor:** it is one schema and one decoder call and produces no mutants (Stryker reports `n/a`), so a floor row would fail `check-mutation-files`; its tests pin the behaviour.
- **Carry note acted on:** the bin row's dead `../package.json` allowance is dropped from `CLI_ROWS`, its plant and section 13c (a plant now proves a `../package.json` import in the bin is refused). The test row keeps its own manifest allowance.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The mount merges its own `url` stream with `source`, so a source over every upstream streams upstream 0 twice**
- **Found during:** Task 1 (reading `Preset.ts`'s `makePresetSource`: `mergeSources([options.source, stream])`)
- **Issue:** the plan builds `source` as `mergeSources` over one `sourceFromStream` per `/u/<i>` and also mounts with `url` `/u/0`; upstream 0 would be fetched by two connections and counted twice in `dropped` and `connections`.
- **Fix:** `source` holds upstreams 1 to n-1 and is absent with one upstream; upstream 0 is the mount's own `url` stream, which is also where the dock's diagnostics and grants come from (as D-20 wants).
- **Files modified:** packages/cli/island/main.ts
- **Verification:** typecheck; plan 30's browser proof should count one stream request per upstream.
- **Committed in:** 562bbe71b

**2. [Rule 2 - Missing Critical] The page's refusal words did not exist in @qadi/devtools**
- **Found during:** Task 1 (the plan says `main.ts` paints "`cliText`'s refusal" for no session)
- **Issue:** `cliText` had no sentence for a link opened without its fragment or for a proxy that does not answer its config, and words may not live in `packages/cli` or the island.
- **Fix:** `cliText.page` with `noSession` and `configUnavailable` (a cause and one fix each, no secret), pinned in `CliText.test.ts`; a config that does not decode reuses `cliText.refusals.malformed(stage)`.
- **Files modified:** packages/devtools/src/model/CliText.ts, packages/devtools/test/model/CliText.test.ts
- **Committed in:** 562bbe71b

**3. [Rule 3 - Blocking] Build outputs were untracked**
- **Found during:** Task 1
- **Fix:** `packages/cli/island-dist/` and `packages/cli/.island-types/` added to `.gitignore`.
- **Committed in:** 562bbe71b and f325038cb

**4. [Rule 2 - Missing Critical] The sentinel was a manual command**
- **Found during:** final verification (T-127-72 names the bundle sentinel as the mitigation)
- **Fix:** `build:island` ends with `node ../../scripts/check-bundle-sentinel.mjs island-dist`, so the root `build`, `prepack` and gate 14 all enforce it.
- **Committed in:** 09f89e7f6

### Test expectation changes

- **plan-directed update of a test written in this phase** (commit `7f6e8b00f`, 127-06): `packages/devtools/test/surface.tst.ts` pinned `keyof CliText` as a closed union; it now includes `"page"` and pins `CliText["page"]`. It weakens nothing. Committed in `ddf92f9d5`. No test present at the phase base commit was changed.

### TDD note

Task 2 is marked `tdd="true"`, but the plan has Task 1 create `Session.ts` and `IslandConfig.ts`, so the cases were written against code that already existed and no RED run was possible. The tests are characterizations; their strength is shown by `Session.ts` killing 12 of 12 mutants and by the assertions each behavior line names (one `replaceState` call with the exact URL, an access-recording storage stub, exactly one header).

---

**Total deviations:** 4 auto-fixed (1 bug, 2 missing critical, 1 blocking) and 1 phase-local test update.
**Impact on plan:** none of the plan's truths are weakened; deviation 1 changes how upstream 0 is read, not what the dock shows.

## Issues Encountered

- A first `cli` vitest run during the background `pnpm build` failed one test and passed on the rerun (the build rewrites `lib/` that a spawning test reads); not reproduced afterwards.
- `pnpm test:tstyche` failed once on the key pin above, then passed in both passes (exit 0). The final `pnpm typecheck` exit was 0.
- The Vite build prints a chunk-size warning for the 681 kB dock chunk; it is the dynamically loaded renderer and the warning was left as is.
- The pre-existing duplicate `ExplainLayout.ts` line in `stryker.cli.mjs`'s `mutate` was left alone.

## Known Stubs

None.

## Threat Flags

None beyond the plan's register: T-127-72 (production-condition build, sentinel now in `build:island` and the browser proof left to plan 30), T-127-73 (`replaceState`, closure-only secret, storage-recording stub test) and T-127-74 (gate 14 refuses another origin or an outside path) are mitigated as planned. T-127-SC: no new package name entered the lockfile.

## Notes for later plans

- **Plan 18 and 19 (proxy):** `SESSION_HEADER` and the config wire are exported from `packages/cli/island/Session.ts` and `IslandConfig.ts`, but `cli-imports`' `src/` row allows relative paths inside `src/` only and `tsconfig.src.json` has `rootDir` `./src`. The proxy cannot import them as the plan sketches without a reviewed widening of both (and then the island modules would be emitted into `lib/`); otherwise restate the header name and wire in `src/` with a test pinning equality. Plan 19 decides.
- **Plan 19:** `mountDevtools` throws synchronously for more than `MAX_UPSTREAMS` (16) labels, which is not exported from the `@qadi/devtools-ui` root, so the island cannot share it; the proxy must refuse more than 16 upstreams at startup, from a shared constant, or the page would paint nothing.
- **Plan 19:** the config route is read with an unbounded `text`; the catalogue bound (`CATALOGUE_TEXT_BOUND`) is applied by the proxy's startup read, so the served body is already bounded.
- **Plan 30 (browser proof):** assert one stream request per upstream (upstream 0 through the mount's `url`, the rest through `source`), the Sandbox tab's one sentence, no fault control, and the storage assertion of the UI-SPEC.
- **Plan 35/36 (records):** `cliText.page` is a new `CliText` group; `spec/overview.md` lists `cliText` and `CliText` by name only, so no row moved. The changeset for `@qadi/devtools` should mention it.
- **Whole-repo mutation:** `reports/mutation-cli/mutation.json` was regenerated by a full `stryker run stryker.cli.mjs --concurrency 4` so `check-mutation-files` finds `Session.ts`.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Ready for plan 18 (the listener and its secret): the asset exists, is shipped in `files` and is checked; the proxy must serve `island-dist/` statically without the secret and every other route behind `x-qadi-session`.

## Self-Check: PASSED

- Created files exist: island/{index.html,main.ts,Session.ts,IslandConfig.ts,vite.config.ts,tsconfig.json} and test/island/{Session,IslandConfig}.test.ts.
- Commits `562bbe71b`, `c4e3874b6`, `f325038cb`, `21df264d2`, `ddf92f9d5`, `09f89e7f6` are ancestors of HEAD.
- Verification re-run: `pnpm build` and `node scripts/check-bundle-sentinel.mjs packages/cli/island-dist` pass; `pnpm typecheck` exit 0; `pnpm test:tstyche` exit 0 (both passes); `pnpm exec vitest run --project cli --project devtools` 213 files passed; `node scripts/check-house-style.mjs` clean; gate 14 (`node scripts/check-package-install.mjs`, with check 3l's island line) passed; `node scripts/check-dod-table.mjs`, `node scripts/check-api-surface.mjs`, `node scripts/spec-revise.mjs --check` and `node scripts/check-mutation-files.mjs` (cli rows) pass.

---
*Phase: QD-127-beyond-the-browser*
*Completed: 2026-12-11*
