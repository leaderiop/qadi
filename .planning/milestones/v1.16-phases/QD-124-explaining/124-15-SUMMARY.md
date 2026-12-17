---
phase: QD-124-explaining
plan: 15
subsystem: devtools-ui
tags: [devtools, dock, inspector, raw-json, clipboard, announcer, a11y]

requires:
  - phase: QD-124-explaining
    provides: "plan 07's rawRecordJson and erasedText, exported by plan 11"
provides:
  - "Inspector sub-view tablist (Decision views) with Explanation and Raw JSON, roving tabindex, wrapping keys, ids derived from the dock's minted panel id"
  - "Inspector header: environment and verdict tags, policy line, ids line (evaluation, trace, span; absent parts omitted), erased line"
  - "Raw JSON view: the block's text, the copy and the Select JSON selection are one string, rawRecordJson's text"
  - "Clipboard.ts: copyText answers Copied | Unavailable | Refused, no framework import"
  - "Announcer.announce: an action result replaces the polite region at once, outside the 3 s tick"
affects: [124-16, 124-17, 124-18, 124-25, 124-27]

actuals:
  tokens: 13300
  tasks: 3
  commits: 4

plan_head_before: c24a187a5765c828e36ea512260c3932f33b69ce
plan_head_after: 11fc9128ff6b3460fc6d3858ae4f159dad06e59a

tech-stack:
  added: []
  patterns:
    - "sub-view ids derive from the dock's one minted panel id, so no ShellIds field and no fixture change"
    - "the Inspector's per-entry key resets the sub-view and the copy result; nothing is kept in preferences"
    - "an action result goes through Announcer.announce on the same polite region; equal text re-announces after a 250 ms beat on the announcer's own clock"

key-files:
  created:
    - packages/devtools-ui/src/Clipboard.ts
    - packages/devtools-ui/src/state/InspectorView.ts
    - packages/devtools-ui/src/dock/panels/RawJsonPanel.tsx
    - packages/devtools-ui/test/Clipboard.test.ts
    - packages/devtools-ui/test/state/InspectorView.test.ts
    - packages/devtools-ui/test/dock/InspectorViews.test.ts
  modified:
    - packages/devtools-ui/src/dock/panels/Inspector.tsx
    - packages/devtools-ui/src/dock/Shell.tsx
    - packages/devtools-ui/src/state/Announcer.ts
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - packages/devtools-ui/test/state/Announcer.test.ts
    - packages/devtools-ui/test/support/records.ts
    - packages/devtools-ui/test/ported/Inspector.test.ts
    - packages/devtools-ui/test/dock/Log.test.ts
    - packages/devtools-ui/test/dock/Panels.test.ts
    - packages/devtools-ui/test/dock/Popover.test.ts
    - packages/devtools-ui/test/dock/Shell.test.ts

key-decisions:
  - "An orphan has no policy line: it carries no policy, so the header omits it rather than saying inline policy (decided autonomously)"
  - "An orphan's span id in the ids line is its discharge span's, not the decision's (the record has no other)"
  - "The result sentences and the Raw JSON words live in state/InspectorView.ts as closed tables (COPY_VIEWS), as Announcer.ts already holds its fixed sentences, so the component paints and decides nothing"
  - "defaultSubView is the first available sub-view, so plans 16 and 17 make a denial open on Why not by placing it first, with no second rule"

requirements-completed: [DVEXP-07]

coverage:
  - id: D1
    description: "The Inspector has a Decision views tablist (roving tabindex, aria-selected, aria-controls, wrapping arrows, Home, End) over Explanation and Raw JSON, reset to the default on every new selection"
    requirement: DVEXP-07
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/state/InspectorView.test.ts; packages/devtools-ui/test/dock/InspectorViews.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "The header shows the policy line, every id the record carries (absent parts omitted) and the erased line"
    requirement: DVEXP-07
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/state/InspectorView.test.ts#headerLines; packages/devtools-ui/test/dock/InspectorViews.test.ts#the Inspector header"
        status: pass
    human_judgment: false
  - id: D3
    description: "The Raw JSON block's text is rawRecordJson's text byte for byte and a stubbed clipboard receives exactly it; NotEncodable shows only its sentence"
    requirement: DVEXP-07
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/dock/InspectorViews.test.ts#shows the sink's exact text"
        status: pass
    human_judgment: false
  - id: D4
    description: "Copy that is Unavailable or Refused is shown in warn ink and announced at once in the one polite region; Select JSON selects and focuses the block"
    requirement: DVEXP-07
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/Clipboard.test.ts; packages/devtools-ui/test/state/Announcer.test.ts; packages/devtools-ui/test/dock/InspectorViews.test.ts"
        status: pass
    human_judgment: false
  - id: D5
    description: "The frame is styled through the stylesheet with no inline style, a real browser's appearance of the tablist and block is not asserted"
    requirement: DVEXP-07
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/dock/InspectorViews.test.ts#the Inspector frame's styles"
        status: pass
    human_judgment: true
    rationale: "happy-dom applies no adopted sheet to computed styles; the tablist, block height and wrapping need a Chromium look (plan 28's check)"

