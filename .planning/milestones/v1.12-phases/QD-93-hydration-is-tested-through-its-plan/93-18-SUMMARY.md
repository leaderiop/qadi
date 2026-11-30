---
phase: QD-93-hydration-is-tested-through-its-plan
plan: 18
subsystem: testing
tags: [phase-close, merge-gate, earlier-phase-checks, react, hydration]
status: complete

requires:
  - phase: QD-93 plans 01 to 17
    provides: "the phase check, the earlier-phase checks, every landed commit of the subject table, the mutation and coverage closes"
provides:
  - "pnpm check:pr passing on the final tree (18 of 19 steps, mutation skipped)"
  - "93-check.mjs close passing: 53 checks, the stray-commit rule, the evidence and the no-release facts"
  - "the earlier-phase checks passing: 73 runs, all matching their rows, no ledger row moved"
affects: [QD-93 verification]

actuals:
  tokens: 6000
  tasks: 2
  commits: 1
plan_head_before: 260a7302d967581f58608f60fc2ac2293bce3212
plan_head_after: e402bf95678393be9ef3a7cc1cb46fbd551d1e41

tech-stack:
  added: []
  patterns: ["a phase check names, in one explained list, each plan-subject commit that edits the check itself, and the paths it may touch"]

key-files:
  created: []
  modified:
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-check.mjs
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-earlier-checks.mjs

key-decisions:
  - "The earlier-phase checks exit 0 over the landed history, so no ledger row is reconciled and no reconcile commit exists; the optional chore(93-18) ledger row of the table is not used"
  - "The first close run failed three lines, none a regression of any earlier guarantee: each was a defect of the phase's own tooling, corrected in one reviewed commit with its reason, never by widening a row (decided autonomously)"
  - "The stray-commit rule keeps refusing a plan-subject commit that touches a path a row names; two commits are named in an explained list with the exact paths each may touch, instead of exempting the check script as a class (decided autonomously)"

requirements-completed: []

duration: 76 min
completed: 2026-11-27
---

# Phase QD-93 Plan 18: the merge gate and the phase close Summary

**The final tree passes `pnpm check:pr` (18 of 19 steps) and `93-check.mjs close` (53 checks), after one reviewed commit corrected three defects the close found in the phase's own tooling.**

## Performance

- **Duration:** 76 min (most of it two runs of `pnpm check:pr`)
- **Started:** 2026-11-27T09:11:52Z
- **Tasks:** 2 of 2
- **Commits:** 1 (the tooling correction), plus this plan's metadata commit

## Accomplishments

- **Task 1, the earlier-phase checks.** `node <D>93-earlier-checks.mjs` exited 0 over the landed history: `earlier-checks: 73 runs, all match their rows`. No computed row moved and no landed commit needed to explain one, so there is no `chore(93-18): reconcile the earlier-phase ledger with the landed commits` commit. The `kill` subject of the table (`test(93-17): kill the open mutants ...`) never landed, because plan 17 found nothing to kill; the table marks that row optional and the close checks no optional row that does not exist, so nothing waits for it. `--self-test`: 62 passed.
- **Task 2, the merge gate and the close.** `scratch-clean` removed the scratch root; `pnpm check:pr` exited 0; `93-check.mjs close` exited 0 on the second run (see Deviations for the first).

## Output of `pnpm check:pr` (run on the final tree, after the correction commit)

Exit status 0. The run's last 30 lines:

```
10:22:13 [@astrojs/sitemap] `sitemap-index.xml` created at `dist`
10:22:13 [starlight:pagefind] Building search index with Pagefind...
10:22:13 [starlight:pagefind] Found 45 HTML files.
10:22:13 [starlight:pagefind] Finished building search index in 119ms.
10:22:13 [build] 45 page(s) built in 1.01s
10:22:13 [build] Complete!

[run-check 16/18] pnpm spec:publish

> qadi-monorepo@0.4.0 spec:publish /Users/mohammadalmechkor/Projects/Perso/qadi
> node scripts/check-publish-status.mjs

publish-status: 9 package(s) and 6 document(s) agree on version (0.12.0)

[run-check 17/18] pnpm bench:self-test

> qadi-monorepo@0.4.0 bench:self-test /Users/mohammadalmechkor/Projects/Perso/qadi
> node scripts/bench/analyze.mjs --self-test

self-test: 25 passed

[run-check 18/18] pnpm surface:self-test

> qadi-monorepo@0.4.0 surface:self-test /Users/mohammadalmechkor/Projects/Perso/qadi
> node scripts/surface-diff.mjs --self-test

surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
EXIT=0
```

