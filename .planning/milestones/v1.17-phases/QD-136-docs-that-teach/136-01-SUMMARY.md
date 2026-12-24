---
phase: QD-136-docs-that-teach
plan: 01
subsystem: website
status: complete
tags: [baseline, claims-gate, facts, bin-only, gate-count]
requires: []
provides:
  - the merged tree's 14 unlisted non-mutation merge-gate steps each run once, all green, with logs
  - keyed applicationNodeFloors ({ name, dir, floor }) from readFacts
  - a bin-only floor admitted only under that package's /docs/packages/<dir>/ pages
  - planted cases for the bin-only exemption (5 facts, 4 claims)
  - "[gate-count-presence] over the built landing, with planted cases built from the real markup"
affects: [136-02, 136-03, 136-04, 136-13, 136-15]
key-files:
  modified:
    - scripts/lib/website-facts.mjs
    - scripts/lib/website-claims.mjs
    - scripts/check-website-claims.mjs
    - apps/website/PRODUCT.md
    - apps/website/src/content/docs/docs/reference/upgrading.md
decisions:
  - "A floor is a fact of its own package's pages: nodeLiteral reads the page path and admits an application floor only under /docs/packages/<dir>/"
  - "Presence reads the landing spaced at inline tags (the way family one reads it), not joined"
metrics:
  tasks: 3
  commits: 2
  plan_head_before: 558d17cc95dcf55a58f3d52aadb38d8e922bf9a5
  plan_head_after: 1770fec9405e6e83d2c4f2d2bebce6d71ba63214
actuals:
  tokens: 30000
  tasks: 3
  commits: 2
commits: 2
plan_head_before: 558d17cc95dcf55a58f3d52aadb38d8e922bf9a5
plan_head_after: 1770fec9405e6e83d2c4f2d2bebce6d71ba63214
completed: 2026-12-19
---

# Phase 136 Plan 01: Baseline of the merged tree, the CLI floor, bin-only cases and gate-count presence Summary

The merged tree is green on every step the merge brief did not list, so nothing red needed a root-cause fix; the CLI's Node floor now reads as true only on the CLI's own pages, the bin-only exemption has failing cases, and the landing's merge-gate count is required where it renders.

## Baseline (Task 1)

Run one by one on the merged tree before any content edit, from the repository root, stdin closed, logs in `/private/tmp/claude-502/qadi-v117-kit/136/step-<N>.log`.

| Step | Command as run | Exit | Duration |
|------|----------------|------|----------|
| 4 | `node scripts/check-house-style.mjs` (after the throwaway config was gone) | 0 | 5s |
| 5 | `pnpm exec madge --circular --extensions ts,tsx packages/*/src` | 0 | 3s |
| 6 | `node scripts/run-tstyche.mjs` | 0 | 39s |
| 7 | `pnpm exec vitest run --coverage --maxWorkers=6` | 0 | 130s |
| 8 | `pnpm exec vitest run --root features --maxWorkers=6` (38 files, 608 tests) | 0 | 6s |
| 10 | `bash spec/scripts/verify-traceability.sh --strict` (PASS 21, FAIL 0, SKIP 0) | 0 | 127s |
| 14 | `node scripts/check-package-install.mjs` (12 packages pack, resolve and authorize, 790 runtime exports) | 0 | 39s |
| 15 | `pnpm --filter @qadi/example-nextjs typecheck` | 0 | 1s |
| 15 | `pnpm --filter @qadi/example-nextjs build` | 0 | 5s |
| 15 | `pnpm exec vitest run --root examples/nextjs-newsroom --maxWorkers=6` | 0 | 4s |
| 15 | `pnpm --filter @qadi/example-nextjs exec playwright install --with-deps chromium` | 0 | 1s |
| 15 | e2e through the throwaway `playwright.3299.config.ts` (sed 3211 to 3299, 3212 to 3298; `grep` refusal of the old ports; run; delete), 50 passed | 0 | 26s |
| 16 | `VITEST_MAX_WORKERS=6 pnpm --filter @qadi/example-effect-ui check` | 0 | 147s |
| 17 | `pnpm --filter @qadi/example-plain-page check` | 0 | 160s |
| 30 | `VITEST_MAX_WORKERS=6 node scripts/check-website-build.mjs` (`[build-warning]` 0 warning lines) | 0 | 478s |
| 32 | `node scripts/bench/analyze.mjs --self-test` | 0 | 0s |
| 33 | `node scripts/surface-diff.mjs --self-test` | 0 | 1s |
| 34 | `node scripts/bench/criteria.mjs --self-test` | 0 | 2s |

Fourteen steps (4, 5, 6, 7, 8, 10, 14, 15, 16, 17, 30, 32, 33, 34), every final status `0`. Step 15 is decomposed into its five commands, each green. Gate 14 (`node scripts/check-package-install.mjs`) output is kept for plan 02 at `136/gate14-before-node26.out` (2,148 bytes) and `.err` (4,320 bytes), taken on the default Node 26.13.0.

Ports: `lsof -nP -iTCP:3211 -iTCP:3212 -sTCP:LISTEN` printed nothing before and nothing after the run (`136/lsof-before.txt`, `lsof-after.txt`), so the owner's tunnel was not up and was never touched. The throwaway config is gone (`git ls-files --others --exclude-standard` prints nothing for it). `git status --short` before and after Task 1 was the same: ` M .planning/config.json` and `?? .planning/state.json`, the owner's two files.

## Follow-ups (Tasks 2 and 3)

