---
phase: QD-125-policy-work
plan: 19
subsystem: devtools
tags: [devtools, policy-diff, explorer, dock-model, bounds, public-surface]
status: complete

requires:
  - phase: QD-125-policy-work
    provides: "makePolicyDiffSession, PolicyDiffState, DiffBase, DiffResult, QuestionSources, policyDiffText (plan 18); policyDiff, policyDiffPlan, DiffLimit, AffectedSubject (plans 14 to 16); the pin session (plans 04 to 06)"
provides:
  - "ExplorerView.Diff and the explorer snapshot's diffAvailable, with the refusal and the return to Tree"
  - "DockModel.policyDiff, built over the explorer, rail, Simulator, pins, timeline, the model's one grant store and its nextFrame"
  - "ModelStoreName.policyDiff and the BoundsKey.diffCandidates row: Ring { capacity: 500, occupancy }"
  - "The policy diff's names public in the @qadi/devtools root: 21 names in three barrel groups, four overview rows (revision 1.242)"
  - "policyNameOf (Catalogue.ts): the one reading of a policy's name, shared by the explorer and the diff session"
affects: [125-20, 125-21, 125-22, 125-32]

requirements-completed: []

actuals:
  tokens: 44800
  tasks: 3
  commits: 3
plan_head_before: 3293ea5fa8c12cf2b78b3f2d871935831f7a90f2
plan_head_after: e9c7d067b5320aafb944d09994834cb6c38aa9c3

tech-stack:
  added: []
  patterns:
    - "Availability of a view is the explorer's: it already holds the sightings, so the diff session reads it without a cycle and the view returns to Tree from build(), the one place a snapshot is made"
    - "A bounds occupancy is a pure function of the store's state through an exhaustive Match, so a new state is a compile error"

key-files:
  created:
    - packages/devtools/test/model/DockModel.diff.test.ts
  modified:
    - packages/devtools/src/model/ExplorerSession.ts
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools/src/model/ModelBounds.ts
    - packages/devtools/src/model/Catalogue.ts
    - packages/devtools/src/model/PolicyDiffSession.ts
    - packages/devtools/src/index.ts
    - packages/devtools/test/model/ExplorerSession.test.ts
    - packages/devtools/test/model/ModelBounds.test.ts
    - packages/devtools/test/model/DockModel.test.ts
    - packages/devtools/test/model/DockModel.listeners.test.ts
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts
    - spec/overview.md
    - spec/decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md
    - .planning/phases/QD-125-policy-work/125-surface-expected.txt
    - .planning/phases/QD-125-policy-work/125-surface-expected-stopped.txt

key-decisions:
  - "diffAvailable lives on the Showing snapshot only (an Empty explorer has no view); setView(\"Diff\") on an Empty or unavailable explorer is a silent no-op and notifies nothing"
  - "The explorer takes the catalogue's declared policies as an optional init thunk (the model passes held.catalogue?.policies), so it names a policy exactly as the diff session does; the name reading moved to Catalogue.ts policyNameOf and the diff session now calls it"
  - "A policy's revisions are sightings of one name with another hash; a declared name maps to one policy, so in practice only a labeled root has revisions"
  - "StructuralChange is a type, not a value: it is an interface with no constructor, so it moves to the type group and the pre-stated surface says (type)"
  - "The bounds row reports what the diff holds: the plan's candidates while Planned or Running, the evaluated count of a Done reading, the finished count of a Cancelled one, and 0 otherwise"

patterns-established:
  - "A store added to the model needs its ModelStoreName row in the same commit as its member: the model does not compile without it"

coverage:
  - id: D1
    description: "The Diff view end to end in the model: a draft and a pin it lets in, setView Diff, run, Done with one widening, and dropping the draft returns the view to Tree and the session to Unavailable"
    requirement: DVPOL-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/DockModel.diff.test.ts#a draft with a pin it lets in: Diff is offered, the run reads one widening, and dropping the draft returns the view to Tree"
        status: pass
    human_judgment: false
  - id: D2
    description: "diffAvailable is true exactly while a draft is held or a labeled policy has another revision among the sightings; Diff is refused otherwise and the view returns to Tree when it stops being available (any sequence of commands included)"
    requirement: DVPOL-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/ExplorerSession.test.ts#the Diff view (ADR-QD-247) (5 tests) and any sequence of commands"
        status: pass
    human_judgment: false
  - id: D3
    description: "The policy diff's bound is reported like every other store: Ring 500 with the plan's 30 candidates while planned, 0 while unavailable"
    requirement: DVPOL-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/ModelBounds.test.ts#DVMOD-03 the policy diff row is a ring of the question bound"
        status: pass
    human_judgment: false
  - id: D4
    description: "The diff's names are public as stated; the compare against 125-surface-base.json prints only expected ADDED lines"
    requirement: DVPOL-03
    verification:
      - kind: other
        ref: "node scripts/surface-diff.mjs compare: 50 ADDED, 0 REMOVED, 0 CHANGED, comm against 125-surface-expected.txt empty (125-19-compare.txt in the scratchpad)"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/surface.test.ts and surface.tst.ts (tstyche 134 tests)"
        status: pass
    human_judgment: false

