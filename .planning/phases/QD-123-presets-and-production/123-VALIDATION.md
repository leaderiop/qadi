---
phase: "123"
slug: presets-and-production
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-07"
---

# Phase 123 — Validation Strategy

> Reconstructed from the 21 plans and summaries, `deferred-items.md`, `123-CONTEXT.md` and `123-THREAT-MODEL.md`. Every DVPRE
> requirement and every ROADMAP success criterion was cross-referenced to the tests that pin it, and each cited file was confirmed to exist.
> Targeted runs this audit, all green: `packages/devtools`, `packages/devtools-ui`, `packages/react`, `packages/http` and core
> `DecisionLog.test.ts` (262 files, 4749 tests); `pnpm test:tstyche` (109 files, 600 passed, 2 skipped by design, both passes);
> `node scripts/check-house-style.mjs` (893 files clean, `no-global-write` plants included); the Next example's vitest (8 files, 48 tests)
> and the Effect UI example's vitest (14 files, 80 tests); `node scripts/check-bundle-sentinel.mjs` on `examples/plain-page/dist` and
> `examples/effect-ui-newsroom/dist-e2e/client` (both: renderer only behind a dynamic import).
> Not re-run here (shared ports, no servers): the Playwright specs, `pnpm spec:package` (gate 14) and `pnpm mutation`. They rest on plan 21's
> recorded `pnpm check:pr` run: all 19 steps exit 0, including `pnpm spec:package` and `pnpm example` (Next: vitest 48, e2e 42 across the
> production and development projects; Effect UI: vitest 80, e2e 31; plain page: e2e 32), and the nine mutation runs (devtools-ui 93.56 after its fix).
> **One gap, filled** (f4cd45990): the Effect UI example's development build (DVPRE-04, criterion 4). See "Gaps".

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (`@effect/vitest`, happy-dom), tstyche (two passes), cucumber BDD, gate scripts (`scripts/check-*.mjs`, `check-bundle-sentinel.mjs`, `check-package-install.mjs`), Playwright e2e per example |
| **Config file** | `vitest.config.ts`; `tsconfig.tstyche.json`; each example's `playwright.config.ts` |
| **Quick run command** | `pnpm exec vitest run <paths> --maxWorkers=6 < /dev/null` |
| **Full suite command** | `pnpm check:pr` (and `pnpm check` with mutation for a release) |
| **Estimated runtime** | ~55 s targeted vitest, ~4 min tstyche, ~9 min `check:pr` |

## Sampling Rate

- **After every task commit:** the quick command on the touched test files
- **After every plan wave:** devtools + devtools-ui + react vitest, `pnpm test:tstyche`, `node scripts/check-house-style.mjs`
- **Before verify-work:** `pnpm spec:verify:strict && pnpm check:pr` green
- **Max feedback latency:** 60 s

## Per-Task Verification Map

