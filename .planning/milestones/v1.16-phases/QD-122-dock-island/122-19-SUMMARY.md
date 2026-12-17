branch: react
struck: effect-ui
---
phase: QD-122-dock-island
plan: 19
subsystem: devtools-ui
tags: [island, react, inspector, stop-card, verdict-treatment, focus-ring, alert, live-regions]

requires:
  - phase: QD-122-dock-island
    provides: "the verdict (react, plan 16), the shell, announcer and root alert region (plans 11 and 17), the log grid and useStore (plan 18), declarationsOf (plan 13), the public model names (plan 02)"
provides:
  - "src/state/VerdictTreatment.ts: treatmentOf(state) as a word and a closed tone, read by the log's tag, the Inspector's tag and a tree node's mark"
  - "src/dock/panels/Inspector.tsx, DecisionPanels.tsx, VerdictTag.tsx, PolicyTree.tsx: the Inspector tab with today's content and words, from public @qadi/devtools names only"
  - "src/state/StopCard.ts and src/dock/panels/StoppedBox.tsx: a non-live stop card (words, Restart, collapsed reason) beside the root's one alert region"
  - "src/dock/Focus.ts: focusWithRing, programmatic focus with the one ring"
affects: [QD-122 plan 20 (Simulator reuses FieldsPanel and ObligationList), plan 21 (ports the Inspector and stop tests), plan 28 (Chromium focus and axe), plan 33 (Policies, Roles, Services reuse PolicyTree and the stop card), plan 34 (deletes the old React panels)]

key-files:
  created:
    - packages/devtools-ui/src/state/VerdictTreatment.ts
    - packages/devtools-ui/src/state/StopCard.ts
    - packages/devtools-ui/src/dock/Focus.ts
    - packages/devtools-ui/src/dock/panels/Inspector.tsx
    - packages/devtools-ui/src/dock/panels/DecisionPanels.tsx
    - packages/devtools-ui/src/dock/panels/VerdictTag.tsx
    - packages/devtools-ui/src/dock/panels/PolicyTree.tsx
    - packages/devtools-ui/src/dock/panels/StoppedBox.tsx
    - packages/devtools-ui/test/state/VerdictTreatment.test.ts
    - packages/devtools-ui/test/state/StopCard.test.ts
    - packages/devtools-ui/test/dock/Panels.test.ts
    - packages/devtools-ui/test/dock/StopCard.test.ts
    - packages/devtools-ui/test/dock/StopCardStyles.test.ts
    - .planning/phases/QD-122-dock-island/122-19-base.sha
  modified:
    - packages/devtools-ui/src/dock/Shell.tsx
    - packages/devtools-ui/src/dock/Log.tsx
    - packages/devtools-ui/src/state/LogRow.ts
    - packages/devtools-ui/src/styles/Stylesheet.ts

key-decisions:
  - "A verdict treatment is a word and a closed tone (allow, deny, error, none); the stylesheet draws each tone (`qd-verdict--{tone}` for a tag, `qd-ink--{tone}` for inline text). The old treatment's colour, ink, background, border and weight channels moved into those rules, and a test pins the deny and error rules apart in each of them."
  - "The stop card shows the whole of today's card text (bold lead, body) as plain non-live text. The root's alert region is visually hidden, so a sighted reader would otherwise never see the lead; the alert is the one sentence and the card holds all of today's words."
  - "Where a feed has stopped, the log shows the stop card in place of the explanation's own card and one-line notice, so the same words are not said twice; the rows, if any, stay."
  - "Restart's focus target is the tabpanel (today's dock body), reached with focusWithRing."

patterns-established:
  - "An island panel reads the model's held state through useStore and calls model commands; every word it shows is today's or the model's, and its styling is classes plus CSSOM custom properties (`--qd-depth`)."

metrics:
  duration: "about one session"
  completed: 2026-12-06

actuals:
  tokens: 16500
  tasks: 2
  commits: 2

status: complete
commits: 2
plan_head_before: 84c57b5c63c1d90d4d753d73d18e7adef68a4648
plan_head_after: cc2a2577ce03eebc99407c96a64b9f1d15b1a2a7
---

# Phase QD-122 Plan 19: The Inspector and the stop cards in the island Summary

**The Inspector tab renders a selected decision from public `@qadi/devtools` names with today's content and words, verdict looks come from one renderer-free `src/state/VerdictTreatment.ts`, and a stopped feed says one sentence in the root's single alert region while its card (words, `Restart`, collapsed `Why …` reason) stays non-live.**

