---
phase: QD-125-policy-work
reviewed: 2026-12-09T00:00:00Z
depth: standard
files_reviewed: 206
files_reviewed_list:
  - packages/devtools-ui/src/Mount.ts
  - packages/devtools-ui/src/Options.ts
  - packages/devtools-ui/src/PinStorage.ts
  - packages/devtools-ui/src/Preferences.ts
  - packages/devtools-ui/src/dock/Popover.tsx
  - packages/devtools-ui/src/dock/Renderer.tsx
  - packages/devtools-ui/src/dock/Shell.tsx
  - packages/devtools-ui/src/dock/panels/DiffPanel.tsx
  - packages/devtools-ui/src/dock/panels/Inspector.tsx
  - packages/devtools-ui/src/dock/panels/PinsPanel.tsx
  - packages/devtools-ui/src/dock/panels/PolicyExplorer.tsx
  - packages/devtools-ui/src/dock/panels/PolicyTree.tsx
  - packages/devtools-ui/src/dock/panels/ReplaySection.tsx
  - packages/devtools-ui/src/dock/panels/RoleViewer.tsx
  - packages/devtools-ui/src/dock/panels/Simulator.tsx
  - packages/devtools-ui/src/dock/panels/TestExportPanel.tsx
  - packages/devtools-ui/src/effect-ui/DevtoolsMount.ts
  - packages/devtools-ui/src/mount/Eager.ts
  - packages/devtools-ui/src/state/CoverageView.ts
  - packages/devtools-ui/src/state/DiffView.ts
  - packages/devtools-ui/src/state/InspectorView.ts
  - packages/devtools-ui/src/state/PinsView.ts
  - packages/devtools-ui/src/state/ReplayView.ts
  - packages/devtools-ui/src/state/StatusStrip.ts
  - packages/devtools-ui/src/state/StopCard.ts
  - packages/devtools-ui/src/state/Tabs.ts
  - packages/devtools-ui/src/state/TestExportSession.ts
  - packages/devtools-ui/src/styles/Stylesheet.ts
  - packages/devtools-ui/test/Mount.test.ts
  - packages/devtools-ui/test/OnDemand.test.ts
  - packages/devtools-ui/test/Options.test.ts
  - packages/devtools-ui/test/PinStorage.test.ts
  - packages/devtools-ui/test/Preferences.test.ts
  - packages/devtools-ui/test/SubjectRebuild.test.ts
  - packages/devtools-ui/test/dock/Coverage.test.ts
  - packages/devtools-ui/test/dock/DiffGrant.test.ts
  - packages/devtools-ui/test/dock/DiffPanel.test.ts
  - packages/devtools-ui/test/dock/InspectorViews.test.ts
  - packages/devtools-ui/test/dock/NeverAsked.test.ts
  - packages/devtools-ui/test/dock/PinsPanel.test.ts
  - packages/devtools-ui/test/dock/Popover.test.ts
  - packages/devtools-ui/test/dock/ReplaySection.test.ts
  - packages/devtools-ui/test/dock/Shell.test.ts
  - packages/devtools-ui/test/dock/Simulator.test.ts
  - packages/devtools-ui/test/dock/TestExportPanel.test.ts
  - packages/devtools-ui/test/ported/DockScreens.test.ts
  - packages/devtools-ui/test/ported/PolicyExplorer.test.ts
  - packages/devtools-ui/test/ported/TimelineNotice.drops.test.ts
  - packages/devtools-ui/test/ported/TimelineNotice.test.ts
  - packages/devtools-ui/test/state/CoverageView.test.ts
  - packages/devtools-ui/test/state/DiffView.test.ts
  - packages/devtools-ui/test/state/InspectorView.test.ts
  - packages/devtools-ui/test/state/PinsView.test.ts
  - packages/devtools-ui/test/state/ReplayView.test.ts
  - packages/devtools-ui/test/state/StatusStrip.test.ts
  - packages/devtools-ui/test/state/StopCard.test.ts
  - packages/devtools-ui/test/state/Tabs.test.ts
  - packages/devtools-ui/test/state/TestExportSession.test.ts
  - packages/devtools-ui/test/styles/Stylesheet.test.ts
  - packages/devtools-ui/test/styles/theme.contrast.test.ts
  - packages/devtools-ui/test/support/coverageFixtures.ts
  - packages/devtools-ui/test/support/diffFixtures.ts
  - packages/devtools-ui/test/support/lensPage.ts
  - packages/devtools-ui/test/support/mountDock.ts
  - packages/devtools-ui/test/support/pinFixtures.ts
  - packages/devtools-ui/test/support/replayFixtures.ts
  - packages/devtools-ui/test/surface.tst.ts
  - packages/devtools/src/index.ts
  - packages/devtools/src/model/Catalogue.ts
  - packages/devtools/src/model/ChunkedRun.ts
  - packages/devtools/src/model/DockModel.ts
  - packages/devtools/src/model/DockSession.ts
  - packages/devtools/src/model/DockText.ts
  - packages/devtools/src/model/ExplorerSession.ts
  - packages/devtools/src/model/ExportTest.ts
  - packages/devtools/src/model/ExportTestText.ts
  - packages/devtools/src/model/ModelBounds.ts
  - packages/devtools/src/model/OutcomeChange.ts
  - packages/devtools/src/model/PinSession.ts
  - packages/devtools/src/model/Pins.ts
  - packages/devtools/src/model/PinsText.ts
  - packages/devtools/src/model/Remedies.ts
  - packages/devtools/src/model/TimelineDiff.ts
  - packages/devtools/src/model/TimelineDiffText.ts
  - packages/devtools/src/model/TimelineFeed.ts
  - packages/devtools/test/exported/asserted-pins.test.ts
  - packages/devtools/test/exported/cases.ts
  - packages/devtools/test/exported/catalog-form.test.ts
  - packages/devtools/test/exported/catalog.ts
  - packages/devtools/test/exported/composite-fields-obligation.test.ts
  - packages/devtools/test/exported/decision-has-role.test.ts
  - packages/devtools/test/exported/erased-resource-field.test.ts
  - packages/devtools/test/exported/failing-port.test.ts
  - packages/devtools/test/exported/leaf-has-acted.test.ts
  - packages/devtools/test/exported/leaf-has-action.test.ts
  - packages/devtools/test/exported/leaf-has-attribute.test.ts
  - packages/devtools/test/exported/leaf-has-custom.test.ts
  - packages/devtools/test/exported/leaf-has-not-acted.test.ts
  - packages/devtools/test/exported/leaf-has-permission.test.ts
  - packages/devtools/test/exported/leaf-has-relationship.test.ts
  - packages/devtools/test/exported/leaf-has-resource-attribute.test.ts
  - packages/devtools/test/exported/leaf-has-signature.test.ts
  - packages/devtools/test/exported/named-pin-catalog-form.test.ts
  - packages/devtools/test/exported/unseeded-grants.test.ts
  - packages/devtools/test/exportedParse.ts
  - packages/devtools/test/helpers.ts
  - packages/devtools/test/model/Catalogue.test.ts
  - packages/devtools/test/model/ChunkedRun.test.ts
  - packages/devtools/test/model/DockModel.listeners.test.ts
  - packages/devtools/test/model/DockModel.pins.test.ts
  - packages/devtools/test/model/DockModel.test.ts
  - packages/devtools/test/model/DockSession.test.ts
  - packages/devtools/test/model/DockText.test.ts
  - packages/devtools/test/model/ExplorerSession.test.ts
  - packages/devtools/test/model/ExportTest.golden.test.ts
  - packages/devtools/test/model/ExportTest.noleak.property.test.ts
  - packages/devtools/test/model/ExportTest.parse.property.test.ts
  - packages/devtools/test/model/ExportTest.test.ts
  - packages/devtools/test/model/ExportTest.tst.ts
  - packages/devtools/test/model/ExportTestText.test.ts
  - packages/devtools/test/model/ModelBounds.test.ts
  - packages/devtools/test/model/NeverAsked.test.ts
  - packages/devtools/test/model/OutcomeChange.test.ts
  - packages/devtools/test/model/PinSession.runs.test.ts
  - packages/devtools/test/model/PinSession.sealed.test.ts
  - packages/devtools/test/model/PinSession.test.ts
  - packages/devtools/test/model/Pins.storage.test.ts
  - packages/devtools/test/model/Pins.test.ts
  - packages/devtools/test/model/PinsText.test.ts
  - packages/devtools/test/model/RemediesPath.test.ts
  - packages/devtools/test/pinSessionFixtures.ts
  - packages/devtools/test/surface.test.ts
  - packages/devtools/test/surface.tst.ts
  - packages/devtools/src/model/Coverage.ts
  - packages/devtools/src/model/CoverageText.ts
  - packages/devtools/src/model/DiffQuestions.ts
  - packages/devtools/src/model/ImpactReplay.ts
  - packages/devtools/src/model/ImpactReplaySession.ts
  - packages/devtools/src/model/ImpactReplayText.ts
  - packages/devtools/src/model/PolicyDiff.ts
  - packages/devtools/src/model/PolicyDiffSession.ts
  - packages/devtools/src/model/PolicyDiffText.ts
  - packages/devtools/src/model/ReplaySeed.ts
  - packages/devtools/test/agreement/Agreement.test.ts
  - packages/devtools/test/agreement/AgreementFeature.ts
  - packages/devtools/test/agreement/arbitraries.test.ts
  - packages/devtools/test/agreement/arbitraries.ts
  - packages/devtools/test/agreement/runners.ts
  - packages/devtools/test/coverageFixtures.ts
  - packages/devtools/test/model/Coverage.test.ts
  - packages/devtools/test/model/CoverageText.test.ts
  - packages/devtools/test/model/DiffQuestions.test.ts
  - packages/devtools/test/model/DockModel.coverage.test.ts
  - packages/devtools/test/model/DockModel.diff.test.ts
  - packages/devtools/test/model/DockModel.replay.test.ts
  - packages/devtools/test/model/ImpactReplay.sealed.test.ts
  - packages/devtools/test/model/ImpactReplay.test.ts
  - packages/devtools/test/model/ImpactReplaySession.test.ts
  - packages/devtools/test/model/ImpactReplayText.test.ts
  - packages/devtools/test/model/PolicyDiff.classes.test.ts
  - packages/devtools/test/model/PolicyDiff.property.test.ts
  - packages/devtools/test/model/PolicyDiff.sealed.test.ts
  - packages/devtools/test/model/PolicyDiff.structural.test.ts
  - packages/devtools/test/model/PolicyDiff.test.ts
  - packages/devtools/test/model/PolicyDiffSession.test.ts
  - packages/devtools/test/model/PolicyDiffText.test.ts
  - packages/devtools/test/model/ReplaySeed.test.ts
  - packages/devtools/test/model/ReplaySeedUpgrade.test.ts
  - packages/devtools/test/replayFixtures.ts
  - AGENTS.md
  - apps/website/src/content/docs/docs/reference/upgrading.md
  - examples/effect-ui-newsroom/README.md
  - examples/effect-ui-newsroom/e2e/dev/golden/pin-export.txt
  - examples/effect-ui-newsroom/e2e/dev/policy-work.spec.ts
  - examples/effect-ui-newsroom/src/client/devtools.ts
  - examples/plain-page/README.md
  - examples/plain-page/e2e/a11y.spec.ts
  - examples/plain-page/e2e/isolation.spec.ts
  - examples/plain-page/e2e/policies-toolbar.spec.ts
  - packages/devtools-ui/README.md
  - packages/devtools/README.md
  - scripts/check-house-style.mjs
  - scripts/check-package-install.mjs
  - spec/README.md
  - spec/behaviors/28-devtools-screens.md
  - spec/behaviors/36-devtools-island.md
  - spec/behaviors/37-devtools-presets.md
  - spec/behaviors/38-devtools-explaining.md
  - spec/behaviors/39-devtools-policy-work.md
  - spec/behaviors/index.yaml
  - spec/decisions/241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md
  - spec/decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md
  - spec/decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md
  - spec/decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md
  - spec/decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md
  - spec/decisions/index.yaml
  - spec/devtools-spec/01-shell.md
  - spec/devtools-spec/02-screens.md
  - spec/devtools-spec/README.md
  - spec/invariants.md
  - spec/overview.md
  - spec/traceability.md
  - stryker.devtools-ui.mjs
  - stryker.devtools.mjs
  - .changeset/devtools-policy-work.md
  - .changeset/devtools-ui-policy-work.md
