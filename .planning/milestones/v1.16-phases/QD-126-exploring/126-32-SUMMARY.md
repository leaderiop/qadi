---
phase: QD-126-exploring
plan: 32
subsystem: testing
tags: [playwright, effect-ui, newsroom, matrix, who-can, sandbox, faults, holds, view-as, banner, production-build, chromium]
status: complete

requires:
  - phase: QD-126-exploring
    provides: the Access tab, the Sandbox tab and controller, the banner host, the Effect UI sandbox seam, the #sandbox import condition, and the plain page's width pins 1 to 3
provides:
  - "examples/effect-ui-newsroom: /__who-can mounted behind devtools:whoCan (editor only), one declared role per persona in the dock's catalogue, and the dock keyed on the cookie's real subject key"
  - "e2e/dev/exploring.spec.ts: the matrix over the declared roles, a cell's explanation, Who can for the editor, and no Who can and one request at most for the auditor and the reader"
  - "e2e/dev/sandbox.spec.ts: a fault, a hold and a view-as reach the page's guards, zero decisions-route requests, storage unchanged, subject change ends the sandbox"
  - "e2e/dev/banner.spec.ts: pin 4 in both placements, host !important rules leave the banner visible, the lane-present Log toolbar, the real Sandbox subject select inside a 280 px dock"
  - "e2e/devtools.spec.ts (production): the Sandbox tab is one sentence, no script holds qadi-sandbox-live, no live sandbox module is requested"
affects: [QD-126 plan 34 (traceability rows, the KeyOnly note), QD-126 plan 36 (final gate)]

requirements-completed: [DVEXR-01, DVEXR-02, DVEXR-03, DVEXR-04]

actuals:
  tokens: 13700
  tasks: 3
  commits: 3

plan_head_before: 00a580d7fc55a78782235f7054ee86ec3ca38f39
plan_head_after: 589fe055b23703f65aed836cd24bc2ca4e129919
commits: 3

tech-stack:
  added: []
  patterns:
    - "a host that mounts the dock keys it on the page's real subject key (the cookie's), never on the shared subject value a sandbox overrides"
    - "a hostile-rule pin carries a control that proves the rules bite (the page's own publish control goes hidden under body > *)"

key-files:
  created:
    - examples/effect-ui-newsroom/e2e/dev/dock.ts
    - examples/effect-ui-newsroom/e2e/dev/exploring.spec.ts
    - examples/effect-ui-newsroom/e2e/dev/sandbox.spec.ts
    - examples/effect-ui-newsroom/e2e/dev/banner.spec.ts
  modified:
    - examples/effect-ui-newsroom/src/server/app.ts
    - examples/effect-ui-newsroom/src/domain/devtools.ts
    - examples/effect-ui-newsroom/src/domain/users.ts
    - examples/effect-ui-newsroom/src/client/devtools.ts
    - examples/effect-ui-newsroom/src/client/main.ts
    - examples/effect-ui-newsroom/src/ui/Devtools.ts
    - examples/effect-ui-newsroom/e2e/devtools.spec.ts
    - examples/effect-ui-newsroom/test/Bundle.test.ts
    - examples/effect-ui-newsroom/test/devtools-routes.test.ts
    - examples/effect-ui-newsroom/README.md

key-decisions:
  - "The dock's subjectKey is read from the qadi_subject cookie (holdDevtoolsArgs gains a key option), not from h.reads.qadiSubject: while a sandbox is on that shared value is the sandbox's own key, so handing it to the dock read as a subject change and ended the sandbox the moment it started"
  - "The newsroom's page holds its subject as a key only, so Yourself is refused (KeyOnly) and every sandbox run here chooses a subject; the fault, hold and view-as proofs run as any subject holding role editor, and a case pins Yourself's refusal. Decided autonomously rather than putting the persona's grants in the browser, which would reverse the example's documented stance"
  - "A hold is pressed on the Sandbox tab's held-question rows, not from the lens: an Effect UI Can registers element: undefined (GateRegistration.ts), so the lens has nothing to point at; the row runs the same controller.hold the popover button runs"
  - "devtools:whoCan is a third newsroom permission held by the editor only, so the auditor (read alone) and the reader exercise the refusal"

patterns-established:
  - "e2e/dev/dock.ts holds the development specs' shared dock, Access, Sandbox, banner, storage and decisions-route helpers"

