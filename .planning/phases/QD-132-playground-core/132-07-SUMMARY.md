---
phase: QD-132-playground-core
plan: 07
subsystem: website-playground
tags: [astro, playwright, accessibility, lifecycle, contrast, csp, hostile-input]

requires:
  - phase: QD-132-03
    provides: "spike: pass (precondition), external scripts only under the page CSP"
  - phase: QD-132-05
    provides: "view.js verdictView/panelsView, the page script, the form skeleton and its ids"
  - phase: QD-132-06
    provides: "the playground in the site navigation; the 320px nav backstops"
provides:
  - "a Refused outcome marked on its field: aria-invalid, aria-describedby, the error line filled and shown; all four fields reset at every run and preset fill"
  - "view.js lifecycleView and lifecyclePanels: Loading, Running, Stopped, Crashed and both Not loaded cards as one function's output"
  - "page.js state machine: 20 s load cap with Retry loading, 3 s run cap with respawn, Crashed on a worker error or a defect reply, Worker-missing state, aria-busy on #result, scroll-into-view under 60rem"
  - "e2e/states.spec.ts, e2e/hostile.spec.ts, e2e/layout.spec.ts"
affects: [QD-132 plans 08 to 10]

actuals:
  tokens: 30000
  tasks: 3
  commits: 3
plan_head_before: a04cb0f873a1f0e939934dbd131e85f177740631
plan_head_after: 28c3d66a0d8da081d0365eb9fde4c6d83762c544

tech-stack:
  added: []
  patterns:
    - "stub workers by routing the built worker chunk's URL pattern, with page.clock driving the 20 s and 3 s caps"
    - "contrast measured in the page: computed colours resolved to sRGB through a 1x1 canvas, WCAG ratios on linear channels"
    - "hostile vectors built inside the page from a recipe, so a 5 MB string never crosses the protocol"

key-files:
  created:
    - apps/website/e2e/states.spec.ts
    - apps/website/e2e/hostile.spec.ts
    - apps/website/e2e/layout.spec.ts
  modified:
    - apps/website/src/playground/page.js
    - apps/website/src/playground/view.js
    - apps/website/src/pages/playground.astro

key-decisions:
  - "Lifecycle cards go through view.js as a closed LifecycleKind set; the page never writes a state's words itself"
  - "The warm-up on first focus starts the worker and its 20 s cap but shows no card; Loading appears only when a run is waiting, so merely focusing a field never replaces the build-time result"
  - "A worker error event terminates the worker and shows Crashed; a defect reply shows Crashed but keeps the worker, which is healthy"
  - "The reduced-motion block is scoped to `main *`, so the shared SiteNav keeps its own menu motion"
  - "The scroll rule lives in setCard, guarded by a visitorRun flag, so a card that grows after a reply is brought into view too; run(false) is the entry for a run the page starts itself (plan 08's fragment open)"

patterns-established:
  - "a state's words, sentence and panels are decided in view.js; page.js only writes them with textContent and hidden"

requirements-completed: [PLAY-01, PLAY-02]

duration: 12min
completed: 2026-12-05
status: complete

