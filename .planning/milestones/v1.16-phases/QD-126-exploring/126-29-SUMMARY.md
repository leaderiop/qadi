---
phase: QD-126-exploring
plan: 29
subsystem: devtools-ui
tags: [sandbox, view-as, subject-select, who-can-grant, focus, 280px]
status: complete

requires:
  - phase: QD-126-exploring
    provides: plan 28's setSubject(candidate, pin?) with DirectoryNotGranted, Sandbox.pin and the one switch announcement; plan 25's Sandbox tab; plan 10's CandidateSubject; plan 6's grants store
provides:
  - "The Sandbox tab's `Another subject` segment and grouped `Subject` select (Declared roles, Typed subjects, Pinned subjects, Directory subjects only under the who-can grant, then `Type a subject` opening the shared subject card)"
  - "SandboxController.decideAsYourself() (the `Yourself` press while on) and SandboxStart.subject / SandboxStart.pin (a choice made before a start); a directory subject at start is refused DirectoryNotGranted without the grant"
  - "dockText.sandbox: anotherSubject, subject, declaredRoles, typedSubjects, pinnedSubjects, directorySubjects, typeSubject, pinned(id, label); subjectPhraseOf in Sandbox.ts now uses dockText.sandbox.pinned so banner, lane origin and select option share one wording"
affects: [QD-126 plan 31 (width pins), plan 32 (browser proof of the 280px dock), plan 34 (spec and ADR-QD-248 wording)]

requirements-completed: [DVEXR-03]

actuals:
  tokens: 52000
  tasks: 3
  commits: 5

plan_head_before: b51f28e6b3a70551b22ee1e81db25e304a70c2cc
plan_head_after: 6e0370ad5aba17ab6d8d2bdc05211d24ba2b234c
commits: 5

tech-stack:
  added: []
  patterns:
    - "the select's groups are read in SandboxView (state/), the panel paints them: roles and typed subjects from the matrix form's choices, pins through makeSubject over the pin's wire subject, directory only when the who-can grant is held and the directory is Loaded"
    - "a choice is setSubject while on and the start's subject before it; an unknown own subject (KeyOnly) starts once a subject is chosen"

key-files:
  created:
    - packages/devtools-ui/test/dock/ViewAsPanel.test.ts
    - packages/devtools-ui/test/dock/ViewAsAbsent.test.ts
    - packages/devtools-ui/test/support/subjectSelect.ts
  modified:
    - packages/devtools/src/model/DockText.ts
    - packages/devtools/src/model/Sandbox.ts
    - packages/devtools-ui/src/sandbox/SandboxController.ts
    - packages/devtools-ui/src/sandbox/SandboxService.ts
    - packages/devtools-ui/src/sandbox/SandboxOff.ts
    - packages/devtools-ui/src/state/SandboxView.ts
    - packages/devtools-ui/src/dock/panels/SandboxPanel.tsx
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - packages/devtools-ui/test/state/SandboxView.test.ts
    - packages/devtools-ui/test/dock/SandboxPanel.test.ts
    - packages/devtools-ui/test/dock/SandboxFocus.test.ts
    - packages/devtools-ui/test/dock/SandboxSections.test.ts
    - packages/devtools-ui/test/sandbox/SandboxController.test.ts
    - packages/devtools-ui/test/sandbox/SandboxOff.test.ts
    - packages/devtools-ui/test/dock/LaneLog.test.ts
    - packages/devtools-ui/test/state/InspectorView.test.ts
    - packages/devtools-ui/test/dock/Shell.test.ts
    - packages/devtools/test/model/RawRecord.test.ts
    - spec/traceability.md

key-decisions:
  - "Typed subjects in the Sandbox select are the Access question's typed subjects (the matrix draft), edited through the shared SubjectCard; no new store or public name (decided autonomously)"
  - "Declared roles and typed subjects come from the matrix form's choices whether or not the Access toggles include them; pinned subjects are converted with makeSubject from the pin's wire subject (decided autonomously)"
  - "The directory group needs the who-can grant AND a Loaded directory; the directory is loaded from the Access tab, UI-SPEC has no Load control on the Sandbox tab and none was invented (decided autonomously)"
  - "The select's first option is an empty hidden disabled placeholder, so no word is needed and choosing the first real option fires a change"
  - "Typing a subject chooses nothing; the typed subject appears in the select and is chosen from it, so a half-typed id never switches the sandbox"

