# Definitions of Done

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-PROC-02                                   |
> | Revision       | 1.42                                           |
> | Effective Date | 2026-12-23                                     |
> | Status         | Effective                                      |
> | Author         | Qadi Engineering                               |
> | Classification | Process Specification                          |
> | Change History | 1.42 (2026-12-23): Row 36: the showcase page's inline code is held to its sources ([showcase-code]); no command changes and no step is added or renumbered (CCR-QD-640)<br>1.41 (2026-12-23): Rows 15, 35 and 36: what the devtools showcase made the steps check, the walk of its four stories in the Next.js example (15), no `<Capture>` tag left in `llms-full.txt` (35), and the captures' quoted words, manifest, alt text and weight (36); no command changes and no step is added or renumbered (DEVX-01, DEVX-02, CCR-QD-639)<br>1.40 (2026-12-19): Rows 2, 14, 29, 30, 35 and 36 and the step-29 paragraph: what phase 136 (docs that teach) made the steps check, `examples/http-advanced` compiles with the tests (2), gate 14 packs through the shared `scripts/lib/pack-sandbox.mjs` into `.package-sandbox/` (14), step 29 compiles against every public package and runs the quickstart as the reader does, with the package-page opening, the excerpt regions and the uncompiled-program rule (29), the website vitest files and the docs e2e (30), the playground preset link, the glossary first use and the llms files (35), and the unpublished-install, gate-count, per-version Upgrading, spec-id, predecessor and llms rules and the share card's refusal of a digit (36); no step is added or renumbered, and the step-29 paragraph's note that its pack routine was a temporary copy of step 14's is replaced (LEARN-01 to LEARN-09, NPMD-02, CCR-QD-632)<br>1.39 (2026-12-19): Merge of main (milestone v1.16) into the website branch: the table is main's 34 steps with the website's four additions, the website build (30), `check-website-doc-examples.mjs` (29), `check-website-links.mjs` (35) and `check-website-claims.mjs` (36), at their merged numbers; the website's rows and paragraphs are renumbered to match; entries labelled `-website` are the website branch's own history under its own revision numbers<br>1.38 (2026-12-16): Rows 16 and 17 and their step paragraphs: the Effect UI newsroom's cross-host pass, keyboard journeys and CLI-served page, and the plain page's keyboard journeys on a 5,000-record backlog with axe in every root; the bench paragraph says pnpm bench also runs the plain page's browser harness and stays out of pnpm check; no step is added or renumbered (DVVER-01, DVVER-03, DVVER-05, CCR-QD-625)<br>1.37 (2026-12-14): Row 34 and the step-34 paragraph: the criteria reader's --measures form and its self-test cases (a pass, an atMost and an equals miss, a bound met exactly, a missing measure, an unknown measure in a run or a criterion, a scope in two runs, a record that never changes the exit); no step is added or renumbered (DVVER-03, ADR-QD-251, CCR-QD-607)<br>1.36 (2026-12-14): Row 17 and the step-17 paragraph: the plain page builds a production and a development bundle, proves each by its sentinel (check-bundle-sentinel.mjs and its --development mode), and runs its claims in both builds; no step is added or renumbered (DVVER-01, ADR-QD-251, CCR-QD-582)<br>1.35 (2026-12-11): Step 27: stryker run stryker.cli.mjs, @qadi/cli's exit-code table, credential list and --header flag at the per-file floor, inserted inside mutation; the per-file floor check, website, publish-status and self-test steps renumber 28-34 (DVCLI-01, DVCLI-04, CCR-QD-574)<br>1.34 (2026-12-10): Step 27: node scripts/check-mutation-files.mjs, the one per-file mutation floor check, replaces four inline calls in mutation; the website, publish-status and self-test steps renumber 28-33 (DVEXR-01 to DVEXR-04, ADR-QD-248, CCR-QD-570)<br>1.33 (2026-12-06): Row 26 and the step-26 paragraph name the preferences and toggle-key modules without 'as they land': every mutate pattern matches a file, and check-dod-table.mjs now fails when one stops (review IN-99, CCR-QD-549)<br>1.32 (2026-12-06): Stale step numbers in the prose corrected to the current table (steps 18-26 are the nine Stryker suites, 19 the devtools run, 22 audit, 23 http, 24 react, 25 effect-ui, 26 devtools-ui, 29 publish-status), each now naming its command; a paragraph for step 17, the plain-page example (CCR-QD-549)<br>1.31 (2026-12-06): Step 17: pnpm --filter @qadi/example-plain-page check, which QD-122 plan 28 added to the example script without a row; every later step number moves by one (CCR-QD-547)<br>1.30 (2026-12-05): Step 25: stryker run stryker.devtools-ui.mjs (@qadi/devtools-ui's mount and deciding modules), inserted inside mutation; the website, publish-status and self-test steps renumber 26-31 (ADR-QD-242, CCR-QD-548)<br>1.29 (2026-12-05): Step 30: the single-arm bench criteria reader's self-test runs in pnpm check (CCR-QD-537)<br>1.28 (2026-12-04): Step 16's paragraph: Playwright runs through scripts/e2e.mjs on a Node that meets @effect/platform-node's engines.node (CCR-QD-518)<br>1.27 (2026-12-04): Step 16's paragraph: the e2e build writes dist-e2e/, never dist/ (CCR-QD-516)<br>1.26 (2026-12-04): Step 16's paragraph: Playwright runs the e2e build, and the bundle test pins the production bundle (CCR-QD-515)<br>1.25 (2026-12-04): Step 16: pnpm --filter @qadi/example-effect-ui check, the Effect UI example, inserted after step 15; the mutation, website, publish-status and self-test steps renumber 17-29 (CCR-QD-514)<br>1.24 (2026-12-03): Step 23: stryker run stryker.effect-ui.mjs (@qadi/effect-ui's readers, page-state parse and request batcher), inserted inside mutation; the website, publish-status and self-test steps renumber 24-28 (ADR-QD-230, CCR-QD-511)<br>1.23 (2026-12-03): Row 22 and the step-22 paragraph name SubjectPending.ts; the decision read moved to @qadi/core and step 16 mutates it (ADR-QD-228, CCR-QD-509)<br>1.22 (2026-11-27): Row 22 and the step-22 paragraph name the seven files stryker.react.mjs mutates, the hydration engine among them (CCR-QD-485)<br>1.21 (2026-11-26): Step 27: the public-surface tool's self-test (node scripts/surface-diff.mjs --self-test), appended after step 26 so no step renumbers (CCR-QD-483)<br>1.20 (2026-11-21): Step 26: the A/B bench analyzer's self-test (node scripts/bench/analyze.mjs --self-test), appended after step 25 so no step renumbers (CCR-QD-460)<br>1.19 (2026-11-20): the package-install paragraph: its consumer probes every packed make*Feed and a DecisionCacheShape host cache (ARCH-110, CCR-QD-454)<br>1.18 (2026-11-20): Review WR-01 (iteration 2): step 6's paragraph names the three characterisation blocks and the pass that skips each.<br>1.17 (2026-11-20): row 6 paragraph: the in-file directive block runs in both tstyche passes (review WR-01)<br>1.16 (2026-11-20): row 6 is scripts/run-tstyche.mjs, tstyche under each floatingEffect setting (ADR-QD-175, CCR-QD-453)<br>1.15 (2026-10-07): CI runs mutation on release PRs only — a pull request that is not a release PR runs `pnpm check:pr` (`pnpm check` without its `pnpm mutation` step, derived from it by `scripts/run-check.mjs`); no step is added, removed or renumbered (CCR-QD-202)<br>1.14 (2026-10-07): Step 22 — `stryker.react.mjs` also mutates `QuestionBook.ts`, the question book an atom set's identity, liveness and eviction live in; the break threshold stays 80 (ADR-QD-103, CCR-QD-201). No step is added or renumbered<br>1.13 (2026-10-06): Steps 16–22 stay sequential, now as a recorded decision (ADR-QD-098, CCR-QD-184): the seven configurations take Stryker's default of a worker per core instead of a pinned 4, and `check-dod-table.mjs` checks that every `stryker*.mjs` is a step and breaks at its row's percentage. No step changes or renumbers<br>1.12 (2026-10-05): Step 22 — mutation testing for `@qadi/react`'s decision read, `stryker run stryker.react.mjs`, scoped to `DecisionOutcome.ts` alone (ADR-QD-093, CCR-QD-175); inserted inside `mutation`, so the website and publish-status steps renumber 22–24 → 23–25<br>1.11 (2026-09-19): Step 6's tstyche note re-verified and dated — `tstyche --list` now names a `"rc"` resolution for TypeScript 7 (`7.0.1-rc`) where ADR-QD-037 (1.1) recorded none, but that build is the `typescript-go`/`tsgo` native-compiler preview and `tstyche --target rc` fails outright (`ERR_MODULE_NOT_FOUND`) against it, so the `6.0.3` pin's justification is re-affirmed rather than silently stale (ADR-QD-037 revision 1.3, .issues/medium/sebastian-mckenzie-SM-01.md, .issues/medium/nathan-shively-sanders-NS-02.md)<br>1.10 (2026-09-08): The `pnpm format:check` note below (no merge-gate table change) corrected from a stale, undated "127 of 145 files" — itself already drifted from AGENTS.md §17's own then-current count — to a dated snapshot, matching §17's own CCR-QD-121 correction, so the two stop drifting independently of each other again<br>1.9 (2026-09-06): Two new steps — mutation testing for `@qadi/http` (ADR-QD-036, CCR-QD-108), inserted as step 21 because `mutation` runs ahead of the website steps in `pnpm check`'s chain, renumbering the former steps 21/22 to 22/23; and a publish-status documentation gate (CCR-QD-109), appended as step 24, closing the drift an adoption audit found in README.md/CONTRIBUTING.md/spec/roadmap.md/apps/website/PRODUCT.md after the `0.4.0` version bump<br>1.8 (2026-09-06): Three stale step-number references corrected — two prose mentions of "step 16" for the devtools mutation gate (it shifted to step 17 when CCR-QD-076 inserted step 15), and "Step 15 is new in CCR-QD-026" for the core mutation gate (also shifted, to step 16); the table itself was never wrong, only cross-references to it that a nearly-any-paragraph token match couldn't catch (CCR-QD-096)<br>1.7 (2026-09-04): Step 8's acceptance suite moved from the `@cucumber/cucumber` CLI to `@effect-cucumber/vitest`; the command text is unchanged (`pnpm --filter @qadi/features test`), only what it runs — and step 2 (`tsc -p tsconfig.test.json`) now also typechecks the 24 new `features/features/**/*.steps.test.ts` runner files, previously unchecked by any `tsc` invocation<br>1.6 (2026-08-30): Step 22 becomes runtime-scoped — it runs on every `check.yml` leg whose Node satisfies astro's `engines.node`, read from its manifest rather than restated (ADR-QD-059, CCR-QD-092)<br>1.5 (2026-08-28): Step 22 — `apps/website` itself must type-check and build; step 21 alone only checked its embedded doc snippets (found in review, CCR-QD-091)<br>1.4 (2026-08-27): Step 21 — doc-snippet type-checking for `apps/website` (wayfinder #25, CCR-QD-090)<br>1.3 (2026-08-25): Step 20 — mutation testing for `@qadi/audit` (ADR-QD-056, CCR-QD-086)<br>1.2 (2026-08-25): Steps 18 and 19 — mutation testing for `@qadi/predicate-sql` and `@qadi/predicate-prisma` (ADR-QD-054, CCR-QD-080)<br>1.1 (2026-08-25): The document control caught up with five CCRs that had edited this table without touching it — CCR-QD-026 (step 13), CCR-QD-034 (step 11), CCR-QD-038 (step 12), CCR-QD-039 (the `SWITCH_BUDGET` note) and CCR-QD-048 (steps 5–6). Step 14 tabled, having run untabled since CCR-QD-067; steps 15 and 16 added (CCR-QD-075)<br>1.0 (2026-07-25): Initial release (CCR-QD-001) |<br>1.36 (2026-12-07): Rows 26, 30 and 31 and their paragraphs: the website e2e runs the Firefox and WebKit projects over the cross-engine set beside the Chromium projects, and `check-website-build.mjs` refuses any build warning outside an exact allow-list (`[build-warning]`); `check-website-links.mjs` resolves a `#search` fragment only on a page with the search control and checks every icon and share-card path, size and type (`[head-asset]`); `check-website-claims.mjs` gains `[arabic-wordmark]`, `[site-header]` and `[og-meta]`; no step is added or renumbered (CCR-QD-556)<br>1.35-website (2026-12-06): Row 25 and its paragraph: the homepage's panel and Promise samples compile against the packed packages and equal what the page renders; row 26 and its paragraph: the landing's page-length ceilings and its vitest and Playwright specs; row 30 and its paragraph: a `#preset=<id>` fragment on `/playground/` resolves only for a preset id; row 31 and its paragraph: the [landing-budget], [index-count], [compare-table] and [part11-table] families and the extended [api-name] and [presets], and row 26's `compliance` spec; the [part11-table] paragraph states that a supports sentence leads with its allowed verb and that the page's row ids equal the data's (CCR-QD-550)<br>1.34-website (2026-12-05): Row 26 and its paragraph: the website step also runs the website's vitest suite and a Playwright e2e against astro preview; row 31 and its paragraph: the [presets], [playground-budget] and [effect-isolation] families (CCR-QD-543)<br>1.33-website (2026-12-05): Row 31 and its paragraph: the docs banner and the unreleased-package notice are required by presence on every docs page; step 25's paragraph: the sandbox is wiped only through a guard with a planted self-check (CCR-QD-542)<br>1.32-website (2026-12-05): Row 25 and its paragraph: website examples compile against the ten packages packed from the commit (scripts/lib/pack-sandbox.mjs), never packages/*/src, with a planted src-only import that must fail; row 31 and its paragraph: the docs banner's version and pending-change count join the fact families (CCR-QD-542)<br>1.31-website (2026-12-05): Rows 30 and 31: check-website-links.mjs and check-website-claims.mjs, appended after row 29 so no step renumbers; row 25 and its paragraph no longer check landing API names, which moved to row 31 (CCR-QD-540)<br>1.30-website (2026-12-05): Row 25 and its paragraph: check-website-doc-examples.mjs also reads the website's facts, compares the landing samples with their compiled mirror and checks landing API names (CCR-QD-535)<br>1.29-website (2026-12-05): Row 27 and step 27's paragraph: check-publish-status.mjs reads four Markdown documents; the homepage renders its version from scripts/lib/website-facts.mjs (CCR-QD-534)<br>1.28-website (2026-12-04): Step 16's paragraph: Playwright runs through scripts/e2e.mjs on a Node that meets @effect/platform-node's engines.node (CCR-QD-518)<br>1.27-website (2026-12-04): Step 16's paragraph: the e2e build writes dist-e2e/, never dist/ (CCR-QD-516)<br>1.26-website (2026-12-04): Step 16's paragraph: Playwright runs the e2e build, and the bundle test pins the production bundle (CCR-QD-515)<br>1.25-website (2026-12-04): Step 16: pnpm --filter @qadi/example-effect-ui check, the Effect UI example, inserted after step 15; the mutation, website, publish-status and self-test steps renumber 17-29 (CCR-QD-514)<br>1.24-website (2026-12-03): Step 23: stryker run stryker.effect-ui.mjs (@qadi/effect-ui's readers, page-state parse and request batcher), inserted inside mutation; the website, publish-status and self-test steps renumber 24-28 (ADR-QD-230, CCR-QD-511)<br>1.23-website (2026-12-03): Row 22 and the step-22 paragraph name SubjectPending.ts; the decision read moved to @qadi/core and step 16 mutates it (ADR-QD-228, CCR-QD-509)<br>1.22-website (2026-11-27): Row 22 and the step-22 paragraph name the seven files stryker.react.mjs mutates, the hydration engine among them (CCR-QD-485)<br>1.21-website (2026-11-26): Step 27: the public-surface tool's self-test (node scripts/surface-diff.mjs --self-test), appended after step 26 so no step renumbers (CCR-QD-483)<br>1.20-website (2026-11-21): Step 26: the A/B bench analyzer's self-test (node scripts/bench/analyze.mjs --self-test), appended after step 25 so no step renumbers (CCR-QD-460)<br>1.19-website (2026-11-20): the package-install paragraph: its consumer probes every packed make*Feed and a DecisionCacheShape host cache (ARCH-110, CCR-QD-454)<br>1.18-website (2026-11-20): Review WR-01 (iteration 2): step 6's paragraph names the three characterisation blocks and the pass that skips each.<br>1.17-website (2026-11-20): row 6 paragraph: the in-file directive block runs in both tstyche passes (review WR-01)<br>1.16-website (2026-11-20): row 6 is scripts/run-tstyche.mjs, tstyche under each floatingEffect setting (ADR-QD-175, CCR-QD-453)<br>1.15-website (2026-10-07): CI runs mutation on release PRs only — a pull request that is not a release PR runs `pnpm check:pr` (`pnpm check` without its `pnpm mutation` step, derived from it by `scripts/run-check.mjs`); no step is added, removed or renumbered (CCR-QD-202)<br>1.14-website (2026-10-07): Step 22 — `stryker.react.mjs` also mutates `QuestionBook.ts`, the question book an atom set's identity, liveness and eviction live in; the break threshold stays 80 (ADR-QD-103, CCR-QD-201). No step is added or renumbered<br>1.13-website (2026-10-06): Steps 16–22 stay sequential, now as a recorded decision (ADR-QD-098, CCR-QD-184): the seven configurations take Stryker's default of a worker per core instead of a pinned 4, and `check-dod-table.mjs` checks that every `stryker*.mjs` is a step and breaks at its row's percentage. No step changes or renumbers<br>1.12-website (2026-10-05): Step 22 — mutation testing for `@qadi/react`'s decision read, `stryker run stryker.react.mjs`, scoped to `DecisionOutcome.ts` alone (ADR-QD-093, CCR-QD-175); inserted inside `mutation`, so the website and publish-status steps renumber 22–24 → 23–25<br>1.11-website (2026-09-19): Step 6's tstyche note re-verified and dated — `tstyche --list` now names a `"rc"` resolution for TypeScript 7 (`7.0.1-rc`) where ADR-QD-037 (1.1) recorded none, but that build is the `typescript-go`/`tsgo` native-compiler preview and `tstyche --target rc` fails outright (`ERR_MODULE_NOT_FOUND`) against it, so the `6.0.3` pin's justification is re-affirmed rather than silently stale (ADR-QD-037 revision 1.3, .issues/medium/sebastian-mckenzie-SM-01.md, .issues/medium/nathan-shively-sanders-NS-02.md)<br>1.10-website (2026-09-08): The `pnpm format:check` note below (no merge-gate table change) corrected from a stale, undated "127 of 145 files" — itself already drifted from AGENTS.md §17's own then-current count — to a dated snapshot, matching §17's own CCR-QD-121 correction, so the two stop drifting independently of each other again<br>1.9-website (2026-09-06): Two new steps — mutation testing for `@qadi/http` (ADR-QD-036, CCR-QD-108), inserted as step 21 because `mutation` runs ahead of the website steps in `pnpm check`'s chain, renumbering the former steps 21/22 to 22/23; and a publish-status documentation gate (CCR-QD-109), appended as step 24, closing the drift an adoption audit found in README.md/CONTRIBUTING.md/spec/roadmap.md/apps/website/PRODUCT.md after the `0.4.0` version bump<br>1.8-website (2026-09-06): Three stale step-number references corrected — two prose mentions of "step 16" for the devtools mutation gate (it shifted to step 17 when CCR-QD-076 inserted step 15), and "Step 15 is new in CCR-QD-026" for the core mutation gate (also shifted, to step 16); the table itself was never wrong, only cross-references to it that a nearly-any-paragraph token match couldn't catch (CCR-QD-096)<br>1.7-website (2026-09-04): Step 8's acceptance suite moved from the `@cucumber/cucumber` CLI to `@effect-cucumber/vitest`; the command text is unchanged (`pnpm --filter @qadi/features test`), only what it runs — and step 2 (`tsc -p tsconfig.test.json`) now also typechecks the 24 new `features/features/**/*.steps.test.ts` runner files, previously unchecked by any `tsc` invocation<br>1.6-website (2026-08-30): Step 22 becomes runtime-scoped — it runs on every `check.yml` leg whose Node satisfies astro's `engines.node`, read from its manifest rather than restated (ADR-QD-059, CCR-QD-092)<br>1.5-website (2026-08-28): Step 22 — `apps/website` itself must type-check and build; step 21 alone only checked its embedded doc snippets (found in review, CCR-QD-091)<br>1.4-website (2026-08-27): Step 21 — doc-snippet type-checking for `apps/website` (wayfinder #25, CCR-QD-090)<br>1.3-website (2026-08-25): Step 20 — mutation testing for `@qadi/audit` (ADR-QD-056, CCR-QD-086)<br>1.2-website (2026-08-25): Steps 18 and 19 — mutation testing for `@qadi/predicate-sql` and `@qadi/predicate-prisma` (ADR-QD-054, CCR-QD-080)<br>1.1-website (2026-08-25): The document control caught up with five CCRs that had edited this table without touching it — CCR-QD-026 (step 13), CCR-QD-034 (step 11), CCR-QD-038 (step 12), CCR-QD-039 (the `SWITCH_BUDGET` note) and CCR-QD-048 (steps 5–6). Step 14 tabled, having run untabled since CCR-QD-067; steps 15 and 16 added (CCR-QD-075)<br>1.0-website (2026-07-25): Initial release (CCR-QD-001) |

_Previous: [Requirement Identifier Scheme](./requirement-id-scheme.md)_

---

## Merge gate

`pnpm check` must pass. It runs, in order:

| # | Command | Gate |
| - | ------- | ---- |
| 1 | `tsc -b tsconfig.json` | Sources compile |
| 2 | `tsc -p tsconfig.test.json` | Tests compile, and so do `examples/http-advanced`'s `api.ts`, `client.ts` and `server.ts`, the program the docs' walkthrough excerpts by region |
| 3 | `oxlint` | Lint clean |
| 4 | `node scripts/check-house-style.mjs` | House rules the linter cannot express |
| 5 | `madge --circular --extensions ts,tsx packages/*/src` | No circular imports across any package's sources |
| 6 | `node scripts/run-tstyche.mjs` | Type-level tests pass (`*.tst.ts`) |
| 7 | `vitest run --coverage` | Tests pass; thresholds met |
| 8 | `pnpm --filter @qadi/features test` | Acceptance scenarios pass |
| 9 | `node scripts/check-doc-examples.mjs` | Every runnable example in `spec/` compiles |
| 10 | `bash spec/scripts/verify-traceability.sh --strict` | Specification is internally consistent |
| 11 | `node scripts/check-dod-table.mjs` | This table is the merge gate `pnpm check` actually runs, every Stryker configuration is in it, and each breaks at the score its row states |
| 12 | `node scripts/check-devtools-claims.mjs` | `spec/devtools-spec/` says why each thing it calls absent still is |
| 13 | `node scripts/check-api-surface.mjs` | `spec/overview.md` names every export of every public package |
| 14 | `node scripts/check-package-install.mjs` | The packed packages install, resolve and authorize, built, packed, extracted and linked by the one routine step 29 (`node scripts/check-website-doc-examples.mjs`) shares, `scripts/lib/pack-sandbox.mjs`, into `.package-sandbox/` |
| 15 | `pnpm --filter @qadi/example-nextjs check` | The Next.js example type-checks, builds, and its claims hold in a browser. The walk of the website's devtools showcase is among them: each of its four stories is followed in the dock as the page writes it, every word `captures.json` quotes is found on screen in its crop at both panel widths, and images are written only under `QADI_CAPTURES=write` |
| 16 | `pnpm --filter @qadi/example-effect-ui check` | The Effect UI example type-checks, builds the e2e and the development bundles, and its claims hold in a browser in both: the cross-host pass (every tab of the dock once by keyboard through `devtoolsMount`, with axe at each), the keyboard journeys of the started sandbox, the time-travel pause and the caused-by join, and the production dock `qadi devtools` serves, with axe in every root the island draws, the sandbox banner's included |
| 17 | `pnpm --filter @qadi/example-plain-page check` | The framework-free example page type-checks, builds a production and a development bundle, proves each by its sentinel, and its claims hold in a real browser in both builds: the dock mounts under a strict style policy and a hostile stylesheet, every tab is reached by keyboard alone on a 5,000-record backlog with focus visible and never lost, and axe finds no violation in any root and state the journeys reach |
| 18 | `stryker run` | Mutation score on `packages/core` is at or above 80% |
| 19 | `stryker run stryker.devtools.mjs` | Mutation score on the `@qadi/devtools` **model** is at or above 80% |
| 20 | `stryker run stryker.predicate-sql.mjs` | Mutation score on `packages/predicate-sql` is at or above 80% |
| 21 | `stryker run stryker.predicate-prisma.mjs` | Mutation score on `packages/predicate-prisma` is at or above 80% |
| 22 | `stryker run stryker.audit.mjs` | Mutation score on `packages/audit` is at or above 80% |
| 23 | `stryker run stryker.http.mjs` | Mutation score on `packages/http` is at or above 80% |
| 24 | `stryker run stryker.react.mjs` | Mutation score on `@qadi/react`'s subject-pending mark (`SubjectPending.ts`; the decision read, `DecisionOutcome.ts`, is `@qadi/core`'s and is scored by step 18, `stryker.config.mjs`), question book (`QuestionBook.ts`), hydration event projection (`HydrationEvent.ts`), hydration engine (`HydrationEngine.ts`), sweep scheduler (`SweepScheduler.ts`), registry lease (`RegistryLease.ts`) and registry owner (`RegistryOwner.ts`) is at or above 80% |
| 25 | `stryker run stryker.effect-ui.mjs` | Mutation score on `@qadi/effect-ui`'s readers (`Reading.ts`), page-state parse (`PageState.ts`) and request batcher (`DecisionBatcher.ts`) is at or above 80% |
| 26 | `stryker run stryker.devtools-ui.mjs` | Mutation score on `@qadi/devtools-ui`'s mount (`Mount.ts`), option validation (`Options.ts`), preferences (`Preferences.ts`), toggle key (`ToggleKey.ts`) and its `state/`, `lens/` and `styles/` modules is at or above 80% |
| 27 | `stryker run stryker.cli.mjs` | Mutation score on `@qadi/cli`'s exit-code table and teardown (`ExitCode.ts`), credential list and header parse (`Credentials.ts`) and `--header` flag (`Flags.ts`) is at or above 80% |
| 28 | `node scripts/check-mutation-files.mjs` | Every file a Stryker config lists at the per-file floor (`perFileFloor`, beside its `mutate`) scores at least 80% on its own, detected over detected plus undetected in that suite's report, and is named by a `mutate` pattern of it; the lists themselves are held by one table in the script, checked in both directions (DVEXR-01 to DVEXR-04, ADR-QD-248) |
| 29 | `node scripts/check-website-doc-examples.mjs` | Every runnable example in `apps/website`'s docs content compiles against every public package packed from the commit (`scripts/lib/pack-sandbox.mjs`), never against `packages/*/src`, and a planted import of a name missing from a packed declaration fails; the quickstart's programs run as the reader runs them and print what the page shows (`[quickstart-run]`), and its first program's `canReadTitle` is the landing hero's (`[quickstart-hero]`); every package overview page opens with its lede, one install block of its own package and a first compiled example (`[package-page-opening]`); every `<Excerpt>` names an existing region of a file under `examples/` and every region is used (`[excerpt-region]`); a ` ```ts ` fence that imports is refused, since it would be an uncompiled program (`[uncompiled-program]`); the homepage's samples (the hero and roles listings, the panel's `surface-policy`, `surface-route`, `surface-can` and `surface-sql` regions and the Promise sample, `promise`) compile against the packed packages and equal what the page renders, through their compiled mirror (`apps/website/src/data/landing-samples.md`), and the website's facts read from their sources (`scripts/lib/website-facts.mjs`), each check with a planted-input self-check |
| 30 | `node scripts/check-website-build.mjs` | `apps/website` type-checks, runs its own vitest suite (the playground's, the landing's: `landing-budget`, `surfaces`, `site-packages` and `curated`, and the docs': `install-block`, `code-regions`, `design-records` and `llms-details`), builds, and runs its Playwright e2e against `astro preview` of the build (`astro check`, `vitest run`, `astro build`, then `apps/website/scripts/e2e.mjs`, with `@qadi/core`'s `lib/` built first), including the landing's two page-length ceilings and its `landing`, `landing-motion`, `landing-budget`, `index-pages`, `compare`, `compliance`, `docs` and `site` specs, the Chromium projects in full and the Firefox and WebKit projects over the cross-engine set (`wordmark`, `header`, `rail`, `hero-code`, `landing-motion` and `landing-budget`), and refuses any build warning outside an exact allow-list with reasons, or an allowed line the build no longer prints (`[build-warning]`), on every matrix leg whose Node satisfies astro's own `engines.node`; below that floor the step states the skip and names the leg that does build |
| 31 | `node scripts/check-publish-status.mjs` | Publish-status prose in `README.md`, `CONTRIBUTING.md`, `spec/roadmap.md` and `apps/website/PRODUCT.md` matches the changesets fixed group's version (every `packages/*/package.json`); the homepage renders its version from `scripts/lib/website-facts.mjs`, so it holds no literal for this step to check |
| 32 | `node scripts/bench/analyze.mjs --self-test` | The A/B bench analyzer's self-test passes: its gate cases, its refusals, and its exit codes (0 a passing gate, 1 a failing one, 2 input it cannot analyze) run end to end |
| 33 | `node scripts/surface-diff.mjs --self-test` | The public-surface tool's self-test passes: a class and a const-and-type pair exported type-only, a dropped name and an added name are each reported, an identical pair passes, and a missing built entry is refused |
| 34 | `node scripts/bench/criteria.mjs --self-test` | The single-arm bench reader's self-test passes: a passing pair, a ratio miss and an under miss each exit as stated (0 a pass, 1 a miss), a bound met exactly is judged by its own rule, one stalled run does not move the median of minima, and fewer than 3 runs, a workload the workloads file does not name, a corrupt run file and a criteria file naming an unknown workload or kind are each refused with exit 2. Its measures cases, judged against `examples/plain-page/bench/feed.criteria.json`: a run meeting every bound exits 0, an `atMost` miss and an `equals` miss each exit 1, a bound met exactly passes, a judged measure with no value is a miss (exit 1), a run or a criterion naming a measure the reader does not know and a scope in two run files are each refused with exit 2, and a record that would miss a bound prints `RECORDED` and the exit stays 0 |
| 35 | `node scripts/check-website-links.mjs` | Every internal link and `#fragment` in the built site (`apps/website/dist`) resolves (a `#preset=<id>` fragment on `/playground/` only for a preset id, a `#search` fragment only on a page that holds the search control), every docs page is reachable from the sidebar (`[orphan-page]`), every playground preset is linked from a docs page (`[playground-preset-link]`), the first prose use of each glossary term on a docs page links its entry (`[glossary-first-use]`), `llms.txt` lists every built docs page once and names none that is not built, and `llms-full.txt` leaves no MDX component tag unrendered, the showcase's `<Capture>` among them (`[llms-txt]`), every icon, apple-touch icon, `og:image` and `twitter:image` path resolves in `dist/` with the share card 1200 by 630 and the apple-touch icon 180 by 180 read from the PNG header and the icon an SVG (`[head-asset]`), and the scan reads at least its floor of links, with a planted-input self-check |
| 36 | `node scripts/check-website-claims.mjs` | Every package count, version, Node floor, merge-gate count and docs-banner pending-change count the built site states agrees with `scripts/lib/website-facts.mjs`, every `/docs/` page carries the banner exactly when changesets are pending, the "not on npm yet" notice stands on the pages of the unreleased packages and on no other page, and under each Upgrading version heading above the last release and under none at or below it, no docs page or `llms*.txt` file gives an install command or `npx` for an unreleased package (`[unpublished-install]`), no docs sentence names a spec id and no docs page words a predecessor outside a Design note (`[spec-id-in-prose]`, `[predecessor-in-prose]`), the landing renders the merge-gate count in its Status pair and its Proof bar (`[gate-count-presence]`), the three `llms` files state only facts that agree with the sources (`[llms-chrome]`), every API name the landing shows, the panel's and the Promise sample's included (capitalised component names only), is a package-root export, and no page outside `/docs/` uses a banned claim word except in an allow-listed negated sentence, every playground preset returns its expected decision through the real engine in Node, presets 1 and 2 agree with the landing and the preset the panel shows exists and compiles, and the playground route's JS stays within 200,000 bytes gzip with the Effect runtime only in its worker graph, the landing's HTML, styles and scripts stay within its section, region, no-loop and no-collapse budget (`[landing-budget]`, whose page-length ceilings the height spec of `check-website-build.mjs` measures), every "N features" and "N models" any page states is its array's length (`[index-count]`), `/compare/` holds a closed value, a source, a date and a note for every cell (`[compare-table]`), and the Compliance page's Part 11 table lists every control of the regulation with no empty cell, no forbidden verb, no check glyph and no verdict green, its three disclosures above it and every name that backs a cell exported (`[part11-table]`), the Arabic wordmark set only by its one component with its own face, weight and zero letter-spacing and its bare string on no other markup (`[arabic-wordmark]`), every built page holding the one header (the single link list in order, the brand to `/`, the active link, a search control and no `id="search"`) (`[site-header]`), and every page carrying its preview tags with absolute URLs, a card URL derived from the page title and a card title with no digit, a title with one being refused by the build (`[og-meta]`, `[og-card]`), every word the devtools showcase's `captures.json` quotes is a string of the source its row names and every inline-code word of a built caption is a word of its row (`[capture-words]`, which needs no build and runs below astro's Node floor too), every piece of inline code on the built showcase page is a row's word, a string of a dock text module, core or the Next.js example's app, or an entry of one of two closed lists (what the reader types, and what the page composes, each with the parts it comes from), an unused entry or a page with no piece read failing (`[showcase-code]`), the manifest, the image folder and the built pages agree in both directions, each row with its wide and narrow image, its story, command, commit and date and each image with its row (`[capture-manifest]`), every docs image has alt text and a build whose docs pages hold no image fails (`[docs-image-alt]`), and each docs image file is at most 45,000 bytes and each page's wide set and narrow set at most 240,000 bytes on the showcase and 45,000 elsewhere (`[image-budget]`), each check with a planted-input self-check |

Step 29 (`node scripts/check-website-doc-examples.mjs`) is a sibling of step 9
(`node scripts/check-doc-examples.mjs`), not an extension of it (wayfinder
#25): it walks `apps/website/src/content/docs` instead of `spec/`, shares the
same fence extraction via `scripts/lib/extract-code-fences.mjs`, and compiles
under the workspace's own TypeScript 7.x rather than `apps/website`'s local
6.0.3 pin — that pin is about Astro/Starlight tooling lag, not about what a
snippet-copying reader experiences. It checks the *content* embedded in
`apps/website`'s docs, not the app itself: neither `tsc -b tsconfig.json`
(step 1) nor `oxlint` (step 3) reaches `.astro` files or this workspace
member, so without step 29 a broken Astro page, an invalid component prop, or
a sidebar `slug:` pointing at a file that doesn't exist would fail
`astro build` locally but ship past a green `pnpm check`. Step 29 closes that
gap the same way step 15 (`pnpm --filter @qadi/example-nextjs check`) closes it for the Next.js example — one workspace
boundary, one step, `check-dod-table.mjs`'s stated reason for not expanding
past `pnpm --filter`.

Before compiling, `node scripts/check-website-doc-examples.mjs` reads the website's
facts through `scripts/lib/website-facts.mjs` (so a broken source fails even where
the site build is skipped), compares the homepage's hero and roles samples with
their compiled mirror through `scripts/lib/landing-samples.mjs`. Each runs a
planted-input self-check first. Its landing API-name check moved to step 36
(`node scripts/check-website-claims.mjs`) in CCR-QD-540. Added in CCR-QD-535.
The homepage's panel and Promise samples joined in CCR-QD-550: the regions
`surface-policy`, `surface-route`, `surface-can` and `surface-sql` and `promise`
compile with the packed packages and equal what the page renders.

Step 29 (`node scripts/check-website-doc-examples.mjs`) compiles against what a consumer installs.
`scripts/lib/pack-sandbox.mjs` runs `pnpm build`, packs every
public package with `pnpm pack` and extracts them into `.website-doc-examples/node_modules`,
linking the third-party dependencies from the repository's `node_modules`, offline.
The scratch compile sits inside that sandbox with an empty `paths` map, so `@qadi/*`
resolves through each packed `exports` map and never into `packages/*/src`; a pack
problem fails the gate and there is no fallback. Before the real scan it removes
`makeQadiAtoms` from a planted copy of the packed `@qadi/react` and requires a fence
importing it to fail with exactly one TS2305 or TS2724, so a gate that drifted back
to the sources cannot report green. The sandbox is wiped only if it is a direct,
sandbox-named child of the repository (`.<words>-examples` or `.<words>-sandbox`),
and a planted self-check of that guard, run against a root that does not exist so a
regression cannot delete anything, runs before the pack. The routine is the one step 14 (`node scripts/check-package-install.mjs`) calls, unified in phase 136
(it was a knowingly temporary copy), and step 14 extracts into `.package-sandbox/` where this step uses `.website-doc-examples/`. Step 9 (`node scripts/check-doc-examples.mjs`) stays on `packages/*/src`
because `spec/` is normative for `main`. Measured on 2026-12-05 under a heavily
loaded machine, the pack costs seconds (a warm pack 7.11 s) and the whole gate between 8 and
20 s. Amended in CCR-QD-542.

Step 30 (`node scripts/check-website-build.mjs`) became runtime-scoped in CCR-QD-092: it now runs on every
`check.yml` matrix leg whose Node satisfies the floor `apps/website`'s own
toolchain (Astro) declares, reading that floor from the installed `astro`
manifest rather than restating it, via `node scripts/check-website-build.mjs`.
On a leg below that floor the step prints one line naming the running
version, the floor, and where it was read from, rather than passing
quietly. If no matrix leg satisfies the floor, the step fails outright
rather than skipping on every leg. The reasoning, including the rejected
Astro-downgrade alternative and the Starlight peer range that rules it out,
is in [ADR-QD-059](../decisions/059-a-gate-runs-where-its-toolchain-runs.md).
`node scripts/check-website-build.mjs` also runs the website's own `check`, which
adds its vitest suite (the playground engine, presets, share codec and banned-sink
scan) and a Playwright suite against `astro preview` of `dist/`, with Chromium
installed by `apps/website/scripts/e2e.mjs`. Extended in CCR-QD-543.
The landing joined in CCR-QD-550: the vitest files `landing-budget`, `surfaces`,
`site-packages` and `curated` and the Playwright specs `landing`, `landing-motion`,
`landing-budget`, `index-pages`, `compare`, `compliance` and `site`. `landing-budget` holds the
landing to the two page-length ceilings in `apps/website/src/data/landing-budget.js`
(desktop and mobile), rebased once on the recorded figures and never raised, and
`site` rates the landing, the index pages and `/compare/` for contrast (4.5:1 for
text, 3:1 for non-text cues), holds the landing to its four type sizes and two weights,
and checks the 320 px width. `compliance` holds `/compliance/`'s Part 11 table to a
stacked card per row under 48rem and a real table above it, every control rendered, its
disclosures above it, no check glyph, no verdict green and no Deny red, and rates the
page's pairs for contrast.
The site's UX joined in CCR-QD-556: the e2e runs the Chromium projects in full and the
Firefox and WebKit projects over the cross-engine set (the `wordmark`, `header`, `rail`,
`hero-code`, `landing-motion` and `landing-budget` specs), so the joined Arabic wordmark, the
one header at every width, the section rail, the hero code and the landing's motion and page
length are each shown in three engines. `node scripts/check-website-build.mjs` also runs the app
check through a captured stream and its `[build-warning]` family (`scripts/lib/website-build-warnings.mjs`)
refuses any `[WARN]` line the build prints that is not in `BUILD_WARNING_ALLOW`, an exact
allow-list with a reason for each line, and refuses an allowed line the build no longer prints,
so a new warning is a decision and a stale entry is a failure; its planted self-check runs
before the stated runtime skip on every invocation.

These two were appended rather than inserted, so every step ahead of them kept its
number and every cross-reference to a gate by number stayed correct — a
property CCR-QD-108 then had to give up (see the paragraph for step 23,
`stryker run stryker.http.mjs`, below)
the first time a new step landed *inside* the `mutation` alias, which sits
ahead of these two in `pnpm check`'s own chain rather than after them.

Step 15 is new in CCR-QD-076. It runs `examples/nextjs-newsroom`'s own `check` —
`tsc --noEmit`, `vitest run`, `next build`, then Playwright against `next start` —
as **one** step, because a workspace boundary is one step and
`check-dod-table.mjs` stops expanding at `pnpm --filter` for exactly that reason.

It is placed after `check-package-install.mjs` and before mutation testing.
After, because that gate already runs `pnpm build` and the example consumes the
packages through their `exports` maps rather than through the workspace's `src`
path aliases — it is a consumer, and it should compile against what ships.
Before, because it takes about a minute and mutation testing takes rather more.

Its Playwright half, with step 16's (`pnpm --filter @qadi/example-effect-ui check`) and step 17's (`pnpm --filter @qadi/example-plain-page check`) below, is where a real browser runs in this
repository, and it earns that: the lens measures a `display: contents` marker with
`Range.selectNodeContents`, happy-dom has no layout, and
`packages/devtools/test/react/Lens.test.ts` therefore stubs the measurement. The
one claim that needed an engine was the one nothing had ever run in one. The
browser is installed inside the example's own `check` rather than in CI, because
CI runs `pnpm check` and nothing else and a second list of steps would be a
second definition of done.

Step 16 is new in CCR-QD-514. It runs `examples/effect-ui-newsroom`'s own `check` —
`tsc --noEmit`, `vitest run` (whose bundle test builds the production client bundle in
memory and finds no test handle in it), `vite build --mode e2e` for the browser bundle and
`vite build --ssr` for the server, both into `dist-e2e/` so the production `dist/` never holds
the handle, then Playwright against `node dist-e2e/server/main.js`, a bundle that differs from
production only by that handle, and `pnpm build:dev` writes the development bundle into `dist-dev/`. Two projects read them: `chromium`
runs the specs against the production server on port 3221, and `development` runs the specs under `e2e/dev/` against the
development one on 3222, where the gate registry reaches the dock, the eager pill draws and `effect/ui`'s development checks run
with the dock mounted. The browser claims are the dock's own, by keyboard: the cross-host pass (`e2e/crosshost.spec.ts` and
`e2e/dev/crosshost.spec.ts`) reaches every tab of the dock once through `devtoolsMount` with an axe scan at each, in both
builds and with nine Log columns in production and ten in development; `e2e/dev/sandbox-keyboard.spec.ts` starts the sandbox
and drives its banner, lane and reset; `e2e/dev/time-travel.spec.ts` pauses and resumes the page; and `e2e/cli-devtools.spec.ts`
opens the production dock `qadi devtools` serves, every tab by keyboard, with the same judge and axe scans
(`e2e/support/Journey.ts`, `e2e/support/Axe.ts`). Every wait is on a named state (`e2e/support/Waits.ts`), never on a timer.
Playwright runs through `scripts/e2e.mjs`, only on a Node
that satisfies `@effect/platform-node`'s own `engines.node` (`>=22.19.0` at 4.2.0), read from
its manifest: below it the e2e server cannot answer (Node before 22.15 throws
`ERR_HTTP_CONTENT_LENGTH_MISMATCH` under platform-node's `strictContentLength`), so the
`22.12.0` leg prints the skip and the `26` leg runs the suite, and a matrix with no satisfying
leg fails (ADR-QD-059's rule for the website, CCR-QD-518). All of it runs as **one** step, for the reason
step 15 (`pnpm --filter @qadi/example-nextjs check`) is one step: a workspace boundary is one step, and `check-dod-table.mjs` stops
expanding at `pnpm --filter`. It sits beside step 15 because it consumes the packages
the way step 14 (`node scripts/check-package-install.mjs`) packed them, through their `exports` maps and not through the
workspace's `src` path aliases. It is the one place the Effect UI binding
([ADR-QD-230](../decisions/230-the-effect-ui-binding-asks-for-decisions-as-queries.md))
is served by a per-request handler, hydrated in a browser, re-asked on a subject switch
and enforced by `@qadi/http` in a real engine: the unit tests drive the same
handler in process, and nothing before this step ran the production build in Chromium.
Like step 15, it installs its browser inside its own `check`, so CI still runs
`pnpm check` and nothing else.

Step 17 is new in CCR-QD-547. It runs `examples/plain-page`'s own `check`
(`pnpm --filter @qadi/example-plain-page check`) as **one** step, for the reason steps 15 (`pnpm --filter @qadi/example-nextjs check`) and 16 (`pnpm --filter @qadi/example-effect-ui check`) are one
step: a workspace boundary is one step. It type-checks the framework-free page and builds it twice: the production
bundle, which `node scripts/check-bundle-sentinel.mjs dist` proves holds the renderer only behind a dynamic import and no
live development module, and the development bundle (`pnpm build:dev`, under the `development` condition), which
`node scripts/check-bundle-sentinel.mjs --development dist-dev` proves holds the live sandbox's marker (CCR-QD-582). It then
drives Chromium through Playwright against two `vite preview` servers on its own ports, 3231 for the production build and
3232 for the development one, where the island mounts under a strict `style-src 'self'` policy and a hostile host
stylesheet and an axe pass reads the dock; the `production` project runs every spec and the `development` project the
journeys. The journeys (`e2e/journeys/`, one spec per tab or state) each own a deterministic 5,000-record backlog the preview
serves over the real decision stream, chosen by the `qadi-fixture` cookie, and reach every tab and control by keyboard alone:
`e2e/support/Journey.ts` judges every step (focus on an element of its root and never on nothing, a solid ring, the element and
its ring wholly in view, no policy violation, console error or pointer press), and `e2e/support/Axe.ts` scans every root the
island draws (the dock, the lens overlay and the sandbox banner) at the five WCAG tags in both colour schemes, in each state a
journey reaches. They also read the forced-colours rules, the reflow at 320 px and in a 280 px side dock, and focus on the first
commit after the dock opens. Every wait is on a named state (`e2e/support/Waits.ts`) or a web-first `expect`, never
`networkidle`, a sleep or a retry, which `node scripts/check-house-style.mjs` (its `e2e-waits` rule) refuses. Both builds run
inside this one step, so `pnpm check` gains none. It sits beside
steps 15 and 16 because it consumes the packages as a stranger does, through their `exports` maps, and
installs its browser inside its own `check`, so CI still runs `pnpm check` and nothing else.

Steps 5 (`madge`) and 6 (`node scripts/run-tstyche.mjs`) are new in CCR-QD-048 ([ADR-QD-037](../decisions/037-circular-imports-and-type-level-tests-are-gates.md)).
Both are placed here, after the lint family and before the slower runtime
suite, so a regression in either fails before anything slower even starts.
Step 6, `pnpm test:tstyche`, is `node scripts/run-tstyche.mjs`: tstyche twice,
first under `tsconfig.tstyche.json`, where the Effect language service's
`floatingEffect` rule is off so that a negative `toBeCallableWith` pin can
fail, then under `tsconfig.test.json` with the rule on. The characterisation,
`packages/core/test/FloatingEffectPins.tst.ts`, has three blocks and each pass skips the one
that cannot hold there: the first pass skips the block that has no directive and holds only
when the config has the rule on, so the second pass goes red if `tsconfig.test.json` loses
it, and the second pass skips the block that holds only with the rule off. The third block
turns the rule on in-file and runs in both. Each pass fails if tstyche compiles a type test
under any other tsconfig
([ADR-QD-175](../decisions/175-a-negative-type-pin-can-fail.md)).
Each pass takes about ten seconds. Step 6 depends on
`tstyche.json` pinning a specific TypeScript version (`6.0.3`) rather than
the workspace's own `typescript@^7.0.0` — a real, standing gap the ADR
records rather than hides; a `.tst.ts` assertion passing is not the same
claim `tsc -b` makes. As of 2026-09-19, `6.0.3` is still `tstyche@7.2.5`'s
newest **usable** target, not merely its newest known one: `tstyche --list`
also names a `"rc"` resolution (`7.0.1-rc`), but that build is the
`typescript-go`/`tsgo` native-compiler preview, which ships a different
package shape (`dist/api/*`, no `lib/typescript.js`) than `tstyche` expects,
and running `tstyche --target rc` fails outright with
`ERR_MODULE_NOT_FOUND`. See ADR-QD-037 revision 1.3 for the verification.

`node scripts/check-doc-examples.mjs`, step 9, was absent from this table until
CCR-QD-026 while `pnpm check` had been running it for some time — the documented
gate was *weaker* than the real one, which is the safe direction and still a
defect in a normative document. It happened again with the devtools mutation run;
see step 19 (`stryker run stryker.devtools.mjs`).

**CI runs this command and nothing else** — `.github/workflows/check.yml`, added in
CCR-QD-036. A workflow enumerating its own steps would be a second definition of
"done", and this table would drift from it exactly as `spec/overview.md` drifted from
the exports. Adding a gate means editing `pnpm check` and this table together.

**One derived exception (CCR-QD-202): mutation runs on release PRs, not on every PR.**
Steps 18–27 (the ten Stryker suites, `stryker run` through `stryker run stryker.cli.mjs`) take most of the gate's time and a score moves
only when the code does. `check.yml` therefore runs the full `pnpm check` for a release
PR (head branch `changeset-release/*`), for the release commit on `main` and for a manual
run, and `pnpm check:pr` for any other pull request or push. `check:pr` is
`node scripts/run-check.mjs --skip-mutation`: it reads the `check` script out of
`package.json` and removes the one `pnpm mutation` step, failing if that step is not
there exactly once. It is a projection of `pnpm check`, so this table, which must equal
`check`, is still the only list of steps.

Note what that costs: CI is only as complete as `check`. `pnpm format:check` is *not*
in it and, as of 2026-09-08, fails on 207 of 376 files (a clean-checkout snapshot,
not a gated number — see AGENTS.md §17's CCR-QD-121 correction, which this note
had itself drifted from before that fix), which is a pre-existing state nobody has
decided about — recorded here rather than left for someone to discover.

`node scripts/check-house-style.mjs`, step 4, gained a `SWITCH_BUDGET` in CCR-QD-039. AGENTS.md §5a bans dispatching on a
`_tag` with `switch` and had named **two** deliberate exceptions while there were
**four**, with nothing checking the count — the rule was enforced by memory alone. The
budget declares each file and its exact number and fails in both directions, so a new
switch needs a written reason and a converted one needs the document updated.

`node scripts/check-api-surface.mjs`, step 13, is new in CCR-QD-034, and it exists
because the document it checks drifted **twice**. CCR-QD-025 found `spec/overview.md` still describing the library as it stood
before any of the seven enablers shipped; six commits later it was missing ten more
exports and a whole package. Two occurrences in one working session is not an
oversight but a property of the process — nothing connected an export to its
documentation, so the connection survived only as long as someone remembered it. The
third fix is a gate rather than an edit.

It runs before `stryker run` (`stryker.config.mjs`), step 18, deliberately: it takes milliseconds and
mutation testing takes ninety seconds, so a drifted document fails fast.

`node scripts/check-package-install.mjs`, step 14, is new in CCR-QD-038, and it is the
first gate that looks at the package rather than the sources. Every test in this repository imports `src/` by relative path, so
nothing had ever resolved a `@qadi/*` specifier through a published `exports` map.
Checking by hand found two defects in an hour: `npm pack` copies pnpm's `catalog:` and
`workspace:` protocols into the tarball verbatim, making it uninstallable, so these
packages are publishable with `pnpm` and not with `npm`; and `tsconfig.build.json` had
omitted `@qadi/promise` since the day the facade landed, so `pnpm build` emitted nothing
for it and publishing would have shipped that package empty.

The second defect explains the shape of the gate. It survived ten green gates because
`pnpm typecheck` uses a *different* project graph, one that does include the package,
and `tsc -b` emits — so a `lib/` was always on disk looking like a build product. The
gate's first check therefore reads `tsconfig.build.json` statically, because it is the
only check here that a stale directory cannot fool. Since CCR-QD-454 its consumer also
calls every `make*Feed` the packed `@qadi/devtools` root exports and compiles a host cache
typed by `DecisionCacheShape`, and `scripts/check-package-install.mjs` fails if a feed
export goes uncalled. See ADR-QD-033.

Step 19 (`stryker run stryker.devtools.mjs`) is new here in CCR-QD-075 and was **running untabled since CCR-QD-067**.
`"mutation"` was `stryker run && stryker run stryker.devtools.mjs` — two configs,
because `stryker.config.mjs` pins `vitest.dir` to `packages/core` and a mutant in
another package would have no covering test, survive, and fail the gate for a
reason unrelated to the change under review. The table documented one of the two,
so the documented gate was **weaker than the real one** — the same defect
`check-doc-examples.mjs` caused above, and one that misled a reader of this
repository into reporting a devtools-only score as the whole picture.
`scripts/check-dod-table.mjs` now checks this table against `pnpm check`, so a
third occurrence fails the build.

Steps 20 (`stryker.predicate-sql.mjs`) and 21 (`stryker.predicate-prisma.mjs`) are new in CCR-QD-080, for the same reason step 19 (`stryker.devtools.mjs`) exists:
`@qadi/predicate-sql` and `@qadi/predicate-prisma` (ADR-QD-054) are compilers a
surviving mutant in makes wrong, not slow — the SQL/`WhereInput` a caller's
query actually runs, checked against `evaluatePredicate` by INV-QD-047 and
INV-QD-048. Each package gets its own config for the same `vitest.dir`
reason step 19's config does, and `"mutation"` now runs all four in sequence.

Step 22 (`stryker run stryker.audit.mjs`) is new in CCR-QD-086, for the same reason: `@qadi/audit`
(ADR-QD-056) writes what a compliance reviewer trusts, and a surviving
mutant there is a wrong audit trail, not a slow one — checked against
INV-QD-051 through INV-QD-055. `stryker.audit.mjs` mirrors
`stryker.config.mjs`'s barrel exclusion (`!packages/audit/src/index.ts`)
rather than the predicate compilers' pattern, because `@qadi/audit`'s
`index.ts` is a real re-export barrel, not the implementation itself.
`"mutation"` now runs all five in sequence.

Step 23 (`stryker run stryker.http.mjs`) is new in CCR-QD-108, for the same family of reasons steps 19–22
(`stryker.devtools.mjs` through `stryker.audit.mjs`) exist, and a sharper one than most: `@qadi/http` (ADR-QD-036) is the one
package in that family with a *shipped* fail-open defect on record — an
endpoint annotated with neither `RequiredPermission` nor `PublicEndpoint`
was silently allowed for three revisions, and `PermissionRegistry`'s
`/__permissions` route shipped unguarded by default (BEH-QD-180) — both
caught only by a later manual read of the code against the ADR, checked
against INV-QD-034. `stryker.http.mjs` mirrors `stryker.audit.mjs`'s barrel
exclusion (`!packages/http/src/index.ts`), for the same reason: a real
re-export barrel, not the implementation. `"mutation"` now runs all six in
sequence. Unlike the four before it, this one could not be appended after
the table's last row — `mutation` sits ahead of the two website steps in
`pnpm check`'s own chain, so adding a sixth Stryker run to it renumbered
the two website steps (`node scripts/check-website-doc-examples.mjs` and
`node scripts/check-website-build.mjs`), and every reference to either
number needed to move with them (`node scripts/check-dod-table.mjs`
verifies this rather than trusting the renumbering was done by hand
correctly).

Step 24 (`stryker run stryker.react.mjs`) is new in CCR-QD-175, and inserted inside `mutation` for the same
reason step 23 (`stryker.http.mjs`) was, so the two website steps and the publish-status step
moved down again. `stryker.react.mjs` mutates seven files. The first is
`packages/react/src/SubjectPending.ts` — the mark that reads a result as a re-check while a
subject change is pending ([ADR-QD-218](../decisions/218-a-pending-subject-change-reads-as-a-re-check.md)).
The one read of a decision result every `@qadi/react` surface renders from
([ADR-QD-093](../decisions/093-a-decision-is-read-once.md)) was this step's first file until
ADR-QD-228 moved it to `@qadi/core`, where step 18 mutates it with the rest of `packages/core/src`.
The second, since CCR-QD-201, is `packages/react/src/QuestionBook.ts` — where an
atom set's question identity, liveness and eviction live
([ADR-QD-103](../decisions/103-a-question-is-opened-once.md)); a surviving mutant there
drops a mounted gate from the panel or gives one question two atoms.
`packages/react/src/HydrationEvent.ts` is where a hydration outcome becomes a count and a
report (ARCH-60), `packages/react/src/HydrationEngine.ts` holds the two
hydration planners that decide which entry a payload trusts and what every exit of a call implies
(ADR-QD-206), and
`packages/react/src/SweepScheduler.ts` is where the question book's bound is enforced
(ADR-QD-148). `packages/react/src/RegistryLease.ts` recycles a
provider's registry (ADR-QD-195) and
`packages/react/src/RegistryOwner.ts` builds, commits to and recycles it
(ADR-QD-199).
`stryker.config.mjs` keeps the rest of `@qadi/react` out because it is a
binding plus render code; those files are neither, and a surviving mutant in them
is a re-check reading as its old allow (ADR-QD-017) or a failure reading as a
denial (INV-QD-006), and one in the hydration engine is a payload that trusts the wrong entry or an
exit left unplanned (ADR-QD-206). Scoped the way step 19 (`stryker.devtools.mjs`) scopes `@qadi/devtools` to its
model: mutate what decides, not what renders.

Step 25 (`stryker run stryker.effect-ui.mjs`) is new in CCR-QD-511, inserted inside `mutation` for the reason steps 23 (`stryker.http.mjs`) and 24 (`stryker.react.mjs`) were, so the
`apps/website` steps, the publish-status step and the two self-tests each moved down one.
`stryker.effect-ui.mjs` mutates three files of `@qadi/effect-ui`
([ADR-QD-230](../decisions/230-the-effect-ui-binding-asks-for-decisions-as-queries.md)): `Reading.ts`, where a
decision's state is read into what a guard renders, so a surviving mutant is a re-check reading as its old allow;
`PageState.ts`, the one untrusted seam the binding owns, so a surviving mutant is a payload accepted that should be
refused; and `DecisionBatcher.ts`, which completes every entry of a batch on its own, so a surviving mutant is an asker
left waiting or answered with another's decision. The rest of the package is wiring over `effect/ui`. The config lands
with the package scaffold, ahead of the three files it names, so the mutation chain and this table are right from the
first commit; it is first run when all three exist.

Step 26 (`stryker run stryker.devtools-ui.mjs`) is new in CCR-QD-548, inserted inside `mutation` for the reason steps 23–25 (`stryker.http.mjs` through `stryker.effect-ui.mjs`) were, so the
`apps/website` steps, the publish-status step and the three self-tests moved to 27 through 32.
`stryker.devtools-ui.mjs` mutates the deciding modules of `@qadi/devtools-ui`
([ADR-QD-242](../decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md)):
the mount and its option validation, where a surviving mutant is a double mount admitted or an option accepted that can
never be right, and the preferences, toggle-key, `state/`, `lens/` and `styles/` modules. The renderer
directory and the two wrappers are projections of what those decided and stay outside it, at the package's coverage
floor. The config lands with the package scaffold, ahead of most of the files it names, so the mutation chain and this
table are right from the first commit.

Step 27 (`stryker run stryker.cli.mjs`) is new here, inserted inside `mutation` for the reason steps 23–26 (`stryker.http.mjs` through `stryker.devtools-ui.mjs`) were, so the
per-file floor check, the `apps/website` steps, the publish-status step and the three self-tests moved to 28 through 34.
`stryker.cli.mjs` mutates the deciding modules of `@qadi/cli` (DVCLI-01, DVCLI-04): the exit-code table and the teardown that
maps a run's `Exit` to a code a script branches on (`ExitCode.ts`), the credential list and the header parse that decide which
headers are sent and refused (`Credentials.ts`), and the `--header` flag that keeps a credential off argv (`Flags.ts`). Each is
held at 80 on its own through `perFileFloor`, and each later plan that adds a pure module of the CLI adds it to `mutate`, to
that list and to `EXPECTED_FLOOR` together. The bin, the command tree and the stdio server stay outside it: the bin only composes
layers, and gate 14 (`node scripts/check-package-install.mjs`) and the end-to-end tests cover what they wire.

Step 28 (`node scripts/check-mutation-files.mjs`) is new in CCR-QD-570, the last command of `mutation`, after the ten Stryker runs. A run's `break` threshold holds its total,
so a decision module far under 80 can sit behind a package at 92. Phase 126 therefore holds each Sandbox-era decision module at 80 on its own
(DVEXR-01 to DVEXR-04, [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md)):
each of `stryker.devtools.mjs`, `stryker.react.mjs`, `stryker.effect-ui.mjs`, `stryker.devtools-ui.mjs`, `stryker.cli.mjs` and `stryker.http.mjs` exports a `perFileFloor` list beside its `mutate`
(Stryker reads only the default export), and the script reads those lists and each config's `jsonReporter.fileName`, and the script holds the expected lists in one table (`EXPECTED_FLOOR`), checked in both directions, so a path or a whole suite dropped from a config fails and narrowing the floor is a reviewed edit to the config and the table together; the step is
one command however many files a config adds. A file scores detected (Killed plus Timeout) over detected plus undetected (Survived plus NoCoverage); Ignored, CompileError
and RuntimeError mutants are in neither count. A listed file that the report does not hold, that has no scored mutant, or that no `mutate` pattern names fails, so a
mistyped path or a file dropped from `mutate` cannot pass with nothing measured. The script first runs planted reports (a file at 79.9 fails, one at 80 passes, ignored mutants
do not lift a file, no scored mutant fails, a file the report lacks fails, and a listed file outside `mutate` fails) and exits 1 before it reads a real report if any answers wrongly.
The four calls plan 126-30 first put inside `mutation` were four steps with long file lists; this is the one step in their place.

Steps 18–27 (`stryker run` through `stryker.cli.mjs`) still run one after another, and CCR-QD-184 is why that is a
decision rather than an oversight. Where the time goes was measured for the
four-vCPU CI runner, and there mutation testing is already CPU-bound: two
configurations at once would share the same cores, so the only time
to win is what one run leaves idle, and winning it means more workers than
cores — slowing every test, on a gate that scores slowness (a Timeout counts as
detected, and a slow test can be killed by Vitest's own timeout). What changed
instead: no configuration pins `concurrency` any more, so each gets Stryker's
default of a worker per core — the same four on the CI runner, every core on a
workstation — and `check-dod-table.mjs` now also fails if a `stryker*.mjs` at
the repository root is not one of these steps, or if a configuration's
`thresholds.break` is not the percentage its row above promises. The
measurements, and the faster options declined because each would weaken the
gate, are [ADR-QD-098](../decisions/098-mutation-runs-stay-sequential.md).

Step 31 (`node scripts/check-publish-status.mjs`) is new in CCR-QD-109 (it was added as the last step then, and later steps inserted ahead of it moved it). `README.md`, `CONTRIBUTING.md`,
`spec/roadmap.md` and `apps/website/PRODUCT.md` each hardcode the current package
version and a publish-status claim, and a changeset version bump
(`pnpm changeset-version`) touches only `package.json`/`CHANGELOG.md`
files — nothing connected the two, so a release could land with every
package bumped and every one of those documents still quoting the
previous version, which is exactly what happened landing `0.4.0`. (The
homepage was a fifth target, read at two anchors, until CCR-QD-534; its
version and package facts now render at build time from
`scripts/lib/website-facts.mjs`, which reads the same fixed group, so it
holds no literal for `check-publish-status.mjs` to compare.)
`check-publish-status.mjs` closes the version half of that mechanically:
it fails if a version literal in one of those documents' publish-status
paragraphs disagrees with the changesets fixed group's version (read by
`scripts/lib/fixed-group.mjs`), or if a
"not yet published" / "never been published" phrase survives there once
every package genuinely is; a package not yet released is described as
"not yet on npm". It deliberately does **not** query the npm
registry — [ADR-QD-038](../decisions/038-changesets-for-versioned-releases.md)
already decided that publishing itself stays out of `pnpm check` (it runs from `release.yml`, only after `check` passes),
and a live-registry call inside a merge gate would be exactly the kind of
non-determinism this repository avoids everywhere else (AGENTS.md §6). The
underlying "is this package actually published" fact stays a human,
occasionally-re-verified claim, dated in prose where it is stated — this
gate only keeps the *version number* honest once that fact is true.

Step 32 (`node scripts/bench/analyze.mjs --self-test`) is new in CCR-QD-460.
`scripts/bench/analyze.mjs` decides an A/B bench comparison and is run by hand,
so until this step nothing ran its self-test, and a gate that is only ever run
by hand can stop meaning what its header says without anything failing. It is
appended last so no step renumbers. It finishes in about a second, and
`pnpm check:fast` runs it too.

Step 33 (`node scripts/surface-diff.mjs --self-test`) is new in CCR-QD-483.
Gate 13 (`node scripts/check-api-surface.mjs`) counts names, and a name that stops
being a value keeps its count: a class or a const-and-type pair re-exported with
`export type` stays in the barrel while a consumer's `new` or call stops compiling,
and neither the build nor the packed-package check sees it. The tool that does,
`scripts/surface-diff.mjs`, reads the built declarations through the compiler and is
run by hand on a barrel edit, and a tool no gate runs rots, so its self-test runs
here: it plants each defect in declarations it writes outside the repository and
requires the comparison to name it. It is appended last so no step renumbers, and it
finishes in about a second, so `pnpm check:fast` runs it too. The surface snapshot
itself is not a gate.

Step 34 (`node scripts/bench/criteria.mjs --self-test`) is new in CCR-QD-537.
`scripts/bench/analyze.mjs` compares two arms, and a pre-registered criterion has one:
"N = 5000 costs at most 1.5 times N = 500", "a backlog publishes in under 100 ms". A
reader that decides such a criterion from `vitest bench` runs is the only thing that
keeps its bound from being chosen after the number, and a reader no gate runs rots, as
step 32's did before CCR-QD-460, so its self-test runs here. It reads the criteria from
`packages/devtools/bench/model.criteria.json` and not from its arguments, by the median
of per-run minima, and it refuses fewer than 3 runs of a named workload or a workload
the workloads file does not name. It is appended last so no step renumbers, and it
finishes in about a second, so `pnpm check:fast` runs it too. The benchmarks themselves
stay out of `pnpm check`.

The same reader has a second form, `node scripts/bench/criteria.mjs --measures <criteria-file>
<run.json>...`, for the browser harness ADR-QD-251 pre-registers: it judges the named
measures a run file holds (`{ <scope>: { <measure>: value } }`, merged by scope, a scope in
two files refused) by the criteria file's `op`, `<=` at most a finite bound or `==` strictly
equal, bounds inclusive and a measure with no value a miss, and prints ADR-QD-242's line per
measure. Its measure names are a closed table, so a run or a criterion naming another is
refused with exit 2, and a record marked `recorded_not_judged` prints `RECORDED` and never
changes the exit. One reader for both forms keeps the two from drifting, and step 34's
self-test runs the measures cases against `examples/plain-page/bench/feed.criteria.json`
itself, so no bound is restated: the step stays one. `pnpm bench`, which runs that
harness, is still not a gate.

Step 35 (`node scripts/check-website-links.mjs`) reads the site step 30
(`node scripts/check-website-build.mjs`) builds and does not build it. It fails on a
broken internal link or asset, on a `#fragment` no element answers to by `id` or
anchor `name`, on a docs page the built sidebar does not reach, and on a scan that
reads fewer links than its dated floor, so an emptied `dist/` cannot pass. Below
astro's floor it states the same skip step 30 does, through
`scripts/lib/website-runtime.mjs`. External links are not gated: they depend on
hosts this repository does not control. It plants broken input and requires every
case refused before it reads the real site. It is appended last so no step
renumbers, and `pnpm check:fast` leaves it out with the build it reads. Added in
CCR-QD-540. The playground's state fragment joined in CCR-QD-550: `#preset=<id>`
on `/playground/` is no element id, so it resolves exactly when `<id>` is a preset's
id, and on any other page or for any other value a fragment still has to name an id.
The head and search joined in CCR-QD-556: a `#search` fragment resolves only on a page that
holds the search control (`<site-search`), and the `[head-asset]` family
(`scripts/lib/website-links.mjs`) requires every `<link rel="icon">`, `apple-touch-icon`,
`og:image` and `twitter:image` path to resolve in `dist/`, the share card to be a PNG of 1200 by 630
and the apple-touch icon a PNG of 180 by 180 (read from the IHDR chunk, not from a file name),
and the icon an SVG, with planted cases run before the scan.

Step 36 (`node scripts/check-website-claims.mjs`) compares what the built site says
with `scripts/lib/website-facts.mjs`: the package count, the released count, the
Qadi version (also as the docs banner's last npm release), the Node floor, the
merge-gate count and the docs banner's pending-change count, on every page outside
the blog. It also checks presence on every `/docs/` page: the banner is there exactly
when changesets are pending, and the unreleased-package notice stands on the pages of
the packages the facts say are unreleased and on no other page, with every unreleased
package having a built page. It checks every landing API name through `scripts/lib/landing-names.mjs`
against the package-root surfaces, and the banned claim words on every page outside
`/docs/`, with the exact-sentence allow-list `NEGATED_SENTENCES` for a sentence that
states the word to disclaim it. It evaluates every playground preset with the real
engine (`scripts/lib/website-presets.mjs`) before the runtime skip, so it runs on
every leg, and after the `dist/` read it measures the playground route against
`PLAYGROUND_BUDGET` and keeps the Effect fingerprint in the worker graph
(`scripts/lib/website-bundle.mjs`), printing the figures on every run; it runs its
self-checks first. It is appended last so no step renumbers, and `pnpm check:fast`
leaves it out with the build it reads. Added in CCR-QD-540. The banner's figures
and the presence rules joined in CCR-QD-542.
The presets, budget and isolation families joined in CCR-QD-543.
The site's UX families joined in CCR-QD-556, each with planted cases run before the
stated skip: `[arabic-wordmark]` holds every built page to the one wordmark (the word
قاضي only inside `lang="ar"` from the one component, its rule naming IBM Plex Sans Arabic,
weight 500 and zero letter-spacing, no spaced ancestor, the bare string nowhere else);
`[site-header]` holds every page to the one header (the single link list in its order, the
brand to `/`, the active link, one search control or on `/playground/` the search link, and
no element with `id="search"`); `[og-meta]` holds every page to its preview tags (absolute
URLs, 1200 by 630, the card URL derived from the page's own title, a card title with no
digit, the alt text).
CCR-QD-550 added `[landing-budget]` (the landing's section, region, no-loop and
no-collapse budget, judged on its HTML, linked styles and scripts), `[index-count]`
(every "N features" and "N models" on a page outside the blog equals its array's length,
and an "All N" link reaches its index page) and `[compare-table]` (`/compare/`'s data
holds a closed value, a source, a date and a note for every cell, at least two rows
where Qadi loses, and its page holds to its dates, notes and links), and extended
`[api-name]` (the panel's and the Promise sample's names, capitalised components only)
and `[presets]` (the preset the panel shows exists and compiles to SQL). Each runs its
planted-input self-check before the `dist/` read.
`[part11-table]` (also CCR-QD-550) holds `/compliance/`'s 21 CFR Part 11 table to the
regulation's own controls (§ 11.10(a) to (k), 11.30, 11.50, 11.70, 11.100, 11.200 and
11.300, in order, each with three non-empty cells), to a closed set of plain verbs (every
sentence of a "Qadi supports" cell leads with `supports`, `records`, `defines a port for`,
`detects` or `provides no`, after at most `Qadi` or `It`, or is one of four sentences the
owner approved word for word, so a plural noun such as "records" inside another verb's
sentence does not count; and none of `satisfies`, `meets`, `ensures` or `complies` in
any cell), to a backing export or spec id for every cell that contributes, and the built
page to its three disclosures above the table, its eCFR source and date, a row for each
data row with the three cells' text the data's, and exactly those `part11-` row ids and no
other row (an extra rendered row fails, with an id or without one), and no check glyph or
Allow Green token; the data is read
before the runtime skip.

Step 18 (`stryker run`, reading `stryker.config.mjs`) is new in CCR-QD-026. It closes the gap the roadmap opened: coverage says
which lines executed, not which assertions mean anything, and every enabler in
this library was signed off with a mutation pass **run by hand and quoted into an
ADR**. Quoted evidence nobody else can reproduce is the predecessor's failure mode
in miniature. It adds about 75 seconds to `pnpm check`, which is the price of the
gate being real rather than described.

`pnpm bench` also runs the plain page's browser harness: after `vitest bench --run`, `pnpm --filter @qadi/example-plain-page bench`
builds both bundles, serves each on port 3233 and measures the dock in Chromium over a 5,000-record backlog and live feeds at 50
and 500 records/s (`examples/plain-page/bench/feed.measure.ts`), and `node scripts/bench/criteria.mjs --measures` judges the
runs against `examples/plain-page/bench/feed.criteria.json` (ADR-QD-251, ADR-QD-252, ADR-QD-253). It stays out of `pnpm check`
for the reason below, and step 34 (`node scripts/bench/criteria.mjs --self-test`) is the only part of it a gate runs.

`pnpm bench` is **not** a gate and is not in `pnpm check` (ADR-QD-034). A timing
threshold on a shared runner fails for reasons unrelated to the change under test — the
same property that made the mutation artefact upload `continue-on-error`. Benchmarks are
a tool for arguing about a regression, with `vitest bench --compare`, and
`packages/*/bench` is type-checked so one cannot rot away from the API it measures.

## Per-change checklist

- [ ] Behaviour change is reflected in the relevant `behaviors/*.md`.
- [ ] A new constraint has an invariant in `invariants.md` naming its enforcement mechanism.
- [ ] A new design choice with a real alternative has an ADR.
- [ ] New identifiers appear in `traceability.md` and the directory `index.yaml`.
- [ ] Coverage thresholds still met (95% core, 90% workspace).
- [ ] New user-visible behaviour has a Gherkin scenario tagged `@REQ-QD-NNN`.

## What "done" excludes

A requirement is not done because code exists that appears to satisfy it. It is
done when a test would fail if the behaviour regressed.

This is not pedantry. The predecessor shipped an evaluation-trace feature whose
timestamps came from `Date.now()`, so no test could assert trace contents; an
asynchronous relationship API that nothing called; and qualification evidence
asserting properties it never tested. Each looked done.

## Coverage policy

Thresholds are configured in `vitest.config.ts` and **fail the run**, rather
than being reported for someone to notice.

`packages/core` is held at 95% because it is pure logic with no I/O and no
untestable branches; the rest of the workspace at 90%.

Chasing the last few percent by testing trivia is discouraged. Where coverage
highlights an uncovered branch, the first question is whether the branch should
exist — twice during initial implementation the answer was no, and the code was
simplified rather than tested.