coverage:
  - id: D1
    description: "A Refused outcome sets aria-invalid and aria-describedby on its field and fills its error line; the next run or preset clears all four; Ctrl and Cmd+Enter run from any field with focus unchanged; editing switches the select to Custom (edited); an empty action is Failed, never a Deny"
    requirement: PLAY-02
    verification:
      - kind: e2e
        ref: "apps/website/e2e/states.spec.ts#a refusal is marked on its field (5 tests)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Every lifecycle state with its words and next step: the 20 s Not loaded with Retry loading that recovers, the 3 s Stopped that respawns, Crashed from a throw and from a defect reply, Not loaded without Worker (no retry), Loading before ready with the run following, a newer run superseding an older one"
    requirement: PLAY-01
    verification:
      - kind: e2e
        ref: "apps/website/e2e/states.spec.ts#every lifecycle state, capped and recovered (9 tests)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Keyboard: Tab order Preset, Policy, Subject, Resource, Action, Run policy, the two regions, no positive tabindex; under 60rem a run brings #verdict into view with focus unchanged; reduced motion removes transform and transition and the same hover lifts without it"
    requirement: PLAY-01
    verification:
      - kind: e2e
        ref: "apps/website/e2e/states.spec.ts#Tab moves through the controls; under 60rem a run brings the verdict into view; reduced motion; motion allowed"
        status: pass
    human_judgment: false
  - id: D4
    description: "Measured contrast: every text pair on the page clears 4.5:1 and every boundary 3:1 in the rest, focus, Loading, Allow, Deny and Refused states"
    requirement: PLAY-01
    verification:
      - kind: e2e
        ref: "apps/website/e2e/states.spec.ts#every text pair clears 4.5:1 and every boundary 3:1, measured on the built page"
        status: pass
    human_judgment: false
  - id: D5
    description: "Each D-14 vector entered through the UI gives Node's card with no page error, no RangeError, no CSP violation, and preset 1 still runs to Allow"
    requirement: PLAY-02
    verification:
      - kind: e2e
        ref: "apps/website/e2e/hostile.spec.ts (10 vectors)"
        status: pass
    human_judgment: false
  - id: D6
    description: "320px: no sideways scroll, wrap=off, wrapped engine text, the select, the 44px Run policy and Copy link pair, the Trace panel capped at 480px and focusable"
    requirement: PLAY-01
    verification:
      - kind: e2e
        ref: "apps/website/e2e/layout.spec.ts (5 tests)"
        status: pass
    human_judgment: false
  - id: D7
    description: "Visual fit of the states to the UI-SPEC (how the gold marks and the Loading card read)"
    requirement: PLAY-01
    verification: []
    human_judgment: true
    rationale: "Tests assert colours, ratios and words, not whether the page looks right; the visual pass is for the phase's human check"
---

# Phase 132 Plan 07: Playground states, keyboard and hostile input Summary

**Every non-happy path of the playground is readable and pinned in Chromium: refusals marked on their field, a 20 s load cap and a 3 s run cap with respawn, Ctrl/Cmd+Enter, measured contrast, ten hostile vectors through the UI, and the 320px layout.**

## Performance

- **Duration:** about 12 min
- **Tasks:** 3 of 3 (Task 1 a tracer, verified end to end before Task 2)
- **Files:** 3 created, 3 modified

## Commits

| Task | Commit | Subject |
|------|--------|---------|
| 1 | `a30e5303` | feat(132-07): mark refusals on their field and run from the keyboard |
| 2 | `2a66b9cf` | feat(132-07): every lifecycle state, capped, announced and measured |
| 3 | `28c3d66a` | test(132-07): the hostile vectors through the UI and the 320px layout |

## Lifecycle states reached, and how each is tested

| State | Reached by | Test (`states.spec.ts` unless noted) |
|-------|-----------|--------------------------------------|
| Refused (each reason) | bad field text | empty policy (NotJson); `{` in subject and resource; hostile.spec for TooLarge, TooDeep, Malformed |
| Failed | empty action under preset 6 | `MissingAction`, detail says "this is not a Deny", card not `deny` |
| Loading | run or preset change before `ready` | `holdWorker` holds the chunk request; aria-busy true; previous panels kept; run follows on release |
| Running | run posted to a ready worker | stub that says `ready` and never replies; aria-busy true; previous panels kept |
| Stopped | 3 s without a reply | `page.clock.runFor(3_000)`; next Run after `unroute` gives Allow |
| Crashed | worker `error` event, or a `defect` reply | stub that throws in `onmessage` (message shown, next run respawns); stub that replies `defect` (message shown) |
| Not loaded (20 s) | no `ready` in 20 s | stub that never says ready, `page.clock.runFor(20_000)`; `#retry` visible; `#retry` after `unroute` gives Allow |
| Not loaded (no Worker) | `Worker` deleted by an init script | browser sentence, `#retry` hidden, the 20 s sentence absent |
| Superseded run | two runs while loading | the older reply is dropped; Run policy keeps its label |

The stubs route `**/_astro/worker-*.js`. The built chunk in this build is `worker-o6RhM3g1.js`; the hash changes per build, so the pattern is routed, not the name.

## Keyboard path

Tab order measured from `#preset`: `preset, policy, subject, resource, action, run`, then `copy` when it is visible (hidden until plan 08), then `explanation, trace`; the test fails on any `tabindex` other than `0` or `-1`, and a textarea never traps Tab (the next press leaves it). Ctrl+Enter and Meta+Enter in `#policy` run and leave `document.activeElement` on `#policy`; plain Enter in `#action` submits natively and plain Enter in a textarea does not run. No `.focus()` call exists in `page.js`.

