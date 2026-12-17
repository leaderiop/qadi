---
phase: QD-124-explaining
plan: 26
subsystem: docs
tags: [readme, changesets, website, upgrade-guide, doc-examples, remedies-grant]

requires:
  - phase: QD-124-explaining
    provides: the shipped why-not, trace, diff, raw record, remedies route, grant probe, Changes tab and PortReply.after
provides:
  - four READMEs (devtools, devtools-ui, http, core) that document what a host does, with seven new compiled fences in the devtools README and one each in the other three
  - four minor changesets (core, http, devtools, devtools-ui), the three breaking ones leading with **Breaking.**, each pointing at the upgrade anchor
  - website devtools, devtools-ui and http pages carrying the same sections, and the upgrade section "0.13: the dock explains a decision, and remedies need a grant"
affects: [124-27, 124-28]

requirements-completed: [DVEXP-01, DVEXP-02, DVEXP-03, DVEXP-04, DVEXP-05, DVEXP-07]

actuals:
  tokens: 15600
  tasks: 2
  commits: 2
plan_head_before: fa4d98b0bf56534141d3c825ac9cd89ca30286d7
plan_head_after: 9492b4e8a363c824ed6aeeb662fab0036ae078df

tech-stack:
  added: []
  patterns:
    - "A README example of a model reading takes the entry (or the timeline and two entry keys) as a parameter and matches the closed union with the enum's curried $match, so it compiles without building a record"
    - "The first fence of a docs section is the tracer: one example compiled by pnpm spec:examples before the other sections are written"

key-files:
  created:
    - .changeset/core-port-reply-after.md
    - .changeset/http-remedies-route.md
    - .changeset/devtools-explaining.md
    - .changeset/devtools-ui-explaining.md
  modified:
    - packages/devtools/README.md
    - packages/devtools-ui/README.md
    - packages/http/README.md
    - packages/core/README.md
    - apps/website/src/content/docs/docs/packages/devtools.md
    - apps/website/src/content/docs/docs/packages/devtools-ui.md
    - apps/website/src/content/docs/docs/packages/http.md
    - apps/website/src/content/docs/docs/reference/upgrading.md

key-decisions:
  - "The remedies docs state the remedies permission is a grant on top of reading and every example guards /__remedies with allOf([hasPermission(read), hasPermission(remedies)]), mirroring the newsroom's canReadRemedies (T-124-47)"
  - "No document names time travel: the D-18 unit's own plan (28) adds it when it ships, so this plan is the same on both paths"
  - "AgreementFeature is not announced: it is the devtools test corpus's own union (packages/devtools/test/agreement/), not a shipped export, so a published release note naming it would claim a public change that does not exist"

duration: 12 min
completed: 2026-12-08
status: complete
---

# Phase 124 Plan 26: Records for hosts Summary

**READMEs, four minor changesets and the website pages tell a host on the previous release what the dock now explains, how to grant remedies on their own permission, and which closed unions and fields changed, with every runnable example compiled.**

## Performance

