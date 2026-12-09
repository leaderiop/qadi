---
phase: QD-125-policy-work
verified: 2026-12-09T22:17:10Z
status: passed
score: 5/5 must-haves verified
covered_files: [".planning/phases/QD-125-policy-work/125-01-PLAN.md", ".planning/phases/QD-125-policy-work/125-01-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-02-PLAN.md", ".planning/phases/QD-125-policy-work/125-02-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-03-PLAN.md", ".planning/phases/QD-125-policy-work/125-03-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-04-PLAN.md", ".planning/phases/QD-125-policy-work/125-04-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-05-PLAN.md", ".planning/phases/QD-125-policy-work/125-05-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-06-PLAN.md", ".planning/phases/QD-125-policy-work/125-06-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-07-PLAN.md", ".planning/phases/QD-125-policy-work/125-07-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-08-PLAN.md", ".planning/phases/QD-125-policy-work/125-08-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-09-PLAN.md", ".planning/phases/QD-125-policy-work/125-09-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-10-PLAN.md", ".planning/phases/QD-125-policy-work/125-10-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-11-PLAN.md", ".planning/phases/QD-125-policy-work/125-11-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-12-PLAN.md", ".planning/phases/QD-125-policy-work/125-12-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-13-PLAN.md", ".planning/phases/QD-125-policy-work/125-13-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-14-PLAN.md", ".planning/phases/QD-125-policy-work/125-14-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-15-PLAN.md", ".planning/phases/QD-125-policy-work/125-15-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-16-PLAN.md", ".planning/phases/QD-125-policy-work/125-16-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-17-PLAN.md", ".planning/phases/QD-125-policy-work/125-17-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-18-PLAN.md", ".planning/phases/QD-125-policy-work/125-18-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-19-PLAN.md", ".planning/phases/QD-125-policy-work/125-19-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-20-PLAN.md", ".planning/phases/QD-125-policy-work/125-20-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-21-PLAN.md", ".planning/phases/QD-125-policy-work/125-21-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-22-PLAN.md", ".planning/phases/QD-125-policy-work/125-22-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-23-PLAN.md", ".planning/phases/QD-125-policy-work/125-23-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-24-PLAN.md", ".planning/phases/QD-125-policy-work/125-24-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-25-PLAN.md", ".planning/phases/QD-125-policy-work/125-25-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-26-PLAN.md", ".planning/phases/QD-125-policy-work/125-26-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-27-PLAN.md", ".planning/phases/QD-125-policy-work/125-27-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-28-PLAN.md", ".planning/phases/QD-125-policy-work/125-28-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-29-PLAN.md", ".planning/phases/QD-125-policy-work/125-29-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-30-PLAN.md", ".planning/phases/QD-125-policy-work/125-30-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-31-PLAN.md", ".planning/phases/QD-125-policy-work/125-31-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-32-PLAN.md", ".planning/phases/QD-125-policy-work/125-32-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-33-PLAN.md", ".planning/phases/QD-125-policy-work/125-33-SUMMARY.md", ".planning/phases/QD-125-policy-work/125-34-PLAN.md", ".planning/phases/QD-125-policy-work/125-34-SUMMARY.md", "packages/devtools-ui/src/PinStorage.ts", "packages/devtools-ui/src/dock/panels/PolicyTree.tsx", "packages/devtools-ui/src/dock/panels/RoleViewer.tsx", "packages/devtools-ui/src/state/ReplayView.ts", "packages/devtools/src/model/Coverage.ts", "packages/devtools/src/model/CoverageText.ts", "packages/devtools/src/model/DiffQuestions.ts", "packages/devtools/src/model/DockModel.ts", "packages/devtools/src/model/ExportTest.ts", "packages/devtools/src/model/ImpactReplay.ts", "packages/devtools/src/model/ImpactReplaySession.ts", "packages/devtools/src/model/ImpactReplayText.ts", "packages/devtools/src/model/PinSession.ts", "packages/devtools/src/model/Pins.ts", "packages/devtools/src/model/PolicyDiff.ts", "packages/devtools/src/model/PolicyDiffSession.ts", "packages/devtools/src/model/ReplaySeed.ts"]
covered_digest: "v4:sha256:041df4036d702a8ce0d6d348b2426a539f10207bbf347f619081cda35de44461"
behavior_unverified: 0
overrides_applied: 0
deferred:
  - truth: "Coverage shade, hatch and swatch read correctly in light, dark and forced-colours themes (UI-REVIEW visual check 2: the reached shade was not seen)"
    addressed_in: "Phase 128"
    evidence: "Phase 128 SC4: 'A /gsd-ui-review pass runs on the dock and each finding is fixed or recorded.' 125-UI-REVIEW.md visual-check ledger row 2 says 'Deferred to 128'; 125-VALIDATION.md Manual-Only row 1."
  - truth: "Lens popover button order on a linked gate seen in a real browser (UI-REVIEW visual check 3)"
    addressed_in: "Phase 128"
    evidence: "Phase 128 SC1 (keyboard Playwright journeys over every tab) and SC4; 125-UI-REVIEW.md ledger row 3 'Deferred to 128'. The order itself is unit-pinned in packages/devtools-ui/test/dock/Popover.test.ts (owner approval round 3)."
  - truth: "Keyboard journeys through Pins, Diff, Replay and Coverage, and the Test sub-tab / toolbar groups at 280 to 320 px"
    addressed_in: "Phase 128"
    evidence: "Phase 128 SC1: 'Playwright journeys cover every tab by keyboard on a 5,000-record backlog, in both a development and a production build'; 125-VALIDATION.md Manual-Only rows 2 to 4."
