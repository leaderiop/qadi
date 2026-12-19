---
phase: QD-123-presets-and-production
verified: 2026-12-17T01:47:42Z
status: passed
score: 5/5 must-haves verified
covered_files: [".planning/phases/QD-123-presets-and-production/123-01-PLAN.md",".planning/phases/QD-123-presets-and-production/123-01-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-02-PLAN.md",".planning/phases/QD-123-presets-and-production/123-02-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-03-PLAN.md",".planning/phases/QD-123-presets-and-production/123-03-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-04-PLAN.md",".planning/phases/QD-123-presets-and-production/123-04-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-05-PLAN.md",".planning/phases/QD-123-presets-and-production/123-05-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-06-PLAN.md",".planning/phases/QD-123-presets-and-production/123-06-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-07-PLAN.md",".planning/phases/QD-123-presets-and-production/123-07-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-08-PLAN.md",".planning/phases/QD-123-presets-and-production/123-08-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-09-PLAN.md",".planning/phases/QD-123-presets-and-production/123-09-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-10-PLAN.md",".planning/phases/QD-123-presets-and-production/123-10-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-11-PLAN.md",".planning/phases/QD-123-presets-and-production/123-11-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-12-PLAN.md",".planning/phases/QD-123-presets-and-production/123-12-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-13-PLAN.md",".planning/phases/QD-123-presets-and-production/123-13-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-14-PLAN.md",".planning/phases/QD-123-presets-and-production/123-14-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-15-PLAN.md",".planning/phases/QD-123-presets-and-production/123-15-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-16-PLAN.md",".planning/phases/QD-123-presets-and-production/123-16-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-17-PLAN.md",".planning/phases/QD-123-presets-and-production/123-17-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-18-PLAN.md",".planning/phases/QD-123-presets-and-production/123-18-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-19-PLAN.md",".planning/phases/QD-123-presets-and-production/123-19-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-20-PLAN.md",".planning/phases/QD-123-presets-and-production/123-20-SUMMARY.md",".planning/phases/QD-123-presets-and-production/123-21-PLAN.md",".planning/phases/QD-123-presets-and-production/123-21-SUMMARY.md","examples/effect-ui-newsroom/src/client/main.ts","examples/effect-ui-newsroom/src/server/app.ts","examples/nextjs-newsroom/src/server/layer.ts","examples/nextjs-newsroom/src/ui/Shell.tsx","examples/plain-page/src/main.ts","packages/devtools-ui/package.json","packages/devtools-ui/src/Mount.ts","packages/devtools-ui/src/MountDevtools.ts","packages/devtools-ui/src/Options.ts","packages/devtools-ui/src/Preset.ts","packages/devtools-ui/src/effect-ui/DevtoolsMount.ts","packages/devtools-ui/src/index.ts","packages/devtools-ui/src/mount/Eager.ts","packages/devtools-ui/src/mount/OnDemand.ts","packages/devtools-ui/src/react/QadiDevtools.tsx","packages/devtools/package.json","packages/devtools/src/model/RemoteDiagnostics.ts","packages/devtools/src/server/DevtoolsServer.ts","packages/devtools/src/server/index.ts","packages/react/src/DevtoolsFeed.ts","scripts/check-bundle-sentinel.mjs","scripts/check-house-style.mjs","scripts/check-package-install.mjs","scripts/lib/global-write-scan.mjs","spec/behaviors/37-devtools-presets.md","spec/invariants.md","spec/traceability.md"]
covered_digest: "v4:sha256:fef8760b82d873bf2f666842ba6e478298fdd600424bb5af444c1a0e4f5a9dc6"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: passed
  previous_score: 5/5
  reason: "stale: phase 128 (and phases 124-127) changed covered files; re-verified 2026-12-16 for phase 128 (plan 38 handoff)"
  verified_at_head: fe8db0945
  gaps_closed: []
  gaps_remaining: []
  regressions: []
  later_rounds:
    - trigger: "Phase 128 close-out fixes (128-REVIEW-FIX.md) moved covered files after 413f37554; the report read stale again"
      date: 2026-12-16
      head: 7b5adc9ff
      previous_status: passed
      previous_score: 5/5
      previous_verified: 2026-12-16T09:42:36Z
      commits: [302ac2ee0, 12f396628, d58a90c1a, 7af8f5f5a, 1ac607933, ac368802d]
      gaps_closed: []
      gaps_remaining: []
      regressions: []
      covered_file_changes:
        - "packages/devtools-ui/src/Mount.ts: only its focusWithRing import moved from ./dock/Focus.ts to ./Focus.ts (302ac2ee0, P-WR-04). Focus.ts was never in this phase's covered_files, so the list keeps its paths"
        - "packages/devtools-ui/src/mount/Eager.ts: the render wrapper became Effect.fn(\"qadi.devtoolsUi.renderOpened\") with the same body, so focus still waits for input.committed and focusIf() (12f396628, P-IN-03). It is still bound to #mount development and still the target of OnDemand.ts's one import(\"./Eager.ts\") (:243). Truths 2 and 3 hold"
        - "spec/traceability.md: BEH-QD-945 and INV-QD-518 name the new Focus.ts path (302ac2ee0). These are not phase-123 rows; spec:verify:strict PASS 21 / FAIL 0"
        - "scripts/check-house-style.mjs: additive rules only, none touching no-global-write: dock-panel-words reads dock .ts consts (d58a90c1a), a credential-on-argv doc rule (7af8f5f5a), header text and e2e-waits plants (1ac607933), the two axe helpers' judging must match (ac368802d). Exit 0, 1352 files clean"
        - "Owner approvals 11 to 13 (the Log policy-track floor, Next servers binding 127.0.0.1, the Log's Pause toggle) touch no file this phase covers and no phase-123 truth"
    - trigger: "Milestone audit fixes moved covered files after 8a0f27852; the report read stale again"
      date: 2026-12-17
      head: d9b1c5339
      previous_status: passed
      previous_score: 5/5
      previous_verified: 2026-12-16T22:09:27Z
      commits: [8e3111cf8, cab8f6672]
      gaps_closed: []
      gaps_remaining: []
      regressions: []
      covered_file_changes:
        - "scripts/check-bundle-sentinel.mjs: gains --server <dist> (every .js of a server output, ABSENT_EVERYWHERE as a string literal outside a comment line) and a browser-mode run on a directory with no Vite manifest is now a usage error, exit 2 (8e3111cf8). Additive: the browser-mode rules (problemsOf, SENTINEL = \"qadi-dock-renderer\", now :36) and their manifest plants (:116-131) are unchanged, so truth 3 holds. Self-check re-run: exit 2 on a missing --server dir (the self-check exits 1 before that if it answers wrongly); the client run on examples/effect-ui-newsroom/dist-e2e/client exits 0"
        - "spec/invariants.md: revision 1.316 and two superseded-in-part blockquotes on INV-QD-501 and INV-QD-516 naming the sentinel's server reach (cab8f6672). Not phase-123 rows; INV-QD-481..484 headings unchanged at 6203, 6217, 6231, 6245"
        - "6f306d462, 0a092c72f and d9b1c5339 touch no file this phase covers. The final regression at d9b1c5339 (p128x/regression.out.md) passed every pnpm check step, including gate 14, spec:verify:strict PASS 21 / FAIL 0, house-style 1352 files clean and the sentinels clean"