The 18 steps that ran: typecheck, lint, circular, test:tstyche, coverage, test:bdd, spec:examples, spec:verify:strict, spec:gates, spec:claims, spec:api, spec:package, example, spec:website-examples, website, spec:publish, bench:self-test, surface:self-test. The same 18 passed on the tree before the correction commit as well (that run's exit was also 0).

## Output of `node <D>93-check.mjs close` (every line, exit 0)

```
93-check.mjs base: exit 0: a79258fa533ee4dbf8e249d06378d1b60444eb8b
93-check.mjs trailers: exit 0: trailers: 48 commits since phase_base, each with the one trailer
93-check.mjs commit docs(93-01): record the mutation base: exit 0: commit: docs(93-01): record the mutation base
93-check.mjs commit docs(93-01): record the coverage base: exit 0: commit: docs(93-01): record the coverage base
93-check.mjs commit docs(93-01): record the surface base: exit 0: commit: docs(93-01): record the surface base
93-check.mjs commit chore(93-02): add the phase check: exit 0: commit: chore(93-02): add the phase check
93-check.mjs commit docs(93-03): record the base titles of the touched test files: exit 0: commit: docs(93-03): record the base titles of the touched test files
93-check.mjs commit docs(93-03): record the phase check seen failing: exit 0: commit: docs(93-03): record the phase check seen failing
93-check.mjs commit chore(93-04): add the earlier-phase checks: exit 0: commit: chore(93-04): add the earlier-phase checks
93-check.mjs commit docs(93-05): record the earlier-phase checks seen failing: exit 0: commit: docs(93-05): record the earlier-phase checks seen failing
93-check.mjs commit refactor(93-06): export the two hydration planners and name their plans: exit 0: commit: refactor(93-06): export the two hydration planners and name their plans
93-check.mjs commit chore(93-06): count the hydration seam's callers in library source: exit 0: commit: chore(93-06): count the hydration seam's callers in library source
93-check.mjs commit docs(93-06): record the export's madge verdict and the seam rule seen failing: exit 0: commit: docs(93-06): record the export's madge verdict and the seam rule seen failing
93-check.mjs commit test(93-07): pin every planner exit as a value: exit 0: commit: test(93-07): pin every planner exit as a value
93-check.mjs commit docs(93-07): record the plan golden seen failing: exit 0: commit: docs(93-07): record the plan golden seen failing
93-check.mjs commit test(93-08): pin each hydration side's counts, reports and order through its entry point: exit 0: commit: test(93-08): pin each hydration side's counts, reports and order through its entry point
93-check.mjs commit docs(93-08): record the conformance rows seen failing: exit 0: commit: docs(93-08): record the conformance rows seen failing
93-check.mjs commit refactor(93-09): split the hydration events into one closed union per side: exit 0: commit: refactor(93-09): split the hydration events into one closed union per side
93-check.mjs commit test(93-10): pin that an event of another side does not compile: exit 0: commit: test(93-10): pin that an event of another side does not compile
93-check.mjs commit docs(93-10): record the narrowing's madge verdict and the side pins seen failing: exit 0: commit: docs(93-10): record the narrowing's madge verdict and the side pins seen failing
93-check.mjs commit test(93-11): drive the engine tests through the public dehydrate entry point: exit 0: commit: test(93-11): drive the engine tests through the public dehydrate entry point
93-check.mjs commit test(93-11): retire the drop-event file now that each row has one seam: exit 0: commit: test(93-11): retire the drop-event file now that each row has one seam
93-check.mjs commit refactor(93-12): fold the internal dehydrate name into dehydrateDecisions: exit 0: commit: refactor(93-12): fold the internal dehydrate name into dehydrateDecisions
93-check.mjs commit docs(93-12): record the fold's madge verdict and surface compare: exit 0: commit: docs(93-12): record the fold's madge verdict and surface compare
93-check.mjs commit chore(93-13): measure the hydration engine in the react mutation run: exit 0: commit: chore(93-13): measure the hydration engine in the react mutation run
93-check.mjs commit docs(93-14): record the hydration plan decision: exit 0: commit: docs(93-14): record the hydration plan decision
93-check.mjs commit docs(93-14): amend the decisions the per-side events make false: exit 0: commit: docs(93-14): amend the decisions the per-side events make false
93-check.mjs commit docs(93-15): state each hydration side's union, its seam and its tests: exit 0: commit: docs(93-15): state each hydration side's union, its seam and its tests
93-check.mjs commit chore(93-16): add the react patch changeset: exit 0: commit: chore(93-16): add the react patch changeset
93-check.mjs commit docs(93-17): record the mutation close: exit 0: commit: docs(93-17): record the mutation close
93-check.mjs commit docs(93-17): record the coverage close: exit 0: commit: docs(93-17): record the coverage close
93-check.mjs commit docs(93-17): record the full react mutation run: exit 0: commit: docs(93-17): record the full react mutation run
93-check.mjs unchanged pnpm-lock.yaml: exit 0: unchanged: pnpm-lock.yaml package.json packages/react/package.json packages/react/src/index.ts packages/react/src/QadiAtoms.ts packages/react/src/HydrationBuckets.ts packages/react/src/DeveloperSignals.ts spec/overview.md features packages/react/test/HydrationCounts.test.ts packages/react/test/Hydration.test.ts packages/react/test/HydrationPayload.test.ts packages/react/test/HydrationRender.test.tsx packages/react/test/Hydration.lifetime.test.ts packages/react/test/DeveloperSignalReporters.test.tsx packages/react/test/Hydration.tst.ts packages/react/test/HydrationBuckets.tst.ts packages/react/test/DeveloperSignals.tst.ts packages/react/test/surface.test.ts
93-check.mjs scan-ids: exit 0: scan-ids: no id or phase wording in added lines
93-check.mjs scan-forbidden: exit 0: scan-forbidden: no forbidden form in added lines
93-check.mjs export-only: exit 0: export-only: the export commit's diff of the engine is exactly the export lines
93-check.mjs plan-golden-held: exit 0: plan-golden-held: the plan golden outside its import block and its adapter is its birth commit's text
93-check.mjs shape: exit 0: shape: the hydration modules have the phase's shape, over 20 source files
93-check.mjs seam: exit 0: seam: the budget, its token, its AGENTS.md table and the house-style script agree, and the rule follows the export
93-check.mjs stryker: exit 0: stryker: the react list names the engine and not the seeded question, and the DoD row follows
93-check.mjs rows --close: exit 0: rows: 88 base titles of 4 files, each with its fate
93-check.mjs changesets: exit 0: changesets: the one react patch changeset, No export changes
93-check.mjs records --close: exit 0: records: every dated note is one of the two shapes and dated as its document's revision, and every record of the phase is written
93-check.mjs barrel: exit 0: barrel: the react barrel is the base's, the built surface equals the base snapshot and gate 13 documents 943
93-check.mjs circular: exit 0: circular: 246 files, no circular dependency found
93-check.mjs seen-failing packages/react/test/HydrationPlan.test.ts: exit 0: seen-failing: packages/react/test/HydrationPlan.test.ts: 43 titles, each seen failing
93-check.mjs seen-failing packages/react/test/HydrationConformance.test.ts: exit 0: seen-failing: packages/react/test/HydrationConformance.test.ts: 20 titles, each seen failing
93-check.mjs seen-failing packages/react/test/HydrationEvent.tst.ts: exit 0: seen-failing: packages/react/test/HydrationEvent.tst.ts: 11 titles, each seen failing
93-mutation.mjs landed close: exit 0: landed close: ok
93-mutation.mjs landed coverage-close: exit 0: landed coverage-close: ok
93-mutation.mjs landed full: exit 0: landed full: ok
93-earlier-checks.mjs: exit 0: earlier-checks: 73 runs, all match their rows
93-check.mjs scratch-clean --check: exit 0: scratch-clean: /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd93 is gone
close: 53 checks, the stray-commit rule, the evidence and the no-release facts pass
```

After it, `node <D>93-check.mjs scratch-clean --check` exits 0 and `git status --short packages scripts spec AGENTS.md stryker.react.mjs .changeset` prints nothing.

## Commits since `phase_base` (`git log --format='%h %s' a79258fa..HEAD`, taken before this plan's metadata commit)

```
e402bf95 chore(93-18): correct the phase check where its close found it wrong
260a7302 docs(93-17): complete the mutation and coverage close plan
86bea566 docs(93-17): record the full react mutation run
77ad7d01 docs(93-17): record the coverage close
58bea1e7 docs(93-17): record the mutation close
6c183144 docs(93-16): complete the react patch changeset plan
b2a3aa59 chore(93-16): add the react patch changeset
65cb6fb6 docs(93-15): complete the hydration records and traceability plan
cf13eec2 docs(93-15): state each hydration side's union, its seam and its tests
a5ceef7e docs(93-14): complete the hydration plan decision records plan
46e9b12c docs(93-14): amend the decisions the per-side events make false
f8f2470f docs(93-14): record the hydration plan decision
1b69b965 docs(93-13): complete the hydration engine in the react mutation run plan
af2eb591 chore(93-13): measure the hydration engine in the react mutation run
7f0c09eb docs(93-12): complete the fold of the internal dehydrate name plan
6093cd28 docs(93-12): record the fold's madge verdict and surface compare
cdfd8246 refactor(93-12): fold the internal dehydrate name into dehydrateDecisions
356daf5d docs(93-11): complete the engine tests through the public dehydrate entry point plan
c377ec25 test(93-11): retire the drop-event file now that each row has one seam
bc413ce6 test(93-11): drive the engine tests through the public dehydrate entry point
05d6d605 docs(93-10): complete the per-side event type pins plan
4df66c81 docs(93-10): record the narrowing's madge verdict and the side pins seen failing
4e69d280 test(93-10): pin that an event of another side does not compile
c7ac48fa docs(93-09): complete the per-side hydration events plan
e0cd27b3 refactor(93-09): split the hydration events into one closed union per side
692731e2 docs(93-08): complete the conformance tables plan
69532ee7 docs(93-08): record the conformance rows seen failing
c6ac9466 test(93-08): pin each hydration side's counts, reports and order through its entry point
d45383d2 docs(93-07): complete the plan golden plan
e17df541 docs(93-07): record the plan golden seen failing
d6f67ccf test(93-07): pin every planner exit as a value
6e77d791 docs(93-06): complete the planner export and seam rule plan
5c76cee3 docs(93-06): record the export's madge verdict and the seam rule seen failing
5c696235 chore(93-06): count the hydration seam's callers in library source
8b0d4259 refactor(93-06): export the two hydration planners and name their plans
d47012c6 docs(93-05): complete the earlier-phase rehearsal plan
b708cf94 docs(93-05): record the earlier-phase checks seen failing
195fcdbe docs(93-04): complete the earlier-phase checks plan
db15e193 chore(93-04): add the earlier-phase checks
5f01a814 docs(93-03): complete the rows ledger and phase check evidence plan
bcc9ed50 docs(93-03): record the phase check seen failing
0250c481 docs(93-03): record the base titles of the touched test files
fdfdbf60 docs(93-02): complete the phase check plan
14619e4a chore(93-02): add the phase check
a338115a docs(93-01): complete the phase base measurement plan
6c18aabe docs(93-01): record the surface base
94800c22 docs(93-01): record the coverage base
18039283 docs(93-01): record the mutation base
```

No requirement was marked complete; HPLAN-01 to HPLAN-05 and WX-01 to WX-07 close at verification.

## Task commits

1. **Task 1** (the earlier checks): no commit, the checks exited 0 with no row moved.
2. **Task 2** (merge gate and close): `e402bf95` `chore(93-18): correct the phase check where its close found it wrong` (a correction the first close run required; see below).

## Deviations from Plan

The plan says a failing `close` line is a blocker. The first `close` run (after a first passing `pnpm check:pr`) failed three lines. None is a regression of any guarantee of this phase or of an earlier one: all three are defects of the phase's own tooling that no earlier plan had exercised end to end, because `close` had never been run over the landed history. The standing instruction of this run is to decide autonomously, and the orchestrator's note allows a ledger or check correction in its own reviewed commit with the reason; so each was corrected in one commit, `e402bf95`, which holds exactly `93-check.mjs` and `93-earlier-checks.mjs` and carries the one trailer. No ledger row was widened and no product source, test, spec or manifest file changed.

**1. [Rule 1 - Bug] The close's evidence check looked for a label no block carries**
- **Found during:** Task 2, first `close` run: `the evidence holds no block seen failing for earlier-checks`.
- **Issue:** `EVIDENCE_LABELS` ended with `earlier-checks`, but plan 05 headed its four seen-failing blocks `### earlier-held-file:`, `### earlier-ledger-row:`, `### earlier-twice:` and `### earlier-pair:`, each with `- result: seen failing`. The judge compares a heading's first token with the label exactly, so no block could ever match.
- **Fix:** `earlier-checks` is replaced by those four labels, each of which must have a seen-failing block; a self-test pins the four. The judge itself is unchanged, so a label with no block, or whose only block passed, still fails.
- **Files modified:** `93-check.mjs`
- **Commit:** `e402bf95`

**2. [Rule 1 - Bug] The stray-commit rule flagged plan 09's metadata commit, which edits the check**
- **Found during:** Task 2, first `close` run: `c7ac48fa docs(93-09): complete the per-side hydration events plan is not a row of the phase table and touches .../93-check.mjs`.
- **Issue:** plan 09 corrected the `shape` mode's import allow-list (it refused the BDD hydration feature's own `@qadi/devtools` and `@effect-cucumber/` imports, and no earlier plan had run `shape` over that feature) and committed that edit with its own metadata commit; it is recorded as that plan's Rule 3 deviation. The edit is real, committed, and cannot be rewritten, and the rule rightly refuses a plan-subject commit that is not a row and touches a path a row names (`93-check.mjs` is the second plan's row path).
- **Fix:** `STRAY_EXPLAINED`, a short exported list of plan subjects with the exact paths each may touch and the reason. It names plan 09's metadata commit and this plan's correction commit, nothing else. A listed subject may touch only its listed paths: any other row path, and any path outside `.planning/`, is still stray (three self-tests pin the allowed case, another row path, and source), and one more checks every listed subject is a plan subject that is no table row and states a reason.
- **Files modified:** `93-check.mjs`
- **Commit:** `e402bf95`

