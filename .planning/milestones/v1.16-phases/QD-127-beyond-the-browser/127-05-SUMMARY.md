---
phase: QD-127-beyond-the-browser
plan: 05
subsystem: devtools
tags: [devtools, devtools-ui, dockText, logLine, cli, terminal]

requires:
  - phase: QD-127-beyond-the-browser
    provides: plan 04's Deployment and the surface base and expected lists
provides:
  - "`logLine(entry)` and `LogLine` in @qadi/devtools: one row's cells, read once for the dock and `qadi tail`"
  - "`dockText.verdicts`, `dockText.resourceText` and `dockText.ids`: the four verdict words, the resource rule and the ids-line words, once"
  - "the island's `logRowView` as `logLine` plus its pair cue, its verdict's tone and its pair flags"
affects: [127-13 qadi tail, 127-14 qadi explain, any plan laying out a row for a terminal or an MCP answer]

actuals:
  tokens: 83000
  tasks: 3
  commits: 4

plan_head_before: 872c6616155e0a43005f3b96755a438158fa15a8
plan_head_after: 65fe8ac5f173cad938b7ef0e8e87c934932b9e61

tech-stack:
  added: []
  patterns:
    - "a word or rule the CLI also needs lives in dockText and the island re-exports it under its old name (`Words.resourceText = dockText.resourceText`)"

key-files:
  created:
    - packages/devtools/src/model/LogLine.ts
    - packages/devtools/test/model/LogLine.test.ts
  modified:
    - packages/devtools/src/index.ts
    - packages/devtools/src/model/DockText.ts
    - packages/devtools/test/model/DockText.test.ts
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts
    - packages/devtools-ui/src/state/LogRow.ts
    - packages/devtools-ui/src/state/VerdictTreatment.ts
    - packages/devtools-ui/src/state/InspectorView.ts
    - packages/devtools-ui/src/state/Words.ts
    - packages/devtools-ui/test/state/LogRow.test.ts
    - scripts/lib/typescript-server-child.mjs
    - spec/overview.md
    - spec/README.md

key-decisions:
  - "The resource rule lives in `dockText.resourceText`, not as a private model function plus an island copy: seven island views read `resourceText`, so a private move would have left two copies; no new public name is needed"
  - "`LogLine.verdict` is the closed `Verdict` (the four values an entry can have); the island maps it to its tone through `displayOfVerdict` and `treatmentOf`"
  - "Inspector.tsx is unchanged: its ids line already paints `headerLines`' parts, whose words now come from `dockText.ids`, so the DOM is byte for byte the old one"

patterns-established:
  - "a gate's source-scan child runs with an explicit `maxBuffer`, so a scan whose JSON passes 1 MiB is read and not SIGTERMed"

requirements-completed: [DVCLI-01, DVCLI-02]

coverage:
  - id: D1
    description: "`logLine` answers a timeline row's sixteen cells once, in the dock's words, for a decision, a failure and an unattached outcome"
    requirement: DVCLI-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/LogLine.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "The island's cells equal `logLine`'s for every fixture of LogRow.test.ts and the dock renders as before"
    requirement: DVCLI-01
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/state/LogRow.test.ts#a log row's cells are the model's, read once"
        status: pass
      - kind: integration
        ref: "pnpm vitest run --project devtools-ui packages/devtools-ui/test (160 files, 2213 tests)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The verdict labels, the resource rule and the ids-line words exist once, in dockText, and no label is a literal in state/"
    requirement: DVCLI-02
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/DockText.test.ts#a row's verdict labels and ids words"
        status: pass
      - kind: other
        ref: "git grep -n -e '\"ALLOW\"' -e '\"DENY\"' -e '\"NO DECISION\"' -e '\"ERROR\"' -- packages/devtools-ui/src/state (prints nothing)"
        status: pass
    human_judgment: false
  - id: D4
    description: "logLine and LogLine are public: overview row, value pin, type pin, and the surface moved only by expected names"
    requirement: DVCLI-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/surface.test.ts; pnpm test:tstyche packages/devtools"
        status: pass
      - kind: other
        ref: "node scripts/surface-diff.mjs compare 127-surface-base.json (ADDED lines are all in 127-surface-expected.txt)"
        status: pass
    human_judgment: false

duration: 11min
completed: 2026-12-11
status: complete
---