## What changed

- **Verdict treatment (state).** `treatmentOf(state)` gives each of the eight display states its word and a closed tone. `LogRow.ts`'s verdict tag now reads it (the log's `LogRow` tests pass unchanged), and so do the Inspector's tag and a tree node's mark.
- **Inspector (React branch: today's files copied and re-pointed).** `Inspector.tsx`, `DecisionPanels.tsx` and `VerdictTag.tsx` are in `src/dock/panels/`, plus `PolicyTree.tsx` (see Deviations). Content and wording are today's, including the `data-testid` hooks, so plan 21's ports keep their queries. It reads `model.dock`'s selection through `useStore`; `replay in simulator` calls `model.dock.replay`. Mounted in the shell's `inspector` tabpanel. `src` holds no `devtools/src` path (grep 0).
- **Stop card.** `stopCardOf(explanation)` (state) turns a `Stopped` explanation into the model's title and body, the restart and reason-block names, and the reason. `StoppedBox.tsx` renders it with no `role="alert"` and no `aria-live`, on itself or below it; `Restart` starts the feed (timeline or diagnostics, by a total `StoppedFeed.$match`) and then focuses the tabpanel with `focusWithRing`; the reason is in a `details` block closed by default whose `pre` has `tabindex="0"`, `role="group"`, its `aria-label` and the class `qd-stop-reason`. An empty reason shows no block, as today.
- **Alert.** Unchanged from plans 11 and 17: the announcer sets the root's one `role="alert"` region once per stop to `explanationAlert`. Tests: the timeline stop, the sampled and unsampled diagnostics stops (a dock over a collector that throws on its second or first sample) and both stopped each have exactly one `[role=alert]`, it is outside the card, and the card has no `role="alert"` or `aria-live` (a planted `role="alert"` on the card failed five cases).
- **Focus ring.** `ISLAND_CSS` already draws `outline: 2px solid var(--qd-accent); outline-offset: 2px` on `:focus-visible, [data-programmatic-focus]` (plan 09's one rule), so no selector was added; `StopCardStyles.test.ts` pins each selector through `declarationsOf`. `focusWithRing` calls `focus({ focusVisible: true })` and sets `data-programmatic-focus` for one task (always, not detected, because a ring drawn twice is one ring); a test records the options on `HTMLElement.prototype.focus`, reads the attribute inside the click's task, and sees it gone after a task. The computed outline in a real browser is checked by plan 28's keyboard path (happy-dom computes no styles from adopted sheets).
- **Reason wrapping.** `.qd-stop-reason` holds `overflow-wrap: anywhere`, `white-space: pre-wrap`, `max-height: 96px` and `overflow: auto`; the DOM test asserts the `pre` carries the class.
- **Styles.** `PANEL_RULES` (Inspector header and cards, tree rows with `--qd-depth` against the spacing scale, `qd-ink--{tone}`, the stop card), listed in `ISLAND_CSS`.
- **Budget.** No file of this plan holds a `.record(` token (`grep -rn "\.record(" packages/devtools-ui/src` is 0), so `SINK_DELIVER_BUDGET` gained no row and `pnpm lint` reports no `[sink-deliver-once]` line. The old `StoppedBox.tsx` row stays until plan 34.
- **Tracer verification.** The tracer's gate (tests, `tsc -b`, house-style) passed after commit 1: Enter on the `e1` row opens the Inspector tabpanel showing `e1`, the `DENY` tag with `data-treatment="Deny"`, the `Server` environment tag and the denied tree node.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `PolicyTree.tsx` copied in this plan**
- **Issue:** the Inspector's explanation panel renders a requirement tree, and plan 33 (which lists `PolicyTree.tsx`) comes later; the Inspector cannot render its explanation without it.
- **Fix:** copied once, re-pointed to public names and the island's classes. Plan 33 reuses it; its acceptance ("exists only on the React branch") still holds.
- **Commit:** 9497e4792

**2. [Rule 2 - Missing critical functionality] `src/state/StopCard.ts` and `src/dock/Focus.ts`**
- **Issue:** the stop's words, its restart and reason names and the restart target would otherwise be branches in `src/dock/` (INV-QD-478); the focus call is shared by the next plans (Escape, Open in inspector).
- **Fix:** a pure `stopCardOf` with tests, and a 3-line `focusWithRing`. Neither was in the plan's file list.
- **Commit:** cc2a2577c

**3. [Rule 1 - Process] The `VerdictTreatment` tests are ported, not copied unchanged**
- **Issue:** the old treatment's `ink`, `tagInk`, `background`, `border` and `weight` fields are colours and strings of the old inline-style renderer; the island's treatment is a tone and the stylesheet carries the colours, so a literal copy cannot compile. The old test file also mixes `PolicyTree`, `VerdictTag` and `QuestionsPanel` DOM cases, which stay with the old files until plan 21 ports them.
- **Fix:** `test/state/VerdictTreatment.test.ts` keeps each claim (every state has a label; deny and error never share a channel, now word, tone and the three rules the stylesheet draws; Pending and Rechecking alike but for the word). The old test file is untouched. No RED test, characterisation or value pin was changed.
- **Commit:** 9497e4792

**4. [Rule 1 - Process] No RED commit for Task 2**
- **Issue:** `tdd="true"`, but the behaviour needs the whole slice (state, card, log wiring, styles) to run, and a card-only RED would have been rewritten; the cases were written beside the code. Power was checked by one planted mutation (`role="alert"` on the card failed five cases).
- **Commit:** cc2a2577c

### Interpretations recorded

- **The card's visible text is the whole of today's text** (lead and body), not only the kept-records sentence, because the root's alert is visually hidden; the "alert plus text outside it gives every word" check passes with the alert's words appearing twice, once heard and once seen.
- **"`Restart` when the card remains" (the plan's focus line).** Today's rule focuses the dock body, not the button, because the button leaves the DOM; the island does the same with the tabpanel. A stop that comes back after `Restart` is a new card the focus has left. Owner decision wanted only if Restart itself should keep focus in that case.
- **The Log shows the stop card for either feed's stop** (the model has one explanation, the timeline's first), because plan 18's explanation card already said `press Restart diagnostics.` with no button to press. Plan 33 mounts the same card in the Services panel.
- **Dropped:** the old card's `data-sampled` and `data-announce` attributes, which belonged to the alert node that moved to the dock root.
- **Layout order:** text, `Restart`, then the `Why …` block; today's card put the reason before the button.
- **Test warnings.** `StopCard.test.ts` prints React's "not wrapped in act" notice for two cases (a model fibre publishes after an `inAct` step returns, the same cause plan 18 recorded); every assertion settles through `inAct`.

## Verification

| Command | Exit |
| ------- | ---- |
| `pnpm typecheck` | 0 |
| `pnpm exec vitest run` (436 files, 10,339 tests) | 0 |
| `pnpm test:tstyche` | 0 |
| `node scripts/check-house-style.mjs` | 0 |
| `pnpm spec:api` | 0 |
| `pnpm spec:package` | 0 |
| `pnpm lint`, `pnpm circular`, `pnpm exec tsc -b packages/devtools-ui` | 0 each |

Acceptance: `grep -rn "devtools/src\|\.\./\.\./\.\./devtools" packages/devtools-ui/src` is 0; `Inspector.tsx`, `DecisionPanels.tsx` and `VerdictTag.tsx` exist and `Inspector.ts` and `StopCard.ts` do not; exactly one of `StopCard.ts` and `StoppedBox.tsx` exists (`StoppedBox.tsx`); `git diff <base> -- pnpm-lock.yaml` is empty. Plan 28's keyboard path is where the computed focus outline is checked.

## Known Stubs

None added. `.planning/WINDOWS.md` entry 2 (the tabpanel is an empty frame for every tab) stays open: the Log and Inspector tabs are filled, Policies, Roles, Services, Simulator and Guards are not (plans 20 and 33). Entry 1 is unchanged.

## Threat Flags

None new. T-122-47: the reason is in a closed `details` block outside the alert, and the alert holds only the model's fixed sentence (a test compares the alert to `explanationAlert`; `stopCardOf` is tested to put no reason word in the card's text). T-122-48: every string is a React text node; the island's `src` holds no `innerHTML` or `dangerouslySetInnerHTML` (plan 24 greps for it). T-122-SC: no package installed; the lockfile diff against the base is empty.

## Self-Check: PASSED

- Files: `VerdictTreatment.ts`, `StopCard.ts`, `Focus.ts`, `panels/Inspector.tsx`, `panels/DecisionPanels.tsx`, `panels/VerdictTag.tsx`, `panels/PolicyTree.tsx`, `panels/StoppedBox.tsx`, the five test files and `122-19-base.sha` exist; `panels/Inspector.ts` and `panels/StopCard.ts` do not (struck branch).
- Commits `9497e4792` and `cc2a2577c` are ancestors of HEAD.