Commands are the plans' `<verify>` blocks, shortened (`vt` = `pnpm vitest run --project <p> --maxWorkers=6`, `hs` = `node scripts/check-house-style.mjs`,
`rev` = `node scripts/spec-revise.mjs --check`, `trace` = `bash spec/scripts/verify-traceability.sh --strict`, `pw` = `pnpm exec playwright test`).

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 123-01-01 | 01 | 1 | DVPRE-01..05 | — | ADR-QD-245 and id ledger | spec | `rev && trace` | ✅ | ✅ green (plan 21 `spec:verify:strict`) |
| 123-01-02 | 01 | 1 | DVPRE-01..05 | — | five ADR amendments | spec | `rev && trace` | ✅ | ✅ green |
| 123-01-03 | 01 | 1 | DVPRE-05 | — | surface base and pre-stated diff | gate | `test -s 123-surface-base.json`, 10 `ADDED` lines, `rev` | ✅ | ✅ green |
| 123-02-01 | 02 | 2 | DVPRE-01, 02 | — | log epoch on the diagnostics wire | unit | `vt core DecisionLog.test.ts && vt devtools DiagnosticsWire.test.ts && tsc -b` | ✅ | ✅ green |
| 123-02-02 | 02 | 2 | DVPRE-01, 02 | — | identity keys' edges, decode budget held | unit | `vt devtools DiagnosticsWire.test.ts && hs && pnpm spec:api && rev` | ✅ | ✅ green |
| 123-03-01 | 03 | 2 | DVPRE-03 | T-123 global write | `no-global-write` refuses a `globalThis` write | gate | `hs` | ✅ | ✅ green |
| 123-03-02 | 03 | 2 | DVPRE-03 | T-123 global write | every write form, `Symbol.for`, shadowed-binding control, a plant each | gate | `hs` | ✅ | ✅ green |
| 123-04-01 | 04 | 3 | DVPRE-02 | — | `fetchDiagnostics` 200 into the model | unit | `vt devtools RemoteDiagnostics.test.ts && tsc -b` | ✅ | ✅ green |
| 123-04-02 | 04 | 3 | DVPRE-02 | — | every answer, epoch-keyed `ForeignLog` | unit | `vt devtools RemoteDiagnostics/Explanation(.words).test.ts` | ✅ | ✅ green |
| 123-04-03 | 04 | 3 | DVPRE-02, 05 | — | three names published | unit/type | `vt devtools surface.test.ts && pnpm test:tstyche && spec:api && hs && rev` | ✅ | ✅ green |
| 123-05-01 | 05 | 4 | DVPRE-01 | — | one log through `layer` and `routes` | unit | `vt devtools server/DevtoolsServer.test.ts && tsc -b` | ✅ | ✅ green |
| 123-05-02 | 05 | 4 | DVPRE-01 | INV-QD-481 | production mounts only named routes; bad calls throw | unit | `vt devtools server/DevtoolsServer.test.ts` | ✅ | ✅ green |
| 123-05-03 | 05 | 4 | DVPRE-05 | — | `./server` entry registered (barrel list, gate 13, `manifest.test.ts`) | unit/gate | `vt devtools surface.test.ts && spec:api && hs && typecheck && rev` | ✅ | ✅ green |
| 123-06-01 | 06 | 5 | DVPRE-01 | — | omitted `redact` does not compile | type | `pnpm test:tstyche && hs` | ✅ | ✅ green |
| 123-06-02 | 06 | 5 | DVPRE-01, 05 | — | six more refusals with twins, exact shapes | type | `pnpm test:tstyche && hs && typecheck` | ✅ | ✅ green |
| 123-07-01 | 07 | 5 | DVPRE-02 | — | `url` gives the stream and the diagnostics reading | unit | `vt devtools-ui Preset.test.ts && tsc -b` | ✅ | ✅ green |
| 123-07-02 | 07 | 5 | DVPRE-02 | — | merge, empty, poll failure, `url`/`headers` validation | unit | `vt devtools-ui Preset.test.ts Options.test.ts` | ✅ | ✅ green |
| 123-08-01 | 08 | 6 | DVPRE-02 | — | role graph from the catalogue | unit | `vt devtools-ui RoleGraph.test.ts ported/RoleViewer.test.ts` | ✅ | ✅ green |
| 123-08-02 | 08 | 6 | DVPRE-02, 05 | — | explicit `MountDevtoolsOptions`, exact keys | unit/type | `vt devtools-ui && pnpm test:tstyche && spec:api && rev` | ✅ | ✅ green |
| 123-08-03 | 08 | 6 | DVPRE-02 | — | `DevtoolsHandle.open` | unit | `vt devtools-ui Mount.test.ts && pnpm test:tstyche && spec:api` | ✅ | ✅ green |
| 123-09-01 | 09 | 7 | DVPRE-02 | INV-QD-484 | subject switch drops the old subject's rows | unit | `vt devtools-ui SubjectRebuild.test.ts` | ✅ | ✅ green |
| 123-09-02 | 09 | 7 | DVPRE-02 | INV-QD-484 | what a rebuild keeps and clears, focus | unit/type | `vt devtools-ui && pnpm test:tstyche && spec:api && rev` | ✅ | ✅ green |
| 123-10-01 | 10 | 8 | DVPRE-02 | — | `QadiDevtools` reads the provider's feed | unit | `vt react DevtoolsFeed.test.tsx && vt devtools-ui test/react` | ✅ | ✅ green |
| 123-10-02 | 10 | 8 | DVPRE-02 | INV-QD-484 | explicit props win, outside a provider, subject switch | unit | same | ✅ | ✅ green |
| 123-10-03 | 10 | 8 | DVPRE-02, 05 | — | React import row, barrel, value pin | gate/unit | `hs && vt devtools-ui test/host-kinds && vt react surface.test.ts && spec:api && rev` | ✅ | ✅ green |
| 123-11-01 | 11 | 9 | DVPRE-02 | — | `devtoolsMount({ gates, catalog })` derives the questions | unit | `vt devtools-ui test/effect-ui && hs` | ✅ | ✅ green |
| 123-11-02 | 11 | 9 | DVPRE-02, 05 | INV-QD-484 | subject arg, import expectation, shape pin | unit/type | `vt devtools-ui && pnpm test:tstyche && spec:api && rev` | ✅ | ✅ green |
| 123-12-01 | 12 | 10 | DVPRE-03 | INV-QD-482 | 200 loads the chunk once, 403 loads nothing | unit | `vt devtools-ui OnDemand.test.ts && hs` | ✅ | ✅ green |
| 123-12-02 | 12 | 10 | DVPRE-03 | INV-QD-482 | `#mount` condition, literal `import("./Eager.js")` | build/unit | `pnpm build && grep … lib && vt devtools-ui && test:bdd && typecheck && circular` | ✅ | ✅ green (plan 21 `check:pr`) |
| 123-12-03 | 12 | 10 | DVPRE-03, 05 | — | `DevtoolsLoad`, `onLoad` pinned | type | `pnpm test:tstyche && spec:api && hs && rev` | ✅ | ✅ green |
| 123-13-01 | 13 | 11 | DVPRE-03 | INV-QD-484 | late 200 after a subject change mounts nothing | unit | `vt devtools-ui OnDemand.subject.test.ts` | ✅ | ✅ green |
| 123-13-02 | 13 | 11 | DVPRE-03, 05 | INV-QD-482 | in-flight probe, idempotent open, unmount races, focus, retry | unit | `vt devtools-ui && hs` | ✅ | ✅ green |
| 123-14-01 | 14 | 12 | DVPRE-03 | INV-QD-482 | sentinel absent from every static closure of the packed package | unit/gate | `vt devtools-ui dock/Sentinel.test.ts && hs && pnpm spec:package` | ✅ | ✅ green (gate 14 via plan 21) |
| 123-14-02 | 14 | 12 | DVPRE-03 | INV-QD-482 | packed on-demand run (3f), eager under `--conditions=development` (3e) | gate | `pnpm spec:package` | ✅ | ✅ green (plan 21) |
| 123-14-03 | 14 | 12 | DVPRE-05 | — | two-call consumer compiles, its refusals do not | gate | `pnpm spec:package && spec:api` | ✅ | ✅ green (plan 21) |
| 123-15-01 | 15 | 13 | DVPRE-03, 04 | INV-QD-482 | plain page Dormant, probe 200, chunk; entry holds no sentinel | e2e/gate | `check-bundle-sentinel.mjs examples/plain-page/dist && pw e2e/production.spec.ts` | ✅ | ✅ sentinel re-run here; e2e via plan 21 |
| 123-15-02 | 15 | 13 | DVPRE-03 | T-123 CSP | three CSP cases, network sentinel, global diff | e2e | `pw e2e/production.spec.ts` | ✅ | ✅ green (plan 21 `pnpm example`) |
| 123-15-03 | 15 | 13 | DVPRE-04 | — | 122 specs open through the probe | e2e | `pnpm --filter @qadi/example-plain-page check` | ✅ | ✅ green (plan 21) |
| 123-16-01 | 16 | 14 | DVPRE-01, 04 | INV-QD-481 | preset routes answer `/api/__diagnostics`; Edge ingest lands | unit | `pnpm --filter @qadi/example-nextjs test` | ✅ | ✅ green (48 tests here) |
| 123-16-02 | 16 | 14 | DVPRE-02, 04 | — | `<QadiDevtools url="/api" />`, `instrument` by build mode | unit/build | `… typecheck && test && build` | ✅ | ✅ green |
| 123-17-01 | 17 | 15 | DVPRE-04 | INV-QD-482 | Next production Dormant, 200 opens the dock | e2e | `pw e2e/production.spec.ts` (3299 copy) | ✅ | ✅ green (plan 21) |
| 123-17-02 | 17 | 15 | DVPRE-03, 04 | T-123-42, 43 | 403 subject, network sentinel, global diff | e2e | same | ✅ | ✅ green (plan 21) |
| 123-17-03 | 17 | 15 | DVPRE-04 | — | 122 specs through the chord; owner follow-up adds the `development` project (`e2e/dev/`) | e2e | `pw` (production + development projects) | ✅ | ✅ green (plan 21: 42) |
| 123-18-01 | 18 | 16 | DVPRE-01, 04 | T-123-44 | app layer's preset: 200 editor, 403 reader | unit | `pnpm --filter @qadi/example-effect-ui test` | ✅ | ✅ green (80 tests here) |
| 123-18-02 | 18 | 16 | DVPRE-02, 03, 04 | T-123-45 | `devtoolsMount({ url, gates, subjectKey, catalog })`, gates dev-only, sentinel | unit/gate | `… test && build:e2e && check-bundle-sentinel.mjs dist-e2e/client` | ✅ | ✅ green (sentinel re-run here) |
| 123-18-03 | 18 | 16 | DVPRE-03, 04 | T-123-45, 46 | production e2e: Dormant, by permission, network sentinel, global diff | e2e | `pnpm --filter @qadi/example-effect-ui check` | ✅ | ✅ green (plan 21: 31); dev build: `e2e/dev/guards.spec.ts` (f4cd45990) |
| 123-19-01 | 19 | 17 | DVPRE-01..05 | — | file 37, BEH-QD-959..971, INV-QD-481..484 traced | spec | `trace && rev && pnpm spec:examples` | ✅ | ✅ green (plan 21) |
| 123-19-02 | 19 | 17 | DVPRE-01..05 | — | devtools-spec claims, AGENTS.md sections | gate | `spec:claims && spec:gates && hs && rev && trace` | ✅ | ✅ green |
| 123-20-01 | 20 | 18 | DVPRE-01, 02, 05 | — | README lead fence compiles the two calls; stability split | docs gate | `pnpm build && spec:examples && spec:api && rev && tsc -p examples/http-advanced` | ✅ | ✅ green (plan 21) |
| 123-20-02 | 20 | 18 | DVPRE-05 | — | changesets, website, upgrade guide | docs gate | `spec:website-examples && website && changeset status` | ✅ | ✅ green (plan 21) |
| 123-21-01 | 21 | 19 | DVPRE-05 | — | surface compare equals the pre-stated list | gate | `surface-diff.mjs snapshot/compare` + `diff` | ✅ | ✅ green (plan 21) |
| 123-21-02 | 21 | 19 | DVPRE-01..05 | — | 120 to 122 files re-verified; roadmap names `ingest` | unit/spec | `pnpm vitest run --maxWorkers=6 && trace` | ✅ | ✅ green |
| 123-21-03 | 21 | 19 | DVPRE-01..05 | — | merge gate | full | `pnpm check:pr && pnpm mutation` | ✅ | ✅ green (19 steps, 9 runs) |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