# Phase QD-127 Plan 05: One reading of a log row Summary

**`logLine(entry)` in `@qadi/devtools` reads a row's cells once, with the verdict labels, the resource rule and the ids-line words in `dockText`, and the island's `logRowView` is now that plus its pair cue, tone and pair flags.**

## Performance

- **Duration:** about 11 min (start not recorded at launch; estimated from the first and last commit stamps)
- **Completed:** 2026-12-11T00:19:00Z
- **Tasks:** 3 (1 tracer, 2 auto)
- **Files modified:** 15

## Accomplishments

- `packages/devtools/src/model/LogLine.ts`: `logLine` and `LogLine` (key, at, environment, subject, action, resource, erased, verdict, verdictLabel, duration, evaluationId, traceId, spanId, policy, erasedDetail, ids). Record text passes through unchanged; escaping is the terminal's job (T-127-47).
- `dockText` gains `verdicts` (`ALLOW`, `DENY`, `ERROR`, `NO DECISION`, a mapped type over `Verdict`), `resourceText` and `ids` (`evaluation`, `trace`, `span`, ` · `, `erased:`). `VerdictTreatment.ts`, `InspectorView.ts`, `LogRow.ts` and `Words.ts` read them; the island's other views still import `resourceText` from `Words.ts`, now an alias.
- Tracer verified end to end: a recorded denial through `logLine` equals the expected cells, and every fixture of `LogRow.test.ts` gives cells equal to `logLine`'s on all shared fields.
- Publication: `surface.test.ts` value list, `surface.tst.ts` key and signature pin, overview Rev 1.272 and README Rev 1.637 (CCR-QD-574 amended). The partial surface compare printed only `Deployment`, `LogLine`, `logLine`, `WhyNotRouteOptions` and `whyNotRoute`, all in `127-surface-expected.txt`, and no `REMOVED`, `CHANGED`, `KIND` or `ENTRY` line.

No literal remains in `packages/devtools-ui/src/state`: `git grep` for `"ALLOW"`, `"DENY"`, `"NO DECISION"` and `"ERROR"` prints nothing, and the ids words (`"evaluation"`, `"trace"`, `"span"`, `" · "`) are read from `dockText.ids` in `InspectorView.ts` and `LogRow.ts`'s `idDescription`; the remaining `"trace"` strings in `state/` are the unrelated `SubView` name.

## Task Commits

1. **Task 1: one row end to end (tracer)** - `98e85ff5f` (feat). It carries the `dockText` groups `logLine` reads, since the model could not compile without them.
2. **Task 2: the labels and the ids words move into dockText, the island reads them** - `750a17355` (refactor)
3. **Task 3: publish logLine and LogLine** - `51e97f031` (test)
4. **Rule 3 fix: the source-scan child's buffer** - `65fe8ac5f` (fix)

**Plan metadata:** the docs commit that carries this file.

## Files Created/Modified

See the frontmatter. `Inspector.tsx`, listed in the plan's files, needed no edit.

## Decisions Made

- The resource rule is `dockText.resourceText`. The plan's own condition ("loses `resourceText` if nothing else reads it") was false: `WhoCanView`, `ChangesSession`, `DiffView`, `ReplayView`, `GuardsView`, `SandboxView` and `MatrixGrid` read it. A private model copy would have been the second copy the prohibition names, and publishing a new `resourceText` export would have moved the surface by a name `127-surface-expected.txt` does not list. A `dockText` member is the pattern `DockText.ts`'s header states (the island re-exports each under the name its panels already use) and adds no public name.
- `idDescription` (the `trace {id} · span {id}` cell description) keeps its own join in `LogRow.ts`, reading the words from `dockText.ids`; `LogLine.ids` joins the same parts with the evaluation first. The words exist once; the two joins are three lines each over different inputs.
- `dockText.ids.erased` (`erased:`) is added as the plan says, and nothing reads it yet: the terminal's ids line (plan 13) is its reader.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The named-barrel scan child was SIGTERMed by `execFileSync`'s 1 MiB buffer**
- **Found during:** Task 2 verification (`node scripts/check-house-style.mjs`)
- **Issue:** the scan's JSON, planted violations included, sat about 1,048,500 bytes; the two barrel lines Task 1 added to `packages/devtools/src/index.ts` pushed it past `execFileSync`'s default `maxBuffer`, so the child was killed with its answer already printed and gate 4 failed with "killed by SIGTERM". It also failed under host load at first, which hid the cause.
- **Fix:** `maxBuffer: 64 * 1024 * 1024` in `runTypescriptChild`, with a one-line reason.
- **Files modified:** `scripts/lib/typescript-server-child.mjs`
- **Verification:** `node scripts/check-house-style.mjs` prints `1219 file(s) clean`.
- **Committed in:** `65fe8ac5f`