duration: 25min
completed: 2026-12-09
---

# Phase 125 Plan 19: The diff joins the model Summary

**The explorer's third view `Diff`, offered only while a draft is held or a labeled policy has another revision, the model's `policyDiff` member with its Ring-500 bounds row, and the diff's 21 names public from the `@qadi/devtools` root.**

## Performance

- **Duration:** 25 min
- **Completed:** 2026-12-09
- **Tasks:** 3 (one tracer, two auto)
- **Files modified:** 17 (1 created)

## Accomplishments

- `ExplorerView` is `"Tree" | "Json" | "Diff"`; the `Showing` snapshot carries `diffAvailable`; `setView("Diff")` does nothing (and notifies nothing) while it is false, and `build()` returns a `Diff` view to `Tree` when it becomes false (the draft dropped, the second revision evicted from the rail).
- `makeDockModel` builds `policyDiff` after the explorer, pins and Simulator, over the rail, the timeline, `remediesGrant` (the model's one grant store, so a result is dropped with the grant, T-125-59), the catalogue's declared policies and the model's `nextFrame`; it is a member of `DockModel` and a parent of the derived `bounds` store.
- `ModelStoreName.policyDiff` and `BoundsKey.diffCandidates`: `Ring { capacity: DIFF_QUESTION_BOUND (500), occupancy }`, occupancy being the plan's candidates while `Planned` or `Running`, the evaluated count of a `Done` reading and the finished count of a `Cancelled` one (T-125-60).
- Barrel groups for `PolicyDiff.ts`, `PolicyDiffSession.ts` and `PolicyDiffText.ts`, four `spec/overview.md` rows (revision 1.242), the surface value list and type pins (`PolicyDiff["_tag"]`, `DiffLimit["_tag"]`, `AffectedSubject["_tag"]`, `StructuralChange["change"]`, `PolicyDiffState["_tag"]`, `ExplorerView`, `DockModel["policyDiff"]`).
- The tracer's `<verify>` was re-run end to end before the expansion tasks: passed (`⚡ Tracer verified end-to-end — expanding`).

## Task Commits

1. **Task 1: the Diff view end to end (tracer)** - `2fc81d0b8` (feat)
2. **Task 2: the bounds row's test** - `42739a48b` (test)
3. **Task 3: the diff's names public** - `e9c7d067b` (feat)

## Owner-approved expectation changes

Every pre-phase line this plan changed, with its approval group (125-CONTEXT.md `<specifics>`, 2026-12-08):

| Line | Group |
| ---- | ----- |
| `ExplorerSession.test.ts`: the `setView` command's `view` type and its arbitrary gain `"Diff"`, and the property gains the check that `diffAvailable` is exactly a held draft there | (1) the explorer's views |
| `surface.tst.ts`: `ExplorerView` pinned as `"Tree" \| "Json" \| "Diff"` (new pin, the name was only re-exported) | (1) |
| `ModelBounds.test.ts`: `ROW_NAMES` gains `policyDiff`; the two full-record `deepStrictEqual`s gain `policyDiff: noDiffRow` | (2) store-name pins |
| `DockModel.test.ts`: the members-with-`subscribe` list gains `policyDiff` | (2) |
| `DockModel.listeners.test.ts`: `storeNames`, `storesOf` and DL16's `heard` record gain `policyDiff` (0 listeners on a configure) | (2) |
| `surface.tst.ts`: the `keyof ModelBounds` union gains `"policyDiff"` | (2) |
| `surface.test.ts`: `ROOT_VALUES` gains `AffectedSubject`, `DiffBase`, `DiffLimit`, `PolicyDiff`, `PolicyDiffState`, `policyDiff`, `policyDiffPlan`, `policyDiffText` | the phase's pre-stated surface (ADR-QD-247 Surface), an addition and no changed expectation |

No other pre-phase expectation changed. No test written earlier in this phase was changed.

## Decisions Made

See `key-decisions`. In short: the explorer owns availability (it already holds the sightings); the name reading is shared (`policyNameOf`); a declared name cannot have two revisions (it maps to one policy), so `Compare with` is in practice a labeled-root feature; `StructuralChange` is type-only.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The bounds row's source landed with Task 1**
- **Found during:** Task 1
- **Issue:** adding `policyDiff` to `DockModel` does not compile until `ModelStoreName` has the row (the `bounds` compute is typed against every store member), so Task 2's source change could not follow Task 1. Task 1 also carries the store-name pins, so no commit is red.
- **Fix:** `ModelBounds.ts` (union member, `diffCandidates`, the row), the bounds parent and the four store-name pins are in `2fc81d0b8`; Task 2's commit `42739a48b` holds the bounds test (a planned diff of 30 questions reads `Ring { capacity: 500, occupancy: 30 }`, `Unavailable` reads 0, and dropping the draft returns it to 0).

**2. [Rule 1 - Correctness] Occupancy is not "else 0" for a held result**
- **Found during:** Task 2
- **Issue:** the plan states occupancy as the current plan's candidates else 0, which would report a `Done` or `Cancelled` diff (rows held) as empty.
- **Fix:** `Done` reports `diff.evaluated`, `Cancelled` its partial's `evaluated` or the finished count, and the other states 0. `Unavailable` reads 0 as the plan's test requires.

**3. [Rule 3 - Blocking] The explorer needed the catalogue's names**
- **Found during:** Task 1
- **Issue:** "the shown policy's name has a sighting with another hash" needs the declared names the diff session uses, and the explorer had no source for them.
- **Fix:** an optional `declared` thunk in `ExplorerSessionInit`, passed by the model (`held.catalogue?.policies`), and `policyNameOf` in `Catalogue.ts`, which `PolicyDiffSession` now calls instead of its own copy. `PinSession`'s `declaredName` (declared only, no `labeled` fallback) is a different reading and was left alone.

**4. [Rule 3 - Blocking] StructuralChange and seven further names in the surface**
- **Found during:** Task 3
- **Issue:** `StructuralChange` is an interface, so the plan's value group cannot hold it (`verbatimModuleSyntax`); the island needs `DiffBase`, `DiffResult`, `QuestionSources`, `DiffCounts`, `LeadParts`, `QuestionParts` and `NodeLabels` (plan 18's note).
- **Fix:** `StructuralChange` is in the type group; the seven are barrel names, overview rows and surface pins; `125-surface-expected.txt` (71), `125-surface-expected-stopped.txt` (59) and ADR-QD-247's Surface (revision 1.4, citing CCR-QD-562, which has its README row) were edited together. `KnownOrigin` and `PolicyDiffOptions` stay unpublished (not in the pre-stated surface, and no public signature needs naming them).

