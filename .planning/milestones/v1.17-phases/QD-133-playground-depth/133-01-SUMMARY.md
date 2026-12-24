---
phase: QD-133-playground-depth
plan: 01
subsystem: playground
tags: [codemirror, lezer, playwright, gzip-budget, bundle-gate, astro]

requires:
  - phase: QD-132-playground
    provides: the module worker, the textareas, the `[playground-budget]` and `[effect-isolation]` gate
provides:
  - six exact CodeMirror/Lezer pins and the `@qadi/predicate-sql` workspace link
  - editor.js, the lazy lean-set JSON editor mirrored into its textarea
  - the Plain text editor toggle and the first-JSON-field-focus loader in page.js
  - bundleFigures `editor` figure, `worker = total - main`, EDITOR_FINGERPRINTS, `[editor-isolation]`, 14 planted cases
  - the recorded route figures with the editor counted (total 168,379 B of 200,000 B gzip)
affects: [133-02, 133-03, 133-05, 133-07, 133-10]

actuals:
  tokens: 8000
  tasks: 2
  commits: 2
plan_head_before: ee0491bebc4a809a92a2949138bfb191a4ef47d0
plan_head_after: 584c65258511df3ec1952e85b495d8619c155884

tech-stack:
  added: ["@codemirror/state 6.7.6", "@codemirror/view 6.43.15", "@codemirror/commands 6.11.1", "@codemirror/language 6.13.1", "@codemirror/lang-json 6.0.2", "@lezer/highlight 1.2.5"]
  patterns:
    - "A lazily imported module is the only importer of a library; the gate proves it by class-name fingerprints in the built chunks"
    - "A view mirrors into a textarea that stays the source of truth: write the value, then dispatch a bubbling input event"
    - "The e2e fixture drives plain text by default through an init script, so existing specs keep targeting textareas"

key-files:
  created:
    - apps/website/src/playground/editor.js
    - apps/website/e2e/editor.spec.ts
  modified:
    - apps/website/package.json
    - pnpm-lock.yaml
    - apps/website/src/playground/page.js
    - apps/website/src/pages/playground.astro
    - apps/website/e2e/fixtures.ts
    - apps/website/e2e/states.spec.ts
    - scripts/lib/website-bundle.mjs
    - scripts/check-website-claims.mjs

key-decisions:
  - "Direct pins are the newest releases at least 14 days old on 2026-12-06 (D-21b), so @codemirror/view is 6.43.15 and @codemirror/commands 6.11.1, not the newest 6.44.2 and 6.11.2"
  - "The whole editor theme lands here, with the height as a CSS variable (--cm-rows = the textarea's rows) so Policy (14), Subject (8) and Resource (6) each match their textarea's box exactly"
  - "push() suppresses the mirror with a flag instead of an Annotation import, so a preset fill never fires input mid-fill and flips the preset to Custom"
  - "The toggle stops its own input event from bubbling to the form, because the form's first-input handler starts the worker and a toggle click is not typing"
  - "D-20a not triggered: projected headroom is 15,324 B against the 8,000 B threshold"

patterns-established:
  - "Negative controls: removing stopPropagation makes the single-submit spec fail; each gate rule has a planted case that fails when the rule is broken"

requirements-completed: [PLAY-10, PLAY-09]

coverage:
  - id: D1
    description: "The editor chunk is requested on the first JSON-field focus, never at page load, and three editors mount"
    requirement: PLAY-10
    verification:
      - kind: e2e
        ref: "apps/website/e2e/editor.spec.ts#the editor chunk loads on the first JSON-field focus, never at page load"
        status: pass
    human_judgment: false
  - id: D2
    description: "Editor text is mirrored into the textarea and Run gives the Node verdict and explanation"
    requirement: PLAY-10
    verification:
      - kind: e2e
        ref: "apps/website/e2e/editor.spec.ts#an edit in the editor is mirrored into the textarea and runs the same as in Node"
        status: pass
    human_judgment: false
  - id: D3
    description: "Control+Enter and Meta+Enter inside an editor each post exactly one request and add no blank line"
    requirement: PLAY-10
    verification:
      - kind: e2e
        ref: "apps/website/e2e/editor.spec.ts#Control+Enter and Meta+Enter inside an editor each submit once and add no blank line"
        status: pass
    human_judgment: false
  - id: D4
    description: "The budget gate counts the editor chunk, keeps CodeMirror out of the initial graph, worker and other pages, and pins the budget boundary"
    requirement: PLAY-10
    verification:
      - kind: other
        ref: "node scripts/check-website-claims.mjs (website-bundle self-check, 35 cases, 0 misjudged)"
        status: pass
    human_judgment: false
  - id: D5
    description: "The whole existing suite passes in plain mode"
    requirement: PLAY-10
    verification:
      - kind: e2e
        ref: "pnpm --filter @qadi/website e2e (78 passed)"
        status: pass
    human_judgment: false

