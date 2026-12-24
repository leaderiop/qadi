---
phase: QD-133-playground-depth
plan: 02
subsystem: playground
tags: [codemirror, keyboard, a11y, csp, playwright, fallback]
requires:
  - phase: QD-133-playground-depth
    provides: "plan 01: editor.js, the toggle and focus loader, #editor-status and the X-label ids"
provides:
  - "#policy-keys, #subject-keys and #resource-keys Esc hints, shown only while their editor is mounted"
  - "#editor-status lifecycle: Loading after 300 ms, Not loaded on failure, one retry, toggle sentences"
  - "toggle semantics: cancels a pending swap, restores textareas with focus, needs no chunk"
  - "label click focus and refusal marks (aria-invalid, aria-describedby) on the editor's content element"
  - "editor height equal to its textarea at 1,200 px and 320 px"
  - "CSP e2e with the editor loaded and the directive set pinned as a literal"
affects: [133-03, 133-07, 133-10]

actuals:
  tokens: 14000
  tasks: 2
  commits: 2
plan_head_before: 65c08a99d488a58adda37b6d373a2d9e8a785e72
plan_head_after: 4b7f92db3c43e89427d16cde960f07b363baefa5

tech-stack:
  added: []
  patterns:
    - "One markField writes a field's refusal state on the textarea and on a mounted editor's content element"
    - "A held-chunk route (a promise released by the test) beats a timed hold when a spec must observe a state"

key-files:
  created: []
  modified:
    - apps/website/src/pages/playground.astro
    - apps/website/src/playground/editor.js
    - apps/website/src/playground/page.js
    - apps/website/e2e/editor.spec.ts
    - apps/website/e2e/csp.spec.ts

key-decisions:
  - "Retry once means at most two chunk requests per page load; after the second failure nothing is requested again"
  - "'Using the code editor.' is written only when the visitor unchecks the toggle with the chunk already loaded; a successful first load says nothing"
  - "The Not loaded line is written only while the toggle is unchecked, so a visitor who chose plain text is not told a failure they did not ask for"
  - "The editor font size is a clamp step on the root, not an @media rule, because style-mod renders an & key nested in an at-rule without its selector"

requirements-completed: [PLAY-10]

coverage:
  - id: D1
    description: "Esc then Tab and Esc then Shift+Tab leave Policy, Subject and Resource; Tab alone indents; an intervening key cancels"
    requirement: PLAY-10
    verification:
      - kind: e2e
        ref: "apps/website/e2e/editor.spec.ts#Esc then Tab leaves each JSON editor"
        status: pass
    human_judgment: false
  - id: D2
    description: "The Esc hint shows exactly while its editor is mounted and is hidden in plain mode"
    requirement: PLAY-10
    verification:
      - kind: e2e
        ref: "apps/website/e2e/editor.spec.ts#the Esc hints show while their editor is mounted and hide when it is not"
        status: pass
    human_judgment: false
  - id: D3
    description: "A slow, failed or cancelled chunk leaves working textareas with the right sentence, and a failure is retried once"
    requirement: PLAY-10
    verification:
      - kind: e2e
        ref: "apps/website/e2e/editor.spec.ts#the status line and the fallback"
        status: pass
    human_judgment: false
  - id: D4
    description: "Labels focus the editor, and refusal marks reach its content element"
    requirement: PLAY-10
    verification:
      - kind: e2e
        ref: "apps/website/e2e/editor.spec.ts#labels and refusal marks reach the editor"
        status: pass
    human_judgment: false
  - id: D5
    description: "The editor box equals its textarea's box at 1,200 px and 320 px wide, and Control+Enter submits once in each editor"
    requirement: PLAY-10
    verification:
      - kind: e2e
        ref: "apps/website/e2e/editor.spec.ts#the editor box is its textarea's box"
        status: pass
    human_judgment: false
  - id: D6
    description: "The page runs under its unchanged CSP with the editor loaded and zero violations"
    requirement: PLAY-10
    verification:
      - kind: e2e
        ref: "apps/website/e2e/csp.spec.ts#with the code editor loaded"
        status: pass
    human_judgment: false

duration: 25min
completed: 2026-12-06
status: complete
---

# Phase 133 Plan 02: Editor keyboard escape, status line and fallback Summary

**Esc then Tab leaves every JSON editor with a visible hint under it, a slow or failed chunk says so in `#editor-status` and always leaves the textareas, the toggle works at any moment, refusal marks and labels reach the editor, and the page runs under its unchanged CSP with the editor loaded.**

## Performance

- **Duration:** about 25 min
- **Tasks:** 2 of 2 (one tracer, one auto)
- **Files:** 5 modified, none created

## Accomplishments