advisory:
  - finding: "Per-file mutation scores under 80 in the end-state run: devtools Coverage.ts 78.77 (a phase-125 file; Verdict.ts 70.00 predates the phase); devtools-ui TimeTravelLive.ts 76.36 (phase 124) and Stylesheet.ts 77.27. Package scores 92.26 and 92.55 clear the per-package break of 80."
    category: other
    reason: "T-125-83 (medium) stays open below the high threshold in 125-SECURITY.md: plan 30 asked for survivors to be killed or recorded as equivalent. PolicyDiffSession.ts (82.25) and DiffView.ts (95.40) were lifted by the review fix; Coverage.ts is the one phase-125 module still below 80."
    evidence_status: "measured (mut-results.txt), not a gate failure"
  - finding: "SC2 says the export's fixtures are scriptedPort fixtures; as built, an answering port is written with core's fixture builder (attributeResolverFromRecord etc.) and only a recorded port failure uses scriptedPort(..., () => PortReply.fail(...))."
    category: other
    reason: "125-CONTEXT D-10 planned scriptedPort(port, replyTable(...)) for answering ports too. Review WR-C-03 moved the docs to the as-built form (ADR-QD-247 rev 1.11, BEH-QD-1001 retitled) rather than the code to D-10. The SC's intent (core's own doubles, no hand-written layer, PORT_DOUBLE_BUDGET respected) holds; the roadmap wording was not amended."
    evidence_status: "read from ExportTest.ts:357-373,453-454 and golden erased-resource-field.test.ts"
---

# Phase 125: Policy work Verification Report

**Phase goal:** A policy author can pin the checks they care about, export them as tests, see what a draft would newly allow, replay it against recorded decisions, and see what the session never exercised.
**Verified:** 2026-12-09T22:17:10Z, against commit `d04bb65dc` (phase end, review fixes included)
**Status:** passed
**Re-verification:** No. This is the first verification.

All source citations are `git show d04bb65dc:<path>` line numbers. HEAD (`49ba99f59`, phase 126 in flight) was used only to confirm the files still exist. They do, and core's `shadow: "sinkAndCache"` is now `"sealed"` (`Simulation.ts:78`).

## Goal Achievement

### Observable Truths

