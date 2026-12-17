branch: react
struck: effect-ui
---
phase: QD-122-dock-island
plan: 33
subsystem: devtools-ui
tags: [island, react, policies, roles, services, cards, wrapping, stop-card, unknown-parents]

requires:
  - phase: QD-122-dock-island
    provides: "the verdict (react, plan 16), the shell and test helper (plan 17), the log grid (plan 18), PolicyTree, the stop card and focusWithRing (plan 19), declarationsOf (plan 13), the model's 'not a port' and explanationText (plans 02 and 07)"
provides:
  - "src/dock/panels/PolicyExplorer.tsx, RoleViewer.tsx and ServicesPanel.tsx: the Policies, Roles and Services tabs with today's content and words, from public @qadi/devtools names only"
  - "src/state/StopCard.ts diagnosticsStopCardOf: the diagnostics poll's own stop as the model's card, shown in the Services tab"
  - ".qd-card, .qd-cards and .qd-wrap rules, and IslandSessions.unknownParents (a store the mount's configure writes)"
affects: [QD-122 plan 20 (Simulator and Guards, the remaining empty tabpanels), plan 21 (ports the panel tests), plan 28 (Chromium 320 px width), plan 34 (deletes the old React panels)]

key-files:
  created:
    - packages/devtools-ui/src/dock/panels/PolicyExplorer.tsx
    - packages/devtools-ui/src/dock/panels/RoleViewer.tsx
    - packages/devtools-ui/src/dock/panels/ServicesPanel.tsx
    - packages/devtools-ui/test/dock/PanelStyles.test.ts
    - .planning/phases/QD-122-dock-island/122-33-base.sha
  modified:
    - packages/devtools-ui/src/dock/Shell.tsx
    - packages/devtools-ui/src/dock/Log.tsx
    - packages/devtools-ui/src/dock/panels/StoppedBox.tsx
    - packages/devtools-ui/src/Mount.ts
    - packages/devtools-ui/src/state/StopCard.ts
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - packages/devtools-ui/test/dock/Panels.test.ts

key-decisions:
  - "The Services cards region is a `region` labelled `Wired services` holding an `h2` `Services` (decided autonomously; D-19 item 8 states a heading and label exist, not their words). It renders for the cards view only; the not-handed and failed notes stay plain paragraphs, as today."
  - "`.qd-card` is the panel card from the UI-SPEC (raised fill, 1px border, 4px radius, 12px padding). The log's empty-state card, which held that class with a different look, moved to a `.qd-card--empty` modifier so each rule declares one look."
  - "A diagnostics stop is read from the poll's own status (`diagnosticsStopCardOf`) and not from the dock's one explanation, which names the timeline's stop first when both feeds stopped. Both go through `stopCardOf`, so the words are the model's either way."

patterns-established:
  - "A host prop that is not a model input (`unknownParents`) reaches the renderer as a read-only store on `IslandSessions`, written by the mount's `configure`."

metrics:
  duration: "about 25 min"
  completed: 2026-12-06

actuals:
  tokens: 21000
  tasks: 2
  commits: 2

status: complete
commits: 2
plan_head_before: 1e1cd2421f71b9e1957b98b8ac4ff9d308323ad7
plan_head_after: 60a6c2423ed6f74a3f8819b3329a2f8f4089f626
---

# Phase QD-122 Plan 33: Policies, Roles and Services in the island Summary

**The Policies, Roles and Services tabs render in the island with today's words from public `@qadi/devtools` names, the Services cards sit in a `Wired services` region under a `Services` heading with `not a port` read from the model, a diagnostics stop shows plan 19's non-live card while the root's one alert says the sentence, and `.qd-card`, `.qd-cards` and `.qd-wrap` carry the spacing and wrapping rules.**

## Verdict branch

`verdict.json` says `react`, so the React branch ran: `PolicyExplorer.tsx`, `RoleViewer.tsx` and `ServicesPanel.tsx` are copies of today's panels in `src/dock/panels/`, re-pointed to public names, with classes in place of inline styles. `PolicyTree.tsx` is plan 19's copy, reused and not copied again. None of `Policies.ts`, `Roles.ts` or `Services.ts` exists (struck branch). The old panel files in `packages/devtools/src/react/` are untouched; plan 34 deletes them.

## What changed