- **Hints (Task 1).** `p#policy-keys`, `p#subject-keys` and `p#resource-keys` carry the UI-SPEC Esc sentence with four `<kbd>` each, written in the template and `hidden` in the HTML; `page.js` shows one when its editor mounts and hides it when the editors are destroyed. The editor's content element is described by `X-hint X-keys`.
- **Status line (Task 2).** A 300 ms timer after the chunk is requested writes "Loading the code editor..."; success clears it only if it is still the line's text; failure writes a `Not loaded` label (a `span`, built with `createElement` and `textContent`) and the sentence, drops the cached request, and the next JSON-field focus asks once more. A second failure ends the asking.
- **Toggle.** Checking it destroys every editor, writes "Using plain text boxes." and moves focus to the textarea of the editor that held it; unchecking writes "Using the code editor." only if the chunk is loaded, mounts nothing and moves no focus. A chunk that arrives while the toggle is checked mounts nothing, and neither a late Loading timer nor a failure writes over the plain-text line.
- **Labels and marks.** A click on a field's label focuses its mounted editor. `markField` is the one writer of `aria-invalid` and `aria-describedby`; for a mounted editor it writes the content element too (`X-hint X-keys`, plus `X-error` when refused), and mounting copies an existing refusal onto the new editor.
- **CSP.** `csp.spec.ts` focuses Policy, waits for three `.cm-editor` boxes, runs the policy, and asserts zero `securitypolicyviolation` events, no console CSP message, and the meta's `content` equal to the eleven-directive literal.

## What each e2e case pins

| Case | Pins |
|------|------|
| `Esc then Tab leaves each JSON editor` (x3: Policy, Subject, Resource) | Tab alone keeps focus and adds 2 characters; Esc, ArrowRight, Tab keeps focus and indents again; Esc then Shift+Tab reaches the previous control (`#plain-editor`, the Policy editor, the Subject editor); Esc then Tab reaches the next (the Subject editor, the Resource editor, `#action`) |
| the Esc hints show while their editor is mounted | hidden before focus, visible with three editors, hidden again after the toggle is checked |
| plain text mode | no editor, no hint |
| a chunk later than 300 ms | the line reads "Loading the code editor..." while the held chunk is pending, the textarea stays visible, the line is empty once the editors mount (the observed sequence is exactly `["Loading the code editor...", ""]`) |
| a chunk within 100 ms | the line is never written (observed sequence `[]`) |
| a failed chunk | `Not loaded` plus the sentence, three visible textareas, Run, Copy link and a preset choice each work, exactly two chunk requests after the next JSON-field focus and still two after two more focuses |
| the toggle while loading | the swap is cancelled: "Using plain text boxes." stays, no editor mounts when the chunk is released |
| the toggle with focus in an editor | textareas return with the editor's text, focus on `#policy`, "Using plain text boxes."; unchecking says "Using the code editor.", mounts nothing, keeps focus; the next focus mounts |
| label click | `#subject-label`, `#resource-label` and `#policy-label` each focus their editor |
| emptied editor | `Refused` with the engine's own message (compared to `runPlayground` in Node); `aria-invalid="true"` on `#policy` and the content element; the content element's `aria-describedby` is exactly `policy-hint policy-keys policy-error`; a valid run clears both |
| half-typed JSON | the engine's `NotJson` refusal message; zero `.cm-lintRange` and `.cm-lint-marker` |
| heights (x2) | below |
| Control+Enter in each editor | exactly one worker post per editor, still one after 300 ms |
| CSP with the editor loaded | zero violations, unchanged meta |

## Measured heights (editor box vs textarea, px)

| Viewport | Policy | Subject | Resource |
|----------|--------|---------|----------|
| 1,200 px wide | 299 vs 299 | 182 vs 182 | 143 vs 143 |
| 320 px wide | 362 vs 362 | 218 vs 218 | 170 vs 170 |

## Commands

- `pnpm --filter @qadi/website build < /dev/null` (rc 0, twice more after changes)
- `pnpm --filter @qadi/website exec playwright test e2e/editor.spec.ts [e2e/csp.spec.ts] --reporter=line`: 8 passed after Task 1; 23 passed after Task 2; `--repeat-each=3` on `editor.spec.ts`: 57 passed
- `pnpm --filter @qadi/website e2e` (before the loading-line spec fix): 94 passed, 1 failed (the raced case, deviation 2); that spec then passed 3 of 3 in the `--repeat-each=3` run, and the whole suite then passed: 95 passed. `PLAY-10` stays open in `REQUIREMENTS.md` because plans 03, 07, 09 and 10 also declare it (shared-ID gate)
- `pnpm --filter @qadi/website test`: 72 passed (the AST sink scan covers the new `page.js` writes)
- `pnpm --filter @qadi/website typecheck`: 0 errors, 0 warnings, 0 hints
- `pnpm exec oxlint apps/website/src/playground apps/website/e2e`: exit 0, no output
- `node scripts/check-website-claims.mjs`: `[playground-budget]` initial 8,175 B, editor 97,453 B, worker 63,190 B, total 168,818 B of 200,000 B gzip; `[editor-isolation]` 3 fingerprints in 1 editor chunk, in none of 4 initial, 1 worker and 15 other-page chunks. `PLAYGROUND_MEASURED` was not edited (plan 10 records the final figure): the page script grew about 430 B gzip and the editor chunk 6 B.

