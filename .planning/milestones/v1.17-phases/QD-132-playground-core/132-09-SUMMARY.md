---
phase: QD-132-playground-core
plan: 09
subsystem: website-claims-gate
tags: [claims-gate, presets, bundle-budget, effect-isolation, planted-self-check]

requires:
  - phase: QD-132-01
    provides: "website-bundle.mjs (bundleFigures, closure, PLAYGROUND_BUDGET, EFFECT_FINGERPRINT) and the engine"
  - phase: QD-132-03
    provides: "spike: pass (precondition)"
  - phase: QD-132-05
    provides: "the six presets"
  - phase: QD-132-08
    provides: "share.js and view.js, now reachable from the playground page"
provides:
  - "scripts/lib/website-presets.mjs: REQUIRED_PRESET_IDS, PRESET_KEYS, checkPresets, loadAndCheckPresets, PRESETS_SELF_CHECK (18 cases), runPresetsSelfCheck"
  - "scripts/lib/website-bundle.mjs: checkBundle, BUNDLE_SELF_CHECK (12 cases), runBundleSelfCheck, PLAYGROUND_MEASURED"
  - "the [presets], [playground-budget] and [effect-isolation] families in check-website-claims.mjs, inside the existing step 31 (no new pnpm check step)"
affects: [QD-132 plan 10]

actuals:
  tokens: 14000
  tasks: 2
  commits: 2
plan_head_before: 6d3f6234ac5791b22fe37bf80087ef89e0115356
plan_head_after: bee2417c5541112e094074de88c3a51bbcb28f99

tech-stack:
  added: []
  patterns:
    - "a judging function over already-computed outcomes, so its planted cases need no engine; the gate computes outcomes and hands them in"
    - "a frozen planted table whose expectation is a distinctive fragment of the problem text, and an emptied table is itself the failure `no planted case`"
    - "a positive control for a fingerprint scan: the fingerprint must be found in the worker graph or the run fails as stale"

key-files:
  created:
    - scripts/lib/website-presets.mjs
  modified:
    - scripts/lib/website-bundle.mjs
    - scripts/check-website-claims.mjs

key-decisions:
  - "[presets] runs before the astro-floor skip and reads sources, so it stays on every Node leg; it needs @qadi/core's lib/, and a failed import prints one line naming pnpm typecheck"
  - "[effect-isolation] follows the `any` closure from every other built page, memoised by root set, and reports each leaking chunk once with the first page that reaches it"
  - "PLAYGROUND_MEASURED is recorded, not enforced, on the CLAIM_FLOOR model; only PLAYGROUND_BUDGET decides pass or fail"

requirements-completed: [PLAY-03, PLAY-05]

duration: 20min
completed: 2026-12-05
status: complete
---

# Phase 132 Plan 09: Presets and bundle gates Summary

**The claims gate now evaluates every playground preset with the real engine in Node, holds the playground route to 200,000 gzip bytes of JavaScript, and keeps Effect in the worker graph only, each family proving itself on planted input first.**

## Accomplishments

- `[presets]` (D-22, D-23): `loadAndCheckPresets` reads `playground-presets.json`, runs `runPlayground` over `@qadi/core`'s built `lib/` for each preset with `JSON.stringify(value, null, 2)` texts, and `checkPresets` judges the outcomes. It fails on: a missing file; fewer than 4 or more than 6 entries; a missing key; an `expect` that is not exactly `Allow`/`Deny`; a repeated id; a missing required id; a missing verdict; a `Refused`, `Failed` or unknown outcome; a decided verdict different from `expect`; preset 1 or 2 disagreeing with `arch[0].allow` / `arch[1].allow`; fewer than two landing scenarios. An engine import failure prints one line naming `pnpm typecheck`.
- `[playground-budget]` and `[effect-isolation]` (D-27, D-28, D-29): `checkBundle` reuses plan 01's `bundleFigures` (so every reachable JS file counts once, share.js and view.js included) and fails on a missing page, an empty closure, a dangling chunk, a total over `PLAYGROUND_BUDGET`, a fingerprint in no worker chunk (stale), and the fingerprint in the playground's initial chunks or inline scripts or in anything reachable from any other built page.
- Every run prints initial, total and worker figures against 200,000.

