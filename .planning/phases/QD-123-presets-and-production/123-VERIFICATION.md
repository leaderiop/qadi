---
phase: QD-123-presets-and-production
verified: 2026-12-07T17:05:00Z
status: passed
score: 5/5 must-haves verified
covered_files: [".planning/phases/QD-123-presets-and-production/123-01-PLAN.md",".planning/phases/QD-123-presets-and-production/123-01-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-02-PLAN.md",".planning/phases/QD-123-presets-and-production/123-02-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-03-PLAN.md",".planning/phases/QD-123-presets-and-production/123-03-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-04-PLAN.md",".planning/phases/QD-123-presets-and-production/123-04-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-05-PLAN.md",".planning/phases/QD-123-presets-and-production/123-05-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-06-PLAN.md",".planning/phases/QD-123-presets-and-production/123-06-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-07-PLAN.md",".planning/phases/QD-123-presets-and-production/123-07-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-08-PLAN.md",".planning/phases/QD-123-presets-and-production/123-08-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-09-PLAN.md",".planning/phases/QD-123-presets-and-production/123-09-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-10-PLAN.md",".planning/phases/QD-123-presets-and-production/123-10-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-11-PLAN.md",".planning/phases/QD-123-presets-and-production/123-11-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-12-PLAN.md",".planning/phases/QD-123-presets-and-production/123-12-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-13-PLAN.md",".planning/phases/QD-123-presets-and-production/123-13-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-14-PLAN.md",".planning/phases/QD-123-presets-and-production/123-14-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-15-PLAN.md",".planning/phases/QD-123-presets-and-production/123-15-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-16-PLAN.md",".planning/phases/QD-123-presets-and-production/123-16-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-17-PLAN.md",".planning/phases/QD-123-presets-and-production/123-17-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-18-PLAN.md",".planning/phases/QD-123-presets-and-production/123-18-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-19-PLAN.md",".planning/phases/QD-123-presets-and-production/123-19-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-20-PLAN.md",".planning/phases/QD-123-presets-and-production/123-20-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-21-PLAN.md",".planning/phases/QD-123-presets-and-production/123-21-SUMMARY.md","examples/effect-ui-newsroom/src/client/main.ts","examples/effect-ui-newsroom/src/server/app.ts","examples/nextjs-newsroom/src/server/layer.ts","examples/nextjs-newsroom/src/ui/Shell.tsx","examples/plain-page/src/main.ts","packages/devtools-ui/package.json","packages/devtools-ui/src/Mount.ts","packages/devtools-ui/src/MountDevtools.ts","packages/devtools-ui/src/Options.ts","packages/devtools-ui/src/Preset.ts","packages/devtools-ui/src/effect-ui/DevtoolsMount.ts","packages/devtools-ui/src/index.ts","packages/devtools-ui/src/mount/Eager.ts","packages/devtools-ui/src/mount/OnDemand.ts","packages/devtools-ui/src/react/QadiDevtools.tsx","packages/devtools/package.json","packages/devtools/src/model/RemoteDiagnostics.ts","packages/devtools/src/server/DevtoolsServer.ts","packages/devtools/src/server/index.ts","packages/react/src/DevtoolsFeed.ts","scripts/check-bundle-sentinel.mjs","scripts/check-house-style.mjs","scripts/check-package-install.mjs","scripts/lib/global-write-scan.mjs","spec/behaviors/37-devtools-presets.md","spec/invariants.md","spec/traceability.md"]
covered_digest: "v4:sha256:f943e7dee9e9c75497dea9a8d5be56a6a072350d8c3acaec141baa740c0b9977"
behavior_unverified: 0
overrides_applied: 0
---

# Phase 123: Presets and production Verification Report

**Phase Goal:** A team adopts devtools in two calls, and a production deployment cannot expose it by accident.
**Verified:** 2026-12-07T17:05:00Z, HEAD 7b092ec05, branch `devtools`
**Status:** passed
**Re-verification:** No (initial verification)

