# QD-122: the UI-review leftovers audit

Every finding of the devtools UI reviews of phases 25, 26, 34, 36, 47, 49, 55 and 56, with its status in the island
(`packages/devtools-ui`). DVISL-05; the closed list is 122-CONTEXT.md D-19. Written by plan 26, 2026-12-06.

Statuses: `fixed` names the plan and the island file that holds the fix; `kept` states why nothing changed. A `kept`
row is either one of D-19's two named keeps, or a finding the review itself dispositioned as no action or as a
recommendation that is not debt (each says which). No row is open.

Plans 27 to 31, 34 and 35 had not run when this was written. A row that leans on one of them says so in its Where cell;
none of them is the only holder of a fix.

| Review | Finding | Status | Where | Reason |
| ------ | ------- | ------ | ----- | ------ |
| 25 | W1: the dock renders null on its first pass | fixed | plan 17, `dock/Renderer.tsx` | D-19.5: the shell renders at mount, before the model's first publish, and the pill is there at once. |
| 25 | W2: no dedicated pin for a refused source with a plan | kept | `SimulationSession.test.ts` | The review's own disposition: already covered ("says a run would be refused, and does not warn"). The model is unchanged. |
| 25 | W3: `reading?.sentence` can render an empty baseline state | kept | none | The review's own disposition: unreachable, because the session sets the reading whenever the baseline is Checked. The island reads the same model. |
| 25 | Minor: the policy select's `selectedIndex` mapping and the `<option key>` change | kept | none | The review confirmed no regression; nothing to change. |
| 25 | Recommendation: `run` and `what if` are terse lowercase labels | kept | plan 20, `dock/panels/Simulator.tsx` | The review: frozen by the contract and not debt. The island keeps the words (owner rows 2 and 3 keep every expected text). |
| 25 | Recommendation: no progress text while a run is Running | kept | plan 20, `dock/panels/Simulator.tsx` | The review: frozen copy, not debt. The Running state shows no result and the buttons carry `aria-disabled`. |
| 25 | Recommendation: focus is lost when `run` becomes disabled (rule 16) | fixed | plan 20, `dock/panels/Simulator.tsx` | `run` and `what if` take `aria-disabled`, not `disabled`, while a run is Running, so focus stays on the button. |
| 25 | Recommendation: spacing uses raw 6, 10, 12, 1 and 2 px values | fixed | plans 09 and 26, `styles/Stylesheet.ts` and `styles/Tokens.ts` | D-19.8: one scale of multiples of 4 (`SPACING`). Plan 26 found three raw values still in the stylesheet (`.qd-sim-row` and `.qd-direction` at 6 px, `.qd-table` cells at 3 px) and one 2 px chip gap, and moved them onto the scale. |
| 25 | Recommendation: long text in the policy select is not truncated or capped | kept | none | The review: not debt. D-19.6 names port-call rows, consequences and reasons, and a select's options are the browser's own control. |
| 25 | Recommendation: a supersede shows no "cancelled" copy | kept | none | The review: deliberate. |
| 26 | #1: one-pass null is an empty first paint | fixed | plan 17, `dock/Renderer.tsx` | D-19.5, as 25 W1. |
| 26 | #2: `Activity` hidden-then-shown rebuilds the model, so tab, filter and scroll are lost | kept | plan 25, `react/QadiDevtools.tsx` | The review: accepted by the contract (rule 10) and never observed in a browser. The island unmounts with its host and mounts again from the props of now; a stored placement, size and theme survive, the open state does not (`state/Shell.ts`: preferences never restore it). Plan 25's StrictMode and remount tests pin the one-host result. |
| 26 | #3: `RoleViewer` no longer spreads `unknownParents` conditionally | kept | none | The review: output identical, noted only. |
| 26 | #4: the phase 25 items, inherited | kept | see the 25 rows | Each is a 25 row above. |
| 34 | #1: focus is invisible after Restart | fixed | plans 09 and 19, `styles/Stylesheet.ts`, `dock/Focus.ts`, `dock/panels/StoppedBox.tsx` | D-19.1: one `:focus-visible` rule draws the 2 px accent ring, and `focusWithRing` asks for it on a programmatic focus. |
| 34 | #2: `role="alert"` reads the whole `Cause.pretty` stack | fixed | plans 17 and 19, `dock/Shell.tsx`, `dock/panels/StoppedBox.tsx`, `state/StopCard.ts` | D-19.2: the one root alert holds one sentence; the stop card is not live and its reason sits in a collapsed block outside any live region. |
| 34 | #3: the amber tint, focus ring and hidden-`Activity` rebuild were not checked in a browser | kept | plan 28 (not yet run); this plan's `e2e/island.spec.ts` | A manual backstop, not code. This plan runs the island in Chromium (toggle, overlay, refusal card, no layout push); the ring and tint are held by plan 09's contrast test and plan 28's axe run in Chromium. The `Activity` half is 26 #2. |
| 34 | Minor: the `Starting` `role="status"` mounts already holding its text | fixed | plans 11 and 17, `state/Announcer.ts`, `dock/Shell.tsx` | D-19.3: both live regions exist, empty, from the first render, and only their text changes. |
| 34 | Minor: the spec's 4 px `xs` gap was dead text | fixed | plan 09, `styles/Tokens.ts` | `SPACING.xs` is declared and used (`.qd-strip` gap, `.qd-insp-heading` margin); the UI contract's scale is the island's own. |
| 36 | #1: the focus ring depends on `:focus-visible` at focus time (a mouse press on Restart) | fixed | plan 19, `dock/Focus.ts` | `focus({ focusVisible: true })` plus a one-task `data-programmatic-focus` fallback the stylesheet also draws. |
| 36 | #2: the ring is cleared by writing `style.outline = ""` on blur | fixed | plan 09, `styles/Stylesheet.ts` | No ring is written by script: the ring is a stylesheet rule, and no `style` attribute is written anywhere in `src`. |
| 36 | #3: Restart and the reason `<pre>` keep the browser default ring | fixed | plans 09 and 19, `styles/Stylesheet.ts`, `dock/panels/StoppedBox.tsx` | D-19.1: one focus token for every tab stop, and the reason block is a focusable group inside the same rule. |
| 36 | Visuals: the inset ring may be clipped by the dock body's overflow | kept | plan 28 (not yet run) | Not seen in a browser by the review either. The ring is an `outline` with a `-2px` offset on a row, which overflow on the panel does not clip; plan 28's Chromium run is where it would show. |
| 36 | Spacing: the notice slot's gap is uneven between tabs | fixed | plan 19, `styles/Stylesheet.ts` | D-19.8: one stop-card rule (`.qd-stop`, 8 px below) serves every tab, so no tab has its own gap. |
| 36 | Experience: no pending state on Restart; a successful restart is not announced | kept | plan 19, `dock/panels/StoppedBox.tsx` | The review: by contract and accepted. Restart is idempotent. |
| 47 | #1: an unnamed present port that is defaulted hides its defaulted state | fixed | phase 55, `PortCards.ts` (read unchanged by the island) | The card's words come from the model row, which states `defaulted — {name}` with an `unnamed` fallback, so the state is never hidden. |
| 47 | #2: the long-text backstop for the consequence and call row is unverified | fixed | plan 09 and `dock/panels/ServicesPanel.tsx` | D-19.6: `qd-wrap` (`overflow-wrap: anywhere`) is on the consequence, the call rows and the uncollected note. |
| 49 | #1: the pick button has no `aria-label` and the picking state is not announced | fixed | plan 20, `dock/Shell.tsx` | D-19.4: the toolbar `Lens` toggle has an accessible name, `aria-pressed`, and `aria-disabled` with a description when no registry was handed. This plan's `e2e/lens.spec.ts` presses it in Chromium and reads `aria-pressed`. |
| 49 | #2: `invalidate all` has no confirmation | kept | none | D-19's named keep: it drops cached answers, which are recomputed, and the checker accepted it. |
| 49 | #3: the dock renders null until the model exists | fixed | plan 17, `dock/Renderer.tsx` | D-19.5, as 25 W1. |
| 55 | #1: call rows and the consequence have no wrap or truncation control | fixed | plan 09 and `dock/panels/ServicesPanel.tsx` | D-19.6: `qd-wrap` on call rows, consequences and reasons; the stop reason also wraps (`.qd-stop-reason`). |
| 55 | #2: non-port cards read "never called" | fixed | plan 07, `packages/devtools/src/model/PortCards.ts` | D-19.7: `EvaluationId`, `CurrentSubject`, `DecisionCache` and `DecisionSink` read `not a port`; a port's own `never called` is unchanged. |
| 55 | #3: `marginTop: 4` repeated; the cards section has no heading or label | fixed | plans 09 and 20, `dock/panels/ServicesPanel.tsx`, `styles/Stylesheet.ts` | D-19.8: the cards sit in a labelled region (`aria-label="Wired services"`) under an `h2`, and spacing is one scale in the stylesheet. |
| 56 | #1: the questions fallback wording differs from the spec | kept | plan 30 | D-19's named keep, and withdrawn by the orchestrator note in the review itself: the code's sentence is the more accurate text, and the spec line is corrected to match in plan 30. |
| 56 | #2: a long failure reason is unverified visually | fixed | plan 09 and `dock/panels/QuestionsPanel.tsx` | D-19.6: the failed line carries `qd-wrap`. |
| 56 | #3: no screen-reader announcement for the questions failure | kept | `dock/panels/QuestionsPanel.tsx` | The review: by design, as for the sibling `qadi-gates-failed` line. A terminal state announces once through the one root alert (D-22), not through a second live region per panel. |

