---
phase: QD-122-dock-island
plan: 31
subsystem: records
tags: [surface-compare, readme, website, changesets, traceability, fixed-group, merge-gate]
status: complete

requires:
  - phase: QD-122-dock-island
    provides: "the surface base (plan 02), every name published in plans 02 to 07 and 17 to 25, the old dock removed (plans 29, 34), spec records (plan 30), AGENTS.md 13b (plan 35)"
provides:
  - "122-surface-final.json and 122-surface-expected.txt: the phase's surface changed by exactly the 46 pre-stated lines"
  - "packages/devtools-ui/README.md and the website page docs/packages/devtools-ui, in the packages sidebar"
  - "five changesets with upgrade notes (no version or publish step ran)"
  - "ADR-QD-242 and ADR-QD-243 traced to their tests; @qadi/devtools-ui in the changesets fixed group at 0.12.0"
affects: [phase QD-122 verification, the next release the owner asks for]

tech-stack:
  added: []
  patterns: ["the expected surface list is written before the compare is read, and diffed mechanically"]

key-files:
  created:
    - .planning/phases/QD-122-dock-island/122-surface-final.json
    - .planning/phases/QD-122-dock-island/122-surface-expected.txt
    - .planning/phases/QD-122-dock-island/122-31-base.sha
    - apps/website/src/content/docs/docs/packages/devtools-ui.md
    - .changeset/devtools-ui-island.md
    - .changeset/devtools-dock-moves-to-island.md
    - .changeset/core-gate-instance-decision-id.md
    - .changeset/react-guards-write-decision-id.md
    - .changeset/effect-ui-gates-write-decision-id.md
  modified:
    - packages/devtools-ui/README.md
    - packages/devtools/README.md
    - apps/website/src/content/docs/docs/packages/devtools.md
    - apps/website/astro.config.mjs
    - spec/traceability.md
    - pnpm-workspace.yaml
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools-ui/package.json
    - .changeset/config.json

key-decisions:
  - "@qadi/devtools-ui joins the changesets fixed group at 0.12.0 so spec:publish agrees (decided autonomously by the orchestrator; configuration, not a release)"
  - "The @qadi/effect-ui changeset states that a registered gate renders no marker, following the owner's 2026-12-06 unlocatable-effect-ui choice (BEH-QD-954), not the marker D-38 first listed"
  - "Breaking changes are minor bumps marked **Breaking.**, the repository's pre-1.0 convention read from recent changesets"

requirements-completed: []

duration: about 25 min
completed: 2026-12-06
plan_head_before: a02c03658d845c21a35d4d1e8d98b50d2d692b3a
plan_head_after: 02db8d5093134c556079c1dfcfb38268f9902808
commits: 3

actuals:
  tokens: 50000
  tasks: 3
  commits: 3
---

# Phase QD-122 Plan 31: Closing records Summary

**The phase's public surface changed by exactly the 46 lines stated in advance. The island has a README and a website page, five changesets carry upgrade notes, ADR-QD-242 and ADR-QD-243 are traced to their tests, `@qadi/devtools-ui` is in the fixed group, and every step of `pnpm check:pr` exits 0.**

(`actuals.tokens` is chars/4 over the diff without the 1162-export snapshot JSON, which is generated. With the JSON it is about 50,500, from 202 KB of added lines.)

## Task commits

1. **Task 1 (tracer): the final surface equals the expected list** - `f2d87186c`
2. **Task 2: READMEs, website page, five changesets** - `32e1e9033`
3. **Task 3: traceability, workspace comment, fixed group, re-verify** - `02db8d509`

**Tracer gate:** the verify ran end to end before task 2 started: `pnpm build` 0, snapshot 0, and the `diff` printed nothing.

## Surface compare

`node scripts/surface-diff.mjs compare 122-surface-base.json 122-surface-final.json` lists 46 differences (1162 exports over 14 entries). Every one of them is in `122-surface-expected.txt`, and every line of that file is in the output. I wrote the file before reading the compare output.