findings:
  critical: 4
  warning: 24
  info: 25
  total: 53
  necessity: 1
status: issues_found
---

# Phase QD-125: Code Review Report

**Reviewed:** 2026-12-09
**Depth:** standard
**Files Reviewed:** 206 (every file the phase added or changed outside `.planning`, diffed from 125-01's base `aebb04331`, plus the two changesets)
**Status:** issues_found

Four parallel `gsd-code-reviewer` runs split the scope by area; finding ids carry their group (`-A-`, `-B1-`, `-B2-`, `-C-`).

## Summary

**Group A (packages/devtools-ui source and tests).**

Part A is the dock island's side of phase 125: the Pins tab and its three entry points, the export block, the Policies
`Tree | JSON | Diff` segment, the Diff view and its replay section, the coverage overlay, the Roles tab's `Never asked`
section and the strip's `pins` item. Each file was read in full and against its diff from `aebb04331`, and the model
functions the island calls in `@qadi/devtools` were traced where a dock behaviour depends on them (`PinSession`,
`ExplorerSession`, `PolicyDiffSession`, `Coverage`, `Replay`, `ReplaySeed`, `ExportTest`).

The §13b rules hold. No file in `src/dock/` has an HTML sink or a `runSync`. Every dynamic style goes through custom
properties. The ARIA ids are minted from the panel id and were checked for collisions. The import rows are respected.
Pins are decoded only through `decodeStoredPins`, and every storage access runs inside `Effect.try`. Every changed
existing expectation (nine tabs, five sub-views, the segment buttons, the popover order, sixteen options, the
preferences-key wording) falls inside one of owner approval rounds 1 to 3.

The defects are behavioural. Most are in focus and in what assistive tech is told:
- a focus steal from the host page;
- two run announcements that are lost;
- the stored-pins clear confirmation sends focus to the body;
- the rename mode has no keys and no focus move.

Two contract gaps:
- `Open in Simulator` does nothing on an unresolved pin;
- the strip goes green over an assertion that cannot run.

One data-loss risk: under `localStorage`, two tabs overwrite each other's pins.

On test strength: DiffView's survivors are mostly unpinned negative cases. CoverageView is also below the mutation
break. `recorded.md` does not list it: 78.50, computed from `reports/mutation-devtools-ui/mutation.json`, whose sources
match HEAD byte for byte.

The necessity rubric (`necessity-review.md`) was read. Nothing here qualified: the one unreachable line found is dead
code (category 3), not a guard against nothing.

**Group B1 (packages/devtools: pins, export as a test, catalogue, dock model).**

This part covers the headless model in `packages/devtools`: pins and their session, export as a test, the catalogue
resolver from fix (a), the dock model wiring, explorer, timeline, text modules, goldens and surface pins. It holds to
the house rules (Match rather than switch, Effect.fn, no `Question` as an export source, pins decoded only through
`decodeStoredPins`, verdicts only from `simulate`). Fix (a) is wired consistently: the badge (`PinSession.wantFor`),
`open`, and the export (`pinCase`, which gets `declared` from the island's `TestExportSession`) all resolve through
`policyNamed`.

Each defect below was confirmed by running the code with `tsx` from the scratchpad. Nothing was written to the repo.
1. **Unasserted pin export (CR-B1-01, CR-B1-02).** "Copy as test" on a pin with no expectation produces text that
   does not compile under the repo's own `noUnusedLocals` (TS6133). When the pin's question fails, the export still
   reports `reproduces: true`, and the written `it.effect` is red in CI.
2. **Duplicate stored pin ids (CR-B1-03).** Stored pins whose ids repeat (or ids at or past 2^53) put the pin run loop
   into an endless re-run: 2,001 `qadi.devtools.pins.run` spans in 2,000 scheduler turns, and the second pin stays
   `Pending` forever.
3. **Reduced resource key (WR-B1-01).** A key that a nested-path redaction cut down but did not remove gets no
   placeholder. The skip comment then asks the user to fill stand-ins that cannot make the case reproduce.

The eleven goldens regenerate byte for byte. The targeted in-scope vitest run passed: 39 files, 421 tests, 2 skipped,
and the 2 skips are the two intentional `it.effect.skip` goldens.

### Carried items

1. **`PORT_FAILURES` hand-kept table: partly a defect (IN-B1-01).** A sixth port already fails to compile. The table
   (`ExportTest.ts:391`) and `PORT_NAMES` (`:374`) are mapped over `PortName`, so a missing key is TS2741. Three things
   are still written by hand and can drift without a compile error:
   - the `error` tag strings, typed `string`;
   - the `description` identifier strings;
   - five copy-pasted `failingIn` lambdas.

   If a port's error class is renamed, `failingPortOf` silently returns `undefined`, and every recorded failure of that
   port becomes `FailedWithoutTrace`. This is fail-safe, but the export stops working for that port. Fix: type `error`
   as `ErrorOf<PortTypes[K]>["_tag"]`, and build `failingIn` and the `none` names from core's `PORTS` /
   `tabulatePorts` (`PORTS[port].none.name`).
2. **Replay plan recomputed on every timeline notification: not a defect.** The code that does this is outside B1, in
   `ImpactReplaySession.ts:186-206`; B1 only holds its `DockModel.ts` wiring.
   - The plan is memoised on `(base, entries identity, declared identity)`.
   - It is recomputed only while a draft is held and no run is active (`compute` returns `Unavailable` before planning
     otherwise).
   - The cost is O(records × declared entries) through `policyNameOf`.
   - It is marked with a `shortcut:` comment that states its upgrade condition.

   This is a performance cost only, which is outside v1 scope. Results stay correct, because the flow is matched by
   `(base, draft)` and a stale plan is never shown.
3. **Devtools test flake under load: confirmed for this scope (WR-B1-03).** Neither `ExportTest.noleak.property.test.ts`
   nor `ExportTest.parse.property.test.ts` carries an explicit timeout. Both run 200 samples, each going through
   `simulate` and, in the parse test, TypeScript's parser.
   - Measured at `--maxWorkers=6`: noleak 2,711 ms, and parse "decisions" 1,412 ms against vitest's default 5,000 ms.
   - Commit 86a0471f5 fixed the same class of failure in `PolicyDiff.property.test.ts`, which took 0.4 s uncontended
     and exceeded 5 s under coverage on a loaded host.
   - No wall-clock waits were found. `settleTurns` is a bounded `yieldNow` loop, and the `TestClock` and `Deferred`
     uses are deterministic.

**Group B2 (packages/devtools: policy diff, coverage, impact replay, agreement corpus).**

The review covered the policy diff (`PolicyDiff`, `PolicyDiffSession`, `PolicyDiffText`, `DiffQuestions`), coverage
(`Coverage`, `CoverageText`), impact replay (`ImpactReplay`, `ImpactReplaySession`, `ImpactReplayText`, `ReplaySeed`), the
four new agreement members and their tests, with `DockModel.ts`, `ModelBounds.ts`, `TimelineFeed.ts` and `Catalogue.ts`
read for wiring. Every diff and replay verdict comes from `simulate` under fixtures, as AGENTS.md section 6 requires. No
module here walks policy tags, and no `evaluate` call appears in `src`.

Two findings were confirmed by running scratch probes against the real modules (in
`/private/tmp/claude-502/s/148556760093/scratchpad/b2probe/`, outside the repository):

- **CR-B2-01**: in `Revisions` mode the session takes "older" to mean "decided less recently". If two revisions of one
  name serve traffic at the same time, the real newer revision reads `Unavailable`. The older one is then diffed with the
  newer revision as its "earlier revision", so a widening the newer revision introduced is listed as a narrowing.
- **WR-B2-02**: a recorded question whose seed does not calibrate is asked as a bare subject but named as the recorded
  subject. The witness then reads "omar ... denied under the loaded policy, allowed under the draft" for a record whose
  outcome was `Allow`.

Carried items, each with a verdict:

| # | Item | Verdict |
|---|------|---------|
| 1 | The diff re-runs the finished prefix after a cancel | **Confirmed, WARNING** (WR-B2-04). This is the design, but it doubles the work of a cancelled run, and a stop or a defect during the re-read leaves `partial` undefined for good. |
| 2 | Diff and replay plans are recomputed on every timeline tick | **Confirmed, INFO** (IN-B2-01). It is a performance cost, which v1 does not review, and it holds even when the Diff view is closed. |
| 3 | Diff records are unbounded (no ModelBounds row) | **Not a defect** (IN-B2-02). `policyDiff` has a `Ring` row at `DIFF_QUESTION_BOUND`, and everything a result holds is bounded by the 500 candidates. |
| 4 | Coverage counts a record delivered twice, twice | **Confirmed, WARNING** (WR-B2-01). It is wider than the `shortcut:` comment says: every record of every batch is counted before the timeline deduplicates it, held records included. |
| 5 | `PolicyDiffSession` mutation score 76.92 | **Confirmed real gaps, WARNING** (WR-B2-05). Seven named behaviours are unpinned, among them the refresh when a seed lands that BEH-QD-1009 requires. |
| 6 | `PolicyDiff.property.test.ts` 60_000 timeout | **Not a defect** (IN-B2-03). P1 measured 2.9 to 4.8 s at a load average of 70 to 100, against 0.4 s uncontended. The sample is seeded and deterministic, so the timeout cannot hide a change in behaviour. |

**Group C (examples, spec, docs, scripts, changesets, stryker configs).**

Part C is the phase's documents and examples: the specification (behaviours 28 and 36 to 39, ADRs 241, 242 and 245 to 247,
invariants, overview, traceability, devtools-spec), AGENTS.md, both package READMEs, both changesets, the website upgrade guide,
the newsroom and plain-page examples and their e2e specs, the gate-14 and house-style scripts, and the two Stryker configs. I checked
each claim against the shipped code: exports, signatures, bounds, labels, tab ids, storage keys, `ModelBounds` rows,
`MountDevtoolsOptions` and the replay's measured reach.

The replay is described correctly everywhere I looked: the ADR's "Owner decision", BEH-QD-1010, INV-QD-495, the devtools README,
both changesets and the devtools-ui README all state the measured reach. An allowed `HasRelationship` or `HasActed` record is
answered, and every denied one and every `HasNotActed` record is `Unreplayable`. None of them says "all Unreplayable", and none says
replay works fully.

The AGENTS.md budget table row the phase added (`ExportTest.tst.ts`, 2/0) matches `NOT_CALLABLE_PIN_BUDGET`, and the file uses
`Params<…>` as the row says. The §13 and §13b claims (the third `scrollIntoView`, `TestExportPanel`'s Selection call, the two keys,
`Effect.try`) match the source. Every constant the spec states matches its code: `PIN_BOUND` 200, `PIN_TEXT_BOUND` 1,000,000,
`DIFF_QUESTION_BOUND` 500, a diff chunk of 50, `REPLAY_CHUNK` 25, `REPLAY_FLIP_BOUND` 200, and coverage bounds of 50 and 2000.

No blockers. The defects are documentation claims that do not match the code, all at Warning:

- The upgrade guide is now inconsistent with itself.
- The DockModel row in the overview is incomplete.
- The tab is called "Questions" where its label is "Guards".
- Two documents say the export's fixtures are `scriptedPort` doubles.
- A `ModelBounds` row name that does not exist.
- The plain-page README has no row for `toolbar.spec.ts`.

### Carried items

1. **`examples/plain-page/README.md` lacks a `toolbar.spec.ts` row.** Confirmed, see WR-C-01. Every other spec in `e2e/` has a row:
   a11y, csp-and-modal, isolation, keyboard, policies-toolbar and production. `dock.ts` is a helper and needs none.
2. **Changesets' leads carry no release number.** Not a defect. Of the 166 pending changesets, 107 carry no release number in their
   lead and 59 do, so both forms are current practice. The group is fixed at 0.12.0 (`.changeset/config.json`), so `minor` resolves
   to 0.13.0 for every member, and the CHANGELOG heading states that version. `minor` with a "**Breaking.**" lead is how this repo
   writes a pre-1.0 breaking change; the 0.13 explaining pair does the same.
3. **`stryker.devtools.mjs` `disableTypeChecks: "packages/devtools/src/**/*.ts"`.** Correct, and not a defect. In the installed
   `@stryker-mutator/core` 10.1.1, `FileMatcher` turns the default `true` into `**/*.{js,ts,…}` over every sandbox file
   (`dist/src/config/file-matcher.js`), so the default really did prepend `// @ts-nocheck` to `test/exported/*.test.ts` and break
   the byte comparison. The new glob covers `mutate` (`src/model/**/*.ts`). The tightest form would be
   `packages/devtools/src/model/**/*.ts`, but `src/**` costs nothing, because vitest never type-checks.
4. **`policy-work.spec.ts` is self-contained, and its golden is stable.** Self-contained: yes.
   - Each test signs in through its own request context and opens its own dock in a fresh browser context, so `localStorage`
     starts empty.
   - The replay test makes its own reader denial.
   - The widening test's witness is the Simulator question, which sorts first by origin.
   - The coverage test resets the window first.
   - `workers: 1` (`playwright.config.ts`) serialises the shared dev server.
   - `page-pause.spec.ts` publishes its own draft, so `karimPoliticsDraft` stays unpublished for the `403`.

   The golden is stable: the hash `ff908719` is `policyHashOf(publishArticle)` and the label is deterministic. It moves only when
   the newsroom's policy or the export template changes, and the package golden `named-pin-catalog-form.test.ts` catches a template
   change first. The caveat is that this golden is a hand copy that nothing compiles or regenerates (IN-C-05).

The necessity rubric (`necessity-review.md`) was read. None of the reviewed files guards against a state that cannot occur, so there
are no necessity findings.

## Carried items: verdicts

**Group A (packages/devtools-ui source and tests).**

1. **`Pin question` on an unreplayable record: not a defect against the contract.** UI-SPEC says `Pin question`
   "follows exactly the presence rule of `replay in simulator`". Both render under the one `entry._tag ===
   "TimelineDecision"` guard (`Inspector.tsx:183-200`). `replayInput` answers `Replayable` for every decision row and
   `NotReplayable` only for an orphan (`packages/devtools/src/model/Replay.ts:75-99`), so "a row that cannot be
   replayed" is exactly the orphan, where both buttons are absent. A record whose seed does not reproduce (the impact
   replay's `Unreplayable`: Withheld, RecordedFailure, Erased) still pins; the card names its `unseeded` fields
   (`PinSession.ts:621-633`, `PinsView.ts:177`). One asymmetry remains, recorded as IN-A-01.
2. **A diff started elsewhere is not announced: confirmed, but narrower than stated.** Nothing in the island starts a
   diff except the Diff panel's own button. The only other caller would be a host calling the public
   `model.policyDiff.run()`. The real gap is a run started from the panel whose panel instance unmounts before the run
   ends (tab switch, Tree/JSON switch, dock collapse). The announcement it owes lives in a component ref. See
   WR-A-02. The replay section has the same gap.
3. **Two `inspect` calls to open a row: not a defect.** Each column zips its own policy with its own trace
   (`DiffView.ts:202-205, 223-227`), so two calls are inherent. There is a further cost, outside v1 scope: `diffView`
   rebuilds the whole layout on any disclosure toggle, and `branchOf` re-runs `inspect` for every verdict row's branch
   label each time (`DiffView.ts:259-264`). Performance only; no correctness effect.
4. **`DiffView` mutation score 77.82: confirmed test gaps** (57 of 269 survive). The behaviours left unpinned are named
   in WR-A-08. CoverageView (78.50, 43 survivors, 13 with no coverage) is in WR-A-09.
5. **Plan 23's subtabs scroller allowance: within the approval.** Round two, change (5), approved "the sub-view
   tablist scrolls in its own box". The isolation spec's new clause, `node.closest(".qd-subtabs") === null`, exempts
   only the `.qd-subtabs` element and its descendants. That element holds only the `role="tab"` buttons
   (`Inspector.tsx:202-230`). The tabpanel `.qd-subpanel` is a sibling and is still checked, and so is the dock body's
   own overflow. The README row and the test titles changed to match, and nothing else was relaxed.

## Critical Issues

### CR-B1-01: An unasserted pin's export reports `reproduces: true` even when its question fails, and writes a non-skipped test that is red in CI

**File:** `packages/devtools/src/model/ExportTest.ts:242` (`holds`, `Nothing: () => true`), and `:769-787` (`pinCase`)
**Issue:** For a pin with no expectation, `holds(Nothing, simulated)` is `true` whatever `simulate` answered. The case
is then written as `it.effect`, not `.skip`. Its body is `const decision = yield* evaluate(...)`, which fails the test
whenever the evaluation fails.

Reproduced: a pin over `hasAction("read")` with no action. `simulate` gives `Failed MissingAction`. This is the state
the badge itself shows as `Unresolved { CannotRun: "the question has no action" }`. Yet `exportTest(ExportSource.Pin)`
answers `Exported { reproduces: true }`, and the text, pasted, fails with `MissingAction`.

This breaks the module's own contract (lines 8-10: "`reproduces` says whether that run gave the outcome the case
asserts") and BEH-QD-1002's "a pasted file never asserts a guess". The island offers "Copy as test" on every pin row
(`devtools-ui/src/dock/panels/PinsPanel.tsx:218`). No test covers this case: `ExportTest.test.ts:227` uses a question
that runs.
**Fix:** "Can be evaluated" is what an unasserted case asserts, so check it:
```ts
Nothing: () => outcome._tag === "Decided",
```
Also consider refusing a pin with no action, as the badge does: return a new `NotExportableReason` (for example
`CannotRun`) from `pinCase` when `pin.input.action === undefined`. Add a test that exports an unasserted pin whose
question fails and asserts `!reproduces` and `it.effect.skip(`.

### CR-B1-02: The export of a pin with no expectation does not compile under `noUnusedLocals` (TS6133)

**File:** `packages/devtools/src/model/ExportTest.ts:549-550`, `:506` (`Nothing: () => []`)
**Issue:** For `Expected.Nothing`, the binding is still `const decision = yield* ${run};`, and no assertion line reads
`decision`. The emitted text was generated and compiled with `tsc --strict --noUnusedLocals` (this repo sets
`"noUnusedLocals": true` in `tsconfig.base.json:28`). Result:
`error TS6133: 'decision' is declared but its value is never read.` oxlint's `no-unused-vars` would also flag it.

D-11 and BEH-QD-1001 require the output to compile. The goldens never exercise this path: `asserted-pins.test.ts`
drops the unasserted pin, and there is no golden for a single unasserted pin. So `pnpm typecheck` cannot catch it.
**Fix:** Do not bind a value no line reads:
```ts
const binding =
  self.expected._tag === "Fails"
    ? `const failure = yield* Effect.flip(${run});`
    : self.expected._tag === "Nothing"
      ? `yield* ${run};`
      : `const decision = yield* ${run};`;
```
Add an `unasserted-pin.test.ts` row to `test/exported/cases.ts`, so the path is compiled, linted and run like the
other goldens.

### CR-B1-03: Stored pins with a repeated id (or an id at or past 2^53) make the pin session re-run forever

**File:** `packages/devtools/src/model/PinSession.ts:353` (`nextId`), `:478-492` (`settle`), `:495-501` (`nextJob`);
`packages/devtools/src/model/Pins.ts:114` (`id: Schema.Finite`), `:230-242` (`decodeStoredPins`)
**Issue:** `decodeStoredPins` admits any finite `id` and never checks that ids are unique. The session addresses slots
by id: `settle` uses `slots.findIndex(({ pin }) => pin.id === job.id)`, while `nextJob` walks slots by position.

Take two slots with id 1. `nextJob` hands out the second slot's job. `settle` finds the first slot, sees
`slot.want !== job.want`, and returns without settling. The loop then picks the same job again, forever.

Reproduced with `decodeStoredPins(encodeStoredPins([pinA(id 1), pinB(id 1)]))`, which answers `Stored`. After 2,000
scheduler turns there were **2,001** `qadi.devtools.pins.run` spans, and badges read `Allowed,Pending`. The second pin
never settles, and the dock keeps burning CPU and opening spans in the host page.

A valid list reaches the same state: with a stored id of `9007199254740992`, `nextId = max + 1` rounds to the same
value, so the next `pin` command creates a duplicate.

The stored text is the declared trust boundary (D-02: "any script on the origin can write it"), and Phase 127's pins
resource will read the same codec. The decoder accepts a list that the model cannot run.
**Fix:** Refuse such a list at the boundary, and stop addressing slots by id:
```ts
// Pins.ts
id: Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER - PIN_BOUND })),
// decodeStoredPins, after the decode:
new Set(pins.map(({ id }) => id)).size !== pins.length
  ? PinStorageRead.Unreadable({ reason: PinStorageRefusal.Malformed() })
  : ...
```
In `settle`, find the slot whose `want` (or `draft.want`) is the job's own, by identity, not the first slot with that
id. Add a regression test that decodes duplicate ids and asserts `Unreadable`.

### CR-B2-01: "Older revision" is the less recently decided one, so concurrent revisions invert the diff or make it unavailable

**File:** `packages/devtools/src/model/PolicyDiffSession.ts:236-271` (with `packages/devtools/src/model/Catalogue.ts:155`)
**Issue:** `revisionsOf` keeps the rail's order and calls it "newest first". `targetOf` then takes
`earlier = revisions.slice(indexOf(shown) + 1)` and picks the first of those as the loaded "older" revision. The rail is
built by `policiesSeen`, which walks the timeline newest-first by *decision*. So "older" means "its last decision was
earlier", not "an earlier revision". When two revisions of one name decide alternately, which is the normal state during
a canary or a rolling deploy and the moment this view is most useful, the following happens (verified by probe):

- Newer revision B decides at t=1, older A at t=2. The rail order is `[A, B]`.
- Showing B gives `Unavailable`, because nothing comes after B in the rail.
- Showing A gives `Planned` with `loaded = B` and `draft = A`, and `policyDiffText.base` says "Comparing docs.edit#A with
  the earlier revision docs.edit#B". If B added `contractor`, the diff lists it under **Narrowings** ("No longer
  allowed"), not Widenings.
- Each later decision can swap the order. `sync` then sees a different pair, drops a `Done` result and interrupts a run,
  so the view moves between Unavailable, Planned and inverted results as traffic arrives.

**Fix:** Order revisions by when each was first seen, not by its last decision. Add `firstAt` to `PolicySighting`: the
smallest `at` among its decisions, kept in `record` the way `lastAt` is. Sort `revisionsOf` by `firstAt` descending,
with a declared-but-unrun sighting (`firstAt: undefined`) newest. Pin the case with the two-revision interleaved timeline
above.

```ts
const revisionsOf = (name: string) =>
  dedupeByHash(deps.sightings.getSnapshot().filter(({ policy }) => nameOf(policy) === name))
    .sort((a, b) => (b.firstAt ?? Infinity) - (a.firstAt ?? Infinity));
```

## Warnings

### WR-A-01: The Diff view leaving on its own steals focus from the host page

**File:** `packages/devtools-ui/src/dock/panels/PolicyExplorer.tsx:239-251` (used at 262)
**Issue:** `useFocusLeavingDiff` calls `focusPanel()` whenever the view goes from `Diff` to another view and
`scope.activeElement` (the shadow root's) is not a connected HTMLElement. When focus is outside the dock entirely, the
shadow root's `activeElement` is `null`, so the branch fires. The comparison `active === document.body` can never be
true, because `active` is read from the shadow root.

The view can leave `Diff` with no user action: when a two-revision diff loses its second revision, `ExplorerSession`
forces the view back to `Tree` (`packages/devtools/src/model/ExplorerSession.ts:255-257`). That happens when
`setSightings` runs after the bounded log evicts the older revision's records (`ExplorerSession.ts:286-290`), or when a
`configure` changes `declared`.

Failure: a developer has the dock open on a revision diff and is typing in their app's form. Decisions stream in and
evict the old revision. The dock pulls focus into its tabpanel, and the developer's keystrokes go to the dock.
**Fix:** move focus only when it was lost from inside the dock, not when it is somewhere else on the page:
```ts
const scope = root.current?.getRootNode();
const inDock = scope !== undefined && "activeElement" in scope ? scope.activeElement : null;
const page = root.current?.ownerDocument.activeElement ?? null;
// Focus was removed with a Diff control: the shadow root holds none and the document fell back to <body>.
const lost = inDock === null && (page === null || page === root.current?.ownerDocument.body);
if (lost || (inDock instanceof HTMLElement && !inDock.isConnected)) focusPanel();
```
Add a test: a revision diff, focus on a host `<input>`, the other revision evicted, focus stays on the input.

### WR-A-02: A run's end is never announced if its panel unmounted while it ran

**File:** `packages/devtools-ui/src/dock/panels/DiffPanel.tsx:135-153`; `packages/devtools-ui/src/dock/panels/ReplaySection.tsx:122-140`
**Issue:** The announcement a run owes, and the focus move, are keyed on `pressed`, a `useRef` of the panel instance.
`PolicyDiffSession` and `ImpactReplaySession` are model-owned, so leaving the view does not stop a run
(`PolicyDiffSession.ts:441-480`). But `DiffPanel` unmounts on a tab switch (`Shell.tsx:414-416`) or on a `Tree`/`JSON`
switch (`PolicyExplorer.tsx:357-363`), and the remount starts with `pressed` undefined.

Failure: a screen-reader user starts a 500-question diff, goes to Pins, and comes back to a finished diff. The polite
region never said "N widenings ...", although UI-SPEC's announcement table requires it for "Diff finished" and
"Replay finished". The same applies to a host calling `model.policyDiff.run()` directly.
**Fix:** hold "an announcement is owed" at mount scope rather than in the panel. One way: a small store in the renderer
(or `IslandSessions`) set by the run buttons. A subscriber built once in `Renderer.tsx` watches `model.policyDiff` and
`model.impactReplay` and announces Done, Cancelled or RunFailed through `announcer.announce` while the flag is set.
Keep the focus move in the panel, done only while it is mounted. Add a test: run, switch tab, let it finish, read the
polite region.

### WR-A-03: `Clear stored pins` drops focus to the document body on both steps

**File:** `packages/devtools-ui/src/dock/panels/PinsPanel.tsx:102-124, 308-318`
**Issue:** UI-SPEC's focus table says the first press puts focus on `Keep stored pins` (the safe choice), and keeping
returns focus to the original button. `Clear` swaps a lone `<button>` for a `<p>` plus a new row, so the pressed
button unmounts. `onAsk` and `onKeep` set no focus target. Only `onConfirm` does, at line 315.

Failure: a keyboard user presses `Clear stored pins` and focus falls to `<body>`, outside the dock. The next Tab starts
from the top of the host page. The destructive confirmation they have to answer is not where they are. The same
happens after `Keep stored pins`. The test at `test/dock/PinsPanel.test.ts:262-294` checks text and storage, never
`activeElement`.

PolicyExplorer's `Reset coverage` already does this correctly (`PolicyExplorer.tsx:269-279, 340-347`).
**Fix:** copy that pattern. Hold refs to the clear button and the keep button. Set `focusAfter.current = { keep: … }`
in `onAsk` and `{ opener: "clear" }` in `onKeep`. Serve them in the existing layout effect. Pin both in the test.

### WR-A-04: Rename mode has no focus move, no Enter or Escape, and returns focus to the card instead of `Rename pin`

**File:** `packages/devtools-ui/src/dock/panels/PinsPanel.tsx:153-169, 258, 267-278`
**Issue:** UI-SPEC (Focus table and Key reference) requires four things:
- `Rename pin` moves focus to the label input, with its text selected;
- Enter saves;
- Escape keeps the old label;
- both return focus to `Rename pin`.

The code does none of them:
- `startRename` only sets view state, so focus stays on `Rename pin`, below the input that just appeared above it;
- the `<input>` has no `onKeyDown` and sits in no form, so Enter and Escape do nothing;
- `save` and `keep` focus the `<li>` card (`focusAfter = { card }`), and `test/dock/PinsPanel.test.ts:236-247` pins
  that deviation.

Plan 08's key decision says focus moves only "where the pressed control is gone". But `Rename pin` is never gone: the
actions row renders in rename mode too. So that rule does not explain the deviation.
**Fix:** keep a ref to each card's input, and focus and select it in the layout effect after `startRename`. Add
`onKeyDown` with Enter calling `onSave` (unless the save is `aria-disabled`) and Escape calling `onKeep`. Return focus to
that card's `Rename pin` button. Update the test to the contract, or record an owner-approved change to it.

### WR-A-05: `Open in Simulator` is an inert button on exactly the pins it is promised for

**File:** `packages/devtools-ui/src/dock/panels/PinsPanel.tsx:290-294`; `packages/devtools-ui/src/state/PinsView.ts:203`
**Issue:** UI-SPEC: "`Open in Simulator` is always present: an unresolved pin still opens, and the Simulator states what
is missing." The panel calls `model.pins.open(id)` and returns silently on `false`. `open` returns `false` whenever
`policyOfPin` is `undefined` (`packages/devtools/src/model/PinSession.ts:687-690`), which is every pin whose badge is
`Unresolved` for its policy (an undecodable inline body, or a named policy not declared).

Failure: the viewer presses an enabled `Open in Simulator` on an `UNRESOLVED` card. Nothing happens: no tab switch, no
announcement, no reason. That is the "inert" control the dock's absent-never-disabled rule forbids.
`test/dock/PinsPanel.test.ts:322` checks the button is not `aria-disabled` but never presses it.
**Fix:** either make `open` put the pin's input in the Simulator with the policy left for the Simulator to report as
missing (the contract), or have the layout give the control a reason for an unresolved pin and render it
`aria-disabled` and described, as `Copy as test` is. Add a test that presses it on an unresolved pin.

### WR-A-06: Two tabs of one origin silently overwrite each other's pins (last writer wins)

**File:** `packages/devtools-ui/src/PinStorage.ts:58-69`; `packages/devtools-ui/src/Mount.ts:269`
**Issue:** Under the eager mount the backend is `localStorage`, which every tab of the origin shares. The value is read
once, at the mount. `write` then `setItem`s the whole in-memory list with no check that the stored text is still what
this tab last read or wrote. There is no `storage` event listener.

Failure:
1. Tab A and tab B are both open.
2. A pins X, so the page holds `[X]`.
3. B, which read `[]` at its mount, pins Y and writes `[Y]`.
4. X is gone from storage, and a reload of A shows only Y.

The same path lets an older dock in one tab overwrite a newer dock's format that it read as `Empty` before the newer
tab wrote. That is the case INV-QD-490 means to protect, though the invariant is stated only for a value that was
`Unreadable` at read time.

The threat model covers disclosure across tabs and viewers (T-125-02, T-125-03) but not this loss. The empty card
promises "Pins are kept in this browser for this site."
**Fix:** compare and set. Keep the text this storage last read or wrote, and `getItem` before each `setItem`. If the
stored text differs, do not write. Move to a state that says the pins changed in another tab, decoded through
`decodeStoredPins` as at mount, with a reload or merge offered. Alternatively, listen to `storage` events for
`PINS_KEY` and re-decode. Either keeps "decoded only through `decodeStoredPins`". Add a two-backend test.

### WR-A-07: The strip's `pins` item reads `Healthy` while an asserted pin cannot run

**File:** `packages/devtools-ui/src/state/StatusStrip.ts:143-149, 172-176`
**Issue:** UI-SPEC: the dot is "`Healthy` when everything asserted is `ok`", and "`Muted` while only pending or
unresolved". `pinsItem` returns `Healthy` whenever `tally.passed > 0` and nothing fails. It ignores `tally.unresolved`.
The strip's words (`pinsText.strip`) also leave out the unresolved count, so nothing on the strip reveals it.

Failure: three asserted pins, two `ok` and one whose named policy is no longer declared. The strip shows a green
`pins 2 ok · 0 fail`, the one always-visible signal says every assertion holds, and one does not run at all.
`test/state/StatusStrip.test.ts:315-324` pins pending-aside as `Healthy` but never pins passed plus unresolved.
**Fix:** decide the tone from the rows, which `pinsInputOf` already has. `Healthy` only when no asserted row (current
or draft) has an `Unresolved` badge. Otherwise `Muted`, or `Warn` if the owner prefers. `tally.unresolved` also counts
unasserted pins, so it cannot be used alone. Add the passed-plus-unresolved case to the test.

### WR-A-08: DiffView's surviving mutants are unpinned negative behaviours (carried item 4)

**File:** `packages/devtools-ui/src/state/DiffView.ts` (lines below); `packages/devtools-ui/test/state/DiffView.test.ts`
**Issue:** 57 of 269 mutants survive (`reports/mutation-devtools-ui/mutation.json`, sources identical to HEAD). The
tests assert what is present and rarely what must be absent. These behaviours can regress unseen:
- **A complete run is never marked partial**: `resultOf(diff, base, false, …)` mutated to `true` survives (415), so
  every finished run's headings could carry `partial`. The same is true of the run button after Done not being
  disabled (414).
- **The "listed as a widening and a narrowing" note appears only on incomparable rows** (277: `? note` forced true, and
  `&&` turned into `||`, both survive). Every row could carry the note.
- **Explanations are collapsed until asked** (223: `open && compared` forced true survives). Both columns could render
  on every row.
- **Opening one row opens only that row** (255, 285: the key template turned into an empty string survives). Every row
  would share one disclosure key.
- **`None among these questions.` only for an empty list** (331 forced true survives).
- **Which obligation a widening names** (186-198, eighteen survivors). Nothing pins "Drops an obligation: … no longer
  requires {id}" when the loaded allow owes several duties, nor the `a duty` fallback.
- **The `Show all` disclosure boundary at exactly 8 subjects** (243, `>` to `>=`) and **no affected line when the
  filter leaves no subject** (239).
- **A narrowing's branch label is read from the loaded policy, not the draft** (261), and **changed-node lines carry
  their before and after labels** (306-311).

`fieldsWords` (181) and the `"no action"`/`"no resource"` literals (175-176) are equivalent or near-equivalent
mutants; they are not test gaps.
**Fix:** add negative assertions to `DiffView.test.ts`:
- a Done layout has no `partial` and an enabled run;
- an unrelated row has no note;
- a closed row has no columns;
- toggling row A leaves row B closed;
- a non-empty list has no `empty` line;
- a loaded allow with duties `[a, b]` against a draft with `[a]` names `b`;
- exactly 8 and 9 subjects;
- a narrowing whose branch label differs between the two policies;
- an opened changed-node list with labels.

### WR-A-09: CoverageView is also below the mutation break, and `recorded.md` omits it

**File:** `packages/devtools-ui/src/state/CoverageView.ts:37, 110-116, 151, 167, 204`; `packages/devtools-ui/test/state/CoverageView.test.ts`
**Issue:** From the same report: CoverageView scores **78.50** (43 of 207 survive, 13 with no coverage at all). That is
below the break of 80, but `recorded.md` lists only `PolicyDiffSession` and `DiffView` below 80. The unpinned
behaviours:
- **The revisions-bound warn line** (`coverageText.revisionsBounded`, 110-116) is never executed by any test. Plan 23
  added it as a key decision: a leaf asked only in a shed revision reads as never asked.
- **`Reset coverage` only under the Recorded source** (`canReset`, 151): the `||` and forced-true mutants survive, so
  nothing pins that `Asserted pins` hides the reset. UI-SPEC: "Reset button (Recorded source only)".
- **No drops line under the Pins source** (167 forced true survives).
- **A hashless (inline) policy's revision is matched by value** (37, no coverage).
- **`Every declared role and permission was asked` only when both lists are empty** (204, the `||` mutant survives).
  A role with no permissions could be unasked while the sentence says all were asked.
**Fix:** add tests for:
- `omittedRevisions > 0`;
- the Pins source with a Counted reading (no reset, no drops line);
- an inline policy's coverage;
- `neverAskedView` with an unasked permissionless role and no unasked permission.

Correct the per-module line in `recorded.md` so the phase gate states every module below the break.

### WR-B1-01: A resource key a nested-path redaction reduced (still present) is not a placeholder, so the skip comment asks for stand-ins that cannot help

**File:** `packages/devtools/src/model/ExportTest.ts:317-336` (`filled`, the `!Object.hasOwn(resource, key)` filter at
`:329`), `:569-578`
**Issue:** Core counts a key as erased when the projection removed it, or kept it in a reduced form
(`Redaction.ts:216-221`: "how a nested path ... shows up"). `filled` assumes "a key still held was not erased" and
drops every erased key the resource still holds. The reduced value is then written as if it were the real one, with
no placeholder and no note.

Reproduced:
- Policy `hasResourceAttribute("meta", fieldMatch("secret", eq(literal("s"))))`, recorded `Allow`.
- Redaction `Paths(["id", "meta.public"])`, so `erased.paths = ["meta"]` and `resource.meta = { public: 1 }`.
- The export answers `reproduces: false` and writes `it.effect.skip`.
- The comment says "fill in stand_in_1 … stand_in_7 (the placeholders above), then remove .skip". Those are the seven
  unseeded subject and port fields. Filling them with the real values can never reproduce the `Allow`, because
  `meta.secret` is gone and is not listed anywhere.
- When a seed calibrates, `holes` is empty. The text then says "Nothing is missing from the question: the expectation
  is what does not hold" (`:571-574`), which is false.

This breaks D-11: "A value the sink's redaction erased (the record's `erased` paths) … becomes a top-level `const`". No
value leaks (INV-QD-493 holds); the guidance is wrong.
**Fix:** Treat every key in `erased.paths` as a hole, whether or not the resource still holds it. For a reduced key,
type the stand-in with the reduced JSON value (or `Readonly<Record<string, unknown>>`), and say "reduced by this
record's redaction" in the comment and in `exportTestText.placeholder`. Add a golden for a nested-path redaction.

### WR-B1-02: `UNUSABLE_NAMES` omits names the template itself imports, so an accepted catalog export name can produce a file with a duplicate import

**File:** `packages/devtools/src/model/ExportTest.ts:182-194`, `:454`, `:297-308`, `:589`
**Issue:** The guard says it lists "every name the template itself binds". The template also imports these, and none
of them is in the set:
- `PortReply`, `scriptedPort` and the five port descriptions (`attributeResolverPort`, `decisionHistoryPort`,
  `relationshipResolverPort`, `customPredicatePort`, `signatureHistoryPort`), for a failing-port case (`:454`);
- the stand-in types `PermissionKey`, `RelationshipEdgeInput`, `ActedEventInput`, `SignatureInput`, through
  `import type` (`:297-308`, `:589`).

Example: `catalog: { exportName: "scriptedPort" }` with a recorded port failure whose `policyRef` is declared. That
emits both `import { …, scriptedPort, … } from "@qadi/core"` and `import { scriptedPort } from "./catalog.ts"` (TS2300
duplicate identifier). The export is reported `Exported`, not `CatalogNameNotIdentifier`. The names are unlikely, but
the guard exists for this case and is incomplete.
**Fix:** Derive the set from the tables that already hold the names, rather than keeping a third list:
```ts
const UNUSABLE_NAMES = new Set([
  ...RESERVED, "Effect", "Layer", "TestClock", "describe", "expect", "it", "decision", "failure", "policy", "ports", "subject",
  "PortReply", "scriptedPort", "currentSubjectLayer", "evaluate", "evaluationEnvironment", "fromJsonValue", "isAllowed", "makeSubject", "mergePorts",
  ...Object.values(PORT_NAMES).flatMap(({ none, fixture }) => [none, fixture]),
  ...Object.values(PORT_FAILURES).map(({ description }) => description),
  ...Object.values(STAND_INS).flatMap(({ types }) => types),
]);
```

### WR-B1-03: The two `ExportTest` property sweeps run on the default 5 s timeout and are the in-scope flake under load

**File:** `packages/devtools/test/model/ExportTest.noleak.property.test.ts:173-201`;
`packages/devtools/test/model/ExportTest.parse.property.test.ts:253-267`, `:269-295`
**Issue:** These are CPU-bound sweeps of 200 samples each: every sample runs `exportTest` (which goes through
`simulate`), and the parse test also runs TypeScript's parser.
- Measured at `--maxWorkers=6` on an unloaded host: 2,711 ms (noleak) and 1,412 ms / 738 ms (parse), against
  vitest's default 5,000 ms.
- The diff sweep that commit 86a0471f5 had to fix took 0.4 s uncontended and exceeded 5 s under `pnpm coverage` on a
  loaded host. The noleak sweep starts roughly 7x closer to that limit.
- Plan 22's "2 failing files at 130 s under host load, identical rerun passed" matches this failure mode.

**Fix:** Follow the convention `PairingOracle.property.test.ts` and `PolicyDiff.property.test.ts` use. Pass the third
argument, with the same comment:
```ts
    }),
    // The sweep is CPU-bound; under coverage on a loaded host it can exceed the default five seconds.
    60_000,
  );
```

### WR-B1-04: The reproduce check is looser than the assertion the text writes, for an allow's fields

**File:** `packages/devtools/src/model/ExportTest.ts:230-239` (`holds`), against `:489-492` (`assertionLines`)
**Issue:** The two sides do not use the same comparison, although `holds` says it reads "the same facts the text's
`expect` calls read":
- `holds` compares visible fields with `sameVisibleFields`, which is lattice equality: order-insensitive, and `["a",
  "a.b"]` equals `["a"]`.
- The text asserts `expect(decision.visibleFields).toEqual([...recorded])`, which is exact and ordered.

When the run's fields equal the record's in the lattice but are spelled differently, the export says
`reproduces: true` and writes a running `it.effect` that fails in CI. This can happen for a calibrated seed input that
takes another branch of an `AnyOf`, or when a strategy merges fields in another order.
**Fix:** Check what the text asserts, with the same equality:
```ts
(detail.fields === undefined
  ? outcome.decision.visibleFields === undefined
  : Equal.equals(Data.array([...detail.fields]), Data.array([...(outcome.decision.visibleFields ?? [])])))
```
Alternatively, have the text assert the lattice relation itself (an `expect(sameVisibleFields(...)).toBe(true)` line,
importing `sameVisibleFields`).

### WR-B2-01: Coverage counts every record of every batch before the timeline deduplicates it (carried item 4)

**File:** `packages/devtools/src/model/Coverage.ts:361-375`, `packages/devtools/src/model/TimelineFeed.ts:296`
**Issue:** The feed calls `coverage(records)` with the whole batch *before* `timeline.acceptMany`, and `accept` counts
every `Decided` record in it. The timeline silently drops a record that repeats a slot it holds (`Timeline.ts:146`: "a
duplicate is ... the ordinary consequence of a feed that replays and a client that reconnects"). Coverage drops none of
them.

The `shortcut:` comment says only an evicted record can be counted twice. In fact a record the ring still holds is
counted again too. Scenario: a `configure` that changes the timeline capacity, or hands in an equal but new source object,
runs `resize` and then `restart` (`TimelineFeed.ts:364`). The new read delivers the source's backlog again, up to
`DEFAULT_LOG_CAPACITY` = 500 records. The timeline keeps its 500 entries and adds nothing, but every node those records
reached now reads "reached 2 times this session" and `decisions` doubles. `windowStart` is not affected.

**Fix:** Count only what the fold admitted. Either have `acceptMany` return its `TimelineChange` and pass coverage the
`added` decision entries (plus the batch's own records the bound evicted, which `lost` already identifies), or keep a
bounded seen-set keyed by `(environment, evaluationId)`, sized at least to capacity plus the source backlog and cleared
by `reset`. Add a test that feeds one batch twice and expects one count. Rewrite the `shortcut:` comment, or remove it.

### WR-B2-02: A recorded question whose seed does not calibrate is asked bare but named as the recorded subject

**File:** `packages/devtools/src/model/DiffQuestions.ts:79-89`, `packages/devtools/src/model/PolicyDiff.ts:280-282`, `packages/devtools/src/model/PolicyDiffText.ts:202`
**Issue:** Fix (b) builds a recorded question on its calibrated seed. When the seed does not calibrate, which by the
owner's measurement is every `HasNotActed` record, every denied `HasRelationship`/`HasActed` record, and any record a
custom predicate or attribute leaf stops from calibrating, the question falls back to `replayInput`. That is the subject
id with no roles, permissions or attributes, yet `affectedOf` names it `Known { subjectId, from: "Recorded" }`, and the
witness and the affected line read just the id.

Probe (`b2probe/probe.test.ts`): loaded `allOf([hasRole("editor"), hasNotActed("approve")])`, record of omar holding
`editor`, outcome **Allow**, seed `Unreplayable`. With draft `anyOf([loaded, hasAction("read")])` the diff reports
"Witness: omar · read · -: denied under the loaded policy, allowed under the draft." and "Reaches omar (recorded)." The
row claims omar gains access the record shows he already had. That is the class of claim fix (b) set out to remove ("no
witness names a subject the loaded policy allows"), and it also breaks the UI-SPEC rule that "a row never names a subject
its question did not ask about".

**Fix:** Do one of the following:

- Drop a recorded question that has no calibrated seed. It adds nothing beyond its subject id, and the empty-subject
  synthesised questions already ask its action and resource. A run started before seeds land then asks fewer questions,
  and the plan refresh in BEH-QD-1009 states it.
- Or carry `seeded: false` on such a question and phrase it distinctly in `affectedOf`/`phraseOf` (`omar, holding
  nothing the record could show`).

Update BEH-QD-1006/1010's "on `replayInput(entry).input` otherwise" clause to match.

### WR-B2-03: The session keeps a result when the questions' inputs move, but BEH-QD-1009 says it MUST discard it

**File:** `packages/devtools/src/model/PolicyDiffSession.ts:12-17, 194-195, 374`; `spec/behaviors/39-devtools-policy-work.md:981`
**Issue:** The spec says: "A change of the draft, the base or the questions' inputs while results are shown MUST return
the session to its planned state and discard the results, interrupting a running run." The session matches a held run
only on `(loaded, draft, granted)`, and its header states the opposite: "The questions the Simulator, the pins and the
timeline hold move without touching a result."

Scenario: a viewer runs the diff, edits the Simulator question (or removes the pin that witnessed a widening), and still
sees `Done` with the old witness and the old "Reaches carol (Simulator)" line for a question the Simulator no longer
holds. AGENTS.md section 11 makes the spec normative, and the tests pin the code's reading. The two disagree, and nothing
catches it.

**Fix:** Decide which is right and make the other match in the same change. To follow the spec, add the planning inputs
(simulator input, pin list identity, entries) to `Held` and to `matches`. To keep the code, rewrite the BEH-QD-1009
requirement ("a change of the draft, the base or the grant ... ; the questions moving keep the result, which states how
many it evaluated").

### WR-B2-04: A cancel re-runs the finished prefix, and a stop during the re-read leaves no partial (carried item 1)

**File:** `packages/devtools/src/model/PolicyDiffSession.ts:487-514` (and `391-394`)
**Issue:** `stop()` publishes `Cancelled { partial: undefined }`, then starts a second `policyDiff` over
`questions.slice(0, done)`. That is up to 499 × 2 `simulate` calls repeated, for a result that is deterministic and was
already computed once. A viewer usually presses Stop because the run is slow, so the lists stay blank for about as long
again. Two consequences:

1. `stop()` calls `runs.stop()` *unconditionally* before it checks the stage. A second `stop()` while the re-read is in
   flight interrupts the re-read and returns, because the stage is `Cancelled`. A defect in the re-read (for example the
   host's `nextFrame` dying) is ignored by the `makeStatedRun` callback, which acts only on `Running`. Either way
   `Cancelled.partial` stays `undefined` for good, and the view shows "The lists below are partial" over no lists, with
   no reason given. The island hides Stop outside `Running`, so (1) is reachable only through the model's API; the defect
   path is reachable from the host frame.
2. The design exists only because `runChunked` throws away every result on interruption (`ChunkedRun.ts:31`).

**Fix:** Keep the pairs as they finish. Pass `policyDiff` an `onPair`/accumulator, or have the session run
`runChunked` itself, and move the classification after the run (`classify`, `rowsOf`, `structuralOf`, all pure) into a
package-private `diffOfPairs(loaded, draft, pairs, plan, limits)`. `stop()` then builds `partial` synchronously from the
held pairs, with no second run and no state that is stuck `undefined`. If the re-read stays, at minimum have the
`stopped` callback and a second `stop()` set `partial` to an explicit "not read" state.

### WR-B2-05: Real test gaps in `PolicyDiffSession` (76.42 in `reports/mutation-devtools/mutation.json`) (carried item 5)

**File:** `packages/devtools/src/model/PolicyDiffSession.ts` (mutation lines below), `packages/devtools/test/model/PolicyDiffSession.test.ts`
**Issue:** The surviving mutants include behaviours a spec requirement or a safety guard depends on. These are unpinned:

- **The plan refreshes when the last seed lands (BEH-QD-1009).** Deleting `state.refresh()` (l.308), flipping
  `seedsPending -= 1` to `+=`/`-=` (l.295) and making `seedsPending > 0` false (l.306) all survive. The one seed test
  (l.330) reads only the `Done` result of a run that `run()` re-plans itself. It never checks that `Planned` changes
  when a seed lands, or that it refreshes once per batch.
- **The Simulator's question is a base question.** `simulatorQuestion` forced to `undefined` survives (l.279), and so
  does the rule that a question with no action is not asked.
- **An unnamed or unhashed shown policy offers no `Revisions`.** Removing the guard survives (l.261). Without it,
  `revisionsOf(undefined)` would pair any two inline policies.
- **Stop at `done === 0` must interrupt the run.** Deleting `runs.stop()` in `stop` survives (l.488). The test at l.271
  never releases the latch, so an uninterrupted run that later lands `Done` over `Cancelled` would not be seen.
- **The plan cache is invalidated by a pin, Simulator or timeline move.** `sameList` forced true (l.198) and each of
  `planned.loaded/draft/simulator/entries ===` forced true (l.337-340) survive. No test changes one of those while
  `Planned` and checks the plan.
- **`QuestionSources` counts only the bounded questions.** `running = set.questions` without the slice survives (l.358).
  No test has more than 500 questions and reads `sources`.
- **A draft edit interrupts the run in flight.** Deleting the three `subscribe(sync)` calls (l.410-412) and
  `runs.stop()` in `sync` (l.406) survives, because `compute`'s match hides the stale flow while the run keeps
  evaluating.

The same holds in `ImpactReplaySession.ts`: a defect in the replay pass becoming `RunFailed` is `NoCoverage` (l.249), and
interruption on a draft edit survives (l.262-263).

**Fix:** Add one test per bullet. For example, set the timeline, draft, and assert `Planned.questions.recorded` and the
witness input move after `settleTurns` with no other parent publish. Set the Simulator question with no action, then
with one, and read `sources.simulator`. Release the latch after a stop at 0 and assert `Cancelled` stays. Count frames
after a draft edit mid-run.

### WR-C-01: The plain-page README's "What it proves" table has no row for `toolbar.spec.ts` (carried item 1)

**File:** `examples/plain-page/README.md:63-71`
**Issue:** `examples/plain-page/e2e/toolbar.spec.ts` (phase 124, commit `67407ae01`) holds the Log toolbar to one 32 px line at
1280 px (BEH-QD-988), but the table lists every other spec in the folder and not this one. This phase added the
`policies-toolbar.spec.ts` row beside where it belongs and still left it out. Someone reading the README to learn what the example
proves, or deciding whether a spec can be deleted, will not know that the Log-toolbar claim is held in a real browser.
**Fix:** Add a row after `policies-toolbar.spec.ts`:
```markdown
| `e2e/toolbar.spec.ts` | The Log's toolbar is one 32 px line in the default bottom dock at 1280 px with no row selected (both point buttons disabled and the one shared reason shown on their line, to their right), with a row selected, and with a point A marked (BEH-QD-988). |
```

### WR-C-02: The upgrade guide's 0.13 explaining section says eight tabs while its `TabId` listing now has nine, and the policy-work breaks have no section

**File:** `apps/website/src/content/docs/docs/reference/upgrading.md:2388, 2390, 2424, 2431-2433, 2459`
**Issue:** Plan 34 (`e8f637af4`) added `"pins"` to the "After" `TabId` and a `pins: "Pins"` row to the compiled `Record<TabId,
string>`, because `spec:website-examples` would not compile without them. Both edits went into "0.13: the dock explains a decision",
and that same section still says:
- "**The dock has eight tabs.**" (2390);
- "The Inspector has four sub-views" (2388);
- "Three closed unions gain a member" (2424), although its `TabId` block now adds two members, `changes` and `pins`.

A host upgrading to 0.13 reads one section that contradicts itself. Nothing in the guide covers the phase's other breaking shape
changes, each of which breaks a host's exhaustive match or a hand-built value:
- `ExplorerView` gains `"Diff"`;
- `DockModel` gains `pins`, `policyDiff`, `impactReplay`, `coverage` and `declared`;
- `ModelBounds` gains six rows;
- `DockText` gains five groups;
- the dock has five sub-views;
- `MountDevtoolsOptions` gains `testExport`.

The changesets' "Upgrade:" paragraphs carry these, but the guide is where `/docs/reference/upgrading` sends a host.
**Fix:** Either:
- add a "## 0.13: the dock does policy work" section (pins, export, diff, replay with its measured reach, coverage, the breaks
  above) and move the `pins` member and the `pins:` row into its own `TabId` block there; or
- if the full page is deferred to phase 128, at least correct the explaining section's prose: "The dock has eight tabs (nine with
  `Pins`, see the policy-work notes)", "four sub-views (five with `Test`)", and "Three closed unions gain members".

### WR-C-03: The devtools README and BEH-QD-1001's title say the export writes its fixtures as `scriptedPort` doubles; it writes core's fixture builders and fail-closed defaults

**File:** `packages/devtools/README.md:666`; `spec/behaviors/39-devtools-policy-work.md:540` (title and anchor), echoed by
`spec/traceability.md:290` and the ADR-QD-247 D-10 heading (`247-…md:154`)
**Issue:** `ExportTest.ts:375-377` maps each port to `{ none: "AttributeResolverNone", fixture: "attributeResolverFromRecord" }` and
so on. `scriptedPort` appears only in `failingIn` (`ExportTest.ts:405-429`), for a recorded port failure. The golden this phase ships
(`pin-export.txt:26-32`) uses `AttributeResolverNone`, `DecisionHistoryUnknown`, `RelationshipResolverNever`, `CustomPredicateNone`
and `SignatureHistoryNone`. BEH-QD-1001's own requirement body (lines 573-580) states the as-built rule, so the title contradicts the
body. A user reading the README expects `scriptedPort(…, replyTable(…))` in the exported text and will not find it. The overview row
(`overview.md:1061`) is correct.
**Fix:**
- README:666: "…the fixtures as core's fixture builders (`attributeResolverFromRecord` and its kind) over the question's rows, every
  other port its fail-closed default, a recorded port failure as that port's `scriptedPort` double…".
- Retitle BEH-QD-1001 to "…fixtures as core's fixture builders and fail-closed defaults". Let its anchor follow in `traceability.md`.
- Make the requirement say "with no rows, that port's fail-closed default (`AttributeResolverNone` …)".
- Add a dated as-built note under ADR D-10 rather than editing the decision.

### WR-C-04: The overview's `DockModel` row lists the model's stores without `impactReplay` and `coverage`, omits `declared`, and still calls `DockModelOptions` "the one `nextFrame` effect"

**File:** `spec/overview.md:991`
**Issue:** The row says "A model's members with `subscribe` and `getSnapshot` are … `whyNot`, `pins`, `policyDiff` and `lens`, and its
`sightings` is a thunk". `DockModel.ts:368` and `:374` declare `impactReplay: ImpactReplaySession` and `coverage: CoverageStore`, both
stores. `DockModel.ts:384` adds a second thunk, `declared`. `DockModelOptions` (`DockModel.ts:471-478`) now has `pinStorage` as well
as `nextFrame`, so "takes `DockModelOptions`, the one `nextFrame` effect" is false. BEH-QD-700 counts 21 stores and the changeset
names all four new members, so the overview, which is the public-surface document, disagrees with both. Gate 13 checks only that a
name is listed, not the row text, so nothing catches it.
**Fix:** Change the row to read "… `whyNot`, `pins`, `policyDiff`, `impactReplay`, `coverage` and `lens`, and its `sightings` and
`declared` are thunks …" and "takes `DockModelOptions`: the `nextFrame` effect that frame-paces the live batch and the `pinStorage`
the pins are kept in (absent, in memory), both fixed at construction". Bump the overview's revision.

### WR-C-05: The devtools-ui README and its changeset name the last tab `Questions`; its label is `Guards`

**File:** `packages/devtools-ui/README.md:255, 309`; `.changeset/devtools-ui-policy-work.md:13`
**Issue:**
- README:255 lists the nine tabs as "`Log`, …, `Simulator`, `Pins`, `Questions`".
- README:309 and the changeset's "Breaking:" line put `Pins` "between `Simulator` and `Questions`".

`TAB_LABELS` (`packages/devtools-ui/src/state/Tabs.ts:28-38`) labels that tab `"Guards"`. So do `spec/behaviors/28-devtools-screens.md:27`,
`spec/devtools-spec/01-shell.md` and README:419 ("The tab that was called "React" is "Guards""). The changeset's "Upgrade:" paragraph
tells test authors to count tabs and find `Pins` eighth. One who writes `getByRole("tab", { name: "Questions" })` after reading this
finds nothing. The id is `questions` (lower case), but the capitalised list reads as labels.
**Fix:** Write `Guards` in both README lines and in the changeset ("with `Pins` between `Simulator` and `Guards`"). If the id is
meant, write `"questions"` in code font, lower case.

### WR-C-06: BEH-QD-1005 names a `ModelBounds` row `diffCandidates`; the row is `policyDiff`

**File:** `spec/behaviors/39-devtools-policy-work.md:801`
**Issue:** "…with `omitted` counted and a `ModelBounds` row (`diffCandidates`) stating the bound". `ModelBounds.ts:158` has
`policyDiff: StoreBound.Ring({ capacity: DIFF_QUESTION_BOUND, occupancy: key.diffCandidates })`. `diffCandidates` is a field of the
package-private `BoundsKey` input (`ModelBounds.ts:129`), not a row. BEH-QD-926 (file 28), ADR-QD-241's note and the changeset all say
`policyDiff`. A host that reads `model.bounds.getSnapshot().diffCandidates` because of this sentence gets `undefined`.
**Fix:** "…and the `ModelBounds` row `policyDiff` (a `Ring` of `DIFF_QUESTION_BOUND` over the candidate questions) stating the bound".

## Info

### IN-A-01: A withheld row is pinnable and its pin exports, while its own `Test` sub-view refuses (carried item 1)

**File:** `packages/devtools-ui/src/dock/panels/Inspector.tsx:183-200, 244-245`; `packages/devtools-ui/src/state/PinsView.ts:204`
**Issue:** For a `Withheld` record, the Test sub-view answers `NotExportable` ("the record was withheld from this
viewer", `ExportTest.ts:694`). `Pin question` beside it pins the same record's policy, subject, action and resource.
The pin's `Copy as test` is enabled, because only `Unresolved` disables it, and it writes a test. Nothing leaks that
`replay in simulator` and the header do not already show, and the pin asserts its own expectation, not the recorded
verdict. But the two refusals disagree.
**Fix:** state the difference in the pin card's notes (the record was withheld, so its outcome is not the expectation),
or have `pinEntry` refuse `Withheld` with an announcement. This is an owner choice, not a contract breach.

### IN-A-02: The replay's cancel and finish announcements are not the UI-SPEC sentences

**File:** `packages/devtools-ui/src/dock/panels/ReplaySection.tsx:131, 134-135`
**Issue:** On cancel, UI-SPEC announces `Replay cancelled. The counts are partial.`. The code announces the visible
status sentence (`Cancelled after {i} of {n} in the {pass} pass. …`) instead. `impactReplayText` has no
`cancelledAnnouncement`, although `policyDiffText` has one (`PolicyDiffText.ts:292`). On finish it announces the
summary with `({pct}%)`, where the table's sentence has none.
**Fix:** add `impactReplayText.cancelledAnnouncement` (and a finish sentence if the table is authoritative), and use it
as DiffPanel does.

### IN-A-03: Unreachable line in `summaryOf`

**File:** `packages/devtools-ui/src/state/CoverageView.ts:130`
**Issue:** `if (coverage._tag === "NoDecision") return …` can never run. `revisionOf` returns `undefined` for a
`NoDecision` reading (line 34), so line 128 has already returned. The mutation report shows it with no coverage.
**Fix:** delete line 130.

### IN-A-04: A sentence is worded in `src/state/`, against the phase's first rule

**File:** `packages/devtools-ui/src/state/TestExportSession.ts:140`
**Issue:** `failedSentence` ("The test could not be prepared: …") is island wording. UI-SPEC rule 1 says every sentence
is a `@qadi/devtools` text function. Plan 13 recorded this as decided autonomously. Noted so the next text-module pass
moves it.
**Fix:** add `exportTestText.failed(reason)` and read it here.

### IN-A-05: DiffView's doc claims a second filter that two lines skip

**File:** `packages/devtools-ui/src/state/DiffView.ts:11-13, 279, 288`
**Issue:** The module comment says synthesised subjects are "filtered out here as well as never being built without
the grant". Only the affected line and the source clause are filtered. The witness line (279) and the failure lead
(288) print `policyDiffText.subject(question)` unfiltered. The primary guard does hold:
- no synthesised question is built without the grant (`DiffQuestions.ts:204`);
- the session drops a result when the grant changes (`PolicyDiffSession.ts:399-411`).
So nothing leaks today, but the stated defence in depth is partial.
**Fix:** filter both, or correct the comment.

### IN-A-06: The Simulator's update refocus skips `focusWithRing` and fires on a refused update

**File:** `packages/devtools-ui/src/dock/panels/Simulator.tsx:263-268, 283`
**Issue:** After `Update pin`, focus moves with a bare `.focus()`, where UI-SPEC says every move uses `focusWithRing`.
It also moves when the update was refused (`TooLong`): `Update pin` is then still present, yet focus jumps to
`Pin question`.
**Fix:** set `refocus` only when the result is `Pinned`, and call `focusWithRing(pin.current)`.

---

_Reviewed: 2026-12-09_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_

### IN-B1-01: Carried item 1: `PORT_FAILURES` is closed over `PortName`, but its error tags and identifier strings are hand-kept

**File:** `packages/devtools/src/model/ExportTest.ts:374-434`, `:42`
**Issue:** A sixth port already fails to compile (TS2741, the mapped types). What can still drift silently:
- `error: string`. A renamed error class makes `failingPortOf` miss, and every recorded failure of that port becomes
  `FailedWithoutTrace`.
- The `description` and `none` identifier strings, which are written into generated imports.
- Five identical `failingIn` lambdas.

Separately, importing core's `PORT_NAMES` as `PORT_ORDER` and then declaring a local `PORT_NAMES` with a different
meaning is a naming trap.
**Fix:** Type `error` as `ErrorOf<PortTypes[K]>["_tag"]`. Read the names from `PORTS[port].none.name`. Build
`failingIn` once with `tabulatePorts` / `PORTS[port]`. Rename the local table, for example `PORT_FIXTURE_NAMES`.

### IN-B1-02: The `UnknownName` sentence promises a resolution fix (a) removed

**File:** `packages/devtools/src/model/PinsText.ts:158`; also the `PinDeps.sightings` comment at
`packages/devtools/src/model/PinSession.ts:146-151`
**Issue:** The sentence is "No catalogue or log entry names {name} yet, so this pin cannot run." Since fix (a)
(e04f05c89..da2dd32a5), a named pin resolves only through `policyNamed(declared, name)`. A log entry or sighting
carrying that name never resolves it, so the sentence tells the viewer to wait for something that cannot help. The
wording is copied verbatim from the UI-SPEC, which was written before the fix.
**Fix:** Reword it, in the UI-SPEC row too, to "The host's catalogue declares no policy named {name}, so this pin
cannot run." Update the sightings comment to match.

### IN-B1-03: `declaredName` restates `policyNameOf`'s declared half

**File:** `packages/devtools/src/model/PinSession.ts:603-604`, against `packages/devtools/src/model/Catalogue.ts:85-90`
**Issue:** `Catalogue.ts` says `policyNameOf` is "the one reading of 'this policy has a name', shared by the pins …
so the two cannot disagree". `PinSession` keeps its own `Object.entries(declared).find(Equal.equals)` copy. This
differs on purpose (no `Labeled` fallback), but that difference is not written down, so the "one reading" claim is
false.
**Fix:** Export a `declaredNameOf(declared, policy)` from `Catalogue.ts`. Have both `policyNameOf` and `PinSession`
use it, or state in both places why pins use the declared half only.

### IN-B1-04: Impossible-state guard: `readable`/`Undecodable` re-checks a body every pin already passed through the Policy codec

**File:** `packages/devtools/src/model/PinSession.ts:279-283`, `:366-368`
**Category:** necessity
**Issue:** Every pin that reaches `slots` passed one of three checks:
- `makePin`, which runs `isPin(candidate)` and a full `decodeStoredPins(encodeStoredPins([candidate]))` round trip
  (`Pins.ts:352-356`);
- `decodeStoredPins`, which is the island's only read (AGENTS.md §13b);
- `held()`, which returns lists that came from the session's own slots.

So `isPolicy` on an `Inline` body should always be `true`, and `Undecodable` is never produced. A core schema change
would make `decodeStoredPins` refuse the whole envelope (`Malformed`) instead. This is judgment, not provable: the
public `DockModelOptions.pinStorage` seam could hand in unchecked pins, which is why it is Info.
**Fix:** Either drop the per-body check and the `Undecodable` reason, or record that it guards the `pinStorage` seam,
and add a test that reaches it through that seam.

---

_Reviewed: 2026-12-09_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_

### IN-B2-01: Diff and replay plans are rebuilt on every timeline publish while a draft is held (carried item 2)

**File:** `packages/devtools/src/model/PolicyDiffSession.ts:329-367`, `packages/devtools/src/model/ImpactReplaySession.ts:187-207`, `packages/devtools/src/model/DockModel.ts:693-717`
**Issue:** Confirmed. `planned.entries === entries` misses on every accepted batch. `bounds` reads
`policyDiff.getSnapshot()` and `impactReplay.getSnapshot()` on every timeline publish, so the plans are rebuilt even with
the Diff view closed. Each rebuild covers every record of the loaded policy, its weakenings and, with the grant,
`remedyEdits` over both policies for each base. `impactReplayPlan` runs `policyNameOf`, a linear `Equal.equals` scan of
the declared catalogue, per entry. `requestSeeds` also forks one `simulate` per new record, outside `runChunked` and not
paced by the injected frame. This is performance, which v1 does not review, and the replay side carries a `shortcut:`
for it. The diff side has no such comment.
**Fix:** Plan lazily, only while the Diff view is shown or on `run()`. Or extend the plan incrementally from
`TimelineChange.added`, and add the matching `shortcut:` to the diff session.

### IN-B2-02: "Diff records are unbounded" is not a defect (carried item 3)

**File:** `packages/devtools/src/model/ModelBounds.ts:158`, `packages/devtools/src/model/PolicyDiff.ts:162`
**Issue:** `policyDiff` has a row, `Ring { capacity: DIFF_QUESTION_BOUND, occupancy: diffCandidates }`, and
`impactReplay` has one at `REPLAY_FLIP_BOUND`. What a result holds is bounded by the 500 candidates: rows at most
3 × nodes, each `affected` list at most 500, `failures` at most 500. The seed cache is a `WeakMap`/`WeakSet` keyed by
timeline entries, so the timeline's own row bounds it. The only cost before the bound is applied is the rebuild in
IN-B2-01.
**Fix:** None needed.

### IN-B2-03: The 60_000 timeout on the property sweeps is reasonable (carried item 6)

**File:** `packages/devtools/test/model/PolicyDiff.property.test.ts:134-135, 190-191`
**Issue:** I measured P1 at 4,802 ms, 4,062 ms and 2,920 ms at a load average of 70 to 106. The commit reports 0.4 s
uncontended. P2 takes 71 to 137 ms. The sample is a seeded `FastCheck.sample`, so the work is fixed, and a timeout can
only hide a slowdown of more than 100x, never a change in behaviour. It matches `PairingOracle.property.test.ts`.
**Fix:** None needed. If wanted, 20_000 still leaves four times the worst time measured here.

### IN-B2-04: The coverage drop line says "this session", but its ledger covers one read

**File:** `packages/devtools/src/model/CoverageText.ts:95-102` (fed by the per-read `DropLedger`, reset in `TimelineFeed.ts:268-273`)
**Issue:** The coverage window outlives a restart, while the drop ledger is reset to `NO_LEDGER` at the start of every
read. After a restart, losses from the earlier read in the same window disappear: `Exact 0` hides the line in
`CoverageView.ts:147`. "Their nodes may read unreached" is then missing even though records of this window were lost.
**Fix:** Keep a cumulative lost total on the coverage store, added from each read's ledger and reset by `reset`, or word
the line "since the last reconnect".

### IN-B2-05: Coverage revision eviction is first-created, and `omittedRevisions` counts evictions, not revisions

**File:** `packages/devtools/src/model/Coverage.ts:244-247`
**Issue:** `slots.shift()` drops the oldest *created* slot, even if it is the busiest. With 51 active revisions, each
decision of the evicted one re-creates it at zero and evicts another, so counts churn and `omittedRevisions` grows on
every churn. A related case: a permission asked only in a node beyond `COVERAGE_NODE_BOUND` is never recorded, so
`neverAsked` lists it as "Never asked this session".
**Fix:** Evict the least recently counted slot (move a found slot to the end), and count distinct revisions shed. Have
`neverAsked` return a caveat when any revision has `omittedNodes > 0`.

### IN-B2-06: The `policyDiff` agreement member re-asks outcomes but never checks the class

**File:** `packages/devtools/test/agreement/runners.ts` (`policyDiffRows`)
**Issue:** D-18 says the runner "re-evaluates every witness with `evaluate` and finds the classification". It compares
each side's verdict with `evaluate`. A row filed in the wrong list, or under the wrong `kind`, still passes because both
outcomes are real. `PolicyDiff.classes.test.ts` and P1 cover classification, so this is a weaker agreement member, not a
missing check overall.
**Fix:** For each row, assert that `changesOf(evaluateLoaded, evaluateDraft)` contains `row.kind` in the row's direction.

---

_Reviewed: 2026-12-09T14:45:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_

### IN-C-01: The traceability row for BEH-QD-963 still says "the options are fourteen"

**File:** `spec/traceability.md:252`
**Issue:** This phase changed the row's anchor to `…-and-the-options-are-sixteen` and left its title cell reading "…and the options
are fourteen". BEH-QD-963's heading says sixteen.
**Fix:** Change the cell to "…and the options are sixteen".

### IN-C-02: The devtools-ui changeset says the on-demand mount "wrote no page storage before"

**File:** `.changeset/devtools-ui-policy-work.md:13`
**Issue:** Both mounts go through `mountIsland` (`packages/devtools-ui/src/Mount.ts:390`, `persist: … writePreferences(storage, …)`).
So the on-demand mount already wrote `qadi:devtools-ui:preferences` to `localStorage` whenever a viewer moved, resized or re-themed
the dock. A host with a strict storage policy is told that pins are the first storage write, when they are the first
`sessionStorage` write.
**Fix:** "…and the on-demand mount, which wrote only the preferences key to `localStorage` before, now also writes `sessionStorage`
for the pins."

### IN-C-03: ADR-QD-247 and INV-QD-495 cite the deleted spike as ongoing enforcement, and the ADR's "Measured" names a renamed file

**File:** `spec/decisions/247-…md:540, 584-586, 746`; `spec/invariants.md:6404`
**Issue:**
- "Measured" says "The record of the stop is `125-25-STOP.md`", but the file is now `125-25-STOP-overridden.md`.
- Its "Consequence" paragraph ("the impact replay … is not executed, DVPOL-04 stays Pending") stands unmarked above the "Owner
  decision" that reverses it.
- "What enforces it" (746) and INV-QD-495's Enforcement both list "the spike's S1 to S5 judged by `verdict.mjs`". The ADR says the
  harness and `spike:replay` were deleted, and the verdict was `stops`, so nothing re-runs those criteria. What still holds S1 is the
  `impactReplay` agreement member.

**Fix:**
- Prefix the Consequence paragraph with "(superseded by the Owner decision below)".
- Write the stop record as `125-25-STOP.md` (renamed `125-25-STOP-overridden.md`).
- In both enforcement lists, say "S1 to S5 were judged once by `verdict.mjs` (stops; the harness is deleted); S1's comparison is kept
  as the `impactReplay` agreement member".

### IN-C-04: INV-QD-490 says `UNTRUSTED_DECODE_BUDGET` "counts no decode token outside core"

**File:** `spec/invariants.md:6335` (INV-QD-490 Enforcement)
**Issue:** AGENTS.md §7a's table, and the budget, allow one token in `packages/devtools/src/model/SimulationForm.ts`, which is outside
core. The intended claim is that the pin modules hold no token.
**Fix:** "…which counts no decode token in `Pins.ts` or `PinStorage.ts` (the pins are decoded only by core's `untrustedDecoder`)".

### IN-C-05: The newsroom's export golden is never compiled or run, and the spec's header omits replay

**File:** `examples/effect-ui-newsroom/e2e/dev/golden/pin-export.txt`; `examples/effect-ui-newsroom/README.md:153`;
`examples/effect-ui-newsroom/e2e/dev/policy-work.spec.ts:4`
**Issue:** The README says the copied text "is run and reproduces: a running `it.effect`". The e2e only compares the block's text with
the golden. Nothing in the newsroom compiles the golden or runs it against `src/domain/policies.ts`. If `catalog.resolve`/`ref` or
the import path `../src/domain/policies.ts` drifts, the e2e still passes, because the dock writes the same text. Separately, the
spec's doc comment lists "Pins, the exported test, the policy diff, coverage and the remedies grant's limit" and leaves out the
replay test at line 215.
**Fix:**
- Either add a newsroom vitest file that writes the golden under `test/` and runs it (as `packages/devtools/test/exported/` does),
  or change the README to say the dock's own run reproduces it.
- Add "and impact replay" to line 4.

### IN-C-06: Gate 14's `testExport` runtime check cannot fail

**File:** `scripts/check-package-install.mjs:2223`
**Issue:** `options.testExport?.catalog.exportName ?? "catalog"` equals `"catalog"` both for the first `configure` (no `testExport`)
and for the second. The `expect` proves nothing at run time; only the type annotation on `islandExport` holds the option.
**Fix:** Assert only in the second call, against a distinct name, for example `exportName: "newsroomCatalog"` with
`expect(…, options.testExport?.catalog.exportName, "newsroomCatalog")` guarded by `if (options.testExport !== undefined)`. Or drop
the runtime `expect` and rely on the type.

### IN-C-07: The devtools README tells readers the pin commands answer `PinCommandResult`, which is not exported

**File:** `packages/devtools/README.md:632`
**Issue:** BEH-QD-994 lists `PinCommandResult` and `PinParts` as package-private, and `packages/devtools/src/index.ts` exports
neither. A host that wants to match a command's answer by name cannot import the type the README names.
**Fix:** Either export the two types (and add a barrel line, an overview row and a type pin), or reword: "answer a closed result,
`Pinned`, `Full`, `NotJson` or `TooLong`".

### IN-C-08: BEH-QD-946 still says the `connection` store is "one of the model's fifteen stores"

**File:** `spec/behaviors/36-devtools-island.md:553`
**Issue:** The model now has twenty-one stores (BEH-QD-700). This phase edited this file and swept its other counts.
**Fix:** "…one of the model's stores ([BEH-QD-700](…))". Without a number, it cannot go stale again.

### IN-C-09: No document says what `testExport.catalog.module` is resolved against

**File:** `packages/devtools-ui/README.md:144`; `examples/effect-ui-newsroom/src/client/devtools.ts:24`
**Issue:** The specifier is written into the exported text verbatim (`JSON.stringify`), so it resolves relative to wherever the
developer pastes the file. The newsroom's `"../src/domain/policies.ts"` is correct only for a file one directory below the example
root, such as `test/`. Neither the options table nor the example says so.
**Fix:** Add to the option row: "the specifier is written as given, so make it the path from where your exported tests live (for
example `test/`) to the catalogue module, or a package specifier".

---

_Reviewed: 2026-12-09T13:38:28Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_

---

_Reviewer: gsd-code-reviewer (four parallel groups), merged by the orchestrator_