- **Policies (tracer).** `PolicyExplorer` reads `model.explorer` through `useStore`: the rail with each policy's count, the Tree/JSON, simplify, apply and load controls, the depth line and the tree with `showStatus={false}` (a rule shown without an evaluation states no verdict). The tracer case, with the policy list and the first policy's tree, passed after commit 1 and the gate (tests, `tsc -b`, house-style) held: `Tracer verified end-to-end`.
- **Roles.** `RoleViewer` reads `model.roles`: the inheritance chain indented by `--qd-depth` (CSSOM custom property on the shared `qd-node` row), own against inherited counts, each permission with `grantPath`, the role chips, the evicted line, the cycle note and the empty sentence. The dropped-parent warning reads `sessions.unknownParents`.
- **Services.** `ServicesPanel` reads `model.services` and `model.diagnostics`: a card per port and the cache card inside `.qd-cards`, the call rows (`Hidden`, `Uncollected`, `Listed`), the not-handed and failed notes, the activity-scope paragraph, the `Starting` note as plain text, and `StoppedBox` for a diagnostics stop with `Restart diagnostics` calling `model.diagnostics.restart()`.
- **Services words.** Region label `Wired services`, heading `Services`. A service that is not a port reads `not a port` (the model's row), a port nothing asked `never called`.
- **Stop.** The card has no `role="alert"` and no `aria-live` on or inside it; the dock root's alert holds `explanationAlert` for the stop, and `root.querySelectorAll('[role=alert]').length` is 1 for a sampled stop and an unsampled stop (tests, with the card shown). The reason stays in plan 19's collapsed `details` block, outside the alert (T-122-76), and now carries `qd-wrap`.
- **Rules.** `.qd-card` (`background: var(--qd-raised)`, `border: 1px solid var(--qd-border)`, `border-radius: 4px`, `padding: 12px`), `.qd-cards` (`gap: 8px`), `.qd-wrap` (`overflow-wrap: anywhere`, `min-width: 0`), plus the explorer, roles and services layout classes, all tokens through `var(--qd-*)`. `PanelStyles.test.ts` asserts each through `declarationsOf` and the class on the rendered cards, a port call's text, each consequence, a wiring failure's reason and a stop's reason.
- **Layout proof.** No width assertion is made here (happy-dom has no layout). The absence of horizontal overflow at a 320 px dock width is plan 28's Chromium check.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical functionality] `unknownParents` reaches the renderer**
- **Found during:** Task 2
- **Issue:** the Roles tab's dropped-parent warning is part of today's content, but the mount strips `unknownParents` before the model and handed the renderer nothing, so the warning could not render (and would have been silently lost).
- **Fix:** `IslandSessions.unknownParents`, a read-only store built in `mountIsland` from `options.unknownParents` and written by the handle's `configure`; `RoleViewer` reads it with `useStore`. A test covers the sentence and a `configure` that clears it.
- **Files modified:** `src/Mount.ts` (not in the plan's file list)
- **Commit:** 60a6c2423

**2. [Rule 3 - Blocking] `.qd-card` already named the log's empty-state card**
- **Found during:** Task 2
- **Issue:** `.qd-card` held a dashed, 24 px, surface-fill look for the log's explanation and filtered-empty cards, so the panel card rule the plan pins could not share the selector.
- **Fix:** the log's two cards carry `qd-card qd-card--empty` and keep their look on that modifier; `.qd-card` is the panel card. `StopCard.test.ts`'s `.qd-card` count still holds. No existing test expectation changed.
- **Files modified:** `src/dock/Log.tsx`, `src/styles/Stylesheet.ts`
- **Commit:** 60a6c2423

**3. [Rule 2 - Missing critical functionality] The stop reason carries `qd-wrap`; `diagnosticsStopCardOf` added**
- **Issue:** the plan names reasons among the wrapping elements, and the Services tab needs the diagnostics stop card from the poll's own status; the pure part belongs in `src/state/` (INV-QD-478).
- **Fix:** one class added to plan 19's `StoppedBox` reason block; `diagnosticsStopCardOf` beside `stopCardOf`, exercised through the Services tests.
- **Commit:** 60a6c2423

**4. [Rule 1 - Process] No RED commit for Task 2**
- **Issue:** `tdd="true"`, but the behaviour needs the Mount store, the panels and the rules together to run, so the cases were written beside the code in one commit (the same call plans 18 and 19 recorded). Power was checked by one planted mutation (the region label changed, which failed the region case).
- **Commit:** 60a6c2423

### Interpretations recorded

- **`Starting` note.** Today's notice sat in an always-present `role="status"` region. The island has one polite region (the root's, throttled), so the note is plain text in a `.qd-card`, with no role and no `aria-live`; its words are today's.
- **Plan file list.** `Shell.ts` in the plan's list is `Shell.tsx` (there is no `Shell.ts` under `src/dock/`); `Policies.ts`, `Roles.ts` and `Services.ts` are the struck branch's files.
- **Buttons.** The explorer's and role chips' active state is the class `qd-button--on` (same rule as a pressed button), not `aria-pressed`, so the accessible semantics are today's.

## Verification

| Command | Exit |
| ------- | ---- |
| `pnpm typecheck` | 0 |
| `pnpm exec vitest run` (437 files, 10,357 tests) | 0 |
| `pnpm test:tstyche` | 0 |
| `node scripts/check-house-style.mjs` | 0 |
| `pnpm spec:api` | 0 |
| `pnpm spec:package` | 0 |
| `pnpm lint` (no `[sink-deliver-once]` line), `pnpm circular`, `pnpm exec tsc -b packages/devtools-ui` | 0 each |

Acceptance: exactly one of each panel's two files exists per `verdict.json` (`PolicyExplorer.tsx`, `RoleViewer.tsx`, `ServicesPanel.tsx`); `grep -rn "devtools/src\|\.\./\.\./\.\./devtools" packages/devtools-ui/src` is 0; `grep -c "overflow-wrap: anywhere" Stylesheet.ts` is 6; `innerHTML` in the island's `src` is 0; `git diff <base> -- pnpm-lock.yaml` is empty. `Panels.test.ts` has cases for Policies, Roles and Services; `PanelStyles.test.ts` has a rule and a class assertion for each of `.qd-card`, `.qd-cards` and `.qd-wrap`.

## Known Stubs

None added. `.planning/WINDOWS.md` entry 2 (the tabpanel is an empty frame for every tab) stays open: Log, Inspector, Policies, Roles and Services are filled, and Simulator and Guards are not (plan 20). Entry 1 is unchanged.

## Threat Flags

None new. T-122-75: every string is a React text node and the island's `src` holds no `innerHTML`. T-122-76: the alert is the model's fixed sentence, a test asserts it does not contain the reason, and the reason sits in the collapsed block outside it. T-122-SC: no package installed; the lockfile diff against the base is empty.

## Self-Check: PASSED

- Files: `PolicyExplorer.tsx`, `RoleViewer.tsx`, `ServicesPanel.tsx`, `PanelStyles.test.ts` and `122-33-base.sha` exist; `Policies.ts`, `Roles.ts` and `Services.ts` do not (struck branch).
- Commits `e7270fe78` and `60a6c2423` are ancestors of HEAD.