---

# Phase 123: Presets and production Verification Report

**Phase Goal:** A team adopts devtools in two calls, and a production deployment cannot expose it by accident.
**Verified:** 2026-12-16T09:42:36Z, HEAD fe8db0945, branch `devtools`
**Status:** passed
**Re-verification:** Yes. Phase 128 re-verification on 2026-12-16. The previous report (2026-12-07, HEAD 7b092ec05, passed 5/5) went
stale because phases 124 to 128 changed 24 of its covered files. Every truth was checked again against the code as it is now.

Must-haves are the five ROADMAP success criteria (the contract) merged with DVPRE-01..05. Each requirement is the same
statement as one criterion, so the merged list is five truths. Owner-accepted deviations are not gaps: the Next production
example shows `guards 0` with the Lens enabled (UI-SPEC amended in 5f317a5d4), the backlog and lens-geometry specs run on
the Next dev server, the mount takes fifteen options (WR-04 `credentials`), and `DevtoolsLoad.Failed.stage` gained `"options"`.

## Second round: phase 128 close-out (2026-12-16, HEAD 7b5adc9ff)

After 413f37554 the close-out fixes moved four covered files: `Mount.ts`, `mount/Eager.ts`, `spec/traceability.md` and
`scripts/check-house-style.mjs`. The commits are 302ac2ee0, 12f396628, d58a90c1a, 7af8f5f5a, 1ac607933 and ac368802d. Nothing weakens a
phase-123 truth. `Mount.ts` changed only its focus-helper import path. `Eager.ts` wraps the same render body in `Effect.fn`, and
`#mount` and the one literal `import("./Eager.ts")` (`OnDemand.ts:243`) are unchanged. The traceability edits rename the Focus path
in two rows that belong to phase 122. The house-style additions are new rules, and `no-global-write` is untouched. Owner approvals 11
to 13 touch none of this phase's files. Re-run at 7b5adc9ff: vitest `--project devtools-ui` on `OnDemand.test.ts`,
`OnDemand.subject.test.ts`, `SubjectRebuild.test.ts`, `react/QadiDevtools.test.tsx`, `effect-ui/DevtoolsMount.test.ts`, `Preset.test.ts`,
`Mount.test.ts`, `Focus.test.ts` and `FocusOnCommit.test.ts` passed (9 files, 129 tests). `node scripts/check-house-style.mjs` exited 0
("1352 file(s) clean"). `pnpm spec:verify:strict` gave PASS 21 / FAIL 0. Gate 14, Playwright and Stryker were not run. Score stays 5/5.

