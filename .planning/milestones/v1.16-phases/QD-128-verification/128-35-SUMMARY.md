---
phase: QD-128-verification
plan: 35
subsystem: spec
tags: [spec, devtools, reconciliation, claims-ledger, adr-239, adr-240, adr-241, adr-242, adr-243, adr-245, adr-246]
requires:
  - phase: QD-128-verification
    provides: "plan 34's claims ledger (C-001 to C-547) and plan 27's fix wave A to E (the code the records are read against)"
provides:
  - "128-claims-ledger.md C-548 to C-668: every section of ADR-QD-239 to ADR-QD-246 read against the code, plus the carried corrections to spec/overview.md, ADR-QD-034, ADR-QD-251, index.yaml and the unified-stream draft"
  - "ADR-QD-241 Rev 1.10, ADR-QD-242 Rev 1.13, ADR-QD-245 Rev 1.7, ADR-QD-246 Rev 1.8, ADR-QD-251 Rev 1.7, ADR-QD-034 Rev 1.4, overview Rev 1.305, adr-draft-unified-stream Rev 0.5, README Rev 1.713 (CCR-QD-622)"
affects: [128-36, 128-37]
actuals:
  tokens: 56000
  tasks: 3
  commits: 5
plan_head_before: e23190208e0ab2aa2ca2ce3950e7c94c79206121
plan_head_after: 7ac8784c19aeb04b90b7817fe3e72d92842ce0f8
tech-stack:
  added: []
  patterns:
    - "A record whose dated notes stopped short of the code gets one more dated note stating the code as built; earlier notes stay as written"
key-files:
  created:
    - .planning/phases/QD-128-verification/128-35-base.sha
  modified:
    - .planning/phases/QD-128-verification/128-claims-ledger.md
    - spec/decisions/241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md
    - spec/decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md
    - spec/decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md
    - spec/decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md
    - spec/decisions/251-verifying-the-devtools-keyboard-journeys-in-two-builds-axe-in-every-root-and-a-pre-registered-large-feed-benchmark.md
    - spec/decisions/034-the-switch-exception-is-measured.md
    - spec/decisions/index.yaml
    - spec/overview.md
    - spec/devtools-spec/adr-draft-unified-stream.md
    - spec/README.md
key-decisions:
  - "CCR-QD-622 (role ccr-reconcile-f) is plan 35's one CCR"
  - "ADR-QD-246's rule that devtools-ui/src/state/ writes no sentence of its own is kept; state/Pill.ts's own name template is stated in an As built note and reported, not fixed"
  - "The carried ADR-QD-251 corrections (sections j and l) are made here and ledgered as C-628 and C-629, so plan 36 reads them as corrected"
requirements-completed: []
coverage:
  - id: D1
    description: "The claims ledger covers every section of ADR-QD-239 to ADR-QD-246"
    requirement: DVVER-05
    verification:
      - kind: other
        ref: "script over C-548 to C-668: 121 rows; every ## section of the seven records has a row, and every ### point either its own row or a grouped row that names it"
        status: pass
    human_judgment: true
    rationale: "Whether every claim was read, and read correctly, is a judgment a verifier makes by sampling rows; no gate proves completeness"
  - id: D2
    description: "The corrected documents pass gates 9 to 13 and the revision check, and nothing outside spec/ and the ledger changed"
    requirement: DVVER-05
    verification:
      - kind: other
        ref: "node scripts/check-devtools-claims.mjs (7); bash spec/scripts/verify-traceability.sh --strict (PASS 21 FAIL 0); node scripts/check-dod-table.mjs (34 steps, 359 references); node scripts/check-doc-examples.mjs (182 compile); pnpm build; node scripts/check-api-surface.mjs (1,391 exports); node scripts/spec-revise.mjs --check; git diff base -- packages examples scripts apps empty"
        status: pass
    human_judgment: false
duration: 18 min
completed: 2026-12-15
status: complete
---

# Phase 128 Plan 35: The spec reconciliation, part six — ADR-QD-239 to ADR-QD-246 — Summary

**I checked the seven devtools records ADR-QD-239 to ADR-QD-246 against the code, one claim at a time. The ledger has 121 new rows (C-548 to C-668): 80 true, 22 corrected, 19 historical. Every correction keeps its old text as a blockquote, under CCR-QD-622. The carried notes for `spec/overview.md`, ADR-QD-034, ADR-QD-251, `index.yaml` and the unified-stream draft were also applied. No code changed. One gap between a record's rule and the code is reported.**