requirements-covered: [DVEXR-03]

coverage:
  - id: D1
    description: "Another subject shows the Subject select; choosing a declared role switches the controller, names it in the detail line and announces the switch once"
    requirement: DVEXR-03
    verification:
      - kind: automated_ui
        ref: "packages/devtools-ui/test/dock/ViewAsPanel.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "Groups in the stated order, empty groups omitted, a typed subject and a pin's {id} (pin: {label}) choosable, a choice before a start sets the start's subject and announces nothing"
    requirement: DVEXR-03
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/state/SandboxView.test.ts#the Another subject choice"
        status: pass
      - kind: automated_ui
        ref: "packages/devtools-ui/test/dock/SandboxPanel.test.ts#the Subject select's groups"
        status: pass
      - kind: automated_ui
        ref: "packages/devtools-ui/test/dock/SandboxPanel.test.ts#a choice before a start"
        status: pass
    human_judgment: false
  - id: D3
    description: "Without the who-can grant the Directory group, option and word are absent and the host directory is never read; the granted twin has them (T-126-107)"
    requirement: DVEXR-03
    verification:
      - kind: automated_ui
        ref: "packages/devtools-ui/test/dock/ViewAsAbsent.test.ts"
        status: pass
    human_judgment: false
  - id: D4
    description: "The select keeps focus after a choice and a host input stays focused through a rebuild and an outside switch (rule F1)"
    requirement: DVEXR-03
    verification:
      - kind: automated_ui
        ref: "packages/devtools-ui/test/dock/SandboxFocus.test.ts#choosing another subject (rule F1)"
        status: pass
    human_judgment: false
  - id: D5
    description: "The Sandbox tab's segments wrap between buttons and the label and select wrap and shrink at a 280px dock (rule text; browser proof is plan 32's)"
    requirement: DVEXR-03
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/dock/SandboxPanel.test.ts#the Sandbox tab at the narrowest side dock (280px)"
        status: pass
    human_judgment: false

duration: 70min
completed: 2026-12-10
---

# Phase 126 Plan 29: View-as in the Sandbox tab Summary

**`Another subject` and a grouped `Subject` select in the Sandbox tab (declared roles, typed, pinned, and directory subjects only under the who-can grant), a choice that switches the controller and announces once or sets the start's subject before a start, with the select's focus kept and a 280px wrap.**

## Performance

- **Duration:** about 70 min
- **Started:** 2026-12-10T08:57:02Z
- **Tasks:** 3 (plus the carry-note first task and one spec commit)

## Accomplishments

- `Another subject` beside `Yourself`; its `Subject` select holds `Declared roles` (role phrases, then `a subject with no role`), `Typed subjects`, `Pinned subjects` as `{id} (pin: {label})`, `Directory subjects` only under the who-can grant with a loaded directory, then `Type a subject`, which opens the shared subject card. An empty group is not rendered.
- A choice while on is `setSubject(candidate, pin)` (the controller rebuilds and announces `Sandbox now decides as {phrase}, on {source}.` once); before a start it sets the start's subject and says nothing. `Yourself` while on returns to the page's own subject through the new `decideAsYourself`.
- A page whose own subject is unknown (`KeyOnly`) can start once a subject is chosen.
- The directory group, its option and the word `directory` are absent from a refused viewer's select, whatever directory the model holds, and the host's directory is never read; a granted twin finds them, and a withdrawal still ends the sandbox once.
- `.qd-sandbox-select` wraps its label and select and the select shrinks with an ellipsis, so nothing passes a 280px dock's edge.

## Task Commits