## Contrast, computed (not estimated)

Method: in the built page, each element's computed colour is resolved to sRGB by painting it on a 1x1 canvas and reading the pixel; a background is the nearest opaque ancestor background; the ratio is the WCAG 2.1 `(Y_light + 0.05) / (Y_dark + 0.05)` on linear channels with `Y = 0.2126 R + 0.7152 G + 0.0722 B`, rounded to 2 decimals. The canvas rounds each channel to 8 bits, so a figure can sit about 0.01 off the unrounded UI-SPEC table (it did: 15.51 here, 15.56 there). Thresholds 4.5 for text, 3 for non-text. All 42 measured pairs pass (the table folds some rows).

| State | Pair | Ratio | Needs |
|-------|------|-------|-------|
| rest | h1 on ink | 15.51 | 4.5 |
| rest | eyebrow (teal bright) on ink | 10.06 | 4.5 |
| rest | lead (testimony) on ink | 6.6 | 4.5 |
| rest | notes line (testimony bright) on raised | 7.46 | 4.5 |
| rest | notes link (teal bright) on raised | 9.75 | 4.5 |
| rest | field label (parchment dim) on ink | 12.07 | 4.5 |
| rest | field hint (testimony) on ink | 6.6 | 4.5 |
| rest | preset summary (testimony bright) on ink | 7.7 | 4.5 |
| rest | keyboard hint (testimony) on ink | 6.6 | 4.5 |
| rest | kbd (parchment dim) on ink | 12.07 | 4.5 |
| rest | policy / preset text (parchment code) on void | 11.54 | 4.5 |
| rest | panel heading (parchment) on void | 16.39 | 4.5 |
| rest | trace note (testimony bright) on void | 8.14 | 4.5 |
| rest | explanation text (parchment code) on void | 11.54 | 4.5 |
| rest | Run policy label (void) on teal | 8.94 | 4.5 |
| rest | Copy link label (parchment) on ink | 15.51 | 4.5 |
| rest | footer (footnote) on ink | 4.82 | 4.5 |
| rest | control border on ink / on void | 4.82 / 5.09 | 3 |
| rest | select border on ink | 4.82 | 3 |
| rest | Run policy fill on ink | 8.46 | 3 |
| focus | focus ring (gold) on ink / on void | 8.48 / 8.96 | 3 |
| loading | word (parchment) / detail (testimony bright) on raised | 15.03 / 7.46 | 4.5 |
| loading | diamond (footnote) on raised | 4.66 | 3 |
| allow | word / diamond on raised | 8.73 / 8.73 | 4.5 / 3 |
| allow | detail on raised; visible fields on void | 7.46; 11.54 | 4.5 |
| deny | word (red emphasis) / diamond on raised | 6.46 / 5.31 | 4.5 / 3 |
| deny | reason text on raised | 10.57 | 4.5 |
| refused | word (gold bright) / diamond (gold) on raised | 11.64 / 8.21 | 4.5 / 3 |
| refused | detail / engine text on raised | 7.46 / 10.57 | 4.5 |
| refused | field error label and message (gold bright) on ink | 12.02 | 4.5 |
| refused | invalid border (gold) on ink / on void | 8.48 / 8.96 | 3 |

## 320px result

At 320 x 700 `documentElement.scrollWidth <= innerWidth` holds on load, after a 60,000-character policy and its 60,000-character engine message, with the longest preset title selected, and after a 64-level `AllOf` Allow; the test also asserts `innerWidth === 320` so it cannot pass at another width. The textareas carry `wrap="off"` and scroll inside themselves; `.engine-text` computes `white-space: pre-wrap` and `overflow-wrap: anywhere` and the card has no sideways overflow; the Explanation `<pre>` scrolls inside itself; the select ends inside the viewport at 16px; Run policy and Copy link share a top, are at least 44px tall and unclipped; the Trace panel is at most 480px tall, scrollable, `tabindex="0"`, `role="region"`, with `aria-label` equal to its heading. `/playground/` did not show the 1.3px overflow plan 06 found on `/compliance/`, so no shared style needed a root fix. Copy link is still `hidden` (plan 08), so the button-pair test unhides it inside the page to pin its layout now.

## Reduced motion