## First real measurement (2026-12-05, after `pnpm website`)

| Figure | gzip bytes |
|--------|-----------|
| initial | 6,569 |
| total | 69,698 (of 200,000) |
| worker | 63,129 |

Initial closure: `SiteNav.astro_astro_type_script_index_0_lang.*.js`, `page.*.js`, `playground.astro_astro_type_script_index_0_lang.*.js` (0 inline bodies). Worker closure: `worker-o6RhM3g1.js`, which holds the fingerprint `~effect/Layer/MemoMap` once. No chunk is missing. Recorded in `PLAYGROUND_MEASURED`.

## Gate output (`node scripts/check-website-claims.mjs`, exit 0)

```
website-claims: self-check passed (62 cases)
website-runtime: self-check passed (6 cases)
landing-names: self-check passed (9 cases)
landing-names: 36 name(s) checked, 2 arch scenario(s) agree
website-presets: self-check passed (18 cases)
website-claims: [presets] 6 preset(s) evaluated by @qadi/core, every expected decision holds
website-claims: 47 page(s) scanned, 96 fact literal(s) agree with scripts/lib/website-facts.mjs (floor 6), 1 banned-phrase hit(s) allow-listed
website-bundle: self-check passed (12 cases)
website-claims: [playground-budget] initial 6569 B, total 69698 B of 200,000 B gzip (worker 63129 B; recorded 2026-12-05: total 69698 B)
website-claims: [effect-isolation] fingerprint in 1 worker chunk(s), in none of 14 chunk(s) reached from 46 other page(s)
```

Total self-check cases in the gate: 77 before (62 + 6 + 9), 107 after (+18 presets, +12 bundle).

## Planted cases (each seen to fail before the real scan)

`[presets]` (17 failing cases plus one control): a missing file, three entries, seven entries, an empty file, a missing key, a repeated id, a missing required id, only Allow, only Deny, an expect that is not a verdict, a Refused outcome, a Failed outcome, an unknown outcome, a verdict different from its expect, each landing tie broken (two), no landing scenarios. Each reported its own `[presets]` line when run through `checkPresets`.

`[playground-budget]` / `[effect-isolation]` (11 failing cases plus one control): a total over a 10 B budget, no playground page, a page with no script, a script and a static import the build does not hold, Effect in a landing chunk, in a landing inline script, in a chunk a docs page reaches (the worker named by a landing-side chunk), in the playground's initial chunk and in its inline script, and a fingerprint the worker lacks.

Failing-direction proof on real input (no tracked file touched): a copy of the presets under `reports/` with `unwired-resolver-denies` flipped to `Allow` reported `[presets] unwired-resolver-denies: expect is "Allow" but the engine decided "Deny"`; the real `dist/` under a 1,000 B budget reported `[playground-budget] total 69698 B gzip is over the 1000 B budget`; an absent fingerprint reported `[effect-isolation] ... is in no worker chunk; it is stale`.

## Deviations from Plan

None - plan executed exactly as written. The engine-import failure branch (core `lib/` unbuilt) was written to the plan's text but not exercised, because `lib/` is built here.

## Known Stubs

None.

## Task Commits

1. Task 1: `a40e4e43` feat(132-09): the claims gate evaluates every playground preset in Node
2. Task 2: `bee2417c` feat(132-09): gate the playground budget and Effect isolation from dist/

## Verification

- `pnpm website` rebuilt `dist/` (63 e2e tests passed inside it); `node scripts/check-website-claims.mjs` exit 0.
- `pnpm exec oxlint` over the three files: exit 0, no output.
- No `pnpm check` step added; `check-house-style.mjs`, `check-package-install.mjs`, `.changeset/`, dependencies and lockfile untouched. No API newer than Node 22 used (`Object.hasOwn`, `readdirSync` recursive with `parentPath`, already used by `readBuiltPages`).

## Self-Check: PASSED

- `scripts/lib/website-presets.mjs` exists; `scripts/lib/website-bundle.mjs` and `scripts/check-website-claims.mjs` modified.
- Commits `a40e4e43` and `bee2417c` are ancestors of HEAD.