## Task Commits

1. **Task 1 (tracer): Esc then Tab leaves each JSON editor, and a hint says so** - `7b8310bb` (feat)
2. **Task 2: the editor's status line, fallback and toggle keep a textarea in reach** - `4b7f92db` (feat)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The editor missed its textarea by 63 px at 320 px wide**
- **Found during:** Task 2 (the planned height e2e at 320 px)
- **Issue:** plan 01's theme set the 16 px size with `"@media (max-width: 40rem)": { "&": { fontSize: "16px" } }`. style-mod reads an `&` key inside an at-rule as the at-rule itself, so it emitted `@media (max-width: 40rem) {font-size: 16px;}` with no selector and the editor stayed 13 px (299 px against the textarea's 362 px). Plan 01 measured only at 1,200 px.
- **Fix:** the root's `fontSize` is `clamp(13px, calc(13px + (40rem - 100vw) * 1000), 16px)`, a step that is 16 px under 40rem and 13 px from it up, the textarea's own rule; the `@media` entry is gone. Measured equal at both widths.
- **Files modified:** `apps/website/src/playground/editor.js`
- **Commit:** `4b7f92db`

**2. [Rule 1 - Bug] The loading-line spec raced the poll**
- **Found during:** Task 2 (full e2e run)
- **Issue:** with the chunk held a fixed 600 ms, `toHaveText` polled past the 300 to 600 ms window once under load and missed the line.
- **Fix:** the spec holds the chunk until the test releases it, so the assertion cannot miss the state; 57 of 57 across three repeats.
- **Files modified:** `apps/website/e2e/editor.spec.ts`
- **Commit:** `4b7f92db`

**3. [Rule 2 - Missing critical] The Not loaded word needed its own style**
- **Found during:** Task 2
- **Issue:** the page's styles are scoped by Astro, so a `span.label` built by the script would have had neither the Label role nor Seal Gold.
- **Fix:** `#editor-status :global(.label)` in `playground.astro` states the role and `var(--gold-bright)`.
- **Files modified:** `apps/website/src/pages/playground.astro`
- **Commit:** `4b7f92db`

### Plan-text adjustments

- The chunk's file is `editor.<hash>.js` (a dot), not `editor-*.js` as the plan's interface note says; the specs route `/\/_astro\/editor[.-][^/]*\.js$/`.
- Task 1's acceptance wants `grep -c '<kbd>'` to rise by 12: it goes from 1 to 13 because each hint puts its four keys on four lines (`grep -c` counts lines).
- A mouse click on the toggle moves focus to it before `change`, so "an editor had focus" can only be seen when the toggle is activated without moving focus; the page reads `document.activeElement` at that moment and the spec activates the toggle with a script click. A real pointer user stays on the toggle, which is the plan's "otherwise".
- The plan's CSP acceptance names "lines 26-38"; the literal in the spec was written from the directive array as it stands.

### Constraint-driven adjustments

- The plan commit ledger is `/private/tmp/claude-502/s/093317744701/scratchpad/plan-head-before-133-02` and `plan_head_before:` above (the linked worktree's git directory belongs to the other checkout).
- Commits end with `Co-Authored-By: Claude Opus 5.5` as the run constraints require.
- `.planning/config.json` and `.planning/state.json` were left uncommitted.

**Total deviations:** 3 auto-fixed (2 bug, 1 missing critical). **Impact:** none on scope; all inside the plan's files.

## Known Stubs

None.

## Threat Flags

None beyond the plan's register. T-133-33 is verified by the CSP e2e with the editor loaded; T-133-05 by Esc then Tab and Esc then Shift+Tab on all three fields plus the toggle; T-133-06 by the failed-chunk spec (textareas stay, at most two requests); T-133-07 by the refusal-mark spec on the content element.

## Issues Encountered

- A brief pre-existing note: `PLAYGROUND_MEASURED` (168,379 B) now differs from the measured total (168,818 B); the gate prints both and passes. Plan 10 is the place to record the final figure.

## Next Phase Readiness

Ready for plan 03. Plan 07's Subjects field can reuse `markField`, the `-keys` hint pattern, the label-click listener and the `ESCAPES` table in the editor spec by adding one row.

## Self-Check: PASSED

- `apps/website/e2e/editor.spec.ts`, `apps/website/e2e/csp.spec.ts`, `apps/website/src/playground/page.js` and `editor.js` exist and carry the changes; commits `7b8310bb` and `4b7f92db` are on `website`.