**2. [Rule 3 - Blocking] `surface.tst.ts` needed local type imports for `LogLine` and `Verdict`**
- **Found during:** Task 3 (tstyche reported `Cannot find name`)
- **Fix:** two `type` entries in the file's import list, beside the names that file already imports. No expectation changed.
- **Committed in:** `51e97f031`

**Total deviations:** 2 auto-fixed (both Rule 3). **Impact on plan:** none on scope; the first fix is a shared script every later plan that adds a barrel line would have hit.

### Test expectations

- No existing expectation changed. `LogRow.test.ts`, `DockText.test.ts`, `surface.test.ts` and `surface.tst.ts` gained additive cases only; this plan's closed-union additions (`logLine`, `LogLine` in the surface pins) are the additive pins the phase expects (owner-approved expectation change, standing item (8)).

## Issues Encountered

- The host's load average was 60 to 90 for the first runs, and the barrel scan failed twice before its real cause (the buffer) was found by running the scan on the real barrels directly.

## Known Stubs

None. `dockText.ids.erased` is unread until plan 13 and is a word, not a stub.

## Threat Flags

None. T-127-47 (the dock and the terminal reading one row two ways) is mitigated by the single `logLine`, the equality test over every island fixture, and no verdict label left in `state/`.

## Verification run

- `pnpm vitest run --project devtools --maxWorkers=6`: 195 files, 3398 tests pass (3 skipped files are pre-existing).
- `pnpm vitest run --project devtools-ui --maxWorkers=6 packages/devtools-ui/test`: 160 files, 2213 tests pass, so the dock renders as before.
- `pnpm typecheck`, `pnpm build`, `pnpm test:tstyche packages/devtools` (both passes), `pnpm spec:api`, `pnpm circular`, `node scripts/check-house-style.mjs`, `node scripts/spec-revise.mjs --check`, `node scripts/check-dod-table.mjs` (gate 11), `node scripts/check-mutation-files.mjs` pass; `oxlint` reports only warnings in files this plan did not touch.
- Not run: gate 14 (`node scripts/check-package-install.mjs`), `bash spec/scripts/verify-traceability.sh --strict`, and the Stryker runs. `LogLine.ts` is not yet in `stryker.devtools.mjs`'s `mutate` list (127-PATTERNS.md assigns that row to a later plan); `LogRow.ts` and `VerdictTreatment.ts` sit under `stryker.devtools-ui.mjs` only if its list names them, and no mutation run was made.

## Notes for later plans

- Plan 13 (`qadi tail`): `logLine(entry)` is the line's source; `ids` is the dim ids line without the `erased:` part, and `dockText.ids.erased` is the prefix for it. `at` is epoch milliseconds, unformatted.
- Any plan adding lines to a barrel: the named-barrel scan no longer depends on a 1 MiB buffer (this plan's fix); an earlier checkout of `scripts/lib/typescript-server-child.mjs` would fail gate 4 again.
- Plan 07 or whichever adds `causedBy` to `LogRowView` extends `Omit<LogLine, "verdict">`, so it adds a field to the island's interface and reads the model's `causedBy`.

## Next Phase Readiness

Ready for plan 06.

## Self-Check: PASSED

- `packages/devtools/src/model/LogLine.ts` and `packages/devtools/test/model/LogLine.test.ts` exist.
- Commits `98e85ff5f`, `750a17355`, `51e97f031` and `65fe8ac5f` are ancestors of HEAD.
- Acceptance criteria: `grep -n "logLine" packages/devtools-ui/src/state/LogRow.ts` prints the import and the spread; `git grep` for the four labels in `packages/devtools-ui/src/state` prints nothing; `grep -n "logLine" spec/overview.md` prints the row.

---
*Phase: QD-127-beyond-the-browser*
*Completed: 2026-12-11*
