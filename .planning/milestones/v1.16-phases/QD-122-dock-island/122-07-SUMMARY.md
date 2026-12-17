---
phase: QD-122-dock-island
plan: 07
subsystem: devtools-model
tags: [gate-link, decision-id, flash-fold, not-a-port, surface, gate-14]

requires:
  - phase: QD-122-dock-island
    provides: "GateInstance.decisionId and decisionIdOf (plan 05), the red window closed and decisionIdOf documented (plan 32), the unlocatable Effect UI choice (plan 06)"
provides:
  - "decisionIdOf answers a settled seed's evaluationId (owner amendment of 2026-12-06)"
  - "GateDecisionLink, gateDecisionLink, gateLinkReason, explanationTopOf, redecidedGates in @qadi/devtools"
  - "non-port Services cards read `not a port`"
affects: [QD-122 plans 13 and 20 (the lens list and popover), plan 27 (e2e), plan 30 (ADR and copy), plan 31 (surface compare)]

actuals:
  tokens: 36000
  tasks: 3
  commits: 5

key-files:
  created:
    - packages/devtools/src/model/GateLink.ts
    - packages/devtools/test/model/GateLink.test.ts
    - packages/devtools/test/model/Redecided.property.test.ts
    - .planning/phases/QD-122-dock-island/122-07-base.sha
  modified:
    - packages/core/src/DecisionOutcome.ts
    - packages/core/src/GateRegistry.ts
    - packages/core/test/DecisionOutcome.decisionId.test.ts
    - packages/effect-ui/test/GateRegistration.test.ts
    - packages/devtools/src/index.ts
    - packages/devtools/src/model/PortCards.ts
    - packages/devtools/test/model/PortCards.test.ts
    - packages/devtools/test/react/ServicesPanel.characterisation.test.tsx
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts
    - scripts/check-package-install.mjs
    - spec/overview.md
    - spec/README.md
    - spec/behaviors/28-devtools-screens.md
    - spec/decisions/239-the-gate-registry-contract-lives-in-core-keyed-by-the-policys-reference-identity.md
    - spec/decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md
    - spec/decisions/243-a-gate-instance-carries-the-id-of-the-decision-it-renders.md

key-decisions:
  - "The no-id cases are Pending, Rechecking, Failed and Unreported; `Seeded` is dropped by the owner amendment, and a settled or unrecognised state with no id (only a registry writer outside the two bindings can produce one) reads Unreported with its own words"
  - "gateDecisionLink links only a TimelineDecision, so an id that only an orphan carries is NotInLog; the first decision entry in timeline order wins"
  - "A line of explanationTopOf is `Status: label (qualifier)` and never carries a reason, so nothing beyond what the inspector shows leaves the model; a one-node tree is its own first level"
  - "A non-port card reads `not a port` only where it used to read `never called`; `no activity reading` while unsampled is unchanged"

requirements-completed: []

duration: 55 min
completed: 2026-12-06
plan_head_before: c29832823ac061aee7c1ebaff702342cafb292f5
plan_head_after: 9971553b29a178f811ad0e3af08a0accc88e8538
commits: 5
status: complete
---

# Phase QD-122 Plan 07: The gate-to-decision link, the flash fold and the non-port wording Summary

**`gateDecisionLink`, `gateLinkReason`, `explanationTopOf` and `redecidedGates` decide the popover's link, its explanation lines and the flash in the headless model; `decisionIdOf` now answers a settled seed's id, so Effect UI gates link and flash too; non-port cards read `not a port`.**

## What was built