## Third round: milestone audit fixes (2026-12-17, HEAD d9b1c5339)

After 8a0f27852 two covered files moved. `scripts/check-bundle-sentinel.mjs` gained `--server <dist>`, which reads every `.js` file
of a server output for the live markers as string literals outside comment lines, and a browser-mode run on a directory with no Vite
manifest is now a usage error, exit 2 (8e3111cf8). The browser-mode check that truth 3 names is unchanged: `SENTINEL =
"qadi-dock-renderer"` (now `:36`), `problemsOf` and its planted manifests. `spec/invariants.md` gained revision 1.316 and two
superseded-in-part blockquotes on INV-QD-501 and INV-QD-516 (cab8f6672). Neither is a phase-123 row, and INV-QD-481 to 484 are
unchanged. The other audit commits (6f306d462, 0a092c72f, d9b1c5339) touch no file this phase covers. Re-run at d9b1c5339:
`node scripts/check-bundle-sentinel.mjs --server <missing dir>` exited 2, which means its self-check (server plants included) passed,
and the client run on `examples/effect-ui-newsroom/dist-e2e/client` exited 0. The final regression at d9b1c5339 passed every
`pnpm check` step, including gate 14, `spec:verify:strict` (PASS 21 / FAIL 0) and house style (1352 files clean). Score stays 5/5.

## What moved since the last verification, and why none of it breaks a truth

`git diff 7b092ec05 HEAD` over the covered files shows additive changes from later phases. None removes or weakens a phase-123
behaviour:

- `DevtoolsServer.ts`: three more grant routes (`remedies` from ADR-QD-246, `whoCan` from ADR-QD-248, `whyNot` from DVMCP-02). Each is
  mounted only when its own option is given, and in production only when `allowInProduction` also names it (`mountedOf`). Each is
  guarded by its own permission, which must differ from the read permission (`DevtoolsPermissionShared`, IN-A-06). The diagnostics
  read now takes `deployment`. `redact` and `permission` are still required, and the `DevtoolsDeployment` union is unchanged.
- `devtools-ui/package.json`: adds the `#timeTravel`, `#sandbox` and `#joins` conditions next to `#mount`, which is unchanged, plus
  `@qadi/effect-ui` as an optional peer.
- `OnDemand.ts` / `MountDevtools.ts` / `QadiDevtools.tsx`: the mount now takes the package-private `IslandOptions`, which adds the page
  pause and the sandbox seam. There is still exactly one string-literal `import("./Eager.ts")` (`OnDemand.ts:243`), and it is reached
  only after `refusalOf` answers `undefined` for `Read` (`:126-133`).
- `Eager.ts`: phase 128's focus-on-first-commit change (owner approval item 2, `FOCUS_FRAMES` removed). It focuses after
  `input.committed` and only while `focusIf()` holds (`:43`). This is the owner-approved replacement for the 10-frame cap that the
  old `123-UI-REVIEW.md` Info row named.