**5. [Rule 3 - Blocking] The plan's surface compare redirects only stdout**
- **Found during:** Task 3
- **Issue:** `surface-diff.mjs compare` writes its report to stderr and exits 1 on any difference, so the plan's `> file` verify passes whatever changed (carry note from 125-05).
- **Fix:** ran it with `> file 2>&1` and checked the ADDED, REMOVED and CHANGED lines and the `comm` on that text.

### Surface compare

`node scripts/surface-diff.mjs compare 125-surface-base.json <final snapshot>`: 50 `ADDED @qadi/devtools` lines (the pins, the export and the diff so far), no `REMOVED`, no `CHANGED`, and `comm` against `125-surface-expected.txt` empty. It names `policyDiff (value)` and `PolicyDiffState (both)`. The report is `/private/tmp/claude-502/s/148556760093/scratchpad/p125/125-19-compare.txt`.

**Total deviations:** 5 auto-fixed (1 correctness, 4 blocking). **Impact:** none on scope; two source/spec files outside `files_modified` were touched (`Catalogue.ts`, `PolicyDiffSession.ts`, `DockModel.listeners.test.ts` beyond its listed role, ADR-QD-247 and the two expected files).

## Notes for later plans

- `packages/devtools-ui/src/dock/panels/PolicyExplorer.tsx` still toggles `Tree`/`Json` and reads `snapshot.view === "Json"`; a `Diff` view renders the tree there until plan 20/21 builds the `Tree | JSON | Diff` segment (owner-approved change 6). The segment must disable `Diff` on `!snapshot.diffAvailable` (the model refuses it anyway).
- `diffAvailable` exists on the `Showing` snapshot only. A declared name maps to one policy, so a name has revisions only through a labeled root; `DiffBase.Revisions` and `compareWith` are in practice a labeled-root feature.
- `model.policyDiff` publishes nothing on a configure that moves no input (DL16 pins 0).
- Plan 32 (spec): BEH-QD-700 and BEH-QD-926 store lists go from 18 stores / 23 bound rows to 19 stores / 24 (`policyDiff` Ring 500); the overview's `DockModel` row now lists `pins` and `policyDiff`, which the spec behaviours still omit.
- Surface: both expected files now hold 71 / 59 lines; later plans' own names (impact replay, coverage) are already in them.

## Known Stubs

None.

## Threat Flags

None. T-125-59 holds by construction (the session reads the model's `remediesGrant`, which a test of plan 18 and the model's tracer exercise); T-125-60 is the new bounds row.

## Self-Check: PASSED

- `packages/devtools/test/model/DockModel.diff.test.ts` exists; commits `2fc81d0b8`, `42739a48b`, `e9c7d067b` are ancestors of HEAD.
- Plan `<verification>`: `pnpm vitest run --project devtools --maxWorkers=6 packages/devtools/test` (all files green), `pnpm test:tstyche packages/devtools` (134 tests), `pnpm exec tsc -b packages/devtools`, `pnpm exec tsc -p tsconfig.test.json --noEmit` (0 errors), `node scripts/check-house-style.mjs` (1032 files clean), `pnpm spec:api` (1262 exports documented), `pnpm spec:gates`, `pnpm build`; the devtools-ui project (111 files, 1541 tests) is green.
- Acceptance: `grep -n "policyDiff" packages/devtools/src/model/ModelBounds.ts` prints the union member (line 80) and the row (line 143).
