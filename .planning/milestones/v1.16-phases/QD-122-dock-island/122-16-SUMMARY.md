---
phase: QD-122-dock-island
plan: 16
subsystem: devtools-ui
tags: [spike, verdict, c1, c4, c5, playwright, axe, adr-qd-242, react]

requires:
  - phase: QD-122-dock-island
    provides: "the pre-registered criteria.json (plan 04, commit 83e36c23); both candidates, the harness and the partial results of C2, C3 and C5's marker (plans 14 and 15)"
provides:
  - "the verdict, printed by .planning/phases/QD-122-dock-island/spike/verdict.mjs: renderer react"
  - "spike/results.json and spike/verdict.json (with the blob shas of both inputs), and verdict.mjs kept so the verdict can be re-run after the spike is deleted"
  - "ADR-QD-242's Measured section and Renderer import set, filled"
  - "packages/devtools-ui/spike/ deleted with both candidates, and @axe-core/playwright, @playwright/test and vite removed from devDependencies"
affects: [QD-122 plans 17 to 24 and 33 (each runs the React branch and strikes the Effect UI branch)]

actuals:
  tokens: 40000
  tasks: 3
  commits: 4

tech-stack:
  added: []
  patterns: ["a verdict is a self-tested script over pre-registered criteria, with a merge step that refuses a mis-scoped key", "in-page frame sampler plus longtask observer plus MessageChannel post-frame timestamp for keypress-to-paint"]

key-files:
  created:
    - .planning/phases/QD-122-dock-island/spike/verdict.mjs
    - .planning/phases/QD-122-dock-island/spike/verdict.json
    - .planning/phases/QD-122-dock-island/122-16-base.sha
  modified:
    - .planning/phases/QD-122-dock-island/spike/results.json
    - .planning/phases/QD-122-dock-island/spike/partial-effect-ui.json
    - .planning/phases/QD-122-dock-island/spike/partial-react.json
    - spec/decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md
    - spec/README.md
    - packages/devtools-ui/package.json
    - pnpm-lock.yaml
  deleted:
    - packages/devtools-ui/spike/ (the harness, both candidates, the size entries, the spike scripts; 34 files)

key-decisions:
  - "Verdict: react. The Effect UI candidate missed C2 (198.94 KB gzip against a bound of 140) and C4 on both mount routes; the rule takes the React island."
  - "No criterion, bound, measure or rule was changed; criteria.json is byte-identical to plan 01's commit (blob 26f438bb522f30f432408492723603a2ef04b14c)."

patterns-established:
  - "verdict.mjs --merge builds results.json from partial files and exits 2 on a key criteria.json does not give a scope"

requirements-completed: []

duration: single session
completed: 2026-12-06
status: complete
commits: 4
plan_head_before: 32a1c605ff3c22994ddef4e89b8ff23a731c2c33
plan_head_after: fd30963d0a9de3b6a4a78ccfa827ec9728322ac4
---

# Phase QD-122 Plan 16: The verdict, the ADR addendum and the spike's deletion Summary

**The mechanical verdict is `react`: the Effect UI candidate passed C1, C3 and C5 but missed C2 (198.94 KB gzip against 140) and C4 (keyboard path and axe, on both mount routes); the spike is deleted.**

**Classification stated before the run.** A C5 difference in dev-only attributes or console lines is listed and is not behaviour-changing; a difference in roles, names, focus, texts, live regions or element counts is. (No difference of either kind occurred.)

## Verdict (winner, last sha, and what is struck)

- **Winner:** React in a shadow root (`createRoot` on a child of the island's open root). `verdict.json` has `renderer: "react"`.
- **struck: effect-ui.** Plans 17 to 24 and 33 run the React branch and strike the Effect UI branch.
- **Last commit that holds the winner's candidate (and the Effect UI candidate and the harness):** `6fbf91e9f1f62296606feea4905039dd186b6a5b` (the ADR commit, the parent of the deletion). The measured state is `65453d51d991c80e09b8936f174720a1db9f2e02`, whose `packages/devtools-ui/spike/` tree is identical. Plan 17 starts from `git show 6fbf91e9f:packages/devtools-ui/spike/react/Renderer.tsx` (and `entry.tsx`, and the island's `src/` modules).
- **Deletion commit:** `fd30963d0a9de3b6a4a78ccfa827ec9728322ac4`.

## The printed verdict lines

Output of `node .planning/phases/QD-122-dock-island/spike/verdict.mjs criteria.json results.json --out verdict.json` (tab-separated: criterion, measure, value, operator, bound, PASS or MISS, scope):