- **Tasks:** 2 of 2 (Task 1 was the tracer: the devtools README's `whyNot` fence compiled under `pnpm spec:examples` before the rest was written)
- **Commits:** 2
- **Files:** 4 created, 8 modified

## Accomplishments

- `packages/devtools/README.md`: "The remedies grant" under the server call (the `remedies` option with a policy requiring both permissions, production naming, `fetchRemediesGrant`), and "Explaining a decision" with `whyNot`, the why-not session (`WhyNotState`), `traceView` with `sequenceOf`, `timelineDiff` and `rawRecordJson`, seven compiled fences; the status line now says eight screens.
- `packages/devtools-ui/README.md`: the inspector's four sub-views, the nine-column Log and its container-width rules, the Changes tab and its keys `m` and `c`, the lens popover's closest branch, and the remedies grant with a server and mount example.
- `packages/http/README.md`: `remediesRoute` (204, `private, no-store`, `vary: Cookie`, GET only, 403 from the guard), `DevtoolsRoute` in full, and `devtoolsRoutes`' `remedies` option, with a compiled example.
- `packages/core/README.md`: a "Testing against a broken or slow port" section with `PortReply.after` beside the other replies and a `TestClock` example.
- Four `.changeset/*.md`, each `minor`; `**Breaking.**` leads the http, devtools and devtools-ui ones; each Upgrade paragraph names the guide and the `#013-the-dock-explains-a-decision-and-remedies-need-a-grant` anchor.
- The three website package pages carry the same sections; `upgrading.md` gains the section `## 0.13: the dock explains a decision, and remedies need a grant` (what reads differently, what a host adds, the widened `DevtoolsRoute` and `TabId`, the renamed `evaluationSpans` to `evaluations`, and the new public readings).

## Verification

- `pnpm build && pnpm spec:examples && pnpm spec:api`: 159 blocks compile (156 before the other three READMEs), 1207 exports documented.
- `pnpm spec:website-examples && pnpm website && pnpm exec changeset status`: 133 website blocks compile, 47 pages built, all 11 packages bump minor; the built page has `id="013-the-dock-explains-a-decision-and-remedies-need-a-grant"`.
- `pnpm spec:gates` and `pnpm spec:claims` green.
- Acceptance: the four README greps print lines; `grep -c "Breaking"` is 2, 1, 1 for the devtools, devtools-ui and http changesets; the upgrade heading prints one line.

## Deviations from Plan

**1. [Rule 1 - Accuracy] `AgreementFeature` is not named in the devtools changeset or the upgrade guide**
- **Found during:** Task 2
- **Issue:** The plan lists `AgreementFeature` gaining `whyNot` among the breaking items and asks the guide to give its union in full. It is the type of `packages/devtools/test/agreement/AgreementFeature.ts`, a test corpus that no package exports, so a release note naming it would announce a change no host can see.
- **Fix:** Omitted from both; `DevtoolsRoute` and `TabId` (the two shipped unions) are given in full. The phase's own records (BEH-QD-9xx, ADR-QD-246) still state it.
- **Files modified:** `.changeset/devtools-explaining.md`, `apps/website/src/content/docs/docs/reference/upgrading.md`
- **Commit:** 9492b4e8a

**2. [Rule 1 - Accuracy] `whatIf`'s new optional parameter is not announced**
- **Found during:** Task 2
- **Issue:** A carry note says `whatIf` gained a fourth parameter `onRun`; `whatIf` is not exported from `@qadi/devtools`, so a changeset line would describe a private signature.
- **Fix:** The changeset names only the public surface (`SimulationSession`'s `setRemedies`, `seededFrom`, `prepared` and the init's `remedies`).
- **Commit:** 9492b4e8a

**Total deviations:** 2 auto-fixed (both Rule 1, accuracy of a published record). **Impact:** none on the plan's goal; the guide and the changesets state only what a host can reach.

No existing test expectation was changed in this plan. No owner-approved expectation change applies to it.

## Issues Encountered

None.

## Known Stubs

None. Time travel is deliberately absent from every record here: plan 28 documents it when it ships, and plan 21's deferral path removes its behaviour rows.

## Threat Flags

None. T-124-47 (a host grants remedies too widely by following the docs) is mitigated: the devtools, devtools-ui and http READMEs, the website pages and the upgrade guide state that the remedies permission is separate from the read permission, and each example guards the route with a policy requiring both, as the newsroom's `canReadRemedies` does.

## Notes for later plans

- 124-27: no surface name was added or renamed; the surface lists are unchanged. The four READMEs and three website pages now carry fences that import `whyNot`, `traceView`, `sequenceOf`, `timelineDiff`, `rawRecordJson`, `fetchRemediesGrant`, `WhyNotState`, `TraceView`, `TimelineDiff`, `RawRecordJson` and `RemediesGrant` from `@qadi/devtools` by name, so a rename of any of them fails `pnpm spec:examples` first.
- 124-28 (time travel, if built): add its section to the devtools-ui README and its page, a line to the devtools-ui changeset (`devtoolsTimeTravel`, `DevtoolsTimeTravel`, `TimeTravelOptions`) and a paragraph to the upgrade section; none of those names exists in these records. If 124-21's deferral path runs, nothing here changes.
- Website core page: `apps/website/src/content/docs/docs/packages/core/` was not touched (the plan lists three website pages); `PortReply.after` is covered by the core README and the upgrade section.

## Self-Check: PASSED

- All four changesets, both new section headings and the eight modified files exist (`git show --stat` of 2a140c981 and 9492b4e8a).
- Commits 2a140c981 and 9492b4e8a are ancestors of HEAD.