Must-haves are the five ROADMAP success criteria (the contract) merged with DVPRE-01..05. Each requirement is the same
statement as one criterion, so the merged list is five truths. Owner-accepted deviations are not gaps: the Next production
example shows `guards 0` with the Lens enabled (UI-SPEC amended in 5f317a5d4), the backlog and lens-geometry specs run on
the Next dev server, the mount takes fifteen options (WR-04 `credentials`), and `DevtoolsLoad.Failed.stage` gained `"options"`.

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 1 | `devtoolsServer({ environment, capacity, redact, permission, policy })` returns `{ layer, routes, ingest }` and owns the per-process log; omitting `redact` or `permission` does not compile; production without `allowInProduction` is refused at build time (SC1, DVPRE-01) | ✓ VERIFIED | `packages/devtools/src/server/DevtoolsServer.ts:80-87` (interface `{ layer, routes, ingest }`), `:159-211` (one `Effect.cached` log shared by `layer`, `routes` and `ingest`), `:42-44` (production member requires a `NonEmptyReadonlyArray<DevtoolsRoute>`; development types it `never`), `:53,55` (`redact`, `permission` required, no default), `:147-150` (`mountedOf`: production mounts only `allowInProduction`, in route order), `:195-203` (each mounted route takes the preset's `permission` and `policy`), `:115-144` (runtime refusal at the call for an untyped caller). Compile refusals: `packages/devtools/test/server/DevtoolsServer.tst.ts` (7 negative pins, each with a positive twin; tstyche both passes green in the regression run). Runtime: `DevtoolsServer.test.ts` "production with only diagnostics named mounts it, guarded, and answers 404 for the unnamed routes", "a record handed to ingest is read back from the stream", cross-runtime one-log test; re-run here, pass. Gate 14's server consumer holds the three refusals as `@ts-expect-error` (`scripts/check-package-install.mjs:2540-2545`). |
| 2 | A host adopts the dock with `<QadiDevtools url=… />` or `mountDevtools` alone: the preset owns feed, source, merge, subject-keyed rebuild, role graph and layout (SC2, DVPRE-02) | ✓ VERIFIED | `packages/devtools-ui/src/Preset.ts:54-76` (`sourceFromStream` from `url`, `mergeSources` with a host source), `:110-115` (diagnostics poll through `fetchDiagnostics`); `Mount.ts:154-176` (role graph resolved from `catalogue`), `:185-286,405` (one run per subject in a child scope, rebuilt on a new `subjectKey`); `react/QadiDevtools.tsx:20,44` reads `useProvidedDevtoolsFeed` (`packages/react/src/DevtoolsFeed.ts:164`); `effect-ui/DevtoolsMount.ts` derives questions from `gates` + `catalog`. Tests re-run here, pass: `SubjectRebuild.test.ts`, `react/QadiDevtools.test.tsx`, `effect-ui/DevtoolsMount.test.ts`, `RemoteDiagnostics.test.ts` (5 files, 49 tests). |
| 3 | In production the dock chunk is fetched only after the diagnostics probe answers 200; a 403 never fetches it; no instrument registry appears on `globalThis`; a sentinel check proves the production bundle holds no dock code before the toggle (SC3, DVPRE-03) | ✓ VERIFIED | `packages/devtools-ui/package.json:21-31` (`#mount`: `development` → `Eager`, `default` → `OnDemand`, also under `bun`); `src/MountDevtools.ts:1` imports `#mount`; `src/mount/OnDemand.ts` statically imports no dock/island/renderer (imports lines 16-32), draws nothing until `activate`, and `:240` is the one string-literal `import("./Eager.ts")`, reached only when `refusalOf` returns `undefined` for `Read` (`:51-57`, `:129-133`); `fetchDiagnostics` answers `Read` only for an exact 200 whose body decodes (`packages/devtools/src/model/RemoteDiagnostics.ts:181-193`, `no-store`, `redirect: manual`). Superseded activations load nothing (`:121-147`). Gate 14 log (`rg-step-spec:package.log`): "sentinel check: 11 file(s) in the static closure of 4 entry point(s) hold no "qadi-dock-renderer"; the one import() reaches 45 file(s), exactly one of which holds it", "condition resolution: the default conditions load lib/mount/OnDemand.js and not Eager.js", "a 403 loads no lib/mount/Eager.js". Example e2e (`rg-step-example.log`): network-sentinel and global-name/symbol diffs pass in all three examples' production builds. `no-global-write` rule: `scripts/check-house-style.mjs` ~5230-5350 (syntax-tree scan via `scripts/lib/global-write-scan.mjs`, plants for every write form plus negative plants, self-test fails on drift). OnDemand tests re-run here, pass (3 files with the server test, 44 tests). |
| 4 | Each example gates the dock and `instrument` by build mode and shows devtools in two calls (SC4, DVPRE-04) | ✓ VERIFIED | Next: `examples/nextjs-newsroom/src/server/layer.ts:40-58` (`devtoolsServer` with deployment from `NODE_ENV`, production names `decisions`, `diagnostics`), `src/ui/Shell.tsx:59,119` (`instrument = NODE_ENV !== "production"`, `<QadiDevtools url="/api" />`). Effect UI: `src/server/app.ts:79-108` (deployment from `Config`), `src/client/main.ts:77` (gate registry only under `import.meta.env.DEV`), `src/ui/Devtools.ts:45` (`devtoolsMount`). Plain page: `src/main.ts:119` (`mountDevtools(host, { url: "/api", … })`), dock mode by `#mount` under Vite's production build. `examples/http-advanced` keeps per-route constructors by design (CONTEXT D-16). All three example checks green incl. production e2e and the Effect UI dev build (`rg-step-example.log`). |
| 5 | The public surface is frozen behind the presets, and gate 14's consumer compiles exactly the two-call setup (SC5, DVPRE-05) | ✓ VERIFIED | `node scripts/surface-diff.mjs compare 123-surface-base.json 123-surface-after.json` run here: its 7 lines equal `123-surface-expected.txt` (empty diff, both sides `LC_ALL=C` sorted): six ADDED names and the `@qadi/devtools/server` entry point, no REMOVED, no kind change. No barrel or `exports` change since the snapshot commit (`git diff be70f0792 HEAD` on `packages/*/src/index.ts`, `package.json`: none; only option-field wording in `spec/overview.md`). `packages/devtools/src/server/index.ts` exports exactly `devtoolsServer` + three types. Gate 14 consumer: `scripts/check-package-install.mjs:2485-2580` compiles `<QadiDevtools url="/api" />`, `mountDevtools(element, { url: "/api" })`, `devtoolsMount({ url: "/api" })` and a server file using `devtoolsServer` alone, against packed `.d.ts`; gate 14 exit 0. |

**Score:** 5/5 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| --- | --- | --- | --- |
| `packages/devtools/src/server/DevtoolsServer.ts` | server preset | ✓ VERIFIED | 211 lines, substantive, exported via `server/index.ts`, `./server` in `exports`; used by both newsroom examples and gate 14 |
| `packages/devtools/src/model/RemoteDiagnostics.ts` | `fetchDiagnostics` | ✓ VERIFIED | used by `OnDemand.ts:123` and `Preset.ts:115` |
| `packages/devtools-ui/src/mount/OnDemand.ts` | on-demand mount | ✓ VERIFIED | bound to `#mount` default |
| `packages/devtools-ui/src/mount/Eager.ts` | eager mount | ✓ VERIFIED | bound to `#mount` development; reached by the one `import()` |
| `packages/devtools-ui/src/Preset.ts` | client preset (stream, merge, poll) | ✓ VERIFIED | imported by `Mount.ts:39` and `OnDemand.ts:30` |
| `packages/react/src/DevtoolsFeed.ts` `useProvidedDevtoolsFeed` | non-throwing provider read | ✓ VERIFIED | exported `packages/react/src/index.ts:18`, used by `QadiDevtools.tsx:44` |
| `no-global-write` rule | house-style rule with plants | ✓ VERIFIED | lint step green (894 files clean) |
| `spec/behaviors/37-devtools-presets.md` | BEH-QD-959..971 | ✓ VERIFIED | 13 headings, lines 39-629 |
| `spec/invariants.md` | INV-QD-481..484 | ✓ VERIFIED | headings at 6201, 6215, 6229, 6243 |

### Key Link Verification

| From | To | Via | Status | Details |
| --- | --- | --- | --- | --- |
| `MountDevtools.ts` | `mount/OnDemand.ts` / `mount/Eager.ts` | `#mount` import condition | WIRED | `package.json:21-31`; gate 14 resolves both |
| `OnDemand.ts` | `Eager.ts` | string-literal `import()` after `Read` | WIRED | `:133`, `:240` |
| `OnDemand.ts` | diagnostics route | `fetchDiagnostics(url + devtoolsPath("diagnostics"))` | WIRED | `:123-128` |
| `devtoolsServer.routes` | `@qadi/http` route constructors | `mountedOf` + `byName` | WIRED | `:185-208` |
| `devtoolsServer.layer` / `routes` / `ingest` | one decision log | `Effect.cached(makeDecisionLog)` | WIRED | `:165-173`, cross-runtime test passes |
| `QadiDevtools` | provider feed | `useProvidedDevtoolsFeed` | WIRED | `QadiDevtools.tsx:20,44` |
| spec rows | tests | `spec/traceability.md` 247-259, 603-606 | WIRED | all 32 cited test paths exist; `spec:verify:strict` PASS 21 / FAIL 0 |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| --- | --- | --- | --- | --- |
| `devtoolsServer.routes` (diagnostics) | `read` | `makeDiagnosticsRead({ collector, log: { environment, epoch } })` over the served log | Yes | ✓ FLOWING |
| Dock records (eager mount) | source | `sourceFromStream` on `url + /__decisions`, merged with host source | Yes (e2e shows records in dev and after 200 in prod) | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| --- | --- | --- | --- |
| Server preset: one log, production mounts named routes only, refusals at call | `pnpm vitest run --maxWorkers=6 packages/devtools/test/server/DevtoolsServer.test.ts packages/devtools-ui/test/OnDemand.test.ts packages/devtools-ui/test/OnDemand.subject.test.ts` | 3 files, 44 tests passed | ✓ PASS |
| Subject rebuild, wrappers, fetchDiagnostics | `pnpm vitest run --maxWorkers=6 …SubjectRebuild.test.ts …react/QadiDevtools.test.tsx …test/effect-ui …RemoteDiagnostics.test.ts` | 5 files, 49 tests passed | ✓ PASS |
| Surface frozen | `node scripts/surface-diff.mjs compare 123-surface-base.json 123-surface-after.json` vs `123-surface-expected.txt` | identical (7 lines) | ✓ PASS |
| Full merge gate | cited: `pnpm check` 20/20 steps exit 0 at 7b092ec05 (logs `rg-step-*.log`) | green | ✓ PASS |

### Probe Execution

Step 7c: no `scripts/*/tests/probe-*.sh` declared by the phase. Gate 14's on-demand run, condition resolution and sentinel
check are the phase's probes and ran inside `pnpm spec:package` (exit 0, cited log).

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| --- | --- | --- | --- | --- |
| DVPRE-01 | 05, 06, 16, 18, 21 | server preset, compile refusals, production allowlist | ✓ SATISFIED | Truth 1. REQUIREMENTS text says `{ layer, routes }`; the code returns a superset with `ingest`, which the ROADMAP SC and ADR-QD-245 name |
| DVPRE-02 | 04, 07-11 | client preset owns feed, source, merge, rebuild, roles, layout | ✓ SATISFIED | Truth 2 |
| DVPRE-03 | 03, 12-15, 17, 18 | probe-gated load, no global, sentinel | ✓ SATISFIED | Truth 3 |
| DVPRE-04 | 15-18 | examples gate by build mode | ✓ SATISFIED | Truth 4 |
| DVPRE-05 | 01, 14, 21 | frozen surface, gate 14 two-call consumer | ✓ SATISFIED | Truth 5 |

No orphaned requirements: REQUIREMENTS.md maps exactly DVPRE-01..05 to Phase 123.

### Anti-Patterns Found

Scan over the 112 package, example and script files changed since `123-01-base.sha` (7b9a77a7f): no `TBD`, `FIXME` or
`XXX`; the one `PLACEHOLDER` hit is a regex name in `scripts/check-house-style.mjs:3714`, not a marker.

| File | Line | Pattern | Severity | Impact |
| --- | --- | --- | --- | --- |
| `examples/effect-ui-newsroom/src/ui/Devtools.ts` | ~23 | module `let held` with a `shortcut:` comment | ℹ️ Info | example code, outside `MODULE_STATE_BUDGET`'s `packages/*/src` scope; documented limit |
| `examples/plain-page/src/main.ts` | 98 | gate registry made in every build mode | ℹ️ Info | the plain page has no `instrument`/provider; D-16 scopes build-mode gating to `instrument` (React) and Effect UI's registry; the registry is closure state, and the page's production global diff passes |
| `123-UI-REVIEW.md` | – | 20/24; pill inset raw `16px`, 10-frame focus cap | ℹ️ Info | visual polish; Phase 128 owns the UI review |

### Human Verification Required

None. Every behavior-dependent truth (probe-then-load ordering, superseded activations, subject teardown) is exercised by
named tests that pass, and the production-build behavior by Playwright specs in the cited `pnpm example` run.

### Gaps Summary

No gaps. All five success criteria hold in code and in executed tests; the surface diff equals the pre-stated list; the spec
rows BEH-QD-959..971 and INV-QD-481..484 exist with traceability rows whose test files all exist.

---

_Verified: 2026-12-07T17:05:00Z_
_Verifier: Claude (gsd-verifier)_
