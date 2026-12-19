---
phase: QD-126-exploring
plan: 13
subsystem: devtools-island
status: complete
tags: [access-tab, dock-text, dock-panel-words, house-rule, mount-options, subjects]

requires:
  - phase: QD-126-exploring
    provides: "matrixText.empty and the matrix store (plans 09 to 10), the who-can store (plan 12), DockModelInputs.subjects and SubjectDirectory (plan 10), the one Grant concept (plan 06)"
provides:
  - "TabId gains access after pins; TAB_ORDER, TAB_LABELS, TAB_COUNTS and the stop card's table gain their rows"
  - "dockText.access, dockText.matrix and dockText.whoCan: every label of the UI-SPEC's Access tables"
  - "AccessPanel.tsx and state/AccessView.ts: the empty card in the model's words, no toolbar and no grid"
  - "the dock-panel-words house rule (scripts/lib/panel-words-scan.mjs) over a closed PANEL_WORDS_FILES list, with planted violations on every run"
  - "MountDevtoolsOptions and devtoolsMount's args gain subjects, the seventeenth option, handed to the model and never called by the mount"
affects: [126-14, 126-15, 126-16, 126-18, 126-25, access-tab]

actuals:
  tokens: 154000
  tasks: 3
  commits: 4

commits: 4
plan_head_before: 749a5e367ba325fedb14813b34c3f1e65f05f2b4
plan_head_after: fe5e37ecafcf54af483f800daed0993d1a2f7d3d

tech-stack:
  added: []
  patterns:
    - "a panel's only decision (is there a policy to ask about) is a pure function of the matrix snapshot in state/AccessView.ts; the panel paints it"
    - "the panel-words scan reads JSX text, string children (through conditionals and logical operands, and template parts) and six attribute values from the syntax tree, and plants one violation per form every run"
    - "a mount option the model already takes is a type from DockModelInputs plus one arg row in DevtoolsMount; modelInputsOf's rest spread passes it with no code of its own"

key-files:
  created:
    - packages/devtools-ui/src/dock/panels/AccessPanel.tsx
    - packages/devtools-ui/src/state/AccessView.ts
    - packages/devtools-ui/test/dock/AccessPanel.test.ts
    - packages/devtools-ui/test/state/AccessView.test.ts
    - scripts/lib/panel-words-scan.mjs
    - .changeset/devtools-ui-exploring.md
  modified:
    - packages/devtools/src/model/DockSession.ts
    - packages/devtools/src/model/DockText.ts
    - packages/devtools-ui/src/state/Tabs.ts
    - packages/devtools-ui/src/state/StopCard.ts
    - packages/devtools-ui/src/dock/Shell.tsx
    - packages/devtools-ui/src/Options.ts
    - packages/devtools-ui/src/effect-ui/DevtoolsMount.ts
    - scripts/check-house-style.mjs
    - scripts/check-package-install.mjs
    - AGENTS.md
    - .changeset/devtools-exploring.md
    - apps/website/src/content/docs/docs/reference/upgrading.md
    - spec/ (ADR-QD-242 and ADR-QD-245 notes, BEH-QD-963, BEH-QD-941, overview rows, traceability, README CCR-QD-568 row)

key-decisions:
  - "Autonomous: the Access panel's one decision, whether there is a policy to ask about, lives in state/AccessView.ts (read from MatrixSnapshot.policy) so the renderer decides nothing and the mutation run over state/ holds it"
  - "Autonomous: dock-panel-words also reads a string inside a conditional or logical JSX child, a template with substitutions and an attribute written as an expression, beyond the plan's list, because a literal word in {open ? \"Hide\" : label} would otherwise be a way round the rule"
  - "Autonomous: a subjects that is no record with a list function is refused by name by validateMountOptions, as testExport is, since the mount reads nothing from it and a bad value would otherwise surface only when the viewer presses the directory button"
  - "The question-line sentence (reads the asked question back) is not added here: plan 14 builds the toolbar that shows it, and adds it to matrixText and whoCanText there"

requirements-completed: [DVEXR-01, DVEXR-02]

duration: 25 min
completed: 2026-12-10
---

# Phase 126 Plan 13: The Access tab frame, the panel-words rule and the subjects option Summary

**The dock has an `Access` tab (ten tabs, between Pins and Guards) that paints the model's "No policy to ask about." card, a syntax-tree house rule that refuses an English word written in a panel, and a seventeenth mount option, `subjects`, that the mount hands to the model and never calls.**

## Accomplishments

