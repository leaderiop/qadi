---
phase: QD-132-playground-core
plan: 05
subsystem: website-playground
tags: [astro, presets, view-module, playwright, browser-equals-node, effect-isolation]

requires:
  - phase: QD-132-03
    provides: "spike: pass (precondition), assetsInlineLimit function form, external scripts only"
  - phase: QD-132-04
    provides: "test/reference.ts, the engine suite and the banned-sink scan that now also covers view.js and the grown page"
provides:
  - "apps/website/src/data/playground-presets.json: the six presets in D-21 order, keys id,title,summary,policy,subject,resource,action,expect"
  - "apps/website/src/playground/view.js: verdictView, panelsView, presetTexts shared by the build-time render and the page script"
  - "the full playground page (form, verdict card, panels, notes, no-JS state) with preset 1 computed at build time"
  - "a lazy page script: worker on first interaction, preset fill-and-run, run ids, Ctrl/Cmd+Enter, Custom (edited) sync"
  - "Playwright: every preset equals Node, default equals a live run, no worker before interaction, notes equal readFacts, / loads no Effect"
  - "CHANGESET_FOLDER_URL exported from scripts/lib/website-facts.mjs"
affects: [QD-132 plans 06 to 10]

actuals:
  tokens: 21000
  tasks: 2
  commits: 3
plan_head_before: 1e7b2895d8afaa16b8787d803c6e9cc7e9a5a1cf
plan_head_after: aa88b2be4c8197d7565e9b8c257c92fd9cc14f3b

tech-stack:
  added: []
  patterns:
    - "one Effect-free view module maps an outcome to card text, so the build-time render and the live render cannot disagree"
    - "static verdict-card markup; the script writes only textContent and hidden"
    - "page frontmatter runs the same runPlayground the worker runs and throws [playground] if preset 1 does not decide as expected"

key-files:
  created:
    - apps/website/src/data/playground-presets.json
    - apps/website/src/playground/view.js
    - apps/website/e2e/playground.spec.ts
    - apps/website/test/presets.test.ts
  modified:
    - apps/website/src/pages/playground.astro
    - apps/website/src/playground/page.js
    - scripts/lib/website-facts.mjs
    - .planning/phases/QD-132-playground-core/132-UI-SPEC.md

key-decisions:
  - "A shared view module (view.js, no effect or @qadi/core import) maps outcome to card and panel text"
  - "Preset 6 loads with the action `edit` (Deny): core gives Failed MissingAction for HasAction with no action, so an empty action cannot stage the Deny; the UI-SPEC rows were corrected to match"
  - "Presets 4 and 5 policies are pasted from toJsonValue of the builders, not typed"
  - "Copy link stays hidden in this plan: it has no behaviour until plan 08 wires it, and a button that does nothing would be a stub"

patterns-established:
  - "a Playwright spec imports the engine and the gate libraries by relative path and compares text with textContent, never normalised text"

requirements-completed: [PLAY-01, PLAY-03, PLAY-05]

duration: 14min
completed: 2026-12-05
status: complete

coverage:
  - id: D1
    description: "Six presets in D-21 order; each returns its expect and equals the core reference on verdict, trace, explanation, visible fields and reason"
    requirement: PLAY-03
    verification:
      - kind: test
        ref: "apps/website/test/presets.test.ts#the six presets (PLAY-03)"
        status: pass
    human_judgment: false
  - id: D2
    description: "For every preset the browser's verdict word, explanation, trace, visible fields and reason equal runPlayground in the test's Node process; option labels equal the titles in order"
    requirement: PLAY-01
    verification:
      - kind: test
        ref: "apps/website/e2e/playground.spec.ts#each preset's browser result equals the same run in Node"
        status: pass
    human_judgment: false
  - id: D3
    description: "The pre-rendered default equals a live run, and no worker starts before the first interaction"
    requirement: PLAY-01
    verification:
      - kind: test
        ref: "apps/website/e2e/playground.spec.ts#the pre-rendered default equals a live run of the same preset"
        status: pass
      - kind: test
        ref: "apps/website/e2e/playground.spec.ts#no worker starts before the first interaction"
        status: pass
    human_judgment: false
  - id: D4
    description: "Presets 1 and 2's policy equals toJsonValue of the hero builders, whose text is read from the landing mirror"
    requirement: PLAY-03
    verification:
      - kind: test
        ref: "apps/website/test/presets.test.ts#the presets are tied to the landing page (PLAY-03)"
        status: pass
    human_judgment: false
  - id: D5
    description: "The notes line renders readFacts' version and pending count with the banner's plural rule and link"
    requirement: PLAY-05
    verification:
      - kind: test
        ref: "apps/website/e2e/playground.spec.ts#the notes line shows the facts' version and pending count"
        status: pass
    human_judgment: false
  - id: D6
    description: "/ starts no worker and loads no _astro script holding EFFECT_FINGERPRINT after load, network idle and a scroll to the end"
    requirement: PLAY-05
    verification:
      - kind: test
        ref: "apps/website/e2e/playground.spec.ts#the landing page starts no worker and loads no script holding Effect"
        status: pass
    human_judgment: false
  - id: D7
    description: "Visual fit of the page to the UI-SPEC (spacing, colour, the verdict card look, 320px layout)"
    requirement: PLAY-05
    verification: []
    human_judgment: true
    rationale: "No test asserts the visual design; plan 07 carries the contrast, reduced-motion and 320px runs"