duration: 45min
completed: 2026-12-06
status: complete
---

# Phase 133 Plan 01: Editor tracer and budget gate Summary

**A lazily loaded, lean CodeMirror 6 JSON editor mirrors into the playground's textareas and runs once per Ctrl/Meta+Enter, and `[playground-budget]` now counts it as its own `editor` figure with `[editor-isolation]` keeping it out of the worker and every other page: the route is 168,379 B of 200,000 B gzip.**

## Performance

- **Duration:** about 45 min
- **Tasks:** 2 of 2 (one tracer, one tdd)
- **Files:** 2 created, 8 modified (plus `pnpm-lock.yaml`)

## Accomplishments

- Dependencies per D-21b, installed with `pnpm install` only (no `pnpm add`), `pnpm-workspace.yaml` byte-identical.
- `editor.js`: the lean set (history, indent unit and tab size 2, JSON highlight mapped to site tokens, `Ctrl-Enter`/`Meta-Enter` bound first with `stopPropagation`, `indentWithTab`, `defaultKeymap`, `historyKeymap`, label and hint ids on the content element, mirror listener, the full site theme).
- `page.js`: loads the chunk with `import("./editor.js")` on the first `focusin` of Policy, Subject or Resource while `#plain-editor` is unchecked; the toggle is read at the swap; checking it destroys every editor and writes values back; preset fills and shared-link opens write every textarea and then push into the editors.
- Gate: `editor = main - initial`, `worker = total - main`, `EDITOR_FINGERPRINTS`, five `[editor-isolation]` rules, the over-budget line naming all four figures.

## D-21b: supply-chain record (stands in for the human checkpoint)

Rule: each direct pin is the newest non-prerelease version published at least 14 days before 2026-12-06 (cutoff 2026-11-22), read from `npm view <pkg> time --json`. Ages are in whole days at 2026-12-06 00:00 UTC.

| Package | Chosen | Published | Age (days) | Newer versions skipped (date) |
|---------|--------|-----------|-----------|-------------------------------|
| `@codemirror/state` | 6.7.6 | 2026-09-22 | 74 | none |
| `@codemirror/view` | 6.43.15 | 2026-10-19 | 47 | 6.44.2 (2026-11-26), 6.44.1 (2026-11-26), 6.44.0 (2026-11-25) |
| `@codemirror/commands` | 6.11.1 | 2026-09-15 | 81 | 6.11.2 (2026-11-25) |
| `@codemirror/language` | 6.13.1 | 2026-10-07 | 59 | none |
| `@codemirror/lang-json` | 6.0.2 | 2025-06-19 | 534 | none |
| `@lezer/highlight` | 1.2.5 | 2026-09-28 | 68 | none |

Mutual compatibility, from each chosen version's `dependencies`: view 6.43.15 needs state ^6.7.0 (6.7.6); commands 6.11.1 needs view ^6.27.0, state ^6.7.0, language ^6.0.0; language 6.13.1 needs view ^6.23.0, state ^6.0.0, `@lezer/common` ^1.5.0, `@lezer/highlight` ^1.0.0, `@lezer/lr` ^1.0.0; lang-json 6.0.2 needs language ^6.0.0; highlight 1.2.5 needs `@lezer/common` ^1.3.0. All satisfied by the set; pnpm resolved one copy of each.

**Transitive set from the lockfile diff** (`pnpm-lock.yaml`: +122 lines; 14 packages added, 0 removed, none outside the fourteen CodeMirror/Lezer names). The planning-time premise that `@lezer/highlight` was already in the lockfile was false (RESEARCH Pitfall 1), so the diff adds the six directs plus eight transitives:

| Package | Version | Published | Age (days) | Flag |
|---------|---------|-----------|-----------|------|
| `@codemirror/streamparser` | 6.0.0 | 2026-10-07 | 59 | |
| `@lezer/common` | 1.5.7 | 2026-11-25 | 10 | under 14 days |
| `@lezer/json` | 1.0.3 | 2024-12-29 | 706 | |
| `@lezer/lr` | 1.4.13 | 2026-11-25 | 10 | under 14 days |
| `@marijn/find-cluster-break` | 1.0.4 | 2026-08-21 | 106 | |
| `crelt` | 1.0.7 | 2026-06-27 | 161 | |
| `style-mod` | 4.1.5 | 2026-11-17 | 18 | |
| `w3c-keyname` | 2.2.8 | 2023-06-07 | 1277 | |