| # | Truth (ROADMAP SC) | Status | Evidence |
|---|---|---|---|
| 1 | A pinned check survives reload per origin, updates its badge on a policy edit, re-runs only when an edit touches it, and, with an expectation, becomes an assertion counted in a pass/fail tally. | ✓ VERIFIED | **Storage:** `devtools-ui/src/PinStorage.ts:28` uses the key `qadi:devtools-ui:pins`. `:55` stores to `localStorage` for `Browser` (the eager mount, `mount/Eager.ts:17`) and to `sessionStorage` for `Tab` (`:42`). `:67` reads only through `decodeStoredPins`, and `:97-100` attaches the `storage` listener inside the scope. `Mount.ts:269,327` passes the storage to `makeDockModel`. **Re-run:** `PinSession.ts:228-235` compares `sameStamp`/`sameKey` by `policyHashOf`, and `:410` re-runs a draft only when it touches the pin. **Tally:** `:321-347` covers the assertion and the tally (`passed`/`failed`/`pending`/`unresolved`). **Tests:** `PinSession.runs.test.ts:54,69,86,101` ("a new revision of one policy runs only its pins…", "the same hash again runs nothing…"), `PinSession.test.ts:101,124,139`, and `PinStorage.test.ts:28,35,46`. **Real-browser checks:** the newsroom e2e `policy-work.spec.ts:130` ("a pin made in the Simulator survives a page reload") and `:143` (the draft badge changes). |
| 2 | A decision or the pins export as an `@effect/vitest` test with `scriptedPort` fixtures that compiles in the devtools suite, contains no cast, and writes an erased value as a typed placeholder. | ✓ VERIFIED | **Template:** `ExportTest.ts:629` writes the `@effect/vitest` import. `:586` writes `it.effect`, or `it.effect.skip` when the test does not reproduce. `:373,453-454` use `scriptedPort(…, () => PortReply.fail(…))` for a failing port. `:357-360` use core's fixture builders for an answering port (see advisory 2). `:337-340` name the placeholders `stand_in_N`. **Typed placeholder:** the golden `test/exported/erased-resource-field.test.ts:27` has `const stand_in_1: string = "";`, and its `:30-48` gives each placeholder its type. **Compiles:** 21 goldens under `packages/devtools/test/exported/` are compiled by `pnpm typecheck` and run by `coverage`. `ExportTest.golden.test.ts:28` compares each golden byte for byte. **No cast:** `test/exportedParse.ts:27-30` refuses `AsExpression`, `NonNullExpression`, `TypeAssertionExpression` and `AnyKeyword` in `ExportTest.parse.property.test.ts`. **Leaks and sources:** `ExportTest.noleak.property.test.ts` checks for leaks, and `ExportTest.tst.ts` refuses a `Question` as a source. **Agreement:** the `exportTest` member makes 17 comparisons (`Agreement.test.ts:29`). The newsroom `test/PinExport.test.ts` is the exported text, and `policy-work.spec.ts:156` asserts the dock shows it byte for byte. |
| 3 | A semantic diff of a draft against the loaded policy lists widenings and narrowings separately and names the subjects each widening affects. A property test proves every single-step weakening is reported, the limits are stated, and only evaluation claims new access. | ✓ VERIFIED | **Result shape:** `PolicyDiff.ts:149-155` holds separate `widenings`/`narrowings`/`failures`/`structural`/`limits`. `:128-135` is a module-private `DiffRow` that carries `affected: AffectedSubject[]` and a `witness` built from two `EvaluationOutcome`s, so only evaluation can make a row. **Text:** `PolicyDiffText.ts:309-310` writes the "Widenings (n)" and "Narrowings (n)" headings, and `:236-238` writes "Reaches …" for the affected subjects. **Grant gate:** `DiffQuestions.ts:151-160,203-204` gates the strengthenings on the remedies grant. **Property tests:** `PolicyDiff.property.test.ts:80-83` is P1 (completeness over the sweep, with `evaluate` as the oracle, `:125-126`). `:139-146` is P2 (every one of the seven single-step weakenings of each corpus policy is found). **Limits:** `DiffView.test.ts` checks that limits appear on every result. **Agreement:** the `policyDiff` member makes 34 comparisons. **Real-browser checks:** e2e `policy-work.spec.ts:168` (a widening names the reader) and `:208` (an auditor without the grant sees the strengthenings withheld). |
| 4 | Impact replay of a draft against recorded decisions lists only the flips, with the share changed. Each result is `Same`, `Changed`, `Unreplayable` or `Failed`. "Replayed X of Y", with the window and drop count, is always shown. A calibration replay runs first, and the work is chunked and cancellable. | ✓ VERIFIED (built under the owner's override of the spike's `stops`) | **Result type:** `ImpactReplay.ts:52-61` defines the closed `ReplayResult` with `Same`/`Changed`/`Unreplayable{reason}`/`Failed`. **Two passes:** `:278` runs pass one (calibration) through `runChunked`. `:281-282` runs pass two over the calibrated records only. **Flips:** `:180-181` lists only the `Changed` results, bounded. **Share:** `ImpactReplayText.ts:122,140` writes "n changed of m compared (x.x%)". `:159-161` writes "Replayed X of Y … of <revision>" with its windows, and there is a drops line. **Scope always shown:** `devtools-ui/src/state/ReplayView.ts:271-325` gives every result state (`Empty`, `Cancelled`, `Done`, `RunFailed`) a scope block. **Cancel:** `ImpactReplaySession.ts:104,165,235,349-350`. **Tests:** `ImpactReplay.test.ts:319` (an interrupt in pass one runs no draft), `ReplayView.test.ts`, `ReplaySection.test.ts`, the `ImpactReplay.sealed.test.ts` sealed test, and the `impactReplay` agreement member (22 comparisons). **Real-browser check:** e2e `policy-work.spec.ts:216`. **Reach is reduced, as the owner accepted:** every denied `HasRelationship`/`HasActed` record and every `HasNotActed` record reads `Unreplayable` (`125-25-STOP-overridden.md`; `125-CONTEXT.md:648`, round 4; ADR-QD-247 rev 1.6). |
| 5 | A coverage overlay shades the policy nodes reached this session, hatches the unreached, lists unused roles and permissions, and says "this session". | ✓ VERIFIED | **Overlay:** `devtools-ui/src/dock/panels/PolicyTree.tsx:60,66` puts `qd-cov--reached`/`qd-cov--unreached` and a swatch on each node. **Styles:** `styles/Stylesheet.ts:312-316` holds the reached shade, the 1px repeating-gradient hatch, and forced-colours variants. **Overlay data:** comes from `state/CoverageView.ts:44-50`, and `PolicyExplorer.tsx:19,150-186` adds the coverage row. **Never asked:** `RoleViewer.tsx:47-103,183` holds the "Never asked this session" section, fed by `Coverage.ts:31,132` (`neverAsked`). **Wording:** `CoverageText.ts:94` writes "This session: n of N … reached by …", and `:96,107-111` hold the other "this session" lines. **Tests:** `Coverage.test.ts`, `CoverageText.test.ts`, `CoverageView.test.ts`, `dock/Coverage.test.ts`, and `DockModel.coverage.test.ts`. **Real-browser check:** e2e `policy-work.spec.ts:186,202` (`.qd-cov--unreached` with "not reached this session"). |

