---
phase: QD-127-beyond-the-browser
plan: 06
subsystem: devtools
tags: [devtools, devtools-ui, cliText, dockText, whyNotText, cli, terminal]

requires:
  - phase: QD-127-beyond-the-browser
    provides: plan 05's dockText.verdicts and dockText.ids, logLine
provides:
  - "`cliText` and `CliText` in @qadi/devtools: every sentence the terminal prints and the served dock shares, UI-SPEC's tables verbatim with checker amendment 1"
  - "`dockText.subViews`: the Inspector's sub-view labels (`Why not`, `Explanation`, `Trace`, `Raw JSON`) once, in the model"
  - "`whyNotText.headings`: the five why-not section headings once, in the model"
affects: [127-13 qadi tail, 127-14 qadi explain, 127-15 qadi devtools, the served dock's upstream strip and page title, the startup refusals of every command]

actuals:
  tokens: 84000
  tasks: 3
  commits: 4

plan_head_before: c5ecb955a180eb56e01495ac7b5e6c19c55efd44
plan_head_after: 7f6e8b00f47c011fd84fba7067440a97b98df395

tech-stack:
  added: []
  patterns:
    - "a sentence takes only the values it names, and a refusal about a credential takes only a header name, a scheme and host or a line number, so a credential cannot reach a terminal through the words"
    - "a words module reuses an existing one rather than copying it: `cliText.remediesPlan` is `whyNotText.remediesPlan` with no live resolvers, and the retry line's `{d}` is `durationText`"

key-files:
  created:
    - packages/devtools/src/model/CliText.ts
    - packages/devtools/test/model/CliText.test.ts
  modified:
    - packages/devtools/src/model/DockText.ts
    - packages/devtools/src/model/WhyNotText.ts
    - packages/devtools/src/index.ts
    - packages/devtools/test/model/DockText.test.ts
    - packages/devtools/test/model/WhyNotText.test.ts
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts
    - packages/devtools-ui/src/state/InspectorView.ts
    - packages/devtools-ui/src/state/WhyNotView.ts
    - spec/overview.md
    - spec/README.md

key-decisions:
  - "`SUB_VIEW_LABELS` spreads `dockText.subViews` and keeps `test` reading `exportTest.tab`; `WHY_NOT_REGION_LABEL` reads `dockText.subViews.whyNot` too, because Task 1's acceptance grep covers the whole `state/` directory and the region label was the one other literal `Why not` in it"
  - "`SECTION_HEADINGS` is now `whyNotText.headings` (the model's plain object): the island's readers keep the exported name, and the object is no longer frozen at the island (the model's other word groups are not either)"
  - "The decode stage is core's `UntrustedRefusal[\"_tag\"]`, not a second union written here, so a stage added to the decoder's closed set reaches the CLI's sentences as a compile error"
  - "`backlogShown` keeps the singular for exactly one held record (`1 held record shown; live records follow.`): UI-SPEC gives only the plural, and `1 held records` reads as an error"
  - "`noDiagnostics` names the fix as `mount devtoolsServer's diagnostics route` (the server option the dock reads; in production a host also lists it in `allowInProduction`, which is the server's own error to say)"
  - "The fix clause follows the cause after `; ` for `unreachable`, `malformed` and `noDiagnostics`, and after `: ` for `portInUse` (amendment 1 gives that colon verbatim): one sentence each, no trailing full stop, as the other terminal lines"
  - "`remediesPlan(n)` reuses `whyNotText.remediesPlan({ runs: n, causesIO: false })` instead of restating the sentence, so the singular `1 evaluation` and the dock's words stay one"

patterns-established:
  - "the why-not group pin sits in `WhyNotText.test.ts` beside the module it pins, not in `DockText.test.ts` as the plan's file list said"

requirements-completed: [DVCLI-01, DVCLI-02, DVCLI-03]

coverage:
  - id: D1
    description: "The Inspector's sub-view labels exist once, in `dockText.subViews`, and the island's tabs and the Why not region read them; the dock renders byte for byte as before"
    requirement: "DVCLI-02"
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/DockText.test.ts#words the Inspector's sub-view labels once, in the model"
        status: pass
      - kind: integration
        ref: "pnpm vitest run --project devtools-ui packages/devtools-ui/test (78 state and dock files, 1226 tests, unchanged expectations)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The five why-not headings exist once, in `whyNotText.headings`, and `SECTION_HEADINGS` reads them"
    requirement: "DVCLI-02"
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/WhyNotText.test.ts#words the five section headings once, in the model"
        status: pass
      - kind: integration
        ref: "pnpm vitest run --project devtools-ui packages/devtools-ui/test; node scripts/check-house-style.mjs"
        status: pass
    human_judgment: false
  - id: D3
    description: "`cliText` holds every terminal and served-dock sentence of UI-SPEC's tail, explain-state, devtools and startup-refusal tables, with amendment 1's fix after each cause, and no sentence takes a credential"
    requirement: "DVCLI-01"
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/CliText.test.ts (29 tests, one assertion per table row)"
        status: pass
      - kind: other
        ref: "pnpm test:tstyche packages/devtools; pnpm spec:api; node scripts/surface-diff.mjs compare 127-surface-base.json <now> (7 ADDED, no KIND or ENTRY)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The wording of the new sentences where UI-SPEC is silent (the singular backlog line, the exact fix clause of three refusals) reads naturally to an operator"
    verification: []
    human_judgment: true
    rationale: "UI-SPEC fixes the causes and names what each fix must say, not its exact wording; whether the clauses read well in a terminal is a judgment no assertion makes"

duration: 12min
completed: 2026-12-11
status: complete
---

# Phase 127 Plan 06: The words Summary

**`cliText` holds every sentence the terminal prints and the served dock shares (UI-SPEC's tables with amendment 1), and the Inspector's sub-view labels and the why-not headings moved into `dockText.subViews` and `whyNotText.headings`, so no word the CLI needs exists twice**

## Performance

- **Duration:** 12 min
- **Started:** 2026-12-11T00:20:49Z
- **Completed:** 2026-12-11T00:33:00Z
- **Tasks:** 3
- **Files modified:** 13 (2 created)

## Accomplishments

- A tracer slice first: `dockText.subViews` written in the model, `SUB_VIEW_LABELS` and the Why not region label reading it, and the whole island suite (`InspectorView`, the dock) unchanged and green before anything else moved.
- `whyNotText.headings` holds the five section headings; `SECTION_HEADINGS` keeps its exported name and reads it, so the island's readers did not change. No `blocked by`, `branches, closest first`, `not fully measured`, `Why not`, `Explanation` or `Raw JSON` literal is left in `packages/devtools-ui/src/state`.
- `cliText` (`model/CliText.ts`): `blankCell`, `pageTitle`, `upstreamsStrip`, `upstreamsDescription`, `servingLine`, `upstreamLine`, `duplicateEnvironment`, `portInUse`, `stateLines` (seven lines, the backlog's three sentences and the retry line in the model's `durationText` words), `refusals` (eight), `startup` (five) and `remediesPlan`. `unreachable`, `malformed`, `portInUse` and `noDiagnostics` each end with a fix clause after their cause (amendment 1).
- No `cliText` function takes a credential, a header value, a query string or a userinfo; the startup sentences' arities (1, 2, 1, 1, 2) are pinned in a test and their parameter types in `surface.tst.ts`. `servingLine`'s `url` is the one place a secret is carried, as UI-SPEC specifies.
- Published in module-path order: `surface.test.ts` value pin, `surface.tst.ts` key and signature pins, `spec/overview.md` Rev 1.273 (a `cliText` row, `dockText` and `whyNotText` rows extended) and `spec/README.md` Rev 1.638 (CCR-QD-574 amended).

## Task Commits

1. **Task 1 (tracer): Inspector sub-view labels read from `dockText.subViews`** - `c6e9eb040` (refactor)
2. **Task 2: the why-not headings move into `whyNotText.headings`** - `b196abfd9` (refactor)
3. **Task 3: `cliText`, published (TDD)**
   - RED - `6a67176f5` (test)
   - GREEN - `7f6e8b00f` (feat)

**Plan metadata:** the docs commit that carries this SUMMARY, STATE.md and ROADMAP.md.

## TDD Gate Compliance

Task 3 carries `tdd="true"` (the plan is `type: execute`, and `workflow.tdd_mode` is off, so the classifier was not required).

- **RED (`6a67176f5`):** `CliText.test.ts` over every row of the UI-SPEC tables, run against a typed skeleton whose sentences are empty strings (the final `CliText` interface, committed with the test so the file compiles and fails on an assertion instead of an unresolved import). 29 of 29 tests failed, each on `AssertionError: expected '' to be '<the UI-SPEC sentence>'` (the arity test on `[0,0,0,0,0]` against `[1,2,1,1,2]`). Semantic assessment: the target test file ran, every test executed and failed on the planned expected-versus-actual string, and none failed on a setup, import or syntax fault.
- **GREEN (`7f6e8b00f`):** the sentences written; 29 of 29 pass.
- **REFACTOR:** none needed.

## Files Created/Modified

- `packages/devtools/src/model/CliText.ts` - `cliText` and `CliText`, the terminal's and the served dock's words
- `packages/devtools/test/model/CliText.test.ts` - one assertion per UI-SPEC row, the fix clauses and the startup arities
- `packages/devtools/src/model/DockText.ts` - `subViews`, and the header comment
- `packages/devtools/src/model/WhyNotText.ts` - `headings`, and the header comment
- `packages/devtools-ui/src/state/InspectorView.ts`, `packages/devtools-ui/src/state/WhyNotView.ts` - read the moved words
- `packages/devtools/src/index.ts`, `packages/devtools/test/surface.test.ts`, `packages/devtools/test/surface.tst.ts` - the publication
- `spec/overview.md`, `spec/README.md` - the row, the extended rows, the revisions and the CCR-QD-574 row

## Decisions Made

See `key-decisions` above. None of them changes a UI-SPEC word that the spec states; the three places UI-SPEC is silent on exact wording (the singular backlog line, and the fix clause's join for `unreachable`, `malformed` and `noDiagnostics`) were decided autonomously and are recorded there and in the `CliText.test.ts` assertions that pin them.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The Why not region label was a second literal in `state/`**
- **Found during:** Task 1 (acceptance grep)
- **Issue:** `git grep -n -e '"Why not"' ... packages/devtools-ui/src/state` still printed `WHY_NOT_REGION_LABEL = "Why not"` in `WhyNotView.ts`, so the criterion could not pass with `InspectorView.ts` alone
- **Fix:** `WHY_NOT_REGION_LABEL` reads `dockText.subViews.whyNot`
- **Files modified:** `packages/devtools-ui/src/state/WhyNotView.ts`
- **Verification:** the grep prints nothing; the 78 island state and dock files pass
- **Committed in:** `c6e9eb040`

**2. [Rule 1 - House rule] Test titles carried phase decision ids**
- **Found during:** Task 3 (`node scripts/check-house-style.mjs`, `[no-planning-id]`)
- **Issue:** three `describe` titles cited `D-08`, `D-16` and similar ids that restart every phase
- **Fix:** the titles cite DVCLI-01 and DVCLI-03 instead
- **Files modified:** `packages/devtools/test/model/CliText.test.ts`
- **Verification:** `node scripts/check-house-style.mjs` reports 1221 files clean
- **Committed in:** `7f6e8b00f`

### Plan departures that are not rule fixes

- The why-not headings pin is in `packages/devtools/test/model/WhyNotText.test.ts`, not `DockText.test.ts`: the plan's file list named the latter, but the group is `whyNotText`'s and its test file already exists.
- `CliText.ts` was first committed as a skeleton with the RED test (see TDD Gate Compliance), so the RED run fails on assertions and not on an unresolved import.

---

**Total deviations:** 2 auto-fixed (1 blocking, 1 house rule), 2 departures noted
**Impact on plan:** none on scope; every UI-SPEC row is built.

## Issues Encountered

- An unrelated process printed `server pids: 87536` during the full devtools-ui run (a test fixture's own server); nothing of mine was left running.
- No existing test expectation was changed: the island's tests pass untouched, and the only edited test files gained cases (`DockText.test.ts`, `WhyNotText.test.ts`, `surface.test.ts`, `surface.tst.ts`).

## Carry notes

Nothing for a later plan that is not already in `carry-notes.txt`, except: `cliText.stateLines.disconnected` takes an `effect/Duration` (the source's backoff value), not a number of milliseconds, and `cliText.refusals.malformed` and `cliText.startup.catalogue` take core's `UntrustedRefusal["_tag"]`; plans 13 to 15 pass those types straight from the source and the decoders.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plans 13 to 15 lay out `qadi tail`, `qadi explain` and `qadi devtools` over `logLine`, `cliText`, `describeDrops`, `dockText` (verdicts, ids, subViews, trace columns), `traceText` and `whyNotText` (including `headings`) with no word of their own beyond `effect/cli` help text.
- The served dock's upstream strip and page title (`upstreamsStrip`, `upstreamsDescription`, `pageTitle`) are ready for the island plan that reads them.

## Self-Check: PASSED

Created files exist (`CliText.ts`, `CliText.test.ts`); commits `c6e9eb040`, `b196abfd9`, `6a67176f5` and `7f6e8b00f` are ancestors of HEAD; `git grep` for the moved literals in `packages/devtools-ui/src/state` and `src` prints nothing; `grep -n cliText spec/overview.md` prints the row; `pnpm vitest run --project devtools --project devtools-ui` passed (5642 tests); `pnpm test:tstyche packages/devtools`, `pnpm spec:api`, `node scripts/spec-revise.mjs --check`, `node scripts/check-dod-table.mjs` and `node scripts/check-house-style.mjs` pass; `node scripts/surface-diff.mjs compare` against the phase base shows 7 ADDED lines and no `KIND` or `ENTRY` line.

---
*Phase: QD-127-beyond-the-browser*
*Completed: 2026-12-11*