### Requirement and success-criterion coverage

| Item | Pinned by | Status |
|------|-----------|--------|
| DVPRE-01 / criterion 1: `devtoolsServer` returns `{ layer, routes, ingest }`, owns the per-process log | `packages/devtools/test/server/DevtoolsServer.test.ts` (one log across two runtimes, `ingest`, four routes in development, exactly the named in production, 404 otherwise, throws per bad field); `packages/devtools/test/manifest.test.ts`, `surface.test.ts`; both examples' `test/devtools-routes.test.ts` | COVERED |
| DVPRE-01 / criterion 1: omitting `redact` or `permission` does not compile; production without `allowInProduction` refused at build time | `packages/devtools/test/server/DevtoolsServer.tst.ts` (7 negative pins, each with a positive twin, `NOT_CALLABLE_PIN_BUDGET`); gate 14's consumer refusals (`scripts/check-package-install.mjs`) | COVERED |
| DVPRE-02 / criterion 2: the client preset owns feed, source, merge, subject-keyed rebuild, role graph and layout | `packages/devtools-ui/test/{Preset,Options,RoleGraph,Mount,SubjectRebuild}.test.ts`, `test/react/QadiDevtools.test.tsx`, `test/effect-ui/DevtoolsMount.test.ts`, `test/host-kinds/HostKinds.test.tsx`, `packages/react/test/DevtoolsFeed.test.tsx`, `packages/devtools/test/model/{RemoteDiagnostics,DiagnosticsWire,Explanation}.test.ts`, `packages/devtools-ui/test/surface.tst.ts` | COVERED |
| DVPRE-03 / criterion 3: dock chunk fetched only after a 200; a 403 never fetches it | `packages/devtools-ui/test/OnDemand.test.ts`, `OnDemand.subject.test.ts`; gate 14 check 3f; the three examples' production e2e (network sentinel, non-vacuous) | COVERED |
| DVPRE-03 / criterion 3: no instrument registry on `globalThis` | `no-global-write` rule with its plants (`node scripts/check-house-style.mjs`); the global-names-and-symbols diff in `examples/{plain-page,nextjs-newsroom}/e2e/production.spec.ts`, `examples/effect-ui-newsroom/e2e/devtools.spec.ts` | COVERED |
| DVPRE-03 / criterion 3: a sentinel check proves the production bundle holds no dock code before the toggle | `packages/devtools-ui/test/dock/Sentinel.test.ts`; gate 14 check 3e; `scripts/check-bundle-sentinel.mjs` (self-checks on planted manifests, run in the plain-page and Effect UI `check`) | COVERED |
| DVPRE-04 / criterion 4: Next newsroom gates dock and `instrument` by build mode, two calls | production: `e2e/production.spec.ts`, `lens.spec.ts` (no marker); development: `e2e/dev/lens-geometry.spec.ts` (`instrument` on), `e2e/dev/decision-backlog.spec.ts` (all routes); two calls: `test/devtools-routes.test.ts`, `test/dock-wiring.test.tsx` | COVERED |
| DVPRE-04 / criterion 4: plain page gates the dock by build mode | production: `e2e/production.spec.ts` + `check-bundle-sentinel.mjs`; the development side is the `#mount` condition only (no example branch), proven by gate 14 check 3e. No server preset by design: `vite preview` stands in for the routes, so it shows the one client call | COVERED (development side by gate 14 only) |
| DVPRE-04 / criterion 4: Effect UI newsroom gates the dock and the gate registry by build mode | production: `e2e/devtools.spec.ts` (Dormant, 403, sentinel, global diff, `no guard registry`); server routes in development: `test/devtools-routes.test.ts` (default deployment). **The development client build (`import.meta.env.DEV` making a registry, `devtoolsArgsOf` handing it, the eager mount, the Guards tab listing each `Can` as not locatable) was run by no test of the example**; now `test/DevtoolsArgs.test.ts` (2) and the `development` project's `e2e/dev/guards.spec.ts` on port 3222 (f4cd45990) | COVERED |
| DVPRE-05 / criterion 5: surface frozen behind the presets | `123-surface-expected.txt` vs `123-surface-after.json` compare (plan 21); `pnpm spec:api` (gate 13); `surface.test.ts` / `surface.tst.ts` in devtools, devtools-ui, react | COVERED |
| DVPRE-05 / criterion 5: gate 14's consumer compiles exactly the two-call setup | `scripts/check-package-install.mjs` (`devtoolsServer` server file, one client file per host kind, refusals) | COVERED |