**Score:** 5/5 truths verified. None is present without its behavior verified.

Behavior-dependent truths are SC1 (re-run only on touch), SC4 (calibration before replay, and cancellation) and SC3 (the property tests). Each is exercised by a named test, and that test passed in the end-state `pnpm coverage` run: 11894 passed and 3 skipped (`/private/tmp/claude-502/s/148556760093/scratchpad/rg125/results.txt`).

### Deferred Items

| # | Item | Addressed In | Evidence |
|---|---|---|---|
| 1 | Coverage shade, hatch and swatch, seen in both themes and under forced colours | Phase 128 | SC4 (`/gsd-ui-review` pass); 125-UI-REVIEW ledger row 2 "Deferred to 128" |
| 2 | Lens popover order on a linked gate, in a real browser | Phase 128 | SC1, SC4; ledger row 3; unit-pinned in `Popover.test.ts` |
| 3 | Keyboard journeys through Pins, Diff, Replay and Coverage; the Test sub-tab and toolbar at 280 to 320 px | Phase 128 | SC1 (keyboard Playwright journeys); 125-VALIDATION Manual-Only rows 2 to 4 |

### Required Artifacts (at d04bb65dc)

| Artifact | Status | Details |
|---|---|---|
| `devtools/src/model/Pins.ts`, `PinSession.ts`, `PinsText.ts` | ✓ VERIFIED | 375 and 769 lines; wired into `DockModel.ts:107,353,514` |
| `devtools-ui/src/PinStorage.ts`, `dock/panels/PinsPanel.tsx`, `state/PinsView.ts` | ✓ VERIFIED | `Shell.tsx:46,426` renders the Pins tab; `Mount.ts:41,269,327` |
| `devtools/src/model/ExportTest.ts`, `ExportTestText.ts`; `devtools-ui` `TestExportPanel.tsx`, `TestExportSession.ts` | ✓ VERIFIED | Rendered from `Inspector.tsx:58,262` and `PinsPanel.tsx:27,253,394` |
| `devtools/src/model/PolicyDiff.ts`, `DiffQuestions.ts`, `OutcomeChange.ts`, `ChunkedRun.ts`, `PolicyDiffSession.ts`, `PolicyDiffText.ts`; `DiffPanel.tsx`, `DiffView.ts` | ✓ VERIFIED | `DockModel.ts:109,360,542`; `PolicyExplorer.tsx:25,368` |
| `devtools/src/model/ReplaySeed.ts`, `ImpactReplay.ts`, `ImpactReplaySession.ts`, `ImpactReplayText.ts`; `ReplaySection.tsx`, `ReplayView.ts` | ✓ VERIFIED | `DockModel.ts:91,366,554`; `DiffPanel.tsx:25,274` |
| `devtools/src/model/Coverage.ts`, `CoverageText.ts`; `CoverageView.ts` | ✓ VERIFIED | `DockModel.ts:64,372,533`; `PolicyTree.tsx`, `PolicyExplorer.tsx`, `RoleViewer.tsx` |

