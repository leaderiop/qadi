---
phase: QD-128-verification
plan: 09
subsystem: testing
tags: [playwright, keyboard-journeys, devtools-ui, a11y, plain-page]

requires:
  - phase: QD-128-verification
    provides: "128-06/07/08: Fixture.ts (5,000-record backlog), Journey.ts (step/excuse/finish), Open.ts (openFromTheHost, pressUntil, LeftOut), Waits.ts (listenPolitely)"
provides:
  - "J-POLICIES in both builds (examples/plain-page/e2e/journeys/policies.spec.ts)"
  - "J-ROLES and J-SERVICES, enumerated, in both builds (examples/plain-page/e2e/journeys/roles-services.spec.ts)"
  - "Three revisions of one name on the plain page (catalogue docReview + records 38 and 39), so its Diff offers Compare with"
  - "listenPolitely.heard takes a RegExp and a timeout; toSection in support/Open.ts"
  - "Ledger rows L-102 to L-107 for the fix wave"
affects: [128-10, 128-11, 128-12, 128-27 fix wave, 128-40]

actuals:
  tokens: 32700
  tasks: 3
  commits: 3
plan_head_before: 4e953c4944f8e0f4107c207bb8d27afc9c27a24e
plan_head_after: 9308753383fae9abe246c1111b4745f8db916eff

tech-stack:
  added: []
  patterns:
    - "Enumerated journey: collect the tabpanel's tabbable elements as a JSHandle in DOM order, Tab through them comparing element identity, the next Tab on the separator"
    - "A select moved by keyboard: ArrowDown, or type-ahead on macOS where Chromium opens the menu on an arrow key"
    - "A run that must end while the tab is left is the multi-second replay, never the ~0.2 s diff (L-105)"

key-files:
  created:
    - examples/plain-page/e2e/journeys/policies.spec.ts
    - examples/plain-page/e2e/journeys/roles-services.spec.ts
    - .planning/phases/QD-128-verification/128-09-base.sha
  modified:
    - examples/plain-page/src/main.ts
    - examples/plain-page/e2e/support/Waits.ts
    - examples/plain-page/e2e/support/Open.ts
    - .planning/phases/QD-128-verification/128-ui-ledger.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "The plain page gets three revisions of docReview by converting two of its forty records (38, 39) to labeled revisions and declaring the newest in the catalogue, so the row count (5,042) and every other journey's row positions stay put"
  - "Compare with is moved by ArrowDown, except on macOS where Chromium opens a select's menu on an arrow key and a headless browser draws none; there the option's text is typed (the select's type-ahead)"
  - "125 item 10 (a run announced whoever's panel is mounted) is proved with the replay, which ends seconds after the tab is left; a diff run (~0.2 s) races the way out and can pull focus back (L-105)"
  - "The diff and replay results are pinned for the fixture: 'No widening found among 500 questions. 1 narrowing.' and 'None of the 3,602 that reproduce could run under the draft…'"

patterns-established:
  - "Enumerated tab walk (walkStops in roles-services.spec.ts): reuse for J-GUARDS"

requirements-completed: [DVVER-01]

coverage:
  - id: D1
    description: "J-POLICIES by keyboard in both builds: rail, Policy view segments, Compare with, Run/Stop the diff, Policy JSON, Replay/Stop replay, Coverage, Coverage from, Reset coverage then Keep coverage counts"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/policies.spec.ts (production and development)"
        status: pass
    human_judgment: false
  - id: D2
    description: "A run that finishes while its panel is gone is announced in the mount's polite region (125 item 10), via the replay"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/policies.spec.ts#A replay left running"
        status: pass
    human_judgment: false
  - id: D3
    description: "J-ROLES and J-SERVICES enumerated in both builds"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/roles-services.spec.ts (production and development)"
        status: pass
      - kind: e2e
        ref: "pnpm --filter @qadi/example-plain-page exec playwright test (92 passed)"
        status: pass
    human_judgment: false

duration: 37min
completed: 2026-12-14
status: complete
---

# Phase 128 Plan 09: Policies, Roles and Services Journeys Summary

