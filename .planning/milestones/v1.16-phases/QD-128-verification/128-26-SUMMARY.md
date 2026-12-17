---
phase: QD-128-verification
plan: 26
subsystem: ui-review
tags: [ui-review, screenshots, playwright, chromium, forced-colours, devtools, ledger]
status: complete
requires:
  - phase: QD-128-verification
    provides: "The accessibility fixes and journeys of plans 128-02 to 128-22, the benchmark of 128-23 to 128-25, and 128-ui-ledger.md (128-01)"
provides:
  - "454 screenshots of the dock in both plain-page builds, the Effect UI newsroom (development) and the page `qadi devtools` serves, outside the repository, with a manifest"
  - "128-UI-REVIEW.md: six pillars scored (14/24), one BLOCKER, four WARNINGs, two INFOs, and a judgement for every open ledger row"
  - "128-ui-ledger.md: every open row judged, the review's findings added as L-119 to L-124, counts recorded"
affects: [128-27 fix wave, 128-40 phase verification]
actuals:
  tokens: 25500
  tasks: 3
  commits: 2
plan_head_before: f64808f94424b2b54817597c620578eb00f37651
plan_head_after: ac4693135b3509e9eaa8010b69f4450786d3ec00
tech-stack:
  added: []
  patterns:
    - "A throwaway capture script lives outside the repository and is copied into the example as shots.tmp.mjs, run and deleted in one command, with the servers it starts stopped by their own pids"
    - "States no committed fixture reaches (failed, interrupted and in-flight port calls; an orphan obligation record) are produced for a screenshot by page.route in the script, never by a fixture change"
key-files:
  created:
    - .planning/phases/QD-128-verification/128-26-base.sha
    - .planning/phases/QD-128-verification/128-UI-REVIEW.md
  modified:
    - .planning/phases/QD-128-verification/128-ui-ledger.md
    - .planning/phases/QD-128-verification/128-UI-SPEC.md
key-decisions:
  - "The review pass found 1 BLOCKER (L-119: in forced colours a pressed button's label is lost, because `.qd-button--on` has no `forced-color-adjust: none` and Chromium paints its Canvas backplate behind HighlightText) and 4 WARNINGs (L-120 the tablist and strip scroll away inside `.qd-dock-body`; L-121 Log column sizing cuts `NO DECISION` and ids; L-122 mixed button case and a hard-coded `replay in simulator`; L-123 `MS PAIR` headers read as one); fixed by plan 27, not here."
  - "NEW-05 (an INFO naming the same `MS PAIR` header as NEW-06) is folded into L-123, per the ledger's rule that a finding two sources report is one row."
  - "L-25 is recorded as owner-accepted on 2026-12-07, and 128-UI-SPEC's `123 item 1` row now says the acceptance supersedes 122's disabled-state target; the behaviour is not changed."
  - "The CLI page's two upstreams are the newsroom's production server (environment Server) and the plain page's production preview at `/api` (no environment): `qadi devtools` refuses two upstreams that report the same environment, and the newsroom's development server reports Server too."
patterns-established:
  - "A review's new findings carry their ledger ids in the review's own New findings table"
requirements-completed: []
duration: 50min
completed: 2026-12-14
---

# Phase 128 Plan 26: The UI review with screenshots Summary

**454 screenshots of every tab, sub-view, width, scheme and forced-colours state of the dock, reviewed on six pillars (14/24: one BLOCKER, four WARNINGs), with every open ledger row judged and the review's findings added as L-119 to L-124 for plan 27.**

## Performance

- **Duration:** about 50 min of executor time. The orchestrator ran the `gsd-ui-auditor` pass between Task 2 and Task 3.
- **Completed:** 2026-12-14
- **Tasks:** 3 of 3
- **Files:** 4 (2 created, 2 modified)
- **Host load:** 92 to 110 (1-minute load average) during the captures.

## Accomplishments

- **Task 1 (tracer):** the capture path works end to end. Both plain-page bundles were built, both previews served on 127.0.0.1 (3231 and 3232), a Log capture was taken from each build, and the script was deleted in the same command.
- **Task 2:** 454 screenshots in `${TMPDIR}/qadi-128-shots/` (`/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qadi-128-shots/`). `manifest.tsv` there has one line per file: file, build, scheme, width, view, and what the shot shows.
- **Task 3:** the orchestrator wrote `128-UI-REVIEW.md` with `gsd-ui-auditor`. This plan committed it, added a ledger-id column to its New findings table, and applied its Ledger judgement to `128-ui-ledger.md` as written.