### Key Link Verification

| From | To | Via | Status |
|---|---|---|---|
| Mount | DockModel pins | `makePinStorage(pins)` passed as `pinStorage` (`Mount.ts:269,327`) | WIRED |
| PinSession / PolicyDiff / ImpactReplay | core `evaluate` | `simulate` with fixtures and a deterministic clock (sealed tests: zero port calls, an empty log, a cache of size 0) | WIRED |
| DiffQuestions strengthenings | remedies grant | `strengthenings(_grant: Granted, …)`, otherwise `StrengtheningWithheld` (`DiffQuestions.ts:151-160,203-204`) | WIRED |
| Coverage store | timeline accepts | `makeCoverageStore` in `DockModel.ts:533` → `coverageOverlay` → `PolicyTree` marks | WIRED |
| Public surface | `@qadi/devtools` barrel | 81 ADDED, 0 REMOVED, 0 KIND, the same as `125-surface-expected.txt` (`diff got.txt exp.txt` is empty) | WIRED |

### Data-Flow Trace (Level 4)

| Artifact | Data | Source | Flows |
|---|---|---|---|
| PinsPanel tally | `PinTally` | `PinSession.tallyOf` over `simulate` badges | ✓ FLOWING |
| DiffPanel rows | `widenings`/`narrowings` | `policyDiff` over `diffQuestions` (pins, Simulator, recorded, weakenings, synthesised) | ✓ FLOWING |
| ReplaySection | `ImpactReplayReport` | timeline entries of the base revision → `replaySeed` → `simulate` | ✓ FLOWING |
| PolicyTree marks / RoleViewer never-asked | `Coverage` | timeline accepts per revision (`Coverage.ts`) | ✓ FLOWING |

### Behavioral Spot-Checks and Gate Evidence

No suite was re-run here: the host is loaded and an executor is mid-edit. The figures below are the caller's regression gate on the 125 end state; I read each from the logs.

| Check | Result | Status |
|---|---|---|
| `pnpm check` steps, each run on its own (typecheck, lint with house style, circular, tstyche, coverage, bdd, spec:examples, spec:verify:strict, spec:gates, spec:claims, spec:api, spec:package, website-examples, website, publish, three self-tests) | every step exited 0 (`results.txt`) | ✓ PASS |
| Examples: Effect UI newsroom; plain page; Next from a 3299/3298 throwaway config | 86 vitest + 44 e2e; 35 e2e; 59 vitest, 39 chromium + 5 development | ✓ PASS (caller-reported) |
| Mutation | devtools 92.26, devtools-ui 92.55; the break is 80 per package (`mut-results.txt` exited 0) | ✓ PASS (see advisory 1) |
| Surface compare | `diff got.txt exp.txt` is empty; 81 lines | ✓ PASS |
| Phase files at HEAD | all ten core 125 modules present | ✓ PASS |

### Probe Execution

The phase declares no `scripts/*/tests/probe-*.sh` probe. Gate 14 (`spec:package`) holds the phase's packed-tarball probes, and it exited 0. Step 7c: N/A.

### Requirements Coverage