0. **Carry-note first task: the test tsconfig compiles again** - `5f3bd6247` (fix; types only, no assertion changed)
1. **Task 1 (tracer): choose another subject from the Sandbox tab** - `59875e013` (feat)
2. **Task 2: groups, typed and pinned subjects, a choice before a start, directory only under the grant** - `4b6b3fe3a` (test)
3. **Task 3: focus and the 280px wrap** - `da9020a09` (feat)
4. **Spec: traceability names the tests, panel header states view-as** - `6e0370ad5` (docs)

**Tracer gate:** the tracer's `<verify>` was re-run before expansion and passed. Tracer verified end-to-end, expanding.

## Decisions Made

See `key-decisions`; all were made autonomously (owner rule: pick the most complete, clean option).

## Owner-approved expectation changes and plan-directed updates

- No pre-phase expectation changed. Item (8) (a planned new member of a closed set): `dockText.sandbox` gained eight keys; no pre-phase pin listed its keys.
- Plan-directed updates of tests written in this phase (each created after base sha `183bb8d9`):
  - `test/sandbox/SandboxOff.test.ts` (created `c5de8bfe3`): the exact command list gains `decideAsYourself`, and the refused list gains its call.
  - `test/dock/SandboxSections.test.ts` (created `9037a8d1d`): the Decide and Source segments hold four buttons, not three (`Another subject`).
  - `test/state/SandboxView.test.ts` (created `9037a8d1d`): the input helper gained `mode`, `startSubject`, `matrix`, `pins`, `whoCanGranted`.
  - Carry-note first task, types only: `test/dock/LaneLog.test.ts`, `test/state/InspectorView.test.ts`, `test/dock/Shell.test.ts`, `packages/devtools/test/model/RawRecord.test.ts` (typed `HashMap` keys and the lane session); no assertion changed.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The test tsconfig did not compile (carry-note first task)**
- **Fix:** typed fault-set keys (`HashMap.fromIterable<PortName, PortFault>`) and the lane session in `Shell.test.ts`; plan 28's deferred entry marked resolved.
- **Committed in:** `5f3bd6247`

**2. [Rule 2 - Missing critical] A directory subject chosen before a start needed the same grant check**
- **Issue:** `start` took no subject, so a pre-start choice had nowhere to go, and a directory choice would have bypassed `DirectoryNotGranted`.
- **Fix:** `SandboxStart.subject` / `pin`; `start` refuses a Directory subject without the grant; tested in `SandboxController.test.ts`.
- **Committed in:** `59875e013`

**3. [Rule 1 - Consistency] One wording for a pin's phrase**
- `subjectPhraseOf` now reads `dockText.sandbox.pinned`, so the banner, the lane origin and the select option cannot differ.
- **Committed in:** `59875e013`

## Known Stubs

None.

## Notes for later plans

- Plan 31 (width pins): the select's rules are `.qd-sandbox-select` and `.qd-sandbox-select > .qd-input`, pinned by rule text in `SandboxPanel.test.ts`.
- Plan 32 (e2e): the 280px proof is not browser-checked here; the select, `Another subject` and a typed-subject card are what to measure.
- Plan 34 (spec): the directory group needs a Loaded directory, which is loaded from the Access tab (no Load control on the Sandbox tab); `Type a subject` adds the subject to the Access question's draft; typing chooses nothing. The select's first option is a hidden, disabled, empty placeholder. Gate: `decideAsYourself` and `SandboxStart.subject`/`pin` are `@qadi/devtools-ui` internal controller types, not public names.
- Edge: `Another subject` with no choice and the page's own subject available starts as yourself.

## Verification

`pnpm exec tsc -b` and `pnpm exec tsc -p tsconfig.test.json` clean; `node scripts/check-house-style.mjs` clean (1206 files); devtools-ui vitest 158 files / 2145 tests, devtools vitest 193 files / 3271 tests; `pnpm test:tstyche packages/devtools` and `packages/devtools-ui` pass in both passes; plain-page e2e (a11y and isolation, production build, port 3231) 11 passed; `spec-revise --check`, `check-dod-table`, `check-api-surface` and `verify-traceability.sh --strict` (21 pass, 0 fail) pass. Gate 14 (`check-package-install.mjs`) was not run: no export, manifest or entry point changed.

## Self-Check: PASSED

All five commits are ancestors of HEAD; created files exist.