coverage:
  - id: D1
    description: "In development the matrix runs over the newsroom's declared roles and a cell opens its explanation"
    requirement: DVEXR-01
    verification:
      - kind: e2e
        ref: "examples/effect-ui-newsroom/e2e/dev/exploring.spec.ts#the editor runs the matrix over the declared roles and a cell opens its explanation"
        status: pass
    human_judgment: false
  - id: D2
    description: "Who can lists allowed and denied candidates for the editor, whose session holds the who-can permission, and is absent (with no request past the probe) for the auditor and the reader"
    requirement: DVEXR-02
    verification:
      - kind: e2e
        ref: "examples/effect-ui-newsroom/e2e/dev/exploring.spec.ts#the editor, whose session holds the who-can permission, lists who is allowed and who is denied"
        status: pass
      - kind: e2e
        ref: "examples/effect-ui-newsroom/e2e/dev/exploring.spec.ts#the reader's dock has no Who can view, and the who-can route is asked at most once: the grant probe"
        status: pass
      - kind: test
        ref: "examples/effect-ui-newsroom/test/devtools-routes.test.ts#the who-can route answers only the viewer who holds devtools:whoCan"
        status: pass
    human_judgment: false
  - id: D3
    description: "A fault armed on AttributeResolver turns a guarded control into its failed rendering, a Pending hold shows the guard pending, view-as an editor shows the editor's control with the banner naming the subject, Reset restores the page, no request reaches the decisions route, and both storages are unchanged"
    requirement: DVEXR-03
    verification:
      - kind: e2e
        ref: "examples/effect-ui-newsroom/e2e/dev/sandbox.spec.ts#a full session: a fault, a hold and a view-as reach the page's guards, no request reaches the decisions route, and the page's storage is untouched"
        status: pass
    human_judgment: false
  - id: D4
    description: "Banner pin 4 holds in both placements, host !important rules leave the banner visible, the lane-present Log toolbar is one row at 1280 by 320, and no element of the Sandbox tab passes a 280 px dock's right edge"
    requirement: DVEXR-04
    verification:
      - kind: e2e
        ref: "examples/effect-ui-newsroom/e2e/dev/banner.spec.ts"
        status: pass
    human_judgment: false
  - id: D5
    description: "Production's Sandbox tab holds only the production sentence, no script response holds qadi-sandbox-live, no requested script names a live sandbox module, and the bundle check passes"
    requirement: DVEXR-03
    verification:
      - kind: e2e
        ref: "examples/effect-ui-newsroom/e2e/devtools.spec.ts#the production build holds no sandbox"
        status: pass
      - kind: test
        ref: "examples/effect-ui-newsroom/test/Bundle.test.ts#the e2e bundle, which the production end-to-end project serves, carries no live sandbox"
        status: pass
    human_judgment: false
---

# Phase QD-126 Plan 32: The Effect UI newsroom, exploring end to end Summary

**The newsroom's development dock runs the matrix and Who can by persona, and its sandbox applies a fault, a hold and a view-as to the page's real guards with zero decisions-route requests and untouched storage; production carries none of it.**

## Performance

- **Duration:** about 80 minutes
- **Tasks:** 3 of 3
- **Files:** 4 created, 10 modified (all under `examples/effect-ui-newsroom/`)

## Accomplishments

