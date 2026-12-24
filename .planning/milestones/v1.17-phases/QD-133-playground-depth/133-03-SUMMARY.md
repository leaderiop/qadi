---
phase: QD-133-playground-depth
plan: 03
subsystem: playground
tags: [playwright, e2e, codemirror, source-of-truth, focus-order]
requires:
  - phase: QD-133-playground-depth
    provides: "plans 01 and 02: the lazy editor, the editorMode fixture option, Esc then Tab, the X-label ids"
provides:
  - "two Playwright projects: chromium (plain text boxes) and chromium-editor (the code editor)"
  - "setField, getField, focusField, activeName in e2e/fixtures.ts, driven by the editorMode option"
  - "source-of-truth.spec.ts: a run, a share link and a preset fill each read what the editor wrote"
  - "playground, states, share, layout and hostile specs edit text through the helpers and pass in both projects"
affects: [133-04, 133-05, 133-07, 133-09, 133-10]

actuals:
  tokens: 12000
  tasks: 2
  commits: 2
plan_head_before: 3d2479d8babcb54a89c9dfb7fbc54afe362db997
plan_head_after: 493e9fdceb433589465d3378730384c6b5fe636c

tech-stack:
  added: []
  patterns:
    - "A fixture option is recorded per BrowserContext in a WeakMap, so a helper takes only the Page and never guesses the mode from the DOM"
    - "Bulk text enters an editor as one synthetic paste after Ctrl/Cmd+A, then the textarea is required to equal it"

key-files:
  created:
    - apps/website/e2e/source-of-truth.spec.ts
    - .planning/phases/QD-133-playground-depth/deferred-items.md
  modified:
    - apps/website/playwright.config.ts
    - apps/website/e2e/fixtures.ts
    - apps/website/e2e/playground.spec.ts
    - apps/website/e2e/states.spec.ts
    - apps/website/e2e/share.spec.ts
    - apps/website/e2e/layout.spec.ts
    - apps/website/e2e/hostile.spec.ts

key-decisions:
  - "Bulk path in editor mode is the synthetic paste (select all, then a ClipboardEvent carrying a DataTransfer on the content element); CodeMirror handled it in every case, so no locator.fill fallback was needed or written"
  - "Hostile and layout vectors are built in the spec (Node) and passed to setField, replacing the in-page evaluate writers, so one code path writes a field in both modes; a 5 MB string now crosses the protocol once"
  - "The editor project skips cold-start, nav and editor specs; the editor spec keeps its own test.use editorMode and runs once, in the plain project"

patterns-established:
  - "Specs that need the mode read the editorMode fixture; every field write, read and focus goes through the helpers, and a grep gate forbids a direct textarea write in the converted files"

requirements-completed: [PLAY-10]

coverage:
  - id: D1
    description: "The textarea always holds the editor's latest text before a run, a share or a preset read reads it, in both modes"
    requirement: PLAY-10
    verification:
      - kind: e2e
        ref: "apps/website/e2e/source-of-truth.spec.ts (5 cases x 2 projects)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Every text-editing spec passes in the plain and the editor project"
    requirement: PLAY-10
    verification:
      - kind: e2e
        ref: "pnpm --filter @qadi/website e2e (175 passed: 100 chromium, 75 chromium-editor)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The focus order Preset, Plain text editor, Policy, Subject, Resource, Action, Run, Copy link, Explanation, Trace holds in both modes"
    requirement: PLAY-10
    verification:
      - kind: e2e
        ref: "apps/website/e2e/states.spec.ts#Tab moves through the controls in the documented order"
        status: pass
    human_judgment: false

duration: 25min
completed: 2026-12-06
status: complete
---

# Phase 133 Plan 03: Both editor modes in the e2e suite Summary

**The suite now runs twice, once over plain text boxes and once over the CodeMirror editor, because every field edit goes through `setField`, `getField` and `focusField`; a new invariant spec pins that a run, a share link and a preset fill all read what the editor wrote. 175 tests pass: 100 in `chromium`, 75 in `chromium-editor`.**

## Performance

- **Duration:** about 25 min
- **Tasks:** 2 of 2 (one tracer, one auto)
- **Files:** 1 created spec, 7 modified (config, fixtures, five specs); plus `deferred-items.md`
- **Suite time:** `pnpm --filter @qadi/website e2e` ran 175 tests in 1.1 min on one worker (65 s wall including the preview server). Per project: `chromium` 100 tests, `chromium-editor` 75 tests; Playwright prints one total, and the editor project's hostile, layout and share cases ran at 0.1 to 0.5 s each (the 5 MB vector 543 ms in the editor against 919 ms in plain text).