**The Policies tab (rail, views, a revisions diff with Compare with, a draft's 500-question diff with Stop, the replay with Stop and a finish while away, Coverage and Reset coverage) and the enumerated Roles and Services tabs are walked by keyboard in both builds. The walks found six island defects, now ledger rows L-102 to L-107.**

## Performance

- **Duration:** 37 min
- **Started:** 2026-12-14T03:44:48Z
- **Completed:** 2026-12-14T04:21:40Z
- **Tasks:** 3
- **Files modified:** 9

## Accomplishments
- J-POLICIES (`policies.spec.ts`), production and development:
  - every rail button is reached by Tab in DOM order;
  - Enter on the declared `docReview`, then the `Policy view` segments;
  - `Compare with` changed by keyboard, and `Run the diff` to its focused summary heading with its sentence announced;
  - a draft of `docRead` is typed into `Policy JSON` (its value read as the shown policy's encoding) and loaded;
  - `Stop the diff` puts focus back on `Run the diff` and the cancel is announced;
  - the draft's diff runs to its pinned summary, runs again with the same sentence, and keeps its result across the Roles tab;
  - `Stop replay` puts focus back on `Replay decisions`, and a replay runs to its focused finished heading;
  - a replay that ends while the Roles tab is shown is announced by the mount;
  - `Coverage` and both `Coverage from` sources are pressed, and `Reset coverage`'s first press focuses `Keep coverage counts`, which hands focus back.
- J-ROLES and J-SERVICES (`roles-services.spec.ts`), enumerated:
  - each tabpanel's tabbable elements are collected in DOM order (always at least the tabpanel itself, T-128-13);
  - each is reached by exactly one Tab (checked by element identity), and the next Tab lands on the separator;
  - Enter on the `reader` chip shows that role and keeps focus on the chip; Space on `editor` shows it again;
  - Services has one stop: its tabpanel.
- The plain page's whole suite: **92 passed** in both projects, **98 s** wall time. It was 80 s after 128-07 and 62 s after 128-08, against a 240 s budget. J-POLICIES alone is about 17.5 s per project, mostly its three replays.

## Task Commits

1. **Task 1: J-POLICIES diff end to end** - `2664f51cc` (test)
2. **Task 2: JSON, Coverage, Replay and Reset coverage** - `d80706e41` (test)
3. **Task 3: J-ROLES and J-SERVICES, the full suite** - `930875338` (test)

## Files Created/Modified
- `examples/plain-page/e2e/journeys/policies.spec.ts`: J-POLICIES.
- `examples/plain-page/e2e/journeys/roles-services.spec.ts`: J-ROLES and J-SERVICES, enumerated (`walkStops`).
- `examples/plain-page/src/main.ts`: the catalogue declares `docReview` (the newest revision). Records 38 and 39 were decided by two earlier `labeled("docReview", …)` revisions, with matching traces.
- `examples/plain-page/e2e/support/Waits.ts`: `listenPolitely.heard` also takes a `RegExp` and an optional timeout. Both are additive; the file was created in this phase by `3937f6134` (128-03).
- `examples/plain-page/e2e/support/Open.ts`: `toSection` moved there from `policies.spec.ts` (additive).
- `128-ui-ledger.md`: rows L-102 to L-107; counts are now open 51, total 107.
- `spec/traceability.md` Rev 1.527 to 1.529 and `spec/README.md` CCR-QD-587, 588 and 589: the two specs are cited in INV-QD-518, BEH-QD-1009, 1013, 1014, 1015, 1017 and 957.

## Left-out steps and excuses (each an open ledger row for plan 27)

| Ledger | Where | What is not judged |
|--------|-------|--------------------|
| L-102 | J-POLICIES | `Journey.excuse` for the judge's line "the ring box against div.qd-explorer-main". A button scrolled to the explorer scroller's edge has its ring cut there (no `scroll-padding`). |
| L-103 | J-POLICIES | `LeftOut` `JSON_BOX` on the `Policy JSON` textarea stops, and the step after typing the draft is not judged. Focus on the box is still asserted. |
| L-104 | J-POLICIES | Not a left-out step. The journey waits for the backlog's record summary before re-running a diff whose sentence equals the region's last. Otherwise a summary said during the announcer's 250 ms beat drops the run's sentence. |
| L-105 | J-POLICIES | Not a left-out step. A diff run is let finish before leaving its panel, and the leave-while-running proof uses the replay. A diff that ends after focus moved to the tablist pulls focus back to its summary (seen once in eight runs). |
| L-106 | J-POLICIES | `aria-current` on the selected rail button is not asserted because the island sets none; the selection is read from the class. |
| L-107 | J-ROLES | `aria-pressed` on the chosen role chip is not asserted because the island sets none; the class is read. |

J-SERVICES has no left-out step.

## Decisions Made
See `key-decisions` in the frontmatter.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The catalogue alone cannot give `Compare with` its revisions**
- **Found during:** Task 1
- **Issue:** `Compare with` needs at least two earlier revisions of one name (`compareOf`: `earlier.length > 1`). Two catalogue entries can never share a name, because a declared policy's name is its key.
- **Fix:** The catalogue declares the newest `docReview`, and two of the page's existing forty records (38 and 39) now carry the two earlier `labeled` revisions. The row count and every other journey's row positions are unchanged. The only input path is still `src/main.ts`'s mount options.
- **Files modified:** `examples/plain-page/src/main.ts`
- **Commit:** `2664f51cc`

**2. [Rule 3 - Blocking] `heard` needed a pattern and a timeout**
- **Found during:** Tasks 1 and 2
- **Issue:** The record summary's counts are the backlog's. The replay that ends while away takes about 6 s, longer than `expect.poll`'s 5 s default.
- **Fix:** Additive parameters on `listenPolitely.heard`. No existing call changes.
- **Files modified:** `examples/plain-page/e2e/support/Waits.ts`
- **Commits:** `2664f51cc`, `d80706e41`

**3. [Plan wording] "start a run, move to another tab and back" is proved with the replay**
- The plan's diff run that finishes while away is nondeterministic: a diff takes about 0.2 s, which races the roughly 20-stop way out, and through L-105 it can pull focus back.
- The diff's third run now ends in its panel (same sentence said again) and its result is checked after the trip to Roles.
- The replay, which runs for seconds, is what ends while the tab is left, and the mount announces it.

**4. [Plan wording] The traceability edits went into each task's commit, not only Task 3's**
- Each spec cites its rows and its CCR in the commit that created it. This follows the carry note from 128-02.

**5. [Platform] `Compare with` on macOS**
- Arrows are used everywhere except macOS. There, Chromium opens the select's menu on an arrow key (a headless browser draws no menu), so type-ahead is used.
- The Linux arrow branch was not run here.

**Total deviations:** 2 auto-fixed (blocking), 3 wording/platform adjustments. **Impact:** none on the contract, every UI-SPEC row of J-POLICIES, J-ROLES and J-SERVICES is reached.

No existing expectation was changed. No owner approval item was used.

## Issues Encountered
- The first draft of the journey flaked in two ways. Diagnosing them found L-104 (the announcer's beat) and L-105 (focus pulled back). After the fixes, `--repeat-each 3` and `--repeat-each 4` runs were green in both projects.
- `Stop the diff` is reached by one Tab about 8 ms after `Run the diff`. The 500-question run takes at least 10 frames (about 0.2 s). That margin held in every run, but it is a margin, not a guarantee.

## Verification
- `pnpm --filter @qadi/example-plain-page typecheck`, `build`, `build:dev` and both bundle sentinels: pass.
- `playwright test` (whole suite, both projects): 92 passed, 98 s.
- Repo `pnpm typecheck`: exit 0. `pnpm test:tstyche`: exit 0 (648 passed).
- `node scripts/check-house-style.mjs`: clean (1342 files).
- `node scripts/spec-revise.mjs --check`: pass. `node scripts/check-dod-table.mjs` (34 steps match `pnpm check`): pass.
- The grep for `.click(`, `.hover(`, `.tap(`, `.dragTo(` and `page.mouse` in both specs prints nothing. Every J-POLICIES name is read from `dockText`, except `Policy JSON`, a literal `aria-label` that `dockText` does not hold.

## Notes for later plans
- J-GUARDS can reuse the enumerated walk (`walkStops` in `roles-services.spec.ts`; move it to `support/` when a second spec needs it).
- Plan 27 (the fix wave) should remove:
  - the excuse `RING_CUT_AT_THE_EDGE` (L-102);
  - the `LeftOut` `JSON_BOX` and the unjudged typed-draft step (L-103);
  - the `RECORD_SUMMARY` wait before the third diff run (L-104);
  - the class-only reads of the rail and the chips: assert `aria-current` (L-106) and `aria-pressed` (L-107).
- For L-105, after the fix the diff's third run can be left while running.
- 125 item 10's "whoever started it" also covers a run that no press started (a host calling `model.policyDiff.run()`). By design (`RunAnnouncements.ts`), such a run owes no announcement. No keyboard journey can start one, so this plan does not exercise it.

## User Setup Required
None.

## Next Phase Readiness
Ready for 128-10.

## Self-Check: PASSED
- Files exist: `policies.spec.ts`, `roles-services.spec.ts`, `128-09-base.sha`.
- Commits `2664f51cc`, `d80706e41` and `930875338` are ancestors of HEAD.

---
*Phase: QD-128-verification*
*Completed: 2026-12-14*