| Lines | Source |
| ----- | ------ |
| `ADDED @qadi/devtools` 23 values: `policyLabel`, `displayOfGateState`, `isLocatable`, `locatableIds`, `heldIndex`, `heldValue`, `unwiredHydration`, `readOutcome`, `erasedInputOf`, `grantPath`, `roleSummary`, `announcesStop`, `noStops`, `recordStop`, `stoppedKey`, `FAILURE_IS_NOT_A_DENIAL`, `displayOfNodeStatus`, `displayOfVerdict`, `withheldSentence`, `isChanged`, `makeExternalStore`; both: `HydrationDropsView`, `CallsView`; types: `CardTone`, `PortCardRow`, `StopLedger`, `DisplayState`, `ExternalStore` | the 26 pre-stated names plus `makeExternalStore`/`ExternalStore` (122-01 and ADR-QD-242 section 7; published by 122-02, which recorded no further additions) |
| `ADDED @qadi/devtools ConnectionView (both)` | ADR-QD-242 section 7; published by 122-03 |
| `ADDED @qadi/devtools` `DockExplanation (both)`, `ExplanationText (type)`, `explanationText`, `explanationFix` (value); `StoppedFeed (both)`, `explanationAlert (value)` | ADR-QD-242 section 7; 122-04 recorded `StoppedFeed` and `explanationAlert` as its two additions |
| `ADDED @qadi/devtools` `GateDecisionLink (both)`, `gateDecisionLink`, `redecidedGates`, `gateLinkReason`, `explanationTopOf` (value) | ADR-QD-242 section 7 Rev 1.1; 122-07 recorded the last two as additions |
| `ADDED @qadi/core decisionIdOf (value)` | 122-05 ("exported from the root and listed in `surface.test.ts`") |
| `REMOVED @qadi/devtools/react DevtoolsDock (value)`, `DevtoolsDockProps (type)` | ADR-QD-242 section 7; removed by 122-29 (orchestrator decision 1) |
| `ENTRY @qadi/devtools-ui`, `@qadi/devtools-ui/react`, `@qadi/devtools-ui/effect-ui` is only in the second snapshot | ADR-QD-242 section 7 (the new package's names; `compare` reports a new entry as one line); entries added by 122-08/12, 122-25 |

## Documentation and changesets

- `packages/devtools-ui/README.md` covers what the island is, the three host kinds with compiled fences (`mountDevtools`, `QadiDevtools`, `devtoolsMount`), the options table with `shell` defaults, the Alt+Shift+Q toggle matched by code, preferences, the CSP note (adopted sheet, `<style>` fallback with `styleNonce`, no inline style), the React renderer and its peers, and the move from `DevtoolsDock`.
- The opening of `packages/devtools/README.md` now says the dock moved and that this package holds the model and the hooks. Its "React" panel/screen wording now reads "Guards".
- The website has a new `docs/packages/devtools-ui` page (the README adapted to site links), with a sidebar entry after `@qadi/devtools`. The devtools page's link now goes to it (it pointed at the upgrade guide), and its React panel/screen wording now reads Guards.
- Changesets: `@qadi/devtools-ui` minor (new package); `@qadi/devtools` minor **Breaking**, with the upgrade note "0.13: the React dock is replaced by the island" (`DevtoolsDock` is gone; use `mountDevtools`, `QadiDevtools` or `devtoolsMount`), the Guards tablist, the explained empty log, "not a port" and the model's new public names; `@qadi/core` minor **Breaking** (`GateInstance.decisionId`, `decisionIdOf`); `@qadi/react` minor (guards write `decisionId`); `@qadi/effect-ui` minor (registered gates write `decisionId`; no marker, see deviations).
- No `changeset version`, `changeset publish` or `pnpm publish` ran. `git status --porcelain packages/*/CHANGELOG.md` prints nothing, and `pnpm-lock.yaml` has no change since `a02c03658`.

## Re-verify of phase 120 and 121 files

`pnpm vitest run --maxWorkers=6` over `packages/devtools/test/model/DockModel*` (5 files), `TimelineFeed*` (5), `PortCards.test.ts`, `packages/core/test/GateRegistry.store.test.ts`, `GateRegistry.test.ts` and `packages/effect-ui/test/GateRegistration.test.ts`: 14 files, 334 tests, all pass. `GateRegistry.tst.ts` and `PortCards.tst.ts` pass in `pnpm test:tstyche`.

The phase's changes to those tests, each under an approved row:

| Test file | Change | Row |
| --------- | ------ | --- |
| `core/test/GateRegistry.store.test.ts`, `GateRegistry.test.ts` | instance literals gain `decisionId: undefined`; `update(state)` becomes `update(state, undefined)` | 9: "instance literals gain `decisionId` with every other value unchanged, in core's `GateRegistry` tests" |
| `core/test/GateRegistry.tst.ts` | a new type pin `decisionId: string \| undefined` (added, nothing changed) | 9 |
| `devtools/test/model/DockModel.test.ts`, `DockModel.listeners.test.ts` | the store list grows from 13 to 15 (`connection`, `explanation`), with two new listener rows DL25 and DL26 | 8: "gains the two new stores (13 to 15)" |
| `devtools/test/model/PortCards.test.ts` | `"never called"` becomes `"not a port"` for non-port rows (title and assertions) | 11: "Non-port cards read 'not a port'" |
| `effect-ui/test/GateRegistration.test.ts` | 121 lines added (decision id, server role, scope close) | 9: "effect-ui's registration tests gain `decisionId`" |

`TimelineFeed*` tests did not change. None of the five source files' doc comments names `DevtoolsDock`, a panel file or any other removed export. `DockModel.ts` had one stale tab name ("Services and React panels"), which I fixed (deviation 3).

## Gate: `pnpm check:pr`, step by step

I ran the 19 steps of `check` without `mutation`, the same list `run-check.mjs --skip-mutation` derives, one at a time so vitest could take `--maxWorkers=6`. Logs are `/private/tmp/claude-502/s/148556760093/scratchpad/p31-step-*.log`.

| Step | Exit |
| ---- | ---- |
| typecheck | 0 |
| lint | 0 |
| circular | 0 |
| test:tstyche | 0 |
| coverage (`vitest run --coverage --maxWorkers=6`: 439 files, 10398 tests) | 0 |
| test:bdd (38 files, 608 tests) | 0 |
| spec:examples (132 blocks) | 0 |
| spec:verify:strict (PASS 21, FAIL 0, SKIP 0) | 0 |
| spec:gates | 0 |
| spec:claims | 0 |
| spec:api (1157 exports, 11 packages) | 0 |
| spec:package (11 packages, 672 runtime exports) | 0 |
| example (all three examples, e2e included; the Next.js e2e bound its port normally) | 0 |
| spec:website-examples (113 blocks) | 0 |
| website (47 pages) | 0 |
| spec:publish (11 packages and 6 documents agree on 0.12.0) | 0 |
| bench:self-test | 0 |
| surface:self-test | 0 |
| bench:criteria:self-test | 0 |

## Deviations from Plan

1. **[Orchestrator decision 3, decided autonomously by the orchestrator] `spec:publish` was red, and this plan fixed it.** `packages/devtools-ui/package.json` `version` is now `0.12.0` (it was `0.0.0`), and `.changeset/config.json` `fixed[0]` lists `"@qadi/devtools-ui"` right after `"@qadi/devtools"`. Both files are outside `files_modified`. This is configuration, not a release: no version, publish or CHANGELOG step ran. `node scripts/check-publish-status.mjs` now exits 0 and asked for nothing else. Commit `02db8d509`.
2. **The `@qadi/effect-ui` changeset says there is no marker.** D-38 says registered gates "render a marker", but the owner chose `unlocatable-effect-ui` on 2026-12-06 (122-06, BEH-QD-954, ADR-QD-243 Rev 1.2). The changeset follows that choice: `element: undefined`, the gate is listed as not locatable, and its render is unchanged. Commit `32e1e9033`.
3. **[Rule 1 - doc] The `DockModel.ts` doc comment says "Services and Guards panels"** where it said "Services and React panels" (the tab was renamed). This is a comment only, and the file is outside `files_modified`. Commit `02db8d509`.
4. **The ADR-QD-243 traceability row text was stale, and I corrected it alongside its paths.** It said a seed reads `undefined` and described the marker. It now states both 2026-12-06 amendments. ADR rows in section 3 have no separate path column, so the paths go in the third cell with the BEH, INV and CCR ids, the way the ADR-QD-100 row does it. `traceability.md` revision 1.465. Commit `02db8d509`.
5. **The website devtools page's "React panel" wording became "Guards"** (four sites), along with the link fix the plan asked for. Commit `32e1e9033`.

## Known Stubs

None.

## Threat Flags

None. T-122-71 is mitigated (the compare matches the expected list line for line). T-122-72 is mitigated (only changeset files were written, and no CHANGELOG changed). T-122-SC holds (no install, and `git diff a02c03658 -- pnpm-lock.yaml` is empty).

## Self-Check: PASSED

- Files exist: `122-surface-final.json`, `122-surface-expected.txt`, `122-31-base.sha`, `packages/devtools-ui/README.md`, `apps/website/src/content/docs/docs/packages/devtools-ui.md`, and the five changesets.
- Commits `f2d87186c`, `32e1e9033` and `02db8d509` are ancestors of HEAD. `commits: 3` is `git rev-list --count a02c03658..02db8d509`.