```
C1	frame_p95_ms	16.700000000000728	<=	33.4	PASS	rate_50
C1	keypress_to_paint_p95_ms	30.200000047683716	<=	100	PASS	rate_50
C1	long_task_max_ms	0	<=	200	PASS	rate_50
C1	row_elements_max	25	<=	100	PASS	rate_50
C1	focus_kept	true	==	true	PASS	rate_50
C1	frame_p95_ms	33.399999999999636	<=	33.4	PASS	rate_500
C1	keypress_to_paint_p95_ms	62.60000002384186	<=	100	PASS	rate_500
C1	long_task_max_ms	0	<=	200	PASS	rate_500
C1	row_elements_max	25	<=	100	PASS	rate_500
C1	focus_kept	true	==	true	PASS	rate_500
C2	effect_ui_gzip_kb	198.94	<=	140	MISS	bundle
C3	stories_missing	0	==	0	PASS	story_play
C3	plays_failing	0	==	0	PASS	story_play
C4	keyboard_path_ok	false	==	true	MISS	mountEffect_in_shadow_root
C4	axe_violations	3	==	0	MISS	mountEffect_in_shadow_root
C4	keyboard_path_ok	false	==	true	MISS	defineElement_shadow
C4	axe_violations	3	==	0	MISS	defineElement_shadow
C5	dev_build_has_dev_marker	true	==	true	PASS	dev_vs_prod
C5	prod_build_has_dev_marker	false	==	false	PASS	dev_vs_prod
C5	behaviour_changing_diffs	0	==	0	PASS	dev_vs_prod
RECORD	C1	cpu_4x	cpu_throttle_4x	{"rate_50":{"frame_p95_ms":66.79999999999927,"keypress_to_paint_p95_ms":169,"long_task_max_ms":92,"row_elements_max":25,"focus_kept":true,"raw":{"rate":50,"throttle":true,"run_millis":17025,"frames":288,"frame_p50_ms":66.59999999999854,"frame_max_ms":100.10000000000036,"presses_measured":60,"long_tasks":210,"focus_from_index":701,"focus_to_index":761,"page_errors":[]}},"rate_500":{"frame_p95_ms":133.29999999999927,"keypress_to_paint_p95_ms":10579,"long_task_max_ms":149,"row_elements_max":27,"focus_kept":true,"raw":{"rate":500,"throttle":true,"run_millis":20023,"frames":226,"frame_p50_ms":83.39999999999964,"frame_max_ms":183.29999999999927,"presses_measured":60,"long_tasks":208,"focus_from_index":701,"focus_to_index":143,"page_errors":[]}}}
RECORD	C2	bundle	react_gzip_kb	213.93
verdict: react
```

Plan 15 had already measured C2 at 198.94 KB, so C2 alone fixed the verdict as `react` under the rule; C1, C4 and C5 were run for the record, as instructed, and went into `results.json` and the ADR.