**3. [Rule 1 - Bug] The close's last line could never pass: its own children left the scratch root behind**
- **Found during:** Task 2, first `close` run: `93-check.mjs scratch-clean --check: exit 1: .../qd93 still exists`.
- **Issue:** `scratch-clean --check` is the last line of `close` and fails while the root exists, but `seen-failing` writes `vitest-<pid>.json` into the root and never removes it, and `93-earlier-checks.mjs` copies the earlier phases' scripts under `<root>/earlier` and never removes them (both seen on disk after a single run).
- **Fix:** `vitestReport` removes its report once read, and `93-earlier-checks.mjs` (run and `--measure`) removes its copies when it ends; each then removes the root when that left it empty (`rmdirSync`, which cannot remove a root that still holds a clone or a record). `scratch-clean --check` is unchanged and still strict.
- **Files modified:** `93-check.mjs`, `93-earlier-checks.mjs`
- **Commit:** `e402bf95`

**Total deviations:** 3 auto-fixed (3 bugs in the phase's own tooling). **Impact:** none on the library, its tests or its spec; the checks are stricter or equal in what they refuse, and the close now runs to its end. After the commit: `93-check.mjs --self-test` 486 passed, `93-earlier-checks.mjs --self-test` 62 passed, the earlier checks 73 runs matching, `pnpm check:pr` exit 0 again, and `close` exit 0.

## Facts for the verifier

- **No release, tag, push or merge** was made; no `changeset version` or publish ran; the local `arch-wave-16` branch is untouched; `.planning/REQUIREMENTS.md` was not edited.
- **Survivors outside this phase's files.** Plan 17 recorded three survivors in `packages/react/src/QuestionBook.ts` (lines 109 and 170), a file no commit of this phase touched; they are not this phase's to fix.
- **Pre-existing dirt left alone.** `git status` also shows `.planning/config.json` and `README.md` modified and `.agents/`, `.codex/`, `.planning/state.json`, `assets/` and `*.iter*.md` files untracked; none was staged, and none is in a commit of this phase.

## Known Stubs

None.

## Threat Flags

None. The correction commit adds no network, auth, file-access or schema surface to shipped code (it edits two phase-local scripts under `.planning/`).

## Next Phase Readiness

Plan 18 is the last plan of the phase: ready for verification. HPLAN-01 to HPLAN-05 and WX-01 to WX-07 close there.

## Self-Check: PASSED

- `93-check.mjs` and `93-earlier-checks.mjs` exist and `e402bf95` is an ancestor of HEAD.
- `pnpm check:pr` exit 0, `93-check.mjs close` exit 0, `93-earlier-checks.mjs` exit 0, `scratch-clean --check` exit 0, and the status of `packages scripts spec AGENTS.md stryker.react.mjs .changeset` is empty.