- **Matrix and Who can by persona.** `devtoolsServer` mounts `/__who-can` behind a new `devtools:whoCan` permission only the editor holds; the dock's catalogue declares one role per persona. The matrix over `publishArticle` reads `5 cells: 1 allowed, 4 denied` (four declared roles and the no-role candidate), a cell opens its explanation, and Who can lists `1 of 5 candidates allowed, 4 denied` with each way in and closest miss. The auditor and the reader see no Who can and the route is asked at most once.
- **The sandbox in a real binding host.** A fault on `AttributeResolver` turns the `Your access` row to `Couldn't check`, `Reset sandbox` on the banner restores `Yes`; a `Pending` hold turns the publish control to `Checking…` until released; a view-as of a reader and back to an editor shows and hides the editor's control while the banner names the subject; `/__decide` is asked zero times from the first start to the last reset; `localStorage` and `sessionStorage` equal their contents before the session.
- **Banner and widths.** Pin 4 holds (banner top 0; right dock top equals the banner's foot; bottom dock resized to its 90% bound starts at 80 px, below the 40 px banner); `body > * { visibility: hidden !important }` and `div { opacity: 0 !important }` leave the banner visible, hit-testable and pressable; the Log toolbar with the lane present is 32 px in both sources at 1280 by 320; the real Sandbox subject select with a 120-character typed subject stays inside a 280 px dock.
- **Production.** The Sandbox tab is one sentence, no script holds `qadi-sandbox-live` (the dock's own chunk is among those read), no requested script URL names a live sandbox module, and `Bundle.test.ts` now builds the e2e bundle under the production condition and pins it free of the live sandbox.

## Task Commits

1. **Task 1: matrix and who-can by persona** - `bb3a7f2f5`
2. **Task 2: sandbox, holds, view-as, banner, widths, storage** - `ae828d05f`
3. **Task 3: production carries no sandbox, README** - `589fe055b`

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The newsroom handed the dock the sandbox's key as the page's subject key**
- **Found during:** Task 2
- **Issue:** `ui/Devtools.ts` read `h.reads.qadiSubject?.key`. That shared value is the read-only projection a sandbox overrides, so entering a sandbox changed the dock's `subjectKey`, which the island reads as a change of subject and ends the sandbox (it started and ended in one render).
- **Fix:** `holdDevtoolsArgs` takes a `key` option, which `main.ts` fills with the `qadi_subject` cookie's key; the view still reads the shared value so a subject change re-renders it. A case pins that a change of the page's own subject still ends the sandbox.
- **Files modified:** `src/ui/Devtools.ts`, `src/client/main.ts`
- **Commit:** `ae828d05f`

**2. [Rule 3 - Blocking] The plan's "started as yourself" is unavailable in this host**
- **Found during:** Task 2
- **Issue:** the newsroom's browser holds its subject as a key only (`SetSubject` with `Option.none()`, by design), so the controller refuses `Yourself` with `KeyOnly` and Start is disabled until a subject is chosen.
- **Fix:** the fault, hold and view-as proofs start as `any subject holding role editor`; a case pins `Yourself`'s refusal and that a forced Start does nothing. The persona's grants were not put in the browser: that would reverse the example's documented stance and touch `Toolbar`, `App` and existing hydration tests.
- **Owner attention:** the must-have's literal wording ("started as yourself") is not met; the claim it carries (a fault reaches a guard and Reset restores it) is. If the owner wants `Yourself` to work here, the newsroom must hand the browser the persona's subject (`userOf(persona).subject`, redacted) through `SetSubject`; that is a design change to the example.

**3. [Rule 3 - Blocking] A hold is not pressed from the lens**
- **Found during:** Task 2
- **Issue:** an Effect UI `Can` registers `element: undefined`, so the lens cannot pick it and no popover opens.
- **Fix:** the hold is pressed on the Sandbox tab's held-question rows, which run the same `controller.hold` the popover button runs. The README says so.
- **Commit:** `ae828d05f`

**4. [Rule 3 - Blocking] Files beyond the plan's list were needed**
- `src/domain/devtools.ts`, `src/domain/users.ts` (the third permission and the editor's holding it), `src/client/devtools.ts` (the declared roles, which the plan's "catalogue it needs through `devtoolsMount`'s existing options" is), `src/client/main.ts` (deviation 1), `test/devtools-routes.test.ts` (a who-can route test beside the remedies one).

**5. [Rule 1 - Bug] `Bundle.test.ts` built the e2e bundle under Vitest's `development` condition**
- **Found during:** Task 3
- **Issue:** the e2e mode passed `resolve: {}`, so under `NODE_ENV=test` it resolved `development` and a sandbox sentinel check on it could not hold; the real `pnpm build:e2e` resolves `production` (its output holds zero sentinels).
- **Fix:** the e2e mode resolves the `production` condition, and a case pins that bundle free of `qadi-sandbox-live`. No existing expectation changed: the three existing cases' results are unchanged.
- **Commit:** `589fe055b`

**Total deviations:** 5 (2 bug fixes, 3 blocking). **Impact:** one defect in the example's own wiring found and fixed; the `Yourself` wording of one must-have is met in substance only (see 2).

## Owner-approved expectation changes

None. No test present at the phase base was changed in expectation: `Bundle.test.ts`'s existing cases keep their assertions (only the e2e build's resolve condition moved, deviation 5).

## Auth Gates

None.

## Known Stubs

None.

## Threat Flags

None: `/__who-can` is a new route in the newsroom, but it is the library's own `whoCanRoute` behind a guard, covered by the plan's trust boundary row; production does not mount it (`test/devtools-routes.test.ts`).

## Verification

- `pnpm --filter @qadi/example-effect-ui check`: typecheck, 92 vitest tests, e2e and dev builds, bundle sentinel, and 58 Playwright tests (35 production on 3221, 23 development on 3222), exit 0.
- `node scripts/check-house-style.mjs`: clean.
- Plain-page `a11y` and `isolation` specs (production build, 3231): 11 passed. No package source changed in this plan.
- Ports: only 3221 and 3222 used, both free at start, both free after; nothing on 3211 or 3212. No wait was needed.
- Not run: `tsc -b`, `tsc -p tsconfig.test.json`, `spec-revise`, `check-dod-table` (no package source or spec text changed; the example has its own tsconfig).

## For later plans

- Plan 34: traceability rows for BEH-QD-1033 to BEH-QD-1041 and INV-QD-501/502 can list `examples/effect-ui-newsroom/e2e/dev/{exploring,sandbox,banner}.spec.ts` and `e2e/devtools.spec.ts`; the `KeyOnly` (Yourself refused) limit of a key-only host is worth one line in the Sandbox spec.
- A host that mounts the dock under a sandbox must key it on the real subject key. `@qadi/effect-ui` exports no read of it (`realSubject` is package-private), so the newsroom reads its cookie; a public read would be a surface decision for the owner.

## Self-Check: PASSED