| Self-check | Before | After |
|------------|--------|-------|
| Facts (`FACTS_SELF_CHECK`) | 17 | 22 (+5) |
| Claims (`CLAIMS_SELF_CHECK`) | 63 | 71 (+4 bin-only floor, +4 gate-count agreement) |
| Gate-count presence (`GATE_COUNT_PRESENCE_SELF_CHECK`) | none | 4 |

- **D-03.** `readFacts(root).applicationNodeFloors` is `[{ name, dir, floor }]` sorted by name, one per bin-only package whose floor differs from the library floor (today `[{"name":"@qadi/cli","dir":"cli","floor":">=22.19.0"}]`). `nodeLiteral(raw, facts, page)` agrees with `nodeFloor` anywhere and with an application floor only when `page` starts with `/docs/packages/<dir>/`; every `FAMILIES` `read` takes the page path as its third parameter. Upgrading's 0.13 CLI note links `/docs/packages/cli/#requirements` instead of restating `>=22.19.0` (`grep -c '22\.19'` on it: 1 to 0; step 35's fragment check passes).
- **D-04.** `FACTS_SELF_CHECK` gains the bin-only fixture `@fx/d` (`bin`, a `./package.json`-only `exports`, `engines.node >=22.19.0`, `dependencies.effect ~4.2.0`, its `CHANGELOG.md`) and five cases: a differing floor gives one keyed entry; an equal floor gives none; no `engines.node` is refused (`packages/d/package.json`); a library package on another floor beside it is still refused (`packages/b/package.json`); its effect range comes from `dependencies.effect`. The claims gate gains four cases: the CLI floor and the library floor pass on the CLI page; the CLI floor fails on the landing, on Upgrading and on `/docs/packages/http/`. A scratch mutation that admitted the floor on every page made exactly those three cases fail.
- **D-05.** Four claims cases built from the real built markup of Status (`merge gate` pair) and Proof (`merge-gate steps` bar) agree at the fact's count and fail `[fact-literal]` one short. `checkGateCountPresence({ html, gateCount })` requires `merge gate <n> steps` and `merge-gate steps <n>` in the landing, each missing form one `[gate-count-presence] /index.html: the "<label>" count is not rendered as <n>` problem; four planted landings (both, no Status pair, no Proof bar, Status pair at another number) are judged on every run. Planting proof: with `36 steps` removed from a scratch copy of the built landing, one problem is returned; the real landing returns none. `PRODUCT.md` line 30 names no package count (`grep -c 'ten packages'`: 1 to 0).

## Verification

`node scripts/check-website-claims.mjs` exit 0 (`self-check passed (71 cases)`, `[gate-count-presence] self-check passed (4 cases)`, `the landing renders the merge-gate count (36) in both places`, 109 fact literals over 53 pages); `node scripts/check-website-links.mjs` exit 0; gate 11 (`node scripts/check-dod-table.mjs`) 36 steps match; `node scripts/check-house-style.mjs` and `node scripts/check-website-doc-examples.mjs` exit 0; `grep -c 'applicationNodeFloors: \[\]' scripts/lib/website-facts.mjs` stays 1. The site was built once after the Upgrading edit (`01-build.log`).

## Commits

- `762c76fc5` fix(136-01): the CLI's Node floor is a fact of the CLI's pages only
- `1770fec94` fix(136-01): the landing's merge-gate count is required where it renders

Task 1 made no commit: nothing was red.

## Deviations from Plan

**1. [Plan wording] Presence reads the spaced text, not the joined one.** The plan says `checkGateCountPresence` reads `visibleBlocks(html, true)` and requires `merge gate <n> steps`. The joined read drops the space at an inline tag, so the built Status pair (`merge gate</span><span>36 steps`) reads `merge gate36 steps` there and would never match. The function reads `visibleBlocks(html)` (spaced), the form family one agrees on, so presence and agreement read the same text. Commit 1770fec94.

**2. [Plan wording] Four claims cases cover five assertions.** The plan lists the CLI floor passing on the CLI page, failing on three other pages, and the library floor passing there (five assertions) but counts four cases. One case holds both passing literals on the CLI page, and each failing page is its own case, so every assertion is planted and the count is +4. Commit 762c76fc5.

**3. [Plan wording] The fifth facts case reads the effect range through a catalog.** The bullet's literal `~4.2.0` is the fixture's own `dependencies.effect`, already in the first case's expectation; the fifth case uses `dependencies.effect: "catalog:peerUi"` (which resolves to `~4.2.0`) so it is a distinct input. The equal-floor case takes its empty list from `CONTROL_EXPECT.returns.applicationNodeFloors` so the `applicationNodeFloors: []` count stays at baseline 1.

## Notes for the next plans

- Plan 02: the gate 14 (`node scripts/check-package-install.mjs`) baseline is on Node 26.13.0 at `/private/tmp/claude-502/qadi-v117-kit/136/gate14-before-node26.out` and `.err`; it passed in 39s with 12 packages and 790 runtime exports.
- The claims gate's built-landing checks read `apps/website/dist`, which is currently the build from this plan's Task 2 (ignored, not committed).
- No failure was found and none left unfixed. Step 4 now runs with no throwaway config present, and nothing of this plan binds ports 3211 or 3212.

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. The change narrows what the claims gate admits (T-136-01) and adds a presence check; no endpoint, auth path or file access is added.

## Self-Check: PASSED

Modified files exist; commits 762c76fc5 and 1770fec94 are on `website`; the throwaway config is gone.
