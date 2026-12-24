---
phase: QD-137-devtools-showcase
plan: 11
subsystem: website
status: complete
tags: [verification, merge-gate]
requires: [137-10, 137-17]
provides:
  - "every affected step of the root check green, coverage and the four mutation suites included"
affects: []
key-files:
  created: []
  modified: [packages/devtools-ui/test/Mount.test.ts, packages/devtools/test/model/AdvancingClock.test.ts, apps/website/src/content/docs/docs/devtools-showcase.mdx]
decisions:
  - "The owner said not to wait for a quiet machine, so the timing-sensitive steps ran under load"
  - "A mutation score that rests on timeouts was retested without them; two tests added to Mount.test.ts"
  - "No per-file floor added: no why-not file is on any perFileFloor list, so the plan's rule for adding AdvancingClock.ts and WhyNotSupply.ts has nothing to follow"
metrics:
  tasks: 0
  commits: 1
actuals:
  tokens: 0
  tasks: 0
  commits: 1
commits: 1
plan_head_before: ad449e280657b94828a3b868d63a2e7c6317c665
plan_head_after: a53dce094
completed: 2026-12-24
---

# Phase 137 Plan 11: The final run

Every step of the root `check` this phase can affect exits 0. DEVX-01 and DEVX-02 are complete.

## Steps that do not depend on timing (first run on `ad449e280`, all exit 0)

Logs: `.scratch/v117-kit/137/11-<name>.log`.

| Log | Command as run | Duration |
|-----|----------------|----------|
| build | `pnpm build` | 2s |
| step01 | `pnpm exec tsc -b tsconfig.json` | 1s |
| step02 | `pnpm exec tsc -p tsconfig.test.json` | 9s |
| step03 | `pnpm exec oxlint` | 1s |
| step04 | `node scripts/check-house-style.mjs` | 26s |
| step05 | `pnpm exec madge --circular --extensions ts,tsx packages/*/src` | 10s |
| step06 | `node scripts/run-tstyche.mjs` | 144s |
| step08 | `pnpm exec vitest run --root features --maxWorkers=3` (608 passed) | 3s |
| step09 | `node scripts/check-doc-examples.mjs` | 2s |
| step10 | `bash spec/scripts/verify-traceability.sh --strict` | 313s |
| step11 | `node scripts/check-dod-table.mjs` | 2s |
| step12 | `node scripts/check-devtools-claims.mjs` | 0s |
| step13 | `node scripts/check-api-surface.mjs` | 1s |
| step14 | `node scripts/check-package-install.mjs` (Node 26.13.0) | 125s |
| step14-node22 | the same (Node 22.12.0) | 52s |
| step15-static | Next example: typecheck, build, vitest (84 passed) | 10s |
| step16-static | Effect UI example: typecheck, vitest (102 passed), both builds, both sentinels | 32s |
| step17-static | plain page: typecheck, both builds, both sentinels | 5s |
| step29 | `node scripts/check-website-doc-examples.mjs` | 37s |
| step30-static | website: `astro check` (0 errors), vitest (428 passed) | 22s |
| step31 | `node scripts/check-publish-status.mjs` | 0s |
| step32 | `node scripts/bench/analyze.mjs --self-test` | 1s |
| step33 | `node scripts/surface-diff.mjs --self-test` | 1s |
| step34 | `node scripts/bench/criteria.mjs --self-test` | 3s |
| website-build | `pnpm --filter @qadi/website build` | 33s |
| step35 | `node scripts/check-website-links.mjs` | 2s |
| step36 | `node scripts/check-website-claims.mjs` | 11s |

Steps 1, 2, 3, 4, 9, 10, 11, 12, 13, 29, 35 and 36 were run again on `a53dce094`, all exit 0. The others were not: since
`ad449e280` no shipped source, `.tst.ts` file, manifest of a package, or script changed.

## Timing-sensitive steps (on `7a83e25ab`, all exit 0)

| Log | Result |
|-----|--------|
| step07 `pnpm coverage` | 14,229 passed, 3 skipped, every threshold met (second run, load about 55) |
| step15 Next example | 57 browser tests |
| step16 Effect UI example | 79 browser tests |
| step17 plain page | 146 browser tests |
| step30 website build | 429 unit, 941 browser tests |
| website-e2e | 941 browser tests, a second pass |
| mutation-core | 96.14 (95.69 with timeouts counted as missed) |
| mutation-devtools | 92.16 (91.94) |
| mutation-devtools-ui | 92.29 (89.88) |
| mutation-cli | 97.74 (97.10) |
| mutation-files | `check-mutation-files`: 69 files at 80 or more |

**The first coverage run failed.** Under load 75 to 108, six tests in four files hit their time limits; none gave a wrong
answer. Alone, the four files passed 186 tests in 8 s, and the full second run passed with no source change.

**Timeouts counted as kills.** Four `@qadi/devtools-ui` files were at 80 only through timeouts. Retested with a 60 s limit and
three workers: `Pill.ts` 100, `PinStorage.ts` 87.2, `SandboxLive.ts` 93.5 (83.9 without its three repeatable timeouts), and
`Mount.ts` 79.7. `Mount.ts` is unchanged since v1.16 and is on no `perFileFloor` list, so no gate failed. Two tests were added
(`a53dce094`): a replaced poll aborts its waiting probe, and a second sandbox end keeps its whole interval. Each fails on the
planted bug it names (four planted in memory, four caught). `Mount.ts` was not rescored by a whole Stryker run afterwards.

**`AdvancingClock.ts`, new in this phase, scored 76.5** (13 of 17) in the same run, and is on no `perFileFloor` list. Two of the four
survivors change no behavior. The other two now each fail a new test: the clock never moves back when a real wait ends after
a longer jump, and a marked sleep with no end does not finish.

## Checks over the phase (base `09e9d1213`)

- **D-22 and D-34:** the changed expectations in test files that existed at the base are the approved eleven:
  `WhyNotPanel.test.ts:70`, `:71`; `inspector.spec.ts:158`; `WhyNotRemedies.test.ts:117`, `:123`, `:161`, `:243`, `:244`,
  `:247`, `:248`; `surface.tst.ts:1227` (title on `:1226`). Other removed lines are imports
  (`docs-policies.test.ts`, `WhoCanTool.test.ts`) and inputs that gained `unsupplied: []` (`WhyNotView.test.ts`).
- Since `2a3e958e9`, the one commit in `captures.json`, no shipped source under `packages` changed: only tests, the captures'
  own support files and the example's two start scripts. The captures still show the current dock.
- No version and no `stryker*.mjs` changed since the base. The one `package.json` that did is the Next example's
  (`--hostname localhost`, `7a83e25ab`).
- Ports 3211 and 3212 had no listener before or after. No server or throwaway config of this run is left.

## Deviations from Plan

The plan asked for coverage once, on an idle machine. The owner said on 2026-12-23 not to wait for one, so it ran under load
and needed a second run, whose log replaced the first's. No shipped source file changed.

## Known Stubs

None.