## Accomplishments

- **Projects.** `playwright.config.ts` is typed with the fixture option (`defineConfig<{ editorMode: EditorMode }>`) and declares `chromium` (`editorMode: "plain"`) and `chromium-editor` (`editorMode: "editor"`, `testIgnore` for `cold-start`, `nav` and `editor`). `playwright test --list` shows 175 tests: 100 plain, 75 editor, and none of the three skipped specs under the editor project. One worker, no retries.
- **Helpers.** `focusField` (plain: focus the textarea; editor: focus the textarea only if no editor is mounted, wait for the content element named by `<field>-label`, focus it), `setField` (plain: `fill`; editor: `focusField`, `ControlOrMeta+a`, one synthetic paste, then `toHaveValue(text)` on the textarea), `getField` (the textarea's `inputValue`, both modes), `activeName` (the id, or for `.cm-content` its `aria-labelledby` without `-label`). The mode is the fixture option, stored per `BrowserContext` by the `editorSetup` fixture.
- **Invariant spec.** `source-of-truth.spec.ts`: for each of the three fields, `setField` then an immediate Run posts exactly the edited text (the wrapped `Worker.prototype.postMessage`'s last `input` equals `{ ...defaults, [field]: edited }`); all three fields edited then Copy link opens, in a new page, with the same three texts; choosing the fourth preset fills every textarea and, in editor mode, each mounted editor shows the same text line for line (and plain mode mounts none).

## Bulk path taken in editor mode

The synthetic paste. `setField` selects all, dispatches `paste` with a `DataTransfer` on the content element, and requires the textarea to equal the text; it never fell back to `locator.fill` (none exists in the helper) because CodeMirror handled the event for every text in the suite: the empty string, 60,000 and 40,000 and 31,000 character lines, 100,000 characters of nested arrays and the 5,000,002 character string.

## Every converted test

`P` = chromium, `E` = chromium-editor. In editor mode every text write is the paste path; `fill` is used only in `P`. Assertions are unchanged.

| File | Test | Editor-mode path |
|------|------|------------------|
| `playground.spec.ts` | each preset's browser result equals the same run in Node | `focusField` mounts the editors, then each preset fills them; `getField` reads the policy |
| `playground.spec.ts` | an advisory obligation is marked in the Obligations row | paste |
| `states.spec.ts` | an empty policy is refused on #policy, announced, and cleared by the next run from the keyboard | paste ("" and the first policy, four times), `focusField` then `Control+Enter` |
| `states.spec.ts` | each field's refusal marks that field, and choosing a preset resets all four | paste ("{" into Subject, then Resource) |
| `states.spec.ts` | the first edit away from the preset switches the select to Custom (edited), and restoring does not switch back | paste (two) |
| `states.spec.ts` | plain Enter in the action input submits, and plain Enter in a textarea does not | paste, then `focusField` and `Enter` (a newline in the editor, no submit) |
| `states.spec.ts` | Tab moves through the controls in the documented order | mount three editors, then `Tab`, with `Escape` first from inside an editor; same ten names as plain |
| `states.spec.ts` | every text pair clears 4.5:1 and every boundary 3:1 | paste (""); the focus-ring pair reads `.cm-editor.cm-focused` (the editor's own ring) instead of the textarea, after `Escape`, `Shift+Tab`, `Tab` |
| `states.spec.ts` | under 60rem a run brings the verdict into view | no field edit; `activeId` became `activeName` |
| `share.spec.ts` | a custom edit is shared as #v1. and opens with the four fields and the verdict equal | paste into Resource; reads through `getField` |
| `share.spec.ts` | a state too large to share leaves the URL unchanged | paste of 40,000 characters |
| `share.spec.ts` | a link of about 32,000 characters scrolls inside its field | paste of 31,000 characters at 320 px |
| `share.spec.ts` | the hostile or malformed fragment cases (8), the DecompressionStream case, the failed-evaluation case | no write; `fieldValues` now reads through `getField` |
| `layout.spec.ts` | a 60,000-character policy and engine message wrap or scroll inside their own boxes | paste; the field's own scroll reads `#policy + div .cm-scroller` |
| `layout.spec.ts` | a 64-level AllOf Allow gives a Trace panel capped at 480px | paste |
| `layout.spec.ts` | the empty-state line wraps inside both panels at 320px | paste (two) |
| `hostile.spec.ts` | the ten vectors | paste into all three fields per vector, the largest 5,000,002 characters |

**No test was skipped and none was weakened.** The one assertion whose target moved is the focus ring (it is measured on the editor that holds focus, since the textarea is hidden); `aria-invalid` and `aria-describedby` assertions still target the textarea, which plan 02 writes alongside the editor.

## Commands

- `pnpm --filter @qadi/website build < /dev/null` (rc 0, three times)
- `pnpm --filter @qadi/website exec playwright test e2e/playground.spec.ts e2e/source-of-truth.spec.ts --reporter=line < /dev/null`: 24 passed (12 per project)
- `pnpm --filter @qadi/website exec playwright test --list < /dev/null`: 175 tests, 75 under `chromium-editor`, none of `cold-start`, `nav`, `editor` there
- `pnpm --filter @qadi/website e2e < /dev/null`: 175 passed in 1.1 min
- `! grep -nE 'locator\("#(policy|subject|resource)"\)\.(fill|press|focus)\(|element\.value =' ...` on the four specs: exit 0, no output
- `pnpm exec oxlint apps/website/e2e apps/website/playwright.config.ts`: exit 0
- `pnpm --filter @qadi/website typecheck`: 0 errors, 0 warnings, 0 hints
- `node scripts/check-website-claims.mjs`: unchanged figures (total 168,818 B of 200,000 B gzip); the plan changes no `src/`

## Task Commits

1. **Task 1 (tracer): the presets spec and the source-of-truth invariant run with and without the editor** - `8d18216a` (test)
2. **Task 2: the states, share, layout and hostile specs run in both editor modes** - `493e9fdc` (test)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The config comment named `chromium-editor` twice**
- **Found during:** Task 1 acceptance (`grep -c 'chromium-editor' apps/website/playwright.config.ts` must print `1`)
- **Issue:** my first doc comment spelled the project name, so the count was 2.
- **Fix:** the comment says "the first" and "the second" project.
- **Files modified:** `apps/website/playwright.config.ts`
- **Commit:** `8d18216a`

### Plan-text adjustments

- The plan's hostile and layout instruction says the evaluate writers "build their text the same way as now and then call `setField`". I built the text in the spec (Node) with the same recipes and call `setField`, because the in-page writer assigned a hidden textarea and could not be made mode-aware without a second path. The cost is that the 5 MB vector crosses the protocol once; the old comment about avoiding that is rewritten. Measured: 543 ms in the editor, 919 ms in plain text.
- `states.spec.ts`'s focus-order test mounts the editors, then focuses `#preset` and walks; in editor mode it presses `Escape` before each `Tab` taken from inside an editor, because `Tab` there indents (plan 02's Esc then Tab). The expected names are the plan's ten, identical in both modes.
- The editor project runs 75 tests, not "every spec but three" counted by file: the three skipped files hold 25 of the suite's 100 plain tests.

### Constraint-driven adjustments

- The plan commit ledger is `/private/tmp/claude-502/s/093317744701/scratchpad/plan-head-before-133-03` and `plan_head_before:` above (the linked worktree's git directory belongs to the other checkout).
- Commits end with `Co-Authored-By: Claude Opus 5.5` as the run constraints require.
- `.planning/config.json` and `.planning/state.json` were left uncommitted. `PLAY-10` stays open in `REQUIREMENTS.md` (plans 07, 09 and 10 also declare it).

**Total deviations:** 1 auto-fixed (blocking), 3 plan-text adjustments. **Impact:** none on scope; all inside the plan's files.

## Deferred Issues

- **A refused field's editor keeps its normal border** (`.planning/phases/QD-133-playground-depth/deferred-items.md`). UI-SPEC says `aria-invalid` on the content element turns the editor's border Seal Gold; plan 02 mirrors the attribute, but no CSS reacts to it (measured: the editor's border stays `oklch(0.6 0.01 260)` after a refusal). The contrast test's invalid-border pairs still read the hidden textarea in editor mode, so they pass without measuring what a visitor sees. The fix belongs in `editor.js`, which this plan does not own.

## Known Stubs

None.

## Threat Flags

None beyond the plan's register. T-133-34 is verified by `source-of-truth.spec.ts` in both projects; T-133-08 by the editor project running every text-editing spec and the grep gate forbidding a direct hidden-textarea write.

## Issues Encountered

None.

## Next Phase Readiness

Ready for plan 04. Later plans that add a field extend `JsonField` (plan 07 adds `"subjects"`) and write it only through the helpers; their specs run in both projects without further config.

## Self-Check: PASSED

- `apps/website/e2e/source-of-truth.spec.ts` exists; commits `8d18216a` and `493e9fdc` are on `website`.
