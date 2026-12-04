---
phase: QD-119-example-app
plan: 09
subsystem: docs-and-records
tags: [readme, website, traceability, spec-revise, ccr, merge-gate, effect-ui, example]

requires:
  - phase: QD-119-example-app
    provides: "plan 08: the example is step 16 of pnpm check; CCR-QD-514 reserved and its row opened"
provides:
  - "examples/effect-ui-newsroom/README.md: the run, the unsigned demo session, the two cookies, where enforcement lives, the three test layers"
  - "one `See it running` link from the website's Effect UI page to the example"
  - "spec/traceability.md section 4: the example's twelve test files and three Playwright specs, each with the behaviours it pins"
  - "end-to-end evidence lines on BEH-QD-895, BEH-QD-896 and BEH-QD-897, and the forged-projection test cited by BEH-QD-888's presentation-not-enforcement paragraph"
  - "CCR-QD-514's row grown in place; revisions dated 2026-12-04"
  - "the recorded core-imports search: hits=0"
  - "a green pnpm check:pr and a green full pnpm check (mutation included)"
affects: []

status: complete
requirements-completed: [EXAPP-04]
commits: 4
plan_head_before: 6359cfc33891e336fa0f1ff97c94be2fbd7ce1e1
plan_head_after: e1af18b12ddda897273e5ff79bc03d13fa1e28e8

actuals:
  tokens: 14000
  tasks: 3
  commits: 4

tech-stack:
  added: []
  patterns:
    - "a Playwright spec that asserts on a request the page makes after a same-document navigation polls for it (`expect.poll`): `waitForLoadState('networkidle')` returns at once there"

key-files:
  created:
    - examples/effect-ui-newsroom/README.md
    - reports/119-09-base.txt
    - reports/119-09-core-imports.txt
    - reports/119-09-check-pr.log
    - reports/119-09-check-run1.log
    - reports/119-09-check.log
  modified:
    - apps/website/src/content/docs/docs/packages/effect-ui.md
    - spec/traceability.md
    - spec/behaviors/35-effect-ui.md
    - spec/behaviors/23-http.md
    - spec/README.md
    - examples/effect-ui-newsroom/src/ui/App.ts
    - examples/effect-ui-newsroom/e2e/hydration.spec.ts

key-decisions:
  - "No new CCR id: CCR-QD-514 (reports/119-08-ccr-id.txt) is the only id this plan cites; next-id.mjs was not run."
  - "Revisions are dated 2026-12-04 (the day of execution), not the plan's 2026-12-03, as plan 08 did."
  - "The README does not claim the Effect UI example imports `outcomeOf`: it does not import `@qadi/react` at all. The core-imports search (D-19) concerns the Next.js newsroom, and it holds there."

duration: ~2h (most of it the mutation run)
completed: 2026-12-04
---

# Phase QD-119 Plan 09: The Example in the Records Summary

**The Effect UI newsroom now has a README a stranger can run from, a single link to it from the website's Effect UI page, its test files in the traceability map with the behaviours they pin, end-to-end evidence lines on BEH-QD-895/896/897 and BEH-QD-888, and a green `pnpm check` with mutation.**

## Performance

- **Tasks:** 3 (tracer, auto, auto)
- **Files:** 7 tracked files modified or created, plus the `reports/` records (untracked by rule)

## Accomplishments