- **Owner amendment (D-28, 2026-12-06), commit `d63a5d5bc`.** `decisionIdOf` returns `decision.evaluationId` for any `Allowed` or `Denied` outcome, a client's own `Allow`/`Deny` or a settled seed, and stays `undefined` for `Pending`, `Rechecking` and `Failed`. ADR-QD-243 (Rev 1.1) and ADR-QD-239's note state it, the `GateInstance.decisionId` doc comment and the `decisionIdOf` overview row follow. No BEH or INV row states the old seed rule (BEH-QD-952 to 954 and INV-QD-480 are cited by ADR-QD-243 and not written yet), so none was edited. The "seeded from the server" reason is gone.
- **`GateLink.ts`.** `GateDecisionLink` is a `Data.taggedEnum`: `Linked { evaluationId, entryKey }`, `NotInLog { evaluationId }`, `Pending`, `Rechecking`, `Failed`, `Unreported`. `gateLinkReason` is a hoisted `Match.type` with `Match.tagsExhaustive`. `explanationTopOf` reads `inspectEntry` and answers at most 3 lines plus the count of the rest. `redecidedGates` is the pure flash fold with a memory that keeps only present gates. The file never touches `gateKeyOf`.
- **`PortCards.ts`.** `activityOf` takes `isPortName(port.port)` and reads `not a port` where it read `never called` for a non-port. No new string list.
- **Public names.** Five names, each with an overview row, a value pin in `surface.test.ts`, a type pin in `surface.tst.ts`, and a gate-14 probe (`GateDecisionLink` is both a runtime and a type-only probe). `gateLinkReason` and `explanationTopOf` are added to ADR-QD-242's pre-stated list (Rev 1.1) and named in the `CCR-QD-545` row.

## Owner approval row 11 (non-port cards read "not a port")

| File | Title / site | Old | New |
| ---- | ------------ | --- | --- |
| packages/devtools/test/model/PortCards.test.ts | "an unsampled list that holds an entry reads 'never called' for a port without one", the `DecisionCache` assertion | `"never called"` | `"not a port"` |
| packages/devtools/test/model/PortCards.test.ts | "read 'never called' and carry no defaulted" (the four rows that are not ports), title and assertion | title `read 'never called' and carry no defaulted`, `"never called"` | title `read 'not a port' and carry no defaulted`, `"not a port"` |
| packages/devtools/test/react/ServicesPanel.characterisation.test.tsx | golden `5 nine rows, nothing read, sampled`: the `qadi-port-activity` text of `EvaluationId`, `CurrentSubject`, `DecisionCache`, `DecisionSink` | `never called` (4) | `not a port` (4) |
| same | golden `7 one activity entry, unsampled`, the same four cards | `never called` (4) | `not a port` (4) |
| same | golden `8 every suffix and a sized cache`, the same four | `never called` (4) | `not a port` (4) |
| same | golden `9 collected, none for any port`, the same four | `never called` (4) | `not a port` (4) |
| same | golden `13 the first activity entry wins`, the same four | `never called` (4) | `not a port` (4) |
| same | golden `10 the call lists`, the same four | `never called` (4) | `not a port` (4) |
| same | golden `12 a call for a port with no card`, the `DecisionCache` card only | `never called` (1) | `not a port` (1) |
| same | golden `14 the real report`, the same four | `never called` (4) | `not a port` (4) |

29 card texts in all. Every port's own `never called` and every `no activity reading` is untouched. Listed by row 11 and needing no change: `Wiring.test.ts` (no such expectation), `DockModel.test.ts` (its two `activity` expectations read a port's row), `DockModel.questions.test.ts` (the match is the word `called` in a title) and `servicesInput.ts` (`cardRow`'s default text is a fixture for panel tests, which never recompute it; no test expects it for a non-port).

## Pin changes under the owner's amendment (a deviation, listed as the amendment requires)

1. **[Owner amendment] `packages/core/test/DecisionOutcome.decisionId.test.ts`.** Title and body of the seeded case: old `"answers undefined for a seeded verdict, which carries no evaluation id of its own"`, expecting `undefined` for `Allowed(seededAllow)` and `Denied(seededDeny)`; new `"answers the evaluation id of a settled seed, the server's decision it was rebuilt from"`, expecting `"s-allow"` and `"s-deny"`. The file's header comment says the same.
2. **[Owner amendment] `packages/effect-ui/test/GateRegistration.test.ts`, "ADR-QD-240: one mounted Can registers once with the fields it renders, and leaves when unmounted".** Plan 05 pinned a real effect-ui gate registering `decisionId: undefined`. Old `decisionId: undefined`; new: the registered instance's own id, which the test also asserts is a string. The id is a generated one (the gate's evaluation mints a UUID), so the expected record names `during[0]?.decisionId` and the string assertion carries the pin.
3. **[Owner amendment] same file, "a gate whose decision is a seed registers no decision id, pending or settled".** Title is now `"... registers no decision id while pending and the seed's evaluation id once settled"`. Old settled value `[undefined]`; new `["seeded-allow"]` (the `makeSeededAllow` default id). The pending value stays `[undefined]`. The doc comment of `idPage` no longer says seeds hold no id.