With `reducedMotion: "reduce"` the hovered `#run` computes `transform: none` and `transition-duration: 0s`; with `no-preference` the same hover computes a transform other than `none`, so the first check is not vacuous. The `reduce` block is scoped to `main *`. Under 60rem the scroll uses the default behaviour (never smooth).

## Test counts

| Suite | Result |
|-------|--------|
| `states.spec.ts` | 17 tests (5 refusal, 9 lifecycle, 2 motion, 1 contrast) |
| `hostile.spec.ts` | 10 tests, one per vector |
| `layout.spec.ts` | 5 tests |
| Playwright, whole website suite (`pnpm --filter @qadi/website e2e`) | 46 passed |
| vitest (`pnpm --filter @qadi/website test`) | 4 files, 49 tests (unchanged; the sink scan covers the grown `page.js` and `view.js`) |
| `astro check` | 0 errors, 0 warnings |
| `pnpm --filter @qadi/website check` | exit 0 |
| `oxlint apps/website/e2e apps/website/src/playground` | clean |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug in my own test] The hostile subject vector inherited preset 1's policy**
- **Found during:** Task 3
- **Issue:** the `__proto__`-in-attributes vector changed only the subject, so preset 1's policy (which needs `doc:read`) denied; Node's vector runs the base `HasRole editor` policy.
- **Fix:** every vector now starts from `test/hostile.test.ts`'s base inputs and overrides only its field.
- **Files modified:** `apps/website/e2e/hostile.spec.ts`
- **Committed in:** 28c3d66a

**2. [Rule 1 - Bug in my own test] The 64-level `AllOf` omitted `fieldStrategy`**
- **Found during:** Task 3
- **Issue:** an `AllOf` needs `fieldStrategy`, so the policy was Refused (`Malformed`), not an Allow (the 200-level vector in `hostile.test.ts` is `TooDeep` before shape is read, which hid this).
- **Fix:** the recipe closes each level with `],"fieldStrategy":"Intersection"}`.
- **Files modified:** `apps/website/e2e/layout.spec.ts`
- **Committed in:** 28c3d66a

### Decisions that differ from the plan text

- **The first-focus warm-up shows no Loading card** (the plan says the card renders on worker creation). A card on focus would replace the build-time result before the visitor ran anything, and nothing would restore it on `ready`. Loading renders when a run is waiting; the 20 s cap runs from worker creation either way.
- **Retry loading re-runs the current fields** rather than re-posting a stored request; the visitor's fields are what they want evaluated, and it keeps one code path.
- **The scroll rule is in `setCard`** (after each card write of a visitor run) rather than only after the first card, so a card that grows when the reply arrives is brought into view.

**Total deviations:** 2 auto-fixed (test bugs), 3 recorded decisions. **Impact:** none on the plan's goal; no CSS fix was needed at 320px.

## Issues Encountered

None blocking. Two tests failed on their first run for the reasons above; neither was a page defect.

## Known Stubs

None. Copy link and `#share-status` / `#share-fallback` stay inert and `#copy` stays `hidden`: that is plan 08's, recorded in plan 05's SUMMARY, not a stub of this plan.

## Threat Flags

None. No new endpoint, auth path or file access; every state is written with `textContent` and `hidden`, and `hostile.spec.ts` requires no page error and no CSP violation per vector (T-132-16, T-132-17, T-132-18 mitigated).

## Next Phase Readiness

Plan 08 lifts `#copy`, starts the worker on its click and may call `run(false)` for a fragment open (no scroll). The Tab-order and button-pair tests already handle `#copy` becoming visible.

## Self-Check: PASSED

- Files: `states.spec.ts`, `hostile.spec.ts`, `layout.spec.ts`, `page.js`, `view.js`, `playground.astro` all present.
- Commits `a30e5303`, `2a66b9cf`, `28c3d66a` are ancestors of HEAD.
- Acceptance greps: `requestSubmit` 1, `aria-describedby` 2, `.focus(` 0, `MissingAction` 2, `lifecycleView` 1, `20_000` 1, `3_000` 1, `prefers-reduced-motion: reduce` 1, `page.clock` 4, `Evaluation stopped after 3 s` 1, `RangeError` 1, `securitypolicyviolation` 1, `320` 3, `scrollWidth` 11.
- Plan verification: `pnpm --filter @qadi/website e2e` 46 passed; `pnpm --filter @qadi/website test` 49 passed; `pnpm --filter @qadi/website check` exit 0.