- `examples/effect-ui-newsroom/README.md`: what it shows, how to run it (port 3221, `PORT`), `qadi_session` as an unsigned demo selector that a real application replaces behind `SubjectExtractor`, the two cookies with their attributes in a table, `QADI_SUBJECT_SECRET` and the random per-process fallback, where enforcement lives (`addGuardedRoute`) and why a decisions allow is presentation, `CANARY` named by symbol only, the three test layers by file and title, and the step that runs it by command (`pnpm --filter @qadi/example-effect-ui check`).
- The website's Effect UI page gained one `See it running` paragraph at the end of "Server render", linking `examples/effect-ui-newsroom` on the repository. `check-website-doc-examples.mjs` and `check-website-build.mjs` pass (46 pages built).
- `spec/traceability.md` section 4: 15 rows (12 vitest files, 3 Playwright specs). `verify-traceability.sh --strict`: PASS 21, FAIL 0, SKIP 0, "§4 test files -> disk: 469 file(s) exist".
- BEH-QD-895 (Hydration, Desk, Switch.play, `e2e/hydration.spec.ts`), BEH-QD-896 (Adoption.ssr, Hydration's A-for-B test, Fresh, the tampered-state e2e) and BEH-QD-897 (Canary, the e2e canary) each gained one "Also pinned end to end by" paragraph; `spec/behaviors/23-http.md` cites `examples/effect-ui-newsroom/test/Enforcement.test.ts` (`a forged projection that /__decide allows is still refused 403 by both guarded routes`).
- CCR-QD-514's row grew in place (no new row): it now names the traceability map, the two behaviour documents, the website page and the README, and the "grows in place" sentence is replaced by a statement that no behaviour, invariant, decision or feature file is added. Revisions: `spec/traceability.md` 1.438, `spec/behaviors/35-effect-ui.md` 1.29, `spec/behaviors/23-http.md` 1.27, `spec/README.md` 1.538, all dated 2026-12-04.

## BASE, the id and the core-imports search

- `BASE` = `6359cfc33891e336fa0f1ff97c94be2fbd7ce1e1` (`reports/119-09-base.txt`, also `plan_head_before`).
- CCR id used: `CCR-QD-514`. `next-id.mjs` not run.
- Core-imports search (D-19), `reports/119-09-core-imports.txt`, run after the README and before the gates:

```
hits=0
```

The names Phase 116 moved are imported from `@qadi/react` by no file under `examples/` (made true by `5772b00d`; the Next.js newsroom's `typecheck`, inside `pnpm example`, keeps it so). The Effect UI example imports nothing from `@qadi/react`.

## Task Commits

1. **Task 1 (tracer): the README and the website link** - `acb951b8` (docs). Tracer `<verify>` (`check-website-doc-examples.mjs && check-website-build.mjs`) exit 0, all four acceptance greps met (`qadi_subject` 1, `unsigned` 2, `@qadi/example-effect-ui check` 2, `See it running` 1), then expansion.
2. **Deviation, comment only:** `fe9a9109` (docs) - `examples/effect-ui-newsroom/src/ui/App.ts`.
3. **Task 2: the records** - `c291db9c` (docs).
4. **Task 3 (found by the full gate):** `e1af18b1` (fix) - `examples/effect-ui-newsroom/e2e/hydration.spec.ts`.

`commits: 4`, measured with `git rev-list --count 6359cfc3..HEAD` before this SUMMARY's own commit. Every commit carries one `Co-Authored-By: Claude Sonnet 5.5` line.

## Acceptance criteria (Task 2)

```
examples/effect-ui-newsroom/test/ lines in spec/traceability.md: 12   (needs 12+)
examples/effect-ui-newsroom/ lines in spec/behaviors/35-effect-ui.md: 3   (needs 3+)
test/Enforcement.test.ts lines in spec/behaviors/23-http.md: 1
CCR rows added/removed in spec/README.md vs BASE: 1 1   (the one row edited in place)
CCR-QD-514 row cites spec/traceability.md: 1
new files under spec, features, .changeset: 0
```

## pnpm check:pr

Run once, exit 0 (no `EngineAgreement` flake). Last lines of `reports/119-09-check-pr.log`:

```
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

## pnpm check (mutation included)

Two runs.

- **Run 1** (`reports/119-09-check-run1.log`), exit 1: the Effect UI example's Playwright step failed one spec, 17 of 18 passed (`e2e/hydration.spec.ts:149` "going back after a switch shows the new subject's page": `expect(since.length).toBeGreaterThan(0)` received 0). Not the known `EngineAgreement` flake. The spec had passed in the `check:pr` run minutes before and in plan 08's runs.
- **Run 2** (`reports/119-09-check.log`), after the fix in `e1af18b1`: exit 0. Last lines:

```
> qadi-monorepo@0.4.0 surface:self-test /Users/mohammadalmechkor/Projects/Perso/qadi
> node scripts/surface-diff.mjs --self-test

surface-diff self-test: 25 passed
exit=0
```

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Comment said `HtmlSubscription` has no `visibilitychange`**
- **Found during:** carry-over from the dispatch brief (outside this plan's `files_modified`).
- **Issue:** `HtmlSubscription.onVisibility` exists (`node_modules/effect/dist/ui/html/HtmlSubscription.d.ts:717`; it emits once at start). Only `pageshow` is absent.
- **Fix:** the comment in `examples/effect-ui-newsroom/src/ui/App.ts` now says so. No subscription changed; `pnpm typecheck` clean.
- **Files modified:** `examples/effect-ui-newsroom/src/ui/App.ts`
- **Commit:** `fe9a9109`

**2. [Rule 1 - Bug] A racy Playwright assertion in two switch specs**
- **Found during:** Task 3 (full `pnpm check`, run 1).
- **Issue:** after `page.goBack()` (and after a dispatched `pageshow`) the specs call `settled(page)` and then assert that the page asked `/__decide` as the new subject. `settled` waits for `decisionFetches().length > 0`, already true from the earlier asks, and `waitForLoadState("networkidle")`, which returns at once on a same-document navigation because the document's load state is already reached. The assertion could therefore run before the page's own re-ask was recorded. The two specs' expectations are unchanged.
- **Fix:** each spec adds `await expect.poll(() => asked.length).toBeGreaterThan(<count before>)` before the assertions that read `asked.slice(...)`, with a comment saying why `settled` cannot do it. Three consecutive `test:e2e` runs of the first fix and one of the final file passed 18 of 18, and the second full `pnpm check` exited 0.
- **Files modified:** `examples/effect-ui-newsroom/e2e/hydration.spec.ts`
- **Commit:** `e1af18b1`

**Total deviations:** 2 auto-fixed (2 bugs). **Impact:** no budget, rule, pinned list or existing library expectation changed; both fixes are inside the example.

## Issues Encountered

- The plan's records-rule grep (`D-[0-9]{2}|EXAPP-|QD-119|Phase 119` over added diff lines of `spec`, `apps` and the README) prints `2`, not `0`: both hits are the whole `> | Change History | …` line of `spec/README.md` and of `spec/behaviors/35-effect-ui.md`, which `spec-revise.mjs` rewrites as one line, so older entries (one of which carries `D-13b`) show as added. The new entries and every line I wrote contain none of the tokens; the same hit plan 08 recorded. I did not rewrite earlier history.
- `verify-traceability.sh --strict` takes over two minutes on this machine; it exits 0.
- `.planning/config.json` shows as modified from before this plan; never staged.
- Owner decision D-16a: the README says `editArticle` reads the article id for a legal hold on four articles, so each of the 200 rows is its own question and the desk's re-check is two requests of 100; no document describes the desk differently.

## Known Stubs

None.

## Threat Flags

None. T-119-24 is mitigated: the README says the session is an unsigned demo selector, that authentication is outside Qadi, and what a real application puts behind `SubjectExtractor`.

## Self-Check: PASSED

Commits `acb951b8`, `fe9a9109`, `c291db9c` and `e1af18b1` are ancestors of HEAD; `examples/effect-ui-newsroom/README.md` exists; `node scripts/spec-revise.mjs --check`, `bash spec/scripts/verify-traceability.sh --strict` and `node scripts/check-dod-table.mjs` exit 0; `pnpm check:pr` exits 0; the second full `pnpm check` exits 0.
