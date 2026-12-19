---
phase: QD-121-model
plan: 20
subsystem: spec-and-release-records
tags: [spec, traceability, changesets, upgrade-guide, surface, merge-gate, dvmod-01, dvmod-02, dvmod-03, dvmod-04, dvmod-05, dvmod-06, dvmod-07, dvmod-08, dvdata-07]

requires:
  - phase: QD-121-model
    provides: "the gate registry contract in core, Effect UI registration and hydration counts, the incremental timeline, frame batching, the drop ledger, the bounds store, the interval bound, the public model and the agreement corpus (plans 01 to 19)"
provides:
  - "BEH-QD-918 to BEH-QD-932 and INV-QD-474, INV-QD-475, each traced to the tests that pin it"
  - "BEH-QD-217, 233, 581, 582, 584, 585, 692 and 700 restated for core's registry, gateKeyOf and thirteen stores"
  - "ADR-QD-241 as-built amendment (Rev 1.2) and the CCR-QD-539 row"
  - "Four new changesets (core minor, react minor Breaking, devtools minor Breaking, effect-ui minor), six pending ones corrected, five 0.13 upgrade sections"
  - "A surface compare that equals a list written before it ran, and a green pnpm check:pr"
affects: [Phase 122, Phase 124 why-not, Phase 125 impact replay, Phase 126 matrix and who-can and view-as]

requirements-completed: [DVMOD-01, DVMOD-02, DVMOD-03, DVMOD-04, DVMOD-05, DVMOD-06, DVMOD-07, DVMOD-08, DVDATA-07]

actuals:
  tokens: 178000
  tasks: 3
  commits: 3

plan_head_before: 66d4fe982b5b2ffb23966428022d7d4bf16cae13
plan_head_after: f4499f949133d0fbf88bc2f74f59ca77b763d4b7

tech-stack:
  added: []
  patterns:
    - "A surface comparison is decided against a list written before the compare ran, in the compare's own line format"
    - "A behaviour records where the code is more exact than the decision's first wording, in a dated amendment, and not by rewriting the decision"

key-files:
  created:
    - .changeset/core-gate-registry-contract.md
    - .changeset/react-gate-registry-is-cores.md
    - .changeset/devtools-model-is-public-and-counts-its-drops.md
    - .changeset/effect-ui-gates-register-and-hydration-counts.md
    - .planning/phases/QD-121-model/121-surface-expected.txt
    - .planning/phases/QD-121-model/121-surface-close.json
    - .planning/phases/QD-121-model/121-surface-compare.txt
  modified:
    - spec/behaviors/27-devtools-timeline.md
    - spec/behaviors/28-devtools-screens.md
    - spec/behaviors/35-effect-ui.md
    - spec/behaviors/09-react.md
    - spec/behaviors/19-hydration.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/README.md
    - spec/decisions/241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md
    - apps/website/src/content/docs/docs/reference/upgrading.md
    - AGENTS.md

key-decisions:
  - "ADR-QD-241 is amended by a dated as-built section and not rewritten: eight places where the code is more exact than its first wording (the batch is folded in arrival order and not sorted first; the flusher is per read; the bounds union is written out; the ledger is a difference; 29 public names; five interval sites; the agreement corpus; the two invariants)"
  - "BEH-QD-930 states the 29 public type names by the walk of the members' types, with the thirteen beyond the decision's starting list named, so the surface compare and the behaviour agree"
  - "Two earlier upgrade fences that named removed or reshaped types (the dock's gates example, the timeline-store wrapper) are updated in place, because the website examples gate compiles them"

duration: not measured (the plan ran across a context reset)
completed: 2026-12-05
status: complete