## Gaps

Resolved: the one row below was filled in f4cd45990 (both suggested tests, as suggested; the client build needs `NODE_ENV=development`, not only `--mode development`, for `import.meta.env.DEV` to be true).

| Requirement / criterion | Gap type | Suggested test path | Suggested command | Why existing tests do not cover it |
|-------------------------|----------|---------------------|-------------------|-------------------------------------|
| DVPRE-04 / criterion 4, Effect UI newsroom's development build | PARTIAL: one build-mode branch unexercised | `examples/effect-ui-newsroom/e2e/dev/guards.spec.ts` in a new `development` Playwright project (a `vite build --mode development` client, server under `NODE_ENV=development` on its own port, as the Next example's `e2e/dev/` does): pill at load (eager mount), and the Guards tab lists each `Can` with `qadi-instance-unlocatable` reading the headless reason. Cheap floor beside it: `examples/effect-ui-newsroom/test/DevtoolsArgs.test.ts` (`devtoolsArgsOf(registry)` carries `gates`, `devtoolsArgsOf(undefined)` has no `gates` key) | `pnpm --filter @qadi/example-effect-ui check` (after adding the project to `playwright.config.ts`, run by `scripts/e2e.mjs`) | Every e2e runs the `--mode e2e` production build, where `import.meta.env.DEV` is false; plan 18 retitled the 122 spec that asserted "the Guards tab lists each Can as not locatable" to the production `no guard registry` state, and its summary records that `import.meta.env.DEV` being true was not measured. The `packages/devtools-ui` unit tests (`lens/Driver.test.ts`, `dock/Guards.test.ts`, `effect-ui/DevtoolsMount.test.ts`) pin the library's listing given a registry, not that the example's development build hands one: a regression that always passed `undefined` would keep every current test green. It also leaves phase 122's BEH-QD-956 e2e evidence for this example on the production state only. |