duration: 7min
completed: 2026-12-07
status: complete
---

# Phase 124 Plan 15: Inspector sub-views and the Raw JSON view Summary

**The Inspector gains a `Decision views` tablist, a header with the policy ref, every id and what was erased, and a Raw JSON view whose shown, selected and copied text is `rawRecordJson`'s one string, with a visible, announced fallback where the clipboard is missing or refused.**

## Performance

- **Duration:** about 7 min (22:14 to 22:21 UTC by the host clock)
- **Tasks:** 3 (one tracer, one TDD, one styles)
- **Files modified:** 17 (6 created)

## Accomplishments

- `Clipboard.ts` (imports only `effect/Effect`): `copyText` reads `navigator.clipboard` without writing anything, runs `writeText` in `Effect.tryPromise` and maps a rejection or throw to `Refused`; `Unavailable` when there is no `writeText`.
- `state/InspectorView.ts`: `SubView`, a position table read with `inOrder`, `subViewsOf`, `defaultSubView`, `subViewKey` (ArrowLeft/Right wrap, Home, End, else `undefined`), `headerLines`, the id derivations and the Raw JSON words.
- `Inspector.tsx`: header, the kept `replay in simulator` action, the sub-view tablist and one `tabpanel`; the selected sub-view is component state under a `key` of the entry's `entryKey`.
- `RawJsonPanel.tsx`: the lead, `Copy raw JSON`, `Select JSON` and a focusable `<pre>` labelled `Raw JSON of this record` whose only child is the text node; `NotEncodable` shows its sentence alone.
- `Announcer.announce`: a result replaces the polite region at once; a sentence equal to the last waits one 250 ms beat with the region empty; the alert and the 3 s tick are unchanged and there is still one polite region.
- Stylesheet rules for the tablist bar, the ids and erased lines and the block, all through the one constant.

## Task Commits

1. **Task 1 (tracer): select a row, open Raw JSON, press Copy** - `5d5f96ca2` (feat). Verified end to end before expansion: the block's `textContent` equals `rawRecordJson(entry).text` and the stub received exactly it.
2. **Task 2 (TDD): logic, fallbacks, announcement** - RED `c950a7eca` (test), GREEN `71b351717` (feat); no refactor
3. **Task 3: styles and the existing suite** - `11fc9128f` (feat)

**Plan metadata:** the docs commit that follows this SUMMARY.

## TDD Gate Compliance (Task 2)

The plan is `type: execute` with `tdd="true"` on Task 2, so the plan-level gate does not apply and no `check tdd-red-evidence` record was made. Semantic RED assessment: the six tests for the announced result failed on their planned assertions (`announcer.announce is not a function` in three `Announcer` tests, and three dock tests whose polite region read `""` where the sentence was expected, after the visible-result assertion beside the button had passed). The sub-view key, header-line, clipboard-answer and `Select JSON` tests passed at RED, because Task 1's tracer had implemented `Clipboard.ts`, `InspectorView.ts` and `RawJsonPanel` as the plan's actions require; they pin that behaviour and are not a missing RED. GREEN then restored `Announcer.announce` and threaded it through the shell and the Inspector.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] A nested tabpanel made existing `getByRole("tabpanel")` queries ambiguous**
- **Found during:** Task 1 (full island run)
- **Issue:** the plan's sub-view panel is a second `role="tabpanel"`, so every query that expected the dock's one tabpanel after selecting a decision threw "found 2".
- **Fix:** those queries name the Inspector's panel (`getByRole("tabpanel", "Inspector")`). Query only; no expectation changed. Files: `test/ported/Inspector.test.ts` (listed in the plan), plus `test/dock/Log.test.ts` (1 line), `test/dock/Panels.test.ts` (2 lines) and `test/dock/Popover.test.ts` (1 line), which are outside the plan's list but are the same query change.
- **Commit:** `5d5f96ca2`