## Performance

- **Duration:** 18 min
- **Started:** 2026-12-15T22:24:49Z
- **Completed:** 2026-12-15T22:42:41Z (SUMMARY written; state updates follow)
- **Tasks:** 3
- **Files modified:** 12 (one created)
- Host load average was 17 to 61 (1 min) during the gates. No test suite ran, so there is no plain-page wall time to report. The task 3 gate chain took 209 s.

## Accomplishments

- **Tracer (C-548 to C-557):** ADR-QD-242 section 6 now says the fixed position and maximum `z-index` belong to `.qd-pill` and `.qd-dock`, not to the host element. Section 7 gains an as-built note naming the island's later names: `DevtoolsLoad` and the three time-travel names. Committed in `b8b026d5d`. Gates 10 and 12 and the revision check were green.
- **Per record** (rows: true / corrected / historical):
  - ADR-QD-239: 14 rows, 12 / 0 / 2. It holds as written; the `decisionId` field is its dated ADR-QD-243 note.
  - ADR-QD-240: 9 rows, 8 / 0 / 1. It holds as written.
  - ADR-QD-241: 15 rows, 9 / 4 / 2. A new dated note states:
    - twenty-six stores, including `grants`, `whyNot` and `commands`
    - thirty-three `ModelBounds` rows and fifteen `configure` steps
    - `DockModelOptions` also has `pinStorage`
    - point 4's chunk call is `Stream.runForEachArray`
  - ADR-QD-242: 26 rows, 18 / 3 / 5. The Renderer import set no longer says no file imports `effect/ui`. The Effect UI wrapper and the time-travel files do; the renderer does not.
  - ADR-QD-243: 10 rows, 8 / 0 / 2. It holds as written.
  - ADR-QD-245: 18 rows, 13 / 2 / 3. A new dated note states the `whyNot` option and route (seven routes) and `upstreams`, the eighteenth mount option.
  - ADR-QD-246: 16 rows, 10 / 3 / 3. A new dated note states four things:
    - the policy-walk scan also reads `packages/cli/src`
    - `DevtoolsCapability` has `whyNot`
    - the inspector has five sub-views
    - an As built line about `state/Pill.ts` (see Issues)