## Deviations from Plan

**1. [Owner amendment] See the three pin changes above, plus ADR-QD-243 Rev 1.1 and ADR-QD-239 Rev 1.2.**

**2. [Rule 2 - closed union] `Seeded` is replaced by `Unreported`.** The plan's `gateDecisionLink` reads `Allowed`/`Denied` with no id as `Seeded`. The owner amendment drops that reason, but a settled gate with no id can still exist (a registry writer other than the two bindings, or a state outside the union), and reading it as `Pending` would be false. It is a sixth case with its own words (`this gate reported no decision id`). Files: `GateLink.ts`, its tests, the surface pins and the gate-14 probe. Decided autonomously; plan 30's copy should list the word.

**3. [Rule 3 - process] A separate RED commit, `ba5c4c5fd`.** Task 2's tests were committed red (`redecidedGates` was not yet exported), then `4c5481457` made them green. The tracer commit held the link and the explanation top only.

**4. [Plan wording] `spec/behaviors/28-devtools-screens.md`.** BEH-QD-611's paragraph said the four services read `never called` and that it was "kept byte-identical and left for a later phase". It now says `not a port`. The plan did not list the file, but a behavior doc that contradicts the code is a defect (AGENTS.md section 11). Bumped with CCR-QD-547, whose README row this plan opens (the ledger had reserved the id with no row).

**5. [Process] The `spec/README.md` CCR-QD-544 and CCR-QD-545 rows were extended** beside the CCR-QD-547 row (README Rev 1.583 and 1.584).

## Verification (exit codes at `9971553b2`)

| Gate | Exit |
| ---- | ---- |
| `pnpm typecheck` | 0 |
| `pnpm exec vitest run` | 0 (418 files, 10105 tests) |
| `pnpm test:tstyche` | 0 (107 of 107 files in both passes, 577 and 576 tests) |
| `pnpm spec:api` | 0 (1149 exports) |
| `pnpm spec:package` (gate 14) | 0 (10 packages, 671 runtime exports; no unexercised probe) |
| `node scripts/check-house-style.mjs` | 0 (832 files) |
| `pnpm lint` | 0 (warnings only, none in the changed files) |
| `pnpm circular` | 0 |
| `node scripts/spec-revise.mjs --check` | 0 |
| `bash spec/scripts/verify-traceability.sh --strict` | 0 |
| `pnpm test:bdd` | 0 |

`pnpm-lock.yaml` diff against the base: empty (T-122-SC). Mutation testing, coverage and the website gates were not run. `requirements.mark-complete` was not run, and no DVISL requirement was ticked.

## Task Commits

1. Base sha: `c29832823` (recorded in `122-07-base.sha`)
2. Owner amendment: `d63a5d5bc`
3. Task 1 (tracer): `bf7e43e2d` (the link, `gateLinkReason`, `explanationTopOf`, the barrel group; its end-to-end test and `tsc -b packages/devtools` passed before Task 2 began)
4. Task 2 RED: `ba5c4c5fd`; GREEN: `4c5481457`
5. Task 3: `9971553b2`

## Known Stubs

None.

## Threat Flags

None. T-122-15 holds: the memory keeps only ids of present gates, pinned by the subset property in `Redecided.property.test.ts`. T-122-16 holds: a line holds a node's status, label and qualifier only, and `reason` is not read.

## Hand-offs

- **Plans 13 and 20 (lens list and popover):** an Effect UI gate has `element: undefined` (plan 06), so it is listed and linked but not outlined. Its `decisionId` is its seed's `evaluationId`, which for a hydrated seed is the server's evaluation, so the link reads `NotInLog` until the dock's log holds that record. Plan 30's UI-SPEC copy should add the words of `NotInLog`, `Pending` and `Unreported`.
- **Plan 30:** ADR-QD-243's marker bullet still needs plan 06's `unlocatable-effect-ui` amendment; this plan did not touch it.
- **Plan 31:** the surface compare's pre-stated list is ADR-QD-242 Rev 1.1 (the five names above are on it).

## Self-Check: PASSED

Created files exist (`GateLink.ts`, `GateLink.test.ts`, `Redecided.property.test.ts`, `122-07-base.sha`). Commits `d63a5d5bc`, `bf7e43e2d`, `ba5c4c5fd`, `4c5481457` and `9971553b2` are ancestors of HEAD.