Notes on the numbers (all in the ADR's Measured section):

- C1 `rate_500` Effect UI frame p95 is 33.399999999999636 against 33.4: a pass by inclusivity, one timer step from the bound.
- The React candidate met every C1 bound at both rates unthrottled (frame p95 16.8 ms at both, keypress to paint 26.7 and 58.3 ms), so no unthrottled React C1 miss is carried to Phase 128. The 4x throttle record at 500 records/s is carried: Effect UI took 10,579 ms (p95) to paint a pressed row, React 5,786 ms and lost focus on some frames with 16 of 60 presses never painting a new row. Neither is judged.
- C4: both Effect UI routes (and React) fail `enter_opens` (the pill is removed when the dock opens and focus falls to the document; the UI spec puts it on the selected tab) and so `arrows_across_tabs`. Tab into the grid, five ArrowDowns and Enter inspects hold on both Effect UI routes. Axe: `label-content-name-mismatch` (the pill), `aria-allowed-attr` and `aria-required-parent` (the open log) on Effect UI; `label-content-name-mismatch` and `aria-required-children` on React (recorded in `notes.c4_route`).
- C5: the development bundle carries 16 of the 17 strings only `devOn.js` holds, the production bundle none; 9 scenario steps (backlog 5,000, switch to a 403 stream, the C4 path), identical roots, texts, focus, live regions, markup and console lines in both builds.

## Task 1 proof (verdict.mjs, the missing rule and scoped values on the partial run)

`verdict.mjs --self-test` passes (exact bound passes, a missing measure is a MISS, shuffled order gives the same verdict, one failing measure gives `react`, a failing-valued and an absent record leave `effect-ui` and print as RECORD, every React value failing leaves `effect-ui`, a measure marked `recorded_not_judged` exits 2, a missing or non-JSON file exits 2, and `--merge` exits 2 on a measured key at a partial file's top level, a name under the wrong scope, a record in the wrong candidate's file and a file not named for a candidate). On the partial `results.json` (before C1, C4 and C5's diff count existed) every C1, C4 and `behaviour_changing_diffs` line read `absent` and MISS, `effect_ui_gzip_kb` read 198.94, `stories_missing` and `plays_failing` read 0, the two C5 markers read `true` and `false`, and `react_gzip_kb` printed as `RECORD ... 213.93` with no PASS or MISS.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] A source switch for C5's scenario**
- **Found during:** Task 2
- **Issue:** C5's scenario needs "a switch to a source that ends `Refused { status: 403 }`", and the spike's `window.__spike` handle exposed only `setRate` and `unmount`.
- **Fix:** `spike/effect-ui/boot.ts`'s handle gained `switchToStream(url)`, which calls the mount's `configure` with `sourceFromStream` over `FetchHttpClient.layer`; the harness answers that URL with a 403. This changes the mount entries' bundles (the C2 size entries and the sizes recorded by plan 15 are unaffected, and no gzip was re-measured).
- **Files modified:** `packages/devtools-ui/spike/effect-ui/boot.ts`
- **Commit:** `65453d51d`

**2. [Rule 3 - Blocking] Shared page loading moved out of the spec**
- **Issue:** `c1.ts`, `c4.ts` and `c5.ts` need `loadCandidate` and `ROWS`, which lived in `measure.spec.ts`; Playwright refuses one spec importing another.
- **Fix:** new `spike/harness/load.ts` (loading, opening, the nearest-rank p95) and `spike/harness/inpage.ts` (the page-side helpers and sampler), both deleted with the spike.
- **Commit:** `65453d51d`

### Interpretations recorded (not deviations from `criteria.json`)

- "Escape returns" has no defined behaviour in either candidate beyond the lens and its popover, so the step holds when Escape neither traps nor loses focus (focus still inside the dock with an indicator, dock still open). `enter_opens` requires focus on a tab after Enter, per the UI specification's focus table. Both are stated in the ADR.
- `axe_violations` is the sum of violated rules over three scans (collapsed pill; open dock on the Log tab with the grid focused; the Inspector tab at the end of the path), scoped by `AxeBuilder.include({ fromShadowDom })` into the dock's root.
- `focus_kept` is true when every frame from the first ArrowDown on had a grid row as the deep active element; `keypress_to_paint` runs from the `keydown` timestamp to the post-frame `MessageChannel` task of the first frame with a different focused row.
- The first frame delta of each run (the gap from sampler install) is dropped.

## Known Stubs

None added by this plan; the stubs of the candidates (empty tab panels, no pointer resize) were deleted with the spike.

## Threat Flags

None. No file under `packages/*/src` changed; T-122-39 to T-122-41 mitigated as planned (`criteria.json` unchanged and its blob sha in `verdict.json`; the spike directory, scripts and devDependencies deleted and checked absent); T-122-SC: no package added, the lockfile lost only the three devDependencies' entries and is, as a whole, identical to its state at plan 14's base.

## Verification

| Command | Exit |
| ------- | ---- |
| `node verdict.mjs --self-test` | 0 |
| `pnpm --filter @qadi/devtools-ui spike` (build, then 12 Playwright tests) | 0 |
| `pnpm install --frozen-lockfile --offline` (after the deletion) | 0 |
| `pnpm typecheck` | 0 |
| `pnpm exec vitest run` (repo root) | 0 (10,225 tests, the same count as plan 15) |
| `pnpm test:tstyche` | 0 |
| `node scripts/check-house-style.mjs` | 0 |
| `pnpm spec:api` | 0 |
| `pnpm lint` | 0 |
| `node scripts/spec-revise.mjs --check` | 0 |
| `bash spec/scripts/verify-traceability.sh --strict` | 0 (21 pass) |
| `git diff 32a1c605f -- .planning/phases/QD-122-dock-island/spike/criteria.json` | empty |
| `test ! -d packages/devtools-ui/spike` and the devDependency check | 0 |

Two copies of `vitest` (one resolved with `@types/node@25.9.5`, one with 22.20.2) exist in `node_modules/.pnpm`, as they did at plan 14's base; the lockfile is byte-identical to that base, and the full run collected and passed every file. `requirements.mark-complete` was not run, as instructed.

## Self-Check: PASSED

- Created files present: `verdict.mjs`, `verdict.json`, `results.json`, `122-16-base.sha`; `packages/devtools-ui/spike` absent.
- Commits `c875dfcb0`, `65453d51d`, `6fbf91e9f` and `fd30963d0` are ancestors of HEAD.
- `verdict.json` renderer `react` equals the ADR's `verdict: react`.