- **Carry notes acted on:**
  - `spec/overview.md`:
    - `devtoolsServer` mounts up to seven routes (C-622).
    - `DevtoolsServerOptions` now names `policy`, `prefix`, `cors`, `reauth` and `services` (C-623).
    - `ModelBounds` counts twenty-six stores and seven accumulators; `commands` was listed as an accumulator (C-624).
    - The `makeDockModel` row was already right (C-625).
  - ADR-QD-034's Status cell and its `index.yaml` entry now name the ADR-QD-251 amendment (C-626). The same index fix was made for ADR-QD-242, 245 and 246, whose entries missed amendments (C-627).
  - ADR-QD-251:
    - Section j: the live phase starts on `POST /api/__bench-live` (C-628).
    - Section l: the root `bench` line carries `--maxWorkers=6` (C-629).
    - Its revision history and ADR-QD-242's both read cleanly under `spec-revise --check`.
  - `spec/devtools-spec/adr-draft-unified-stream.md` is a live draft, so it was read:
    - Its timeline shipped (ADR-QD-241 point 1, the Log's `env` and `pair` columns).
    - The id is threaded by `SeededQuestion.ts`'s `seededIn(get.registry)`.
    - The client preset merges the sources (C-630 to C-633).
  - `adr-draft-devtools-reads-sinks.md` is withdrawn and recorded as historical (C-634).

## Task Commits

1. **Task 1: tracer, ADR-QD-242 sections 6 and 7**
   - `b8b026d5d` (docs): base sha, ADR-QD-242 Rev 1.12, README Rev 1.712 with the CCR-QD-622 row
   - `9e35b7832` (docs): ledger C-548 to C-557
2. **Task 2: every statement of fact in the seven records**
   - `6f11ae772` (docs): all corrected documents; README Rev 1.713 with the CCR row naming every one
   - `fc8a6dede` (docs): ledger C-558 to C-634
3. **Task 3: every gate that reads the documents**
   - `7ac8784c1` (docs): ledger C-635 to C-668, the section rows the completeness check asked for
   - Gates 9 to 13 and the base-diff check passed on the committed spec.

## Files Created/Modified

- `.planning/phases/QD-128-verification/128-35-base.sha` - the plan's base (e23190208)
- `.planning/phases/QD-128-verification/128-claims-ledger.md` - C-548 to C-668 appended
- `spec/decisions/241-…md` - Rev 1.10: the dated as-built note
- `spec/decisions/242-…md` - Rev 1.13: sections 6 and 7 and the Renderer import set
- `spec/decisions/245-…md` - Rev 1.7: the dated as-built note
- `spec/decisions/246-…md` - Rev 1.8: the dated as-built note
- `spec/decisions/251-…md` - Rev 1.7: sections j and l
- `spec/decisions/034-…md` - Rev 1.4: the Status cell
- `spec/decisions/index.yaml` - four status entries match their documents
- `spec/overview.md` - Rev 1.305: three rows corrected, each old sentence in a blockquote under its table
- `spec/devtools-spec/adr-draft-unified-stream.md` - Rev 0.5: an as-built note and two corrections
- `spec/README.md` - Rev 1.713: the CCR-QD-622 row, which names every changed document

## Decisions Made

- CCR-QD-622 (role `ccr-reconcile-f`) was reserved with `node scripts/next-id.mjs CCR`.
- **Where a record already had dated notes that stop short of the code, one more dated note states the code as built.** Earlier notes and text stay as written. This applies to ADR-QD-241, 245 and 246. A sentence with no note covering it was corrected in place, with its old text in a blockquote. This applies to ADR-QD-242 sections 6 and Renderer import set, ADR-QD-251, the overview and the draft.
- **The pre-stated surfaces are left as written.** These are ADR-QD-242 section 7, ADR-QD-245's and ADR-QD-246's pre-stated diffs. They are the phases' commitments and stay as decided. Later names are noted beside them, or recorded as historical.
- **The ADR-QD-251 items were acted on here, as the carry notes direct.** Plan 36 should treat C-628 and C-629 as already corrected.

## Deviations from Plan

**1. [Scope, carry notes] Files outside the plan's `files_modified` list.** These were changed: `spec/overview.md`, `spec/decisions/034-…md`, `spec/decisions/251-…md`, `spec/decisions/index.yaml` and `spec/devtools-spec/adr-draft-unified-stream.md`. The orchestrator's carry notes for plan 35 name each of them. All are under `spec/`, so the plan's "only `spec/` and the ledger changed" check still holds.

**Total deviations:** 1 (scope widened by the carry notes). **Impact:** none on the code. All gates pass.

## Issues Encountered

**Reported, not fixed (code against a record's rule):**
- `packages/devtools-ui/src/state/Pill.ts:59` builds the pill's accessible name from its own template, not from `dockText`: `` `Qadi devtools: … allowed, … denied, … failed… Open with ….` ``. ADR-QD-246 point f says `state/` writes no sentence of its own. The rule is kept, with an As built line in ADR-QD-246's note. A later code plan should move the sentence into `@qadi/devtools`' words.

**Seen, outside this plan's scope (for plan 37 or a later code plan):**
- `packages/devtools/src/model/DockModel.ts:16`: the doc comment says "`configure` is ten steps". There are fifteen. This is a stale comment, not a behaviour change.
- Some accessible labels are written as literals in `src/dock/` files that are not on the `dock-panel-words` list: `Shell.tsx:177`, `:242`, `:311`, `:425`, `Log.tsx:191`, `Popover.tsx:275`, `ServicesPanel.tsx:130` and `PolicyExplorer.tsx:219`. `state/InspectorView.ts:33` and `state/TraceLayout.ts:29`, `:32` also spell three labels. No house rule covers these files, so nothing fails. INV-QD-478 says the renderer has no wording of its own, so it is worth a review.

No claim in scope was a claim of absence in `spec/devtools-spec/`, so gate 12's table did not change (7 registered).

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plan 36: append to the ledger from C-669. ADR-QD-251 is at Rev 1.7: sections j and l were corrected here (C-628, C-629). ADR-QD-242 is at Rev 1.13.
- `spec/decisions/index.yaml` status entries for ADR-QD-230, 234, 235, 237, 247 to 253 are still shorter than their documents' Status cells. Plan 36 may align those for 247 to 251.

---
*Phase: QD-128-verification*
*Completed: 2026-12-15*

## Self-Check: PASSED

- FOUND: `.planning/phases/QD-128-verification/128-35-base.sha`, `128-claims-ledger.md` (C-548 to C-668), the nine spec documents named above
- FOUND: commits b8b026d5d, 9e35b7832, 6f11ae772, fc8a6dede, 7ac8784c1 on HEAD