coverage:
  - id: D1
    description: "BEH-QD-918 to BEH-QD-932 and INV-QD-474, INV-QD-475 exist and each cites tests that exist"
    requirement: DVMOD-01
    verification:
      - kind: other
        ref: "bash spec/scripts/verify-traceability.sh --strict (21 pass, 0 fail, 0 skip); node scripts/check-doc-examples.mjs (126 blocks compile); node scripts/check-house-style.mjs clean; every cited packages/ path exists"
        status: pass
    human_judgment: false
  - id: D2
    description: "No pending changeset names a removed export, and the breaking ones lead with Breaking."
    requirement: DVMOD-04
    verification:
      - kind: other
        ref: "git grep -n -e GateRegistryLike -e page_state_refusals -- .changeset prints nothing"
        status: pass
    human_judgment: false
  - id: D3
    description: "The public surface differs from the phase base by exactly the pre-stated list"
    requirement: DVMOD-04
    verification:
      - kind: other
        ref: "sort 121-surface-expected.txt | diff - 121-surface-compare.txt is empty (60 lines)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The merge gate minus mutation is green"
    requirement: DVMOD-08
    verification:
      - kind: other
        ref: "bash -c 'pnpm spec:verify:strict && pnpm check:pr' < /dev/null exits 0 (19 of 20 steps; mutation runs on release PRs)"
        status: pass
    human_judgment: false
---

# Phase QD-121 Plan 20: Records last Summary

**Fifteen behaviours and two invariants state the model phase and trace to their tests, the four changesets and five upgrade sections announce its breaking changes, the public surface equals a list written before it was measured, and `pnpm check:pr` is green.**

## Performance

- **Duration:** not measured; the plan ran across a context reset
- **Completed:** 2026-12-05
- **Tasks:** 3
- **Files:** 7 created, 11 modified (plus the nine spec revisions)

## Accomplishments

- **The behaviours.** BEH-QD-918 to BEH-QD-920 (the registry contract, the one key, the dock's groups and flags), BEH-QD-921 and BEH-QD-922 (Effect UI registers and counts), BEH-QD-923 to BEH-QD-925 (a batch is one fold, the pair index, frame batching), BEH-QD-926 (the bounds store), BEH-QD-927 and BEH-QD-928 (the drop ledger and its total), BEH-QD-929 (the interval bound), BEH-QD-930 and BEH-QD-931 (the public model and the lens's reach) and BEH-QD-932 (the agreement corpus). INV-QD-474 holds the key and INV-QD-475 the drop total.
- **Restatements.** BEH-QD-217 and BEH-QD-233 say a group is `gateKeyOf`'s and not `Equal.equals`'s; BEH-QD-700 lists thirteen stores; BEH-QD-581, 582, 584, 585 and 692 and the react chapter's BEH-QD-702, 793 and 900 name core's registry. INV-QD-451's statement names the declared policies. 19-hydration.md's count reads eleven.
- **The decision record.** ADR-QD-241 Rev 1.2 carries an as-built amendment of eight points; the plan-08 mechanism amendment of ADR-QD-240 (Rev 1.1) was already present and is unchanged, so that item of the plan is not applicable.
- **Release records.** Four new changesets, six pending ones corrected (no `GateRegistryLike` and no `page_state_refusals` remain), five `## 0.13:` upgrade sections, and AGENTS.md's registry bullet and a section 13a bullet for `effect-ui-hydration-counts`. No budget table moved in this plan, so no budget edit was needed.

## Surface compare

`121-surface-expected.txt` (60 lines) was written from the decisions and the declarations before `pnpm build` and the compare ran. `sort 121-surface-expected.txt | diff - 121-surface-compare.txt` is empty. The compare is 1069 exports in the base and 1113 at close.

| Package | Lines | What |
| ------- | ----- | ---- |
| `@qadi/core` | 11 added | `makeGateRegistry`, `gateWriterFor`, `gateKeyOf` (values), `GatePolicy` (both), and the types `GateBinding`, `GateHandle`, `GateInstance`, `GateKind`, `GateRegistry`, `GateRegistryOptions`, `GateWriter` |
| `@qadi/react` | 6 removed | `makeGateRegistry` (value) and the types `GateInstance`, `GateKind`, `GateRegistry`, `GateRegistryOptions`, `GateRenderState` |
| `@qadi/devtools` | 2 removed | `GateInstanceLike`, `GateRegistryLike` |
| `@qadi/devtools` | 41 added | 29 types the model's members name, `TimelineFeedOptions`, `DropLedger` and `ModelBounds` (types); `DropTotal`, `GatesView`, `LensSnapshot`, `QuestionsView` and `StoreBound` (both); `makeDockModel`, `pickedOf`, `isPicking`, `dropTotal`, `describeDrops`, `MIN_INTERVAL_MILLIS` and `MAX_INTERVAL_MILLIS` (values) |