- `DevtoolsFeed.ts`: `ProvidedDevtoolsFeed` gains `sandbox` (it is `undefined` outside development). `useProvidedDevtoolsFeed` still
  returns `undefined` outside a provider and still does not throw.
- `RemoteDiagnostics.ts`: the request is factored so that `fetchGrant` shares it. `Read` is still only an exact 200 whose body
  decodes (`:271-275`), and the request keeps `cache: "no-store"` and `redirect: "manual"` (`:249-250`).
- Examples: phase 128 journey and fixture work. The build-mode gating that truth 4 names is unchanged (see below).
- `scripts/check-package-install.mjs`: gate 14 grew with checks 3e to 3m. The two-call consumer is still there (`:4235-4276`).

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 1 | `devtoolsServer({ environment, capacity, redact, permission, policy })` returns `{ layer, routes, ingest }` and owns the per-process log; omitting `redact` or `permission` does not compile; production without `allowInProduction` is refused at build time (SC1, DVPRE-01) | ✓ VERIFIED | `packages/devtools/src/server/DevtoolsServer.ts:53-55`: the `DevtoolsDeployment` union, whose production member requires `NonEmptyReadonlyArray<DevtoolsRoute>` and whose development member is `never`. `:64,66`: `redact` and `permission` are required. `mountedOf` (`:229-236`): production mounts only what `allowInProduction` names, and each grant route also needs its own option. Each mounted route takes the preset's `permission`/`policy`, or the grant's own permission (`byName`, `:284-313`). The `{ layer, routes, ingest }` interface is unchanged (`:113-120`). Re-run 2026-12-16: tstyche `--tsconfig tsconfig.tstyche.json packages/devtools/test/server/DevtoolsServer.tst.ts` gave 7/7 tests and 14/14 assertions, and vitest `DevtoolsServer.test.ts` + `RemoteDiagnostics.test.ts` passed (2 files, 61 tests). |
| 2 | A host adopts the dock with `<QadiDevtools url=… />` or `mountDevtools` alone: the preset owns feed, source, merge, subject-keyed rebuild, role graph and layout (SC2, DVPRE-02) | ✓ VERIFIED | `Preset.ts` is unchanged since 7b092ec05 (`sourceFromStream`, `mergeSources`, and a `fetchDiagnostics` poll). `QadiDevtools.tsx` still reads `useProvidedDevtoolsFeed`, and since phase 126 it also hands over the provider's sandbox seam through `mountDevtoolsWith`. `DevtoolsMount.ts` derives questions from `gates` and `catalog`. Re-run 2026-12-16: `OnDemand.test.ts`, `OnDemand.subject.test.ts`, `SubjectRebuild.test.ts`, `react/QadiDevtools.test.tsx`, `effect-ui/DevtoolsMount.test.ts` and `Preset.test.ts` passed (6 files, 71 tests). |
| 3 | In production the dock chunk is fetched only after the diagnostics probe answers 200; a 403 never fetches it; no instrument registry appears on `globalThis`; a sentinel check proves the production bundle holds no dock code before the toggle (SC3, DVPRE-03) | ✓ VERIFIED | `packages/devtools-ui/package.json:21-29`: `#mount` maps `development` to `Eager` and `default` to `OnDemand` (also under `bun`), unchanged. `OnDemand.ts:16-33` statically imports no dock, island or renderer. `:243` is the one literal `import("./Eager.ts")`, and `:133` reaches it only after a `Read`. `fetchDiagnostics` answers `Read` only for an exact 200 that decodes (`RemoteDiagnostics.ts:271-275`). `scripts/check-bundle-sentinel.mjs:27` still holds `SENTINEL = "qadi-dock-renderer"` with its self-test plants (`:102-106`). Re-run 2026-12-16: `node scripts/check-house-style.mjs` exited 0 ("1352 file(s) clean"), and its `no-global-write` scan plants its own violations every run. Gate 14 and the production e2e were not re-run here. The phase 128 final gate runs them, as the brief says. |
| 4 | Each example gates the dock and `instrument` by build mode and shows devtools in two calls (SC4, DVPRE-04) | ✓ VERIFIED | Next: `examples/nextjs-newsroom/src/server/layer.ts:39-59` sets the deployment from `NODE_ENV`, and production names `decisions` and `diagnostics`. `src/ui/Shell.tsx:61` sets `instrument = NODE_ENV !== "production"`, and `:121` renders `<QadiDevtools url="/api" … />`. Effect UI: `src/server/app.ts:90-95` gets `deploymentOf` through `Config` and falls back to production. `src/client/main.ts:78` builds the gate registry only under `import.meta.env.DEV`, `:114` mounts the apart dock only in DEV, and `src/ui/Devtools.ts:56` calls `devtoolsMount`. Plain page: `src/main.ts:223` calls `mountDevtools(host, { url: "/api", … })`, and the dock mode comes from `#mount`. Phase 128's changes to the examples were journey and fixture work (the 5,000-record backlog, `?log=`/`?mount=` fixture modes, the nonce). They did not touch the build-mode gating. |
| 5 | The public surface is frozen behind the presets, and gate 14's consumer compiles exactly the two-call setup (SC5, DVPRE-05) | ✓ VERIFIED | Re-run 2026-12-16: `node scripts/surface-diff.mjs compare 123-surface-base.json 123-surface-after.json` prints the same 7 lines as `123-surface-expected.txt` (six ADDED and the `@qadi/devtools/server` ENTRY). `packages/devtools/src/server/index.ts` still exports exactly `devtoolsServer` and the three types (`DevtoolsPermissionShared` is `@qadi/http`'s since 1ec57a666 and was not re-exported). Later phases added names elsewhere, each in its own phase's surface record. They do not remove this phase's frozen delta. Gate 14's two-call consumer is still in `scripts/check-package-install.mjs`: `:4242` `<QadiDevtools url="/api" />`, `:4264` `devtoolsMount({ url: "/api" })`, `:4270` `mountDevtools(element, { url: "/api" })`, `:4276` a server file using `devtoolsServer`. It was not executed here (phase 128's final gate runs it). |