Two transitives are under 14 days old and are flagged, not re-pinned: `@lezer/common` 1.5.7 and `@lezer/lr` 1.4.13, both published 2026-11-25 by the same maintainers as the pinned packages, resolved by pnpm inside the direct pins' own caret ranges (`^1.5.0`, `^1.0.0`). Pinning them needs a repo-wide `overrides` or `minimumReleaseAge` in `pnpm-workspace.yaml`, which this phase does not own. A reviewer who wants them older should add that setting in its own change.

Install-script check: `14 package dir(s) read, 0 with an install script` (no `preinstall`, `install`, `postinstall` or `gypfile` in any added package); `grep requiresBuild pnpm-lock.yaml` finds nothing. `pnpm install` ran the repository root's own `prepare` (`effect-tsgo patch` and `prisma generate`), which is existing behaviour and not from an added package; pnpm reported the existing ignored builds `@prisma/engines` and `prisma` only.

## Budget record (D-18, D-20, D-20a)

| Figure | gzip B |
|--------|--------|
| initial | 7,742 |
| editor | 97,447 |
| worker | 63,190 |
| total | 168,379 |

`7,742 + 97,447 + 63,190 = 168,379`. Before this plan: initial 6,731, total 69,921. Initial grew 1,011 B (the loader, the toggle code, the inlined preload helper); the worker is unchanged at 63,190 (plan 04 adds the engine functions).

D-20a projection: measured total 168,379 + 5,697 (worker growth, RESEARCH 1c) + 600 (presets) + 10,000 (upper tab-UI estimate) = **184,676 B**. Headroom = 200,000 - 184,676 = **15,324 B** (7.7%), above the 8,000 B threshold. **D-20a not triggered**: no cut taken, `defaultKeymap` and `history()` stay, JSON highlighting stays, `PLAYGROUND_BUDGET` stays 200,000. The real check is plan 10.

`PLAYGROUND_MEASURED` is `{ date: "2026-12-06", initial: 7742, editor: 97447, worker: 63190, total: 168379 }`.

## Task Commits

1. **Task 1: JSON fields edited in CodeMirror, mirrored and run** - `1e3d9267` (feat)
2. **Task 2: the budget gate counts the editor chunk** - `584c6525` (feat)

## Verification run

- `[playground-budget]`/`[editor-isolation]` lines from `node scripts/check-website-claims.mjs`: `initial 7742 B, editor 97447 B, worker 63190 B, total 168379 B of 200,000 B gzip`; `3 fingerprints in 1 editor chunk(s), in none of 4 initial, 1 worker and 15 other-page chunk(s)`.
- Bundle self-check: 35 cases, 0 misjudged. Mutation controls (each reverted): `>` to `>=` on the budget misjudged the boundary case; disabling the worker rule misjudged the worker case; computing `worker` as total minus initial misjudged three cases.
- E2E negative control: removing `stopPropagation` from the Ctrl-Enter binding makes the single-submit spec fail (it counts two posts); restored.
- `pnpm --filter @qadi/website e2e`: 78 passed (3 new). `pnpm --filter @qadi/website test`: 72 passed (the AST sink scan covers `editor.js`). `pnpm --filter @qadi/website typecheck`: 0 errors. `oxlint` on the changed paths: exit 0. Measured in a browser: the editor box equals its textarea's box for all three fields (299, 182 and 143 px).
- Acceptance greps all at their required values (6 pins, 1 link, 3 pre-scripts, `editor.js` the only importer, 0 forbidden imports, 0 `basicSetup|drawSelection|lineNumbers`, 2 `stopPropagation: true`, 1 `id="plain-editor"`, 1 `EDITOR_FINGERPRINTS`, 7 `[editor-isolation]`, `PLAYGROUND_BUDGET = 200_000` unchanged, stale 2026-12-05 date gone).

## Decisions Made

See `key-decisions` above. Also: the fixture adds the editor option with Playwright's `option: true` and an auto fixture that clicks `#plain-editor` on `DOMContentLoaded`; the focus-order expectation in `states.spec.ts` gained `plain-editor` after `preset` and nothing else in the existing specs changed.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The toggle's `input` event started the worker at page load**
- **Found during:** Task 1 (design, before the first run)
- **Issue:** the plain-mode fixture clicks the toggle at `DOMContentLoaded`; a checkbox click fires a bubbling `input`, and the form's `{ once: true }` `input` listener starts the worker, which would break the "worker starts on first interaction" specs.
- **Fix:** the toggle stops its own `input` event from bubbling in `page.js`.
- **Files modified:** `apps/website/src/playground/page.js`
- **Commit:** `1e3d9267`