**2. [Rule 3 - Blocking] `Announcer` gained a member, so the shell test's hand-built announcer lacked it**
- **Found during:** Task 2 GREEN
- **Fix:** `test/dock/Shell.test.ts` passes `announce: () => undefined` in its fake. No expectation changed.
- **Commit:** `71b351717`

**3. [Rule 2 - Missing] The shared record builder could not carry trace, span or policy ids**
- **Found during:** Task 2 RED
- **Fix:** `test/support/records.ts`'s `decisionRecord` gains optional `traceId`, `spanId` and `policyRef`; no existing call changes.
- **Commit:** `c950a7eca`

**4. The `qadi.evaluate` literal in the old header was dropped**
- The UI-SPEC header is the tags, the policy line, the ids line and the erased line. The old muted `qadi.evaluate` text had no test, no e2e and no doc reference. The `qadi-inspector-id` test id stays on the evaluation id's own node, so the existing pins of its text (`"old"`, `"e1"`) hold.

**Total deviations:** 3 auto-fixed (2 blocking, 1 missing) and 1 noted removal. **Impact:** none on scope; no expectation changed.

## Owner-approved expectation changes

None needed. The D-24 default (a denied row opening on Why not) is plan 16's: in this plan `Explanation` is the only default, so the existing inspector tests read the explanation first as before. No characterisation test changed (`git diff` of `*.characterisation.test.ts` against the base sha prints nothing).

## Known Stubs

None. The sub-view union is intentionally two members here; plans 16 and 17 rewrite it in full.

## Threat Flags

None. T-124-35 mitigated: the block and the copy use only `rawRecordJson(entry).text`, and the DOM test compares the stub's argument with it. T-124-09 accepted as planned: copy happens only inside the button's click handler. No package was installed.

## Issues Encountered

None.

## Notes for later plans

- 124-16 and 124-17: `SubView`, `POSITION`, `SUB_VIEW_LABELS` and `subViewsOf` in `src/state/InspectorView.ts` are the whole union and its places; add a member there and the compiler lists the rest. Put `whyNot` first for a denial and `defaultSubView` (the first available) opens on it. The panel body is chosen in `Detail` (`Inspector.tsx`). Tab and panel ids derive from `ids.panel` (`subViewIds`, `subViewPanelId`).
- 124-16 to 124-18: a new action result goes through `announcer.announce`; the shell hands it to the Inspector as the `announce` prop. `Announcer` has one new member, so any hand-built announcer in a test needs it.
- Tests that read the Inspector's tabpanel after selecting a decision must name it: `getByRole("tabpanel", "Inspector")`.
- 124-25: an orphan's header has no policy line and its span id is the `qadi.discharge` span's; an orphan's raw JSON is its one obligation record's encoding (no join).
- 124-27: no public name was added (the new modules are package-private), so no surface list changed. `InspectorView.ts` is in `state/`, which the mutation run covers.
- Real-browser look (tablist visuals, the block's height and wrap, a Selection across the shadow root) is plan 28's Chromium check; happy-dom cannot compute it.

## Next Phase Readiness

Ready for 124-16 (Why not) and 124-17 (Trace), which join the sub-view frame. DVEXP-07 is not marked complete here, per the owner's rule: the orchestrator marks it at phase close.

## Self-Check: PASSED

- Created files exist: `Clipboard.ts`, `state/InspectorView.ts`, `dock/panels/RawJsonPanel.tsx`, `test/Clipboard.test.ts`, `test/state/InspectorView.test.ts`, `test/dock/InspectorViews.test.ts`.
- Commits `5d5f96ca2`, `c950a7eca`, `71b351717`, `11fc9128f` are ancestors of HEAD.
- Verification: `pnpm vitest run --project devtools-ui --maxWorkers=6` 87 files and 1166 tests pass; `pnpm exec tsc -b packages/devtools-ui` and `node scripts/check-house-style.mjs` are clean; `oxlint` on the changed sources is clean. Acceptance: no `react` or `effect/ui` in `Clipboard.ts`, `writeText` only there, one `aria-live` in `Shell.tsx` (the base sha's count), no inline style in `src/dock`.