**Score:** 5/5 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| --- | --- | --- | --- |
| `packages/devtools/src/server/DevtoolsServer.ts` | server preset | ✓ VERIFIED | substantive, grew with the grant routes; exported via `server/index.ts`, `./server` in `exports`; used by both newsroom examples and gate 14 |
| `packages/devtools/src/model/RemoteDiagnostics.ts` | `fetchDiagnostics` | ✓ VERIFIED | used by `OnDemand.ts:126` and `Preset.ts` |
| `packages/devtools-ui/src/mount/OnDemand.ts` | on-demand mount | ✓ VERIFIED | bound to `#mount` default |
| `packages/devtools-ui/src/mount/Eager.ts` | eager mount | ✓ VERIFIED | bound to `#mount` development; reached by the one `import()` |
| `packages/devtools-ui/src/Preset.ts` | client preset (stream, merge, poll) | ✓ VERIFIED | unchanged since the previous verification |
| `packages/react/src/DevtoolsFeed.ts` `useProvidedDevtoolsFeed` | non-throwing provider read | ✓ VERIFIED | used by `QadiDevtools.tsx` |
| `no-global-write` rule | house-style rule with plants | ✓ VERIFIED | `check-house-style.mjs` exit 0 at fe8db0945 |
| `spec/behaviors/37-devtools-presets.md` | BEH-QD-959..971 | ✓ VERIFIED | 13 headings |
| `spec/invariants.md` | INV-QD-481..484 | ✓ VERIFIED | headings at 6203, 6217, 6231, 6245 |

### Key Link Verification