## Wave 0 Requirements

Existing infrastructure covers all phase requirements (the gap needs a new Playwright project in an existing config, not new infrastructure).

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| The 3211 tunnel copy of the Next e2e | DVPRE-04 | port 3211 is the owner's tunnel; plans ran a 3299/3298 copy, plan 21 ran the committed config when 3211 was free | run `pnpm example` only when `lsof -nP -iTCP:3211 -sTCP:LISTEN` prints nothing |
| `next dev`'s `/_next/hmr` cross-origin warning | — | harmless to the specs, outside the phase | none |

## Validation Sign-Off

- [x] All tasks have automated verify
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references (the one PARTIAL, the Effect UI development build, filled in f4cd45990)
- [x] No watch-mode flags
- [x] Feedback latency < 60 s for the targeted runs
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-07. The gap above was filled by the Nyquist auditor (autonomous choice "Fix all gaps"); Playwright run after the fix: `chromium` 31, `development` 1, all passed. The auditor also found the example's own `dev` script builds the client without `NODE_ENV=development`, so it gets the production-condition (on-demand) mount; that is an implementation defect handed to the code-review fixers. The e2e, gate 14 and mutation rows rest on plan 21's `pnpm check:pr` and `pnpm mutation` runs and were not re-run in this audit.

## Validation Audit 2026-12-07

| Metric | Count |
|---|---|
| Gaps found | 1 |
| Resolved | 1 |
| Escalated | 0 |