- **The tab, end to end (task 1, tracer).** `TabId` gains `"access"` after `"pins"`; `TAB_ORDER`, `TAB_LABELS`, `TAB_COUNTS` and the stop card's closed table each gained their row (each is a compile error until it does), Home and End stay Log and Guards. `dockText` gains `access`, `matrix` and `whoCan` with every label of the UI-SPEC's Access tables, built from values where a plural or a state needs it (`editQuestion(open)`, `loadDirectory(loaded)`, `faults.summary(n)`, `matrix.run(live)`). `AccessPanel` paints `matrixText.empty`'s title, body and fix as text nodes while `accessLayout` says there is no policy, with no toolbar and no grid. The tracer's verify (the devtools and devtools-ui test files and `tsc -b packages/devtools-ui`) passed before the two expansion tasks began.
- **`dock-panel-words` (task 2).** `scripts/lib/panel-words-scan.mjs` reads each file of the closed `PANEL_WORDS_FILES` list (today the Access panel) and reports an ASCII letter in JSX text, in a string, template or conditional/logical branch that is a JSX child, and in the string value of `aria-label`, `aria-description`, `title`, `placeholder`, `alt` and `label`. Every run plants 13 refused forms and 3 accepted ones into a scratch directory and fails `[dock-panel-words-self-test]` when the reading disagrees. Seen failing first: appending `<p>Planted words</p>` to `AccessPanel.tsx` made the gate print `[dock-panel-words]` at the planted line; the file was restored byte for byte. Also seen: disabling the JSX-text arm of the scan made the self-test fail on its plant. AGENTS.md section 13b states the rule.
- **`subjects` (task 3).** `MountDevtoolsOptions` and `devtoolsMount`'s args gain `subjects` (typed `DockModelInputs["subjects"]`); `modelInputsOf`'s rest spread already hands it to the model, so `Mount.ts` and `IslandOptions.ts` needed no change. A `Mount.test.ts` case mounts with a spy, configures twice, and finds zero `list` calls, then the viewer's own `matrix.loadDirectory()` makes exactly one (and the case fails with the option stripped in `modelInputsOf`, seen). The packed consumer compiles a `subjects` option and the gate 14 run passes with ten tabs counted.
- **Notes.** `.changeset/devtools-ui-exploring.md` (`@qadi/devtools-ui` minor, **Breaking.**, `Upgrade:`), the `TabId` sentence in `.changeset/devtools-exploring.md`, and a `## 0.13: the dock's Access tab and the subjects option` upgrade-guide section; ADR-QD-245 (Rev 1.5) and ADR-QD-242 (Rev 1.9) carry their dated notes; BEH-QD-963's title and anchor say seventeen.

## Task Commits

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 | `c5c214032` | the Access tab, its labels and its empty card |
| 2 | `b7caf41ac` | the `dock-panel-words` house rule |
| 3 | `9d20590e8` | the `subjects` mount option, the seventeenth |
| docs | `fe5e37eca` | the spec: ADR notes, behaviours, overview, traceability, CCR-QD-568 row |

## Owner-approved expectation changes (item 3 of 126-CONTEXT.md `<specifics>`, round 1)

Pre-phase tests whose pins moved under the approved "tab list gains Access; mount options become seventeen":

- `packages/devtools/test/model/DockSession.test.ts` (`TabId` is ten screens, `"access"` in the closed union)
- `packages/devtools-ui/test/state/Tabs.test.ts` (ten tabs; arrows through `access`; labels)
- `packages/devtools-ui/test/state/StopCard.test.ts` (`access` among the tabs with no shell-drawn stop)
- `packages/devtools-ui/test/dock/Shell.test.ts` (ten tab names, ten `tabindex` and `aria-selected` values, ten tabs at 320 px)
- `packages/devtools-ui/test/surface.tst.ts` (both option pins: seventeen, `subjects` added, titles reworded)
- `scripts/check-package-install.mjs` (the packed dock must show ten tabs, in two checks, and its comments)
- `examples/plain-page/e2e/a11y.spec.ts` and `isolation.spec.ts` (ten tabs; the loops and the unique-names count) with `examples/plain-page/README.md`. Re-run from a fresh `vite build` on port 3231: all 35 specs pass, axe included on the Access tab.
- `apps/website/src/content/docs/docs/reference/upgrading.md`'s older `Record<TabId, string>` example gained `access` (a compiled fence; `check-website-doc-examples` failed until it did).

No test written in this phase was changed. No expectation outside item 3 was changed.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The packed consumer and the plain page's e2e count nine tabs**
- **Found during:** Task 3 (`pnpm spec:package`, then reading `git grep` for the old count)
- **Issue:** `check-package-install.mjs` (two checks) and the plain-page a11y/isolation specs assert nine tabs; the new tab made them fail. The plan listed `check-package-install.mjs` but not the examples.
- **Fix:** counts moved to ten (approved item 3); the plain page's specs, their loops and README re-run green.
- **Files modified:** `scripts/check-package-install.mjs`, `examples/plain-page/e2e/{a11y,isolation}.spec.ts`, `examples/plain-page/README.md`
- **Commit:** `9d20590e8`

**2. [Rule 2 - Missing critical] `subjects` is validated by name**
- **Found during:** Task 3
- **Issue:** the mount reads nothing from the option, so a malformed value from untyped code would surface only on the viewer's press.
- **Fix:** `validateMountOptions` refuses a `subjects` that is no record with a `list` function, naming the field, as `testExport` is; `Options.test.ts` pins both refusals.
- **Files modified:** `packages/devtools-ui/src/Options.ts`, `packages/devtools-ui/test/Options.test.ts`
- **Commit:** `9d20590e8`