## The screenshot set

File names are `<build>-<scheme>-<width>-<view>.png`:
- **build:** `prod`, `dev`, `newsroom-dev`, `cli`
- **scheme:** `light`, `dark`, `forced` (forced colours over light), `forceddark`
- **width:** `1280`, `320`, `720`, `800`, `900`, or `side280` (the 280 px side dock in a 1280 viewport)

| Item (CONTEXT D-21 and `<specifics>`) | Views |
|---------------------------------------|-------|
| Every tab, both builds and schemes | `tab-{log,inspector,changes,policies,roles,services,simulator,pins,access,sandbox,guards}`, prod and dev, light and dark, at 1280; Roles and Guards also in forced and forceddark |
| Every Inspector sub-view | `inspector-denial-{whynot,explanation,trace,rawjson,test}` (decision 20); Why not and Explanation in all four schemes |
| Inspector trace and sequence view | `inspector-trace0-{timeline,sequence}`; `inspector-trace0-outcomes-{timeline,bars,sequence,sequence-drawn}` with failed, interrupted and in-flight calls, in light, dark and forced |
| Policies sub-views (tree, JSON, diff, replay, coverage) | `policies-docread-coverage` (reached shade) and `policies-docedit-coverage` (hatch), each in all four schemes (item 9, L-61, L-62); `policies-docedit-json`, `policies-docreview-diff`, `-diff-run`, `policies-draft-diff-run`, `policies-draft-replay` |
| Changes, Pins, Roles, Simulator, Guards | `changes-compared`, `pins-one`, `roles-reader`, `simulator-run`, `tab-guards-linked` |
| Access | `access-matrix` (four schemes), `access-matrix-cell`, `access-whocan`, `access-whocan-open`, and `access-matrix-grid` in forced colours (dev: `Fail` armed, ERROR cells) |
| The matrix at its bound (item 8) | `matrix-bound-plan`, `matrix-bound` (1,980 cells), `matrix-bound-scrolled`, `matrix-toolarge`, prod and dev, light and dark |
| The 320 px bottom dock | `tab-*`, `inspector-test`, `inspector-explanation`, `pins-one`, `access-form`, `access-matrix` at 320 |
| Both tablists at each scroll end (carry note 128-19) | `sections-{start,end}` and `subviews-{start,end}` at 320 and side280 |
| The 280 px side dock | `side280`: seven tabs, five Inspector sub-views, `access-matrix` |
| Forced colours (item 17; carry note 128-16) | `log-pair-selected` (selected row, differing pair, dots, tabs), ERROR (`access-matrix-grid`), NO DECISION (`log-orphan-nodecision`, `log-filter-unknown`), the Absent, NotHanded and Warn dots (`state-refused`, `state-sinkabsent`, `state-nosource`, the orphan's reconnecting stream, the newsroom's sandbox item), and the failed, interrupted and in-flight bars (`inspector-trace0-outcomes-bars`) |
| The 5,000-row log | `log5000-{newest,oldest,paged}`, 5,042 rows, prod and dev, light and dark |
| Explanation states | `state-{refused,sinkabsent,foreign,empty,nosource,silent}` |
| The sandbox banner | `newsroom-dev-*-sandbox-{off,banner,lane}`, light, dark and forced |
| The lens over the hostile host, and the halo over varied colours (items 17 and 19) | `lens-hostile`, `lens-popover-linked`, `lens-plainhost`, `lens-popover-widget`, prod and dev, light and dark |
| The differing pair (item 19) | `log-pair-selected`, all four schemes |
| The time-travel bar | `newsroom-dev-*-{inspector-pause-here,timetravel-paused}`, light, dark and forced |
| The cause column | `newsroom-dev-*-log-cause` at 1280, 720, 800 and 900, and `inspector-caused-by`, light and dark |
| The CLI page's upstreams strip | `cli-*-served-log` at 1280 and 320, light and dark, two upstreams |
| Ledger item 7 (the matrix cell's forced-colours mark) | `access-matrix-grid`, forced and forceddark |

**Not captured:**
- `prod-*-state-nosource`: by design, a production on-demand dock with no source has no diagnostics route to probe, so it draws nothing. The development build has the view.
- `state-silent`: light only, because each shot waits the 30 s window.
- The newsroom pause: one capture per scheme, because each needs a fresh server, since a publish happens once per server.

## Finding counts

- **The review:** 1 BLOCKER (NEW-01, L-119), 4 WARNINGs (NEW-02, NEW-03, NEW-04, NEW-06: L-120 to L-123), and 2 INFOs (NEW-05, folded into L-123; NEW-07, L-124 as minor). Pillars 14/24.
- **The ledger after the pass:** 124 rows: 61 fixed, 42 open, 19 recorded, and 2 resolved by plan 128-21.
- **Open rows left for plan 27:** 42 (1 BLOCKER, 24 WARNING, 13 minor, 4 spec row).
- **Recorded in this pass:**
  - L-21: a human VoiceOver item. The pass also listens to one erased mark and one id cell (carry note 128-17).
  - L-25: owner-accepted on 2026-12-07.
  - L-49: accepted and re-pinned.

## Task Commits

1. **Task 1: the screenshot path end to end.** `33ac72f15` (chore)
2. **Task 2: the full screenshot set.** No commit. Its one listed file (the base sha) was committed in Task 1, and the screenshots and scripts must stay out of the repository.
3. **Task 3: the review pass and the ledger.** `ac4693135` (docs)

## Deviations from Plan

### Orchestrator changes

**1. The review pass was run by the orchestrator.**
- `gsd-ui-auditor` cannot be started by an executor. This plan stopped after Task 2 and was resumed for the ledger, the SUMMARY and the state commit.

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The CLI page's second upstream.**
- **Found during:** Task 2
- **Issue:** `qadi devtools http://localhost:3221 http://localhost:3222` refuses with `DuplicateEnvironment`, because both newsroom servers report `Server`.
- **Fix:** the second upstream is the plain page's production preview at `http://127.0.0.1:3231/api`, which reports no environment. `QADI_HEADERS` carried the editor's session and the plain page's probe and fixture cookies.
- **Files modified:** none (throwaway script only).

**2. [Rule 3 - Blocking] States no committed fixture reaches.**
- **Found during:** Task 2
- **Issue:** the failed, interrupted and in-flight trace bars, and the NO DECISION tag, are never produced by the plain page's fixture.
- **Fix:** the script answered `/api/__diagnostics` with decision 0's calls rewritten, and `/api/__decisions` with one orphan obligation record, through `page.route`. No fixture or source changed.
- **Files modified:** none.

**3. [Rule 1 - Bug] A leftover preview.**
- **Found during:** Task 2
- **Issue:** after the CLI run, one `vite preview` started by this plan's runner stayed on 3231, because the pid file held the backgrounded subshell, not pnpm.
- **Fix:** its three pids were checked as this plan's own (start time and command line) and stopped. Nothing listened on 3221, 3222, 3231 or 3232 afterwards.

### Documentation adjustments

- **NEW-05 folded into L-123.** It is an INFO naming the same `MS PAIR` header as NEW-06, and the ledger's rule makes one row of one finding.
- **A ledger column added to `128-UI-REVIEW.md`'s New findings table**, so that every finding names its ledger id, as this plan's acceptance requires. No other line of the review changed.
- **`128-UI-SPEC.md`'s `123 item 1` row** now notes the owner's 2026-12-07 acceptance (carry note for plans 26 and 27).

## Issues Encountered

- **The first tracer captures** were taken mid open-animation, which faded the dock. They were deleted. The full set waits for every finite animation of the page and its shadow roots before each capture.
- **A row click opens the Inspector.** So the Changes and pair-selected captures return to the Log tab after selecting a row.

## Next Phase Readiness

- Plan 27 has 42 open ledger rows, led by L-119 (BLOCKER) and the WARNINGs L-120 to L-123 and the earlier journey rows.
- To re-capture after the fix wave, use the script masters, which stay outside the repository: `/private/tmp/qadi-shots-src/{plain,newsroom}.mjs` and the runners `run-plain.sh`, `run-newsroom.sh`, `run-cli.sh`.

## Self-Check: PASSED

- FOUND: `.planning/phases/QD-128-verification/128-26-base.sha`, `128-UI-REVIEW.md`, `128-ui-ledger.md` (124 `L-` rows)
- FOUND: commits `33ac72f15` and `ac4693135` on HEAD
- FOUND: 454 PNGs and `manifest.tsv` in `${TMPDIR}/qadi-128-shots/`; no `shots.tmp.mjs` in either example; `git status` clean in `examples/` and `packages/`