No kind changed (no `KIND` line), no package outside these three differs, and no `version` line or `pnpm-lock.yaml` line changed against the phase base.

## Phase 120 re-verified

`pnpm vitest run --project devtools` on `Source.test.ts`, `StreamSource.test.ts` and `TimelineFeed.test.ts`: 3 files, 139 tests, all green. Against 120-VERIFICATION:

| Truth | Result |
| ----- | ------ |
| 5, `StreamSource.ts`: headers run per attempt and never in the URL, `statusClass` classifies Served, Retried and Refused, a 2xx that is not `text/event-stream` is `Refused`, full-jitter backoff capped at 30 s, `last-event-id` from the second attempt, the wait resets after a delivered frame | Holds. `StreamSource.ts` and `Source.ts` have no diff against the phase base. |
| 5, `Source.ts`: `mergeSources` concatenates its parts' connections, `sourceFromRecords` | Holds, no diff. |
| `TimelineFeed.ts` (the read that consumes a source's state and gaps) | Changed by named decisions of this phase, ADR-QD-241 points 3, 4 and 7 (a backlog and a live chunk are folded by `acceptMany`, an injected frame paces live delivery, the ledger reads a source's two stages after the backlog and each chunk). A source's `dropped` and `connection` are still carried unchanged, and its tests pass with only the approved rows below edited. |
| Truths 1 to 4 (denial lines, record ids and wire version 1, redaction at delivery, re-authorization and CORS) | Not touched by this plan or by the model phase; their files have no diff against the base of this phase. |

## Expectation changes

Only owner-approved rows changed an existing expectation in this phase; each is recorded with its old and new value in the summary of the plan that made it. This plan edited none. For the record, the rows across the phase are:

| Plan | Row | File and title | Old | New |
| ---- | --- | -------------- | --- | --- |
| 04 | 3, 4, 5, 6, 14 | react `GateWriter.reconcile`, `DecisionOutcome.tst`, `DeveloperSignals`, `surface`, `GateRegistry.store`, `DeveloperSignalReporters` | the registry's names in react, the `GateRenderState` pin, the `makeGateRegistry` signal rows | removed or typed over core; the moved cases live in core (plan 03) |
| 05 | 13, 17 | `gate-instances.steps.test.ts`, `dock-wiring.test.tsx`, `check-package-install.mjs` | a bare policy in the expected instance, `GateRegistryLike`, `kind: "Guard"` | `GatePolicy.Body`, core's `GateRegistry`, `kind: "Can"` with `binding: "react"` |
| 06 | 1, 2, 13, 17 | the devtools gate fixtures and skewed states | `GateInstanceLike` fixtures and literal skewed states | `GateInstance` fixtures and `skewedState`, every assertion kept |
| 07 | 1, 2 | `Gates.test.ts`, `Gates.join.characterisation.test.ts` | `instancesAsking(groups, policy, resource)`, "because equality is structural" | `instancesAsking(groups, key)`, "because the key is the policy's reference identity"; the 48 join rows unchanged |
| 09 | 11, 16 | `PageState.test.ts`, the hydration metric, bucket and conformance tests | `pageStateRefusalsTotal` by tag; nine reasons | `hydrationDroppedTotal` by reason; eleven reasons |
| 12 | 8, 10 | `TimelineFeed.listeners` LF1, `TimelineFeed` TF9, `DockModel.listeners` DL20 | `["r1"]`, `["a1", "b"]`, `["r1"]` | `["r1", "r2"]`, `["a1", "a2", "a3", "b"]`, `["r1", "r2"]` (a backlog publishes once) |
| 13 | 9 | `TimelineFeed.listeners` LF2 | `["r1"]` | `["r1", "r2"]` (a live chunk publishes once) |
| 15, 16 | 7 | `DockModel.test.ts` and `DockModel.listeners.test.ts` store lists | eleven stores | thirteen: `drops` and `bounds` |
| 11, 18 | shape only | `DockSession.test.ts`, `surface.test.ts`, `surface.tst.ts` | the old call shapes and 63 value names | the rows argument; 69 names; no compared value moved |

## Task Commits