**3. [Rule 3 - Blocking] `devtoolsMount`'s args table lists every option**
- **Found during:** Task 3
- **Issue:** `optionArgs` is a mapped type over `MountDevtoolsOptions`, so the new option was a compile error until `DevtoolsMount.ts` gained a `subjects` row (`Predicate.isObject`); not in the plan's file list.
- **Commit:** `9d20590e8`

**4. [Rule 2 - Missing critical] The spec says sixteen options and nine tabs in several places**
- **Found during:** Task 3 (AGENTS.md section 11: code follows the spec, and the spec states the count)
- **Fix:** BEH-QD-963 (title, anchor, fence, requirements) and the links to it, BEH-QD-941, the island and screens notes, the overview's `MountDevtoolsOptions` and `devtoolsMount` rows, ADR-QD-245 and ADR-QD-242's dated notes, and traceability rows; each document's revision bumped with `spec-revise.mjs`. Not in the plan's file list.
- **Commit:** `fe5e37eca`

**5. [Rule 2 - Missing critical] A stronger scan than the plan's list**
- The scan also reads a template with substitutions, a string behind a conditional or a logical operator in a child, and an attribute written as an expression (see key-decisions).

**6. `Mount.ts` and `IslandOptions.ts` unchanged**
- The plan listed both; `IslandOptions extends MountDevtoolsOptions` and `modelInputsOf` spreads the rest, so the option passes through with no edit. The Mount test proves the model holds the very directory.

**Total deviations:** 6 (3 blocking, 3 missing-critical). **Impact:** none on scope; every one is a count, a table row or a spec statement the new tab and option force.

## Authentication Gates

None.

## Known Stubs

None. `AccessPanel` draws only the empty card by design: the toolbar, form, grid and who-can lists are plans 14 to 16, and the panel's `qd-access` wrapper has no stylesheet rule yet (the card uses `.qd-card--empty`, which exists); plan 14 adds `.qd-access`.

## Threat Flags

None. `subjects` is host code reached only through the model's `readDirectory` under the who-can grant (T-126-62 mitigated: the mount passes it untouched, the spy case finds zero calls at mount and on `configure`). `dock-panel-words` mitigates T-126-63.

## Verification

- `pnpm vitest run --project devtools` 3143 passed (3 skipped, pre-existing); `--project devtools-ui` 1731 passed.
- `pnpm typecheck`, `pnpm lint` (no warning in a changed file), `node scripts/check-house-style.mjs`, `pnpm spec:examples`, `pnpm spec:api`, `pnpm spec:claims`, `node scripts/check-website-doc-examples.mjs`, `node scripts/spec-revise.mjs --check`, `node scripts/check-dod-table.mjs`: clean.
- `pnpm test:tstyche packages/devtools-ui`: 13 tests, both passes.
- Gate 14, `node scripts/check-package-install.mjs`: 11 packages pack, resolve and authorize; an on-demand 200 opens the region with ten tabs.
- `bash spec/scripts/verify-traceability.sh --strict`: PASS 21, FAIL 0.
- Surface compare against the phase base: no `KIND` or `ENTRY` line and no added name beyond `126-surface-expected.txt` (this plan adds no public name; the option is a shape change).
- Plain page e2e (port 3231, after `vite build`): 35 passed. Port 3299/3298 and the Next example were not touched.
- Acceptance criteria: `"access"` is in the `TabId` line; `AccessPanel.test.ts` asserts `No policy to ask about.`; `dock-panel-words` appears in the header, the list and the self-test; `subjects` is in `Options.ts`; no "sixteen options" remains in the island; the changeset is `minor` with an `Upgrade:` line and `changeset status` runs.

## Notes for later plans

- Plan 14: add the question-line sentence to `matrixText` and `whoCanText` (not in them yet); add `.qd-access` and the region classes to the stylesheet; add each new panel file to `PANEL_WORDS_FILES`. `state/AccessView.ts` is where the view union (`"Matrix" | "WhoCan"`) and the layout grow; `accessLayout` takes `{ policy }` today and plan 14 widens it to the snapshot.
- `dockText.whoCan` holds the run/stop buttons and the two selects only; the list headings, limits and rows are `whoCanText`'s already.
- Plan 25 adds `sandbox` to `TabId`: `TAB_ORDER`, `TAB_LABELS`, `TAB_COUNTS` and `SHELL_DRAWS_TIMELINE_STOP` are the four closed tables, and the tab-count pins (Shell.test, the packed consumer's two checks, the plain page's loops and `Set(names).size`) move to eleven.
- BEH-QD-1030's traceability row names this plan's tests and says the matrix and who-can views are not yet written; plans 14 to 16 replace that clause.
- `scripts/check-house-style.mjs` was edited in task 2 and the carry note says to run it unpiped before each commit: done on every commit here.

## Self-Check: PASSED

- Created files exist: `AccessPanel.tsx`, `AccessView.ts`, `AccessPanel.test.ts`, `AccessView.test.ts`, `panel-words-scan.mjs`, `.changeset/devtools-ui-exploring.md`.
- Commits found in HEAD's history: `c5c214032`, `b7caf41ac`, `9d20590e8`, `fe5e37eca`.