---

# Phase 132 Plan 05: Presets and the decided path Summary

**Six presets run through the real core in the browser with output equal to Node's, a build-time default, a notes line read from the repository's facts, and a Playwright check that the landing loads no Effect.**

## Performance

- **Duration:** about 14 min
- **Tasks:** 2 of 2 (Task 1 a tracer, Task 2 TDD)
- **Files:** 4 created, 4 modified

## The six presets (measured through `runPlayground`)

| # | id | Verdict | Reason / fields |
|---|----|---------|-----------------|
| 1 | `editor-reads-title` | Allow | visible fields `id, title` |
| 2 | `anonymous-denied` | Deny | `subject lacks role 'editor'` |
| 3 | `unwired-resolver-denies` | Deny | `no relationship resolver could confirm the 'owner' relation to 'doc-1'` |
| 4 | `suspended-editor-refused` | Deny | `rules[0] denied` |
| 5 | `author-edits-own-draft` | Allow | no visible fields |
| 6 | `publish-needs-action` | Deny | `action is 'edit', not 'publish'` (Allow with `publish`; `Failed` `MissingAction` with an empty action) |

Pasted encodings (from `toJsonValue`, run once from `apps/website`):

- Preset 4: `{"_tag":"Rules","rules":[{"condition":{"_tag":"HasAttribute","attribute":"suspended","matcher":{"_tag":"Eq","ref":{"_tag":"LiteralRef","value":true}}},"effect":"Deny"},{"condition":{"_tag":"HasRole","role":"editor"},"effect":"Permit"}],"combining":"DenyOverrides"}`
- Preset 5: `{"_tag":"AllOf","policies":[{"_tag":"HasRole","role":"author"},{"_tag":"HasResourceAttribute","attribute":"authorId","matcher":{"_tag":"Eq","ref":{"_tag":"SubjectIdRef"}}}],"fieldStrategy":"Intersection"}`

## Browser equals Node

`playground.spec.ts` selects each preset in the browser (preset 1 with the Run button, since it is already selected) and compares `.word`, `#explanation`, `#trace`, `#visible-fields` and the `Reason:` line with `textContent`, character for character, against `runPlayground` run in the test's Node process. All six pass. The pre-rendered default (verdict, explanation, trace, visible fields) is unchanged after Run is clicked and the caption is hidden.

## Landing isolation and bundle

- `/` after load, network idle and a scroll to the end: 0 `worker` events, 3 `_astro` scripts read, 0 containing `~effect/Layer/MemoMap` (the Effect fingerprint).
- C1 after the full page (`bundleFigures` over `dist/`): initial 3,942 B, total 67,071 B, worker 63,129 B gzip; budget 200,000 B; headroom 132,929 B; 0 inline scripts, no missing chunk. Plan 03 recorded initial 2,055 B and total 65,170 B for the skeleton.

## Test counts

| Suite | Result |
|-------|--------|
| vitest `pnpm --filter @qadi/website test` | 4 files, 49 tests (38 from plan 04 plus 11 in `presets.test.ts`) |
| Playwright | 9 tests (cold-start 1, csp 3, playground 5) |
| `astro check`, `tsc --noEmit -p apps/website` | 0 errors |
| `pnpm --filter @qadi/website check` | exit 0 |
| `node scripts/check-website-claims.mjs` | exit 0 (47 pages, 96 fact literals agree, 1 allow-listed hit) |

Cold-start median stays near 124 to 146 ms against the 1,500 ms budget: the run click sets `running` synchronously, so the pre-rendered `allow` state cannot satisfy the wait early.

## TDD (Task 2)

**RED** (`test(132-05)`, fcbde7c8): `vitest run test/presets.test.ts` gave 1 failed, 10 passed. The failing target was the intended assertion on the missing export:

```
FAIL  |website| test/presets.test.ts > the notes link to the docs banner's folder (PLAY-05) > exports the one constant the banner and the page both link to
AssertionError: expected undefined to be 'https://github.com/leaderiop/qadi/tree/main/.changeset'
```

semanticAssessment: the target executed and failed on the planned assertion for the intended reason (the constant is not exported), not on an import, syntax or fixture fault. The other ten tests already hold because Task 1 produced the presets file and the engine already matched core, so they pin behaviour rather than drive it. The Playwright facts test was RED by load error (`does not provide an export named 'CHANGESET_FOLDER_URL'`), which is not valid RED evidence, so it was committed with GREEN. `gsd check tdd-red-evidence` was not run (no report-format record was written; `workflow.tdd_mode` is not the gate here).

**GREEN** (`feat(132-05)`, aa88b2be): the constant is exported, notes line 1 is rendered from `readFacts`, and the same suite passes (11 of 11, 49 total).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The preset select's `input` event switched the select to Custom**
- **Found during:** Task 1 (design review of the sync listener before running)
- **Issue:** a preset choice fires `input` on the select, bubbling to the form's field-sync listener, which would see the old fields differing from the new preset and set the select to `Custom (edited)` before the `change` handler filled the fields.
- **Fix:** the sync listener returns when `event.target` is the select.
- **Files modified:** `apps/website/src/playground/page.js`
- **Commit:** 11f8135d

### Decisions that differ from the plan text

- **Copy link stays `hidden`.** The plan says the script lifts both buttons and creates the worker on a Copy link click. Copy link has no behaviour until plan 08 (its tasks wire the clipboard, the fragment and every failure message), so lifting it now would ship a button that does nothing. Run policy is lifted; `#copy`, `#share-status` and `#share-fallback` are in the DOM as the skeleton requires. Plan 08 lifts the button and adds the worker start on its click.
- **RED commit holds only `presets.test.ts`.** The Playwright additions that depend on the notes line went in with GREEN, because a spec that cannot load would have broken the suite at the RED commit.

**Total deviations:** 1 auto-fixed (bug), 2 recorded decisions. **Impact:** none on the plan's goal; Copy link is a plan 08 item.

## Known Stubs

None. `#copy` is hidden by design until plan 08; it is not rendered with placeholder behaviour.

## Threat Flags

None. The page script writes only `textContent` and `hidden`; the sink scan from plan 04 reads `view.js`, `page.js` and the grown `playground.astro` and passes. `view.js` and `page.js` import nothing from `effect` or `@qadi/core`.

## Commands

- `pnpm --filter @qadi/website build`, `pnpm --filter @qadi/website test`, `pnpm exec astro check`, `pnpm exec tsc --noEmit -p .` (in `apps/website`)
- `pnpm exec playwright test [e2e/playground.spec.ts] --reporter=line` (in `apps/website`)
- `pnpm --filter @qadi/website check`
- `node scripts/check-website-claims.mjs`
- bundle figures: `readBuiltPages` + `readChunks` + `bundleFigures` from `scripts/lib/website-runtime.mjs` and `scripts/lib/website-bundle.mjs` over `apps/website/dist`

## Commits

- 11f8135d `feat(132-05): presets and the decided path of the playground`
- fcbde7c8 `test(132-05): pin every preset to core and the landing; the notes link target is the docs banner's constant`
- aa88b2be `feat(132-05): the notes line reads the facts; the landing is shown to load no Effect; the UI-SPEC agrees with the presets`

## Next Phase Readiness

Ready for 132-06 (nav entry) and 132-07 (refusal marking, lifecycle states, contrast, 320px). The page already carries the `#retry`, `#link-notice`, `#share-*` and field-error skeleton those plans fill.

## Self-Check: PASSED

- Created files exist: presets file, `view.js`, `playground.spec.ts`, `presets.test.ts`.
- Commits 11f8135d, fcbde7c8 and aa88b2be are ancestors of HEAD.
- Acceptance greps re-run: `id="verdict"` 1, caption 1, `Trace · developer view` 1, `AccessDeniedPublic` 1, `No resolvers are wired.` 1, `Enforcement happens on the server` 1, no `effect` or `@qadi/core` import in `view.js` or `page.js`, preset 6 summary 1, `aria-keyshortcuts` 1, `export const CHANGESET_FOLDER_URL` 1, UI-SPEC `It loads with the action `edit`` 1, old UI-SPEC phrases 0, `never a Deny` 1.