1. **Task 1: the spec records the phase (tracer)** - `a447a258` (docs)
2. **Task 2: changesets, upgrade notes and the registry rules** - `b52681e9` (docs)
3. **Task 3: the surface is what the decisions stated** - `f4499f94` (docs)

**Plan metadata:** recorded by the docs commit that follows this file.

## Files Created/Modified

See `key-files`. The spec revisions: 27-devtools-timeline 1.23, 28-devtools-screens 1.92, 35-effect-ui 1.33, 09-react 3.41, 19-hydration 1.63, invariants 1.285, traceability 1.457, README 1.574, ADR-QD-241 1.2.

## Decisions Made

See `key-decisions`. The traceability matrix gained 15 behaviour rows, 2 invariant rows and 26 test-file rows (the oracle, agreement and bench files included).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Two earlier upgrade fences no longer compiled**
- **Found during:** Task 2 (`node scripts/check-website-doc-examples.mjs`)
- **Issue:** The dock section's example imported `GateRegistryLike`, and the timeline-store wrapper in "a timeline store owns its capacity" built a `TimelineStore` without the four members this release adds.
- **Fix:** The dock example reads `GateRegistry` from `@qadi/core`; the wrapper forwards `paired`, `pairCount`, `acceptMany` and `lost`, with a link to the new section.
- **Files modified:** `apps/website/src/content/docs/docs/reference/upgrading.md`
- **Commit:** `b52681e9`

**2. [Rule 1 - Bug] Two spec sentences named gate 14 without its script**
- **Found during:** Task 3 (`pnpm spec:gates`, `check-dod-table.mjs`)
- **Issue:** BEH-QD-929 and BEH-QD-930 said "gate 14" with no command, which the definition-of-done table check refuses.
- **Fix:** Both now name `scripts/check-package-install.mjs`.
- **Files modified:** `spec/behaviors/28-devtools-screens.md`
- **Commit:** `f4499f94`

**3. [Rule 1 - Bug] A planning decision id in BEH-QD-930's first draft**
- **Found during:** Task 1 (self-check of added lines)
- **Issue:** The draft cited a phase decision id, which `[no-planning-id]` refuses and which names nothing a reader can find.
- **Fix:** It reads "the decision's starting list".
- **Commit:** `a447a258`

### Flake

`pnpm check:pr` failed once at `pnpm example` in `examples/effect-ui-newsroom/test/Concurrency.test.ts` ("50 interleaved renders for two subjects each hold only their own subject's decisions": `editor 0: expected +0 to be above +0`), the known load-sensitive case. Run alone it passed (5 of 5), and the whole gate then passed on a clean rerun. The test was not edited.

**Total deviations:** 3 auto-fixed (1 blocking, 2 bugs), 1 flake rerun
**Impact on plan:** none on scope. No source file changed in this plan (no forced code change); the only edits outside the spec, changesets, upgrade guide and AGENTS.md are the three surface files in the phase directory.

## Known Stubs

None. No source file was created or edited by this plan.

## Threat Flags

None. This plan adds no endpoint, auth path or file access.

## Issues Encountered

The plan's Task 2 item for an effect-ui ADR mechanism amendment is not applicable: ADR-QD-240 Rev 1.1 (plan 08) already records it. `pnpm check:pr` skips `pnpm mutation` by construction (19 of 20 steps), and mutation runs on release PRs.

## User Setup Required

None.

## Next Phase Readiness

Phase 121 is specified, traced, announced and green. The unclassified coverage rows DVMOD-01, DVMOD-04, DVMOD-05 and DVDATA-07 are traced to tests but not classified here, as the plan said. A later phase that adds a verdict-producing feature joins `AgreementFeature` and `runners` (BEH-QD-932).

## Self-Check: PASSED

- Created files exist: the four changesets, `121-surface-expected.txt`, `121-surface-close.json`, `121-surface-compare.txt`.
- Commits `a447a258`, `b52681e9` and `f4499f94` are ancestors of HEAD.
- `bash -c 'pnpm spec:verify:strict && pnpm check:pr' < /dev/null` exits 0; `git grep -n -e GateRegistryLike -e page_state_refusals -- .changeset` prints nothing; `git status --porcelain .planning/config.json` shows the modification that predates this plan and no edit of mine.

---
*Phase: QD-121-model*
*Completed: 2026-12-05*