## Counts

| Status | Rows |
| ------ | ---- |
| fixed | 20 |
| kept | 16 |

No row has the status the plan forbids: nothing is left undecided.

Per review: 25 has ten rows, 26 four, 34 five, 36 six, 47 two, 49 three, 55 three, 56 three.

## D-19's list

| D-19 item | Status | Where |
| --------- | ------ | ----- |
| 1. focus ring on programmatic focus and on every tab stop | fixed | plans 09 and 19 (36 #1 to #3, 34 #1) |
| 2. a stop alert holds one sentence | fixed | plans 17 and 19 (34 #2) |
| 3. live regions exist empty | fixed | plans 11 and 17 (34 minor) |
| 4. the lens toggle's name and `aria-pressed` | fixed | plan 20 (49 #1) |
| 5. no blank first render | fixed | plan 17 (49 #3, 26 #1, 25 W1) |
| 6. long text wraps | fixed | plans 09 and 20 (55 #1, 47 #2, 56 #2) |
| 7. non-port cards read "not a port" | fixed | plan 07 (55 #2) |
| 8. one spacing scale; a labelled Services region | fixed | plans 09, 20 and 26 (55 #3, the spacing recommendations) |
| kept: `invalidate all` has no confirmation | kept | 49 #2 |
| kept: the questions fallback wording | kept | 56 #1, spec line in plan 30 |