| Requirement | Status | Evidence |
|---|---|---|
| DVPOL-01 | ✓ SATISFIED | Truth 1 |
| DVPOL-02 | ✓ SATISFIED | Truth 2 (fixture form: advisory 2) |
| DVPOL-03 | ✓ SATISFIED | Truth 3 |
| DVPOL-04 | ✓ SATISFIED as built, by owner decision | Truth 4; the spike's `verdict.json` stays `stops`. The owner overrode it in round 4 (`125-CONTEXT.md:648`, ADR-QD-247 rev 1.6). Replay ships with the reach it measured. |
| DVPOL-05 | ✓ SATISFIED | Truth 5 |

No requirement is orphaned. Every plan's requirements field falls within DVPOL-01 to DVPOL-05. REQUIREMENTS.md still shows the five as `[ ]` / Pending. The phase-complete step flips those boxes; it is not a code gap.

### Review, Security and UI Review Dispositions

- **Code review:** 53 findings. 51 were fixed, and the fixes are at `d04bb65dc` (`125-REVIEW-DISPOSITION.md`). Two were skipped as not defects, and I accept both on the documents' own reasoning (`125-REVIEW-FIX.md:204-208`):
  - **IN-B2-02**, "diff records unbounded." `ModelBounds` has a `Ring` row at `DIFF_QUESTION_BOUND`, and a result is bounded by its 500 candidates.
  - **IN-B2-03**, "60_000 timeout on the property sweeps." This is the measured value (2.9 to 4.8 s under load), and a seeded sample cannot hide a behavior change.
- **Security:** `threats_open: 0` at the high threshold, and 88 of 90 threats are closed. The two medium threats below are recorded as accepted or deferred, not as gaps.
  - **T-125-02** (pins persist subject data). The residual risk is accepted as AR-01: under the development mount a script on the origin can read the pins. The one missing mitigation, a README sentence (N1), is closed at `d04bb65dc`: `devtools-ui/README.md:332`, "any script that runs on the origin can read them and can write them".
  - **T-125-83** (untested logic in the pin codec or the diff). It is open below the high threshold. Both packages clear break 80. PolicyDiffSession is now 82.25 and DiffView 95.40. Coverage.ts at 78.77 is the one phase-125 module still under 80 (advisory 1).
- **UI review:** it scored 15/24 and raised a BLOCKER, the replay counts contradicting each other. That is fixed in `b22da7798` (UI-01, UI-07), and UI-02 to UI-08 are fixed in their own commits, all before `d04bb65dc`. Its unchecked visual items are deferred to Phase 128 (see Deferred Items).

### Anti-Patterns Found

No blocker. House style (`lint`) passed at the end state, which covers `[no-planning-id]`, `[no-numbering-placeholder]`, `POLICY_WALK_BUDGET`, `UNTRUSTED_DECODE_BUDGET`, `PORT_DOUBLE_BUDGET`, `HAS_CUSTOM_BUDGET` and `devtools-ui-renderer`. No TBD/FIXME/XXX debt marker was reported by the gate.

| File | Pattern | Severity | Impact |
|---|---|---|---|
| `devtools/src/model/Coverage.ts` | mutation score 78.77, under 80 per file | ⚠️ Warning | Below the per-file aim; the package break holds (T-125-83) |
| `ImpactReplay.ts:134-135,272` | public `chunk` option is uncapped (SECURITY N10) | ℹ️ Info | A headless caller affects only its own page; the dock passes none |

### Human Verification Required

None for this phase. Every visual and keyboard item is deferred to Phase 128, whose success criteria name it. The Next e2e on the owner's tunnel ports 3211 and 3212 was not run, by design. Its equivalent ran from the 3299/3298 copy and passed.

### Gaps Summary

There are no gaps. Each of the five success criteria has, at `d04bb65dc`:
- source, wired into `DockModel` and the dock;
- unit and property tests that passed in the end-state gate;
- a real-browser e2e (`policy-work.spec.ts`).

Two advisories are recorded, and neither blocks:
1. **Coverage.ts mutation score.** The module scored 78.77, below 80 per file, which carries T-125-83 forward.
2. **SC2 fixture wording.** The roadmap says "`scriptedPort` fixtures". As built, the export uses core's fixture builders for an answering port and `scriptedPort` only for a recorded port failure. The as-built form is documented in ADR-QD-247 rev 1.11 by review fix WR-C-03, which departs from CONTEXT D-10's `scriptedPort(port, replyTable(...))`. The owner may want to amend the SC wording or reopen D-10.

---

_Verified: 2026-12-09T22:17:10Z_
_Verifier: Claude (gsd-verifier)_