| From | To | Via | Status | Details |
| --- | --- | --- | --- | --- |
| `MountDevtools.ts` | `mount/OnDemand.ts` / `mount/Eager.ts` | `#mount` import condition | WIRED | `package.json:21-29`; `mountDevtools` and `mountDevtoolsWith` both bind it |
| `OnDemand.ts` | `Eager.ts` | string-literal `import()` after `Read` | WIRED | `:133`, `:243` |
| `OnDemand.ts` | diagnostics route | `fetchDiagnostics(url + devtoolsPath("diagnostics"))` | WIRED | `:126-133` |
| `devtoolsServer.routes` | `@qadi/http` route constructors | `mountedOf` + `byName` | WIRED | `:229-236`, `:284-317` |
| `devtoolsServer.layer` / `routes` / `ingest` | one decision log | `Effect.cached(makeDecisionLog)` | WIRED | cross-runtime one-log test passes (re-run) |
| `QadiDevtools` | provider feed | `useProvidedDevtoolsFeed` | WIRED | `QadiDevtools.tsx` |
| spec rows | tests | `spec/traceability.md` | WIRED | `pnpm spec:verify:strict` re-run 2026-12-16: PASS 21 / FAIL 0 (746 cited test files exist) |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| --- | --- | --- | --- | --- |
| `devtoolsServer.routes` (diagnostics) | `read` | `makeDiagnosticsRead({ collector, redaction, log: { environment, epoch }, deployment })` over the served log | Yes | ✓ FLOWING |
| Dock records (eager mount) | source | `sourceFromStream` on `url + /__decisions`, merged with host source | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| --- | --- | --- | --- |
| Server preset and fetchDiagnostics | `pnpm exec vitest run --maxWorkers=6 --project devtools packages/devtools/test/server/DevtoolsServer.test.ts packages/devtools/test/model/RemoteDiagnostics.test.ts` | 2 files, 61 tests passed | ✓ PASS |
| On-demand mount, subject rebuild, wrappers, preset | `pnpm exec vitest run --maxWorkers=6 --project devtools-ui …OnDemand.test.ts …OnDemand.subject.test.ts …SubjectRebuild.test.ts …react/QadiDevtools.test.tsx …effect-ui/DevtoolsMount.test.ts …Preset.test.ts` | 6 files, 71 tests passed | ✓ PASS |
| Compile refusals | `pnpm exec tstyche --tsconfig tsconfig.tstyche.json packages/devtools/test/server/DevtoolsServer.tst.ts` | 7 tests, 14 assertions passed | ✓ PASS |
| Surface frozen | `node scripts/surface-diff.mjs compare 123-surface-base.json 123-surface-after.json` vs `123-surface-expected.txt` | same 7 lines | ✓ PASS |
| House style (incl. `no-global-write`) | `node scripts/check-house-style.mjs` | exit 0, 1352 files clean | ✓ PASS |
| Traceability | `pnpm spec:verify:strict` | PASS 21 / FAIL 0 | ✓ PASS |
| Gate 14, Playwright production e2e | not run (per the phase 128 re-verify brief, the final gate runs them) | – | ? SKIP |

### Probe Execution

Step 7c: no `scripts/*/tests/probe-*.sh` declared by the phase. Gate 14's on-demand run, condition resolution and sentinel
check are the phase's probes. They run inside `pnpm spec:package`, which phase 128's final gate re-runs. They were not re-run in this
re-verification.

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

The moved covered files have no new `TBD`, `FIXME` or `XXX` marker, and the house-style gate is green.

| File | Line | Pattern | Severity | Impact |
| --- | --- | --- | --- | --- |
| `examples/effect-ui-newsroom/src/ui/Devtools.ts` | ~23 | module `let held` with a `shortcut:` comment | ℹ️ Info | example code, outside `MODULE_STATE_BUDGET`'s `packages/*/src` scope; documented limit |
| `examples/plain-page/src/main.ts` | – | gate registry made in every build mode | ℹ️ Info | the plain page has no `instrument`/provider; D-16 scopes build-mode gating to `instrument` (React) and Effect UI's registry; the registry is closure state |
| `123-UI-REVIEW.md` | – | 20/24; pill inset raw `16px`, 10-frame focus cap | ℹ️ Info | visual polish, handed to phase 128. The 10-frame cap is gone: phase 128 replaced it with focus on first commit (owner approval item 2) |

### Human Verification Required

None. Every behavior-dependent truth (probe-then-load ordering, superseded activations, subject teardown) is exercised by
named tests that pass, and the production-build behavior by Playwright specs in the cited `pnpm example` run.

(History kept verbatim from the 2026-12-07 report. The 2026-12-16 re-verification re-ran the named tests and added no
human item.)

### Gaps Summary

No gaps. All five success criteria still hold in code and in the tests re-run at fe8db0945. The changes from phases 124 to 128 to the
covered files are additive (grant routes, more import conditions, island inputs) or owner-approved (focus on first commit). None
weakens the production refusal, the probe-gated load or the two-call adoption.

---

_Verified: 2026-12-16T09:42:36Z (re-verification for phase 128; previous 2026-12-07T17:05:00Z); third round 2026-12-17T01:47:42Z at d9b1c5339_
_Verifier: Claude (gsd-verifier)_