**2. [Rule 1 - Bug] `push` would have flipped the preset to Custom mid-fill**
- **Found during:** Task 1 (design)
- **Issue:** the plan's `push` dispatches a document replace that the mirror listener echoes as an `input` event; during a preset fill that fires while later fields still hold the old preset's text, so the page would switch to Custom.
- **Fix:** a `pushing` flag suppresses the mirror inside `push`, and `fillPreset` and the shared-link path write every textarea first and then push to all editors (`pushToEditors`).
- **Files modified:** `apps/website/src/playground/editor.js`, `page.js`
- **Commit:** `1e3d9267`

**3. [Rule 1 - Bug] The plan's single editor height does not fit three fields**
- **Found during:** Task 1
- **Issue:** the plan sets the height as `calc(8 * 1.5em + ...)` but the textareas have 14, 8 and 6 rows (UI-SPEC exception 11 says the same `rows`).
- **Fix:** the height reads `--cm-rows`, set from `textarea.rows`; measured equal to the textarea for all three.
- **Files modified:** `apps/website/src/playground/editor.js`
- **Commit:** `1e3d9267`

**4. [Rule 1 - Bug] Test fixture: the plan's "preset 2" policy equals the first preset's**
- **Found during:** Task 1 (first spec run)
- **Issue:** the first two presets share one policy text, so typing the second's policy over the first's is not an edit and the preset stays selected.
- **Fix:** the spec picks the first preset whose policy differs from the default's.
- **Files modified:** `apps/website/e2e/editor.spec.ts`
- **Commit:** `1e3d9267`

**5. [Rule 3 - Blocking] `astro check` type errors**
- **Found during:** Task 1 verify
- **Issue:** `#plain-editor` read through `fieldById` is typed as a textarea or an input, and the `Worker.prototype.postMessage` wrapper did not match its overloads.
- **Fix:** the toggle is narrowed with an `instanceof HTMLInputElement` guard; the spec's wrapper is installed with `Object.defineProperty` and `Reflect.apply`.
- **Files modified:** `page.js`, `e2e/editor.spec.ts`
- **Commit:** `1e3d9267`

### Constraint-driven adjustments

- **The plan commit ledger lives in the scratchpad, not in the git directory.** This linked worktree's git directory is under the other checkout, which the run constraints forbid writing to, so the base (`ee0491bebc4a809a92a2949138bfb191a4ef47d0`) is recorded in `plan_head_before:` above and kept at `/private/tmp/claude-502/s/093317744701/scratchpad/plan-head-before-133-01`.
- **Commits end with `Co-Authored-By: Claude Opus 5.5`** as the run constraint states, rather than the attribution line in the harness reminder.
- **`.planning/config.json` and `.planning/state.json` were left uncommitted**, as instructed.

**Total deviations:** 5 auto-fixed (4 bug, 1 blocking). **Impact:** none on scope; every one stays inside the files the plan names.

## Known Stubs

None. The toggle hint names the Subjects field, which does not exist until plan 07; it is the UI-SPEC's copy and the field is a later plan's.

## Threat Flags

None beyond the plan's register. T-133-01 is mitigated by `[editor-isolation]` with planted cases; T-133-02 by the mirror spec; T-133-03 by leaving the CSP meta untouched (plan 02 adds the CSP run with the editor loaded); T-133-04 by the boundary cases and an unchanged budget; T-133-SC by the D-21b record above.

## Issues Encountered

- `reports/133-01-lock-base.yaml` (the verify command's scratch copy of the planning base's lockfile) sits in an ignored directory and is not committed.
- The planned `pnpm --filter @qadi/website build` runs `tsc -b`, which is incremental: `packages/core/lib` and `packages/predicate-sql/lib` were already current from 2026-12-05, so their files were not rewritten; the pre-script ran and exited 0.

## Next Phase Readiness

Ready for plan 02 (keyboard hints, status line, label focus, refusal marks on the editor, CSP run with the editor loaded). The `#editor-status` and `#plain-hint` elements and the `${name}-label` ids it needs are in place.

## Self-Check: PASSED

- `apps/website/src/playground/editor.js` and `apps/website/e2e/editor.spec.ts` exist; commits `1e3d9267` and `584c6525` are on `website`.
