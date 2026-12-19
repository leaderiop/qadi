# Phase 136: Docs that teach - Context

**Gathered:** 2026-12-19
**Status:** Ready for planning
**Mode:** smart discuss under `/gsd-autonomous`, decided autonomously on 2026-12-19 (owner rule: grey areas are decided,
not asked, picking the most complete clean option). Every decision below is marked "decided autonomously" and carries a
one-line rationale. No human checkpoint.

<domain>
## Phase Boundary

After the v1.16 merge, a new reader can run the quickstart, follow the example app, and find every concept, guide and
term in teaching order, and every step of the merge gate is green on the merged tree.
Requirements: LEARN-01 to LEARN-09, and this phase's half of NPMD-02 (131 D-10).

What this phase delivers:
- a runnable quickstart with Effect and Promise tabs, which the merge gate runs against the packed tarballs, checking
  the printed allow and deny (LEARN-01);
- a walkthrough of `examples/nextjs-newsroom`, excerpted from the real files at build time, with
  `examples/http-advanced` as the next step (LEARN-02);
- Concepts in teaching order through explicit slugs (LEARN-03);
- nine guides: error handling, testing, persisting policies, multi-tenancy, performance and caching, three migrations,
  and an FAQ;
- every wrong example fixed, and every runnable-looking ` ```ts ` block compiled;
- every package page opening with a derived install line (with peer ranges) and a minimal example, `@qadi/devtools-ui`
  and `@qadi/cli` included (LEARN-04, LEARN-05);
- spec ids and predecessor history moved out of prose; glossary links on a term's first use; glossary entries for Port,
  Obligation, Sink and Enforce versus report (LEARN-06);
- one unversioned "Upgrading" page, split per version, with unreleased versions marked (LEARN-07). This also finishes
  NPMD-02: the unreleased notice on 0.13, the `@qadi/effect-ui` and `@qadi/cli` install lines removed, and
  `[unpublished-install]` turned on;
- gate 14 on the shared pack-sandbox library (LEARN-08);
- `llms.txt` generated from the docs at build time (LEARN-09);
- the merge's three follow-ups, and a green run of every `pnpm check` step on the merged tree.

Fixed facts (from the orchestrator's brief):
1. **The v1.16 merge is done.** Do not plan another merge.
   - `devtools` was squash-merged to `main` as `72603660d` (PR #180).
   - `origin/main` was merged into `website` as `5e5efc8fb`.
   - `dbeff2bab` pinned `apps/website` to effect 4.2.0.
   - `9e7b1d72c` taught the site gates and the landing about `@qadi/devtools-ui` and `@qadi/cli`. It also gave the
     bin-only CLI its own Node floor, `>=22.19.0`.

   The phase still owes a full green check on the merged tree.
2. **Already green after the merge:**
   - typecheck: steps 1 and 2 (`tsc -b tsconfig.json`, `tsc -p tsconfig.test.json`);
   - lint and house style: steps 3 and 4 (`oxlint`, `node scripts/check-house-style.mjs`);
   - gate 11 (`node scripts/check-dod-table.mjs`), gate 12 (`node scripts/check-devtools-claims.mjs`) and gate 13
     (`node scripts/check-api-surface.mjs`);
   - `spec:examples`, 182 blocks (step 9, `node scripts/check-doc-examples.mjs`);
   - `spec:website-examples`, 176 blocks (step 29, `node scripts/check-website-doc-examples.mjs`);
   - `spec:publish` (step 31, `node scripts/check-publish-status.mjs`);
   - the links and claims gates (steps 35 and 36, `node scripts/check-website-links.mjs` and
     `node scripts/check-website-claims.mjs`);
   - `astro check` and the website vitest.

   **Not re-run green since the last fix:** the full website Playwright e2e, which runs inside step 30
   (`node scripts/check-website-build.mjs`). That run belongs to this phase.
3. **v1.17 is not released.** npm holds 0.12.0, and version PR #161 (0.13.0) is out of scope. The "docs track main"
   banner and `[unpublished-install]` stay correct: until a release, every 0.13 feature is unreleased. Today
   `@qadi/effect-ui`, `@qadi/devtools-ui` and `@qadi/cli` are unreleased; none has a `## 0.12.0` CHANGELOG heading.
4. **`pnpm check` expands to 36 steps** (`mergeGateSteps` in `scripts/lib/merge-gate.mjs`).
   - Prior contexts numbered the website gates 25, 26, 30 and 31. They are now 29 (doc examples), 30 (website
     build), 35 (links) and 36 (claims).
   - Steps 18 to 28 are the `pnpm mutation` chain: Stryker ten times, then
     `node scripts/check-mutation-files.mjs`.
   - `check:pr` (`node scripts/run-check.mjs --skip-mutation`) drops exactly that chain.
5. **The full check cannot run unmodified on this machine.** Ports 3211 and 3212 are the owner's ssh tunnel, and the
   Next.js example's e2e binds them. D-02 records how each step is run here.

Bounds:
- **Lifted.** v1.16 is merged, so files earlier phases kept out of bounds may now be edited: `AGENTS.md`,
  `CONTRIBUTING.md`, `scripts/check-house-style.mjs`, `scripts/check-package-install.mjs`, `devtools.md`,
  `reference/upgrading.md`, `concepts/decision-lifecycle.md`, `packages/audit/capabilities.md`, and the `sidebar`
  block of `apps/website/astro.config.mjs`.
- **No new `pnpm check` step.** Every new check is a family inside an existing step (135 D-22).
- **Package defects are fixed in the package.** A defect that a docs example exposes is fixed in the package, with its
  spec and a changeset. It is not worked around in the page (131 D-19).
- **Out of scope:**
  - any release, and merging PR #161;
  - an Astro or Starlight bump;
  - a second evaluator;
  - the words compliant, certified and validated;
  - the devtools showcase (Phase 137);
  - versioned docs (FUT-01);
  - a compile against the released packages (FUT-03).

</domain>

<decisions>
## Implementation Decisions

### The merged tree: baseline, follow-ups and the final check

- **D-01 Baseline before any content** (decided autonomously). The first plan runs, on the merged tree and before any
  phase edit, every non-mutation step the brief did not list as green:
  - 5 (`madge --circular`) and 6 (`node scripts/run-tstyche.mjs`);
  - 7 (`vitest run --coverage`) and 8 (`pnpm --filter @qadi/features test`);
  - 10 (`bash spec/scripts/verify-traceability.sh --strict`);
  - 14 (`node scripts/check-package-install.mjs`);
  - 15 to 17 (`pnpm --filter @qadi/example-nextjs check`, `pnpm --filter @qadi/example-effect-ui check`,
    `pnpm --filter @qadi/example-plain-page check`);
  - 30 (`node scripts/check-website-build.mjs`), whole, with the build and the website e2e;
  - 32 to 34 (`node scripts/bench/analyze.mjs --self-test`, `node scripts/surface-diff.mjs --self-test`,
    `node scripts/bench/criteria.mjs --self-test`).

  A failure here is a merge follow-up and is fixed before the content work.
  *Why:* a red step found after the content work could not be told apart from a regression the phase caused.

- **D-02 How a step runs on this machine** (decided autonomously; a constraint the planner must follow).
  - Every step of `check` runs on its own, with its exit status recorded. That is how "full `pnpm check` green" is
    met here.
  - Any vitest run uses `--maxWorkers=6 … < /dev/null`, for example
    `pnpm exec vitest run --coverage --maxWorkers=6 < /dev/null`.
  - Stryker steps run one at a time, never in parallel.
  - Step 15's e2e must not bind ports 3211 or 3212, and nothing may stop whatever holds them. It runs through an
    untracked throwaway `examples/nextjs-newsroom/playwright.3299.config.ts`:
    - ports 3211→3299 and 3212→3298, with `--hostname 127.0.0.1`;
    - created, run and deleted in one shell command, keeping Playwright's exit status;
    - the rest of step 15 (typecheck, build, vitest, `playwright install`) runs as written.
  - Step 4 must not run while that file exists, because the `e2e-waits` rule reads every
    `examples/*/playwright*.config.ts`.
  - CI runs the real `pnpm check:pr` on the PR.

  *Why:* the owner's tunnel lives on those ports, and the brief fixes this procedure.

- **D-03 Follow-up (a): the CLI's floor only on the CLI's pages** (decided autonomously).
  - `readFacts` returns `applicationNodeFloors` keyed by package: `[{ name, dir, floor }]`.
  - `nodeLiteral` in `scripts/lib/website-claims.mjs` takes the page path. It admits a bin-only floor only under
    `/docs/packages/<dir>/` of the package that declares it. Everywhere else, a floor literal must equal `nodeFloor`.
  - The 0.13 CLI note on Upgrading (`upgrading.md:2767`) links to the CLI page's requirements instead of restating
    `>=22.19.0`.
  - Planted claims cases:
    - the CLI floor on the CLI page passes;
    - the same floor on the landing, on Upgrading and on another package page fails;
    - the workspace floor on the CLI page passes.

  *Why:* an unkeyed list lets any page state the CLI's floor as if it were the library's.

- **D-04 Follow-up (b): planted cases for the bin-only exemption** (decided autonomously). `FACTS_SELF_CHECK`
  (`scripts/lib/website-facts.mjs`) gains a bin-only fixture package: a `bin`, and an `exports` map with no `"."`. Its
  cases:
  1. a floor that differs from the library floor yields one keyed entry;
  2. an equal floor yields none;
  3. a bin-only package with no `engines.node` is refused;
  4. a library package whose floor differs is still refused;
  5. its effect range is read from `dependencies.effect` (`peerRangeOf`).

  *Why:* `9e7b1d72c` added the exemption with no case that fails when it breaks.

- **D-05 Follow-up (c): the landing's gate count stays checked both ways** (decided autonomously). Three parts:
  - **Agreement.** Planted claims cases are built from the landing's real rendered markup:
    - `Status.astro`'s `merge gate` label with `{facts.gateCount} steps`;
    - `Proof.astro`'s `merge-gate steps` bar, rendered by `proofBars(gateCount)`.

    They prove that FAMILY 1 reads both and fails on a wrong number.
  - **Presence.** A new rule, `[gate-count-presence]`, joins step 36 (`node scripts/check-website-claims.mjs`). It
    requires the built landing to render the count in both places. This restores the half of the old `WEBSITE_TOTALS`
    check (deleted from `scripts/check-dod-table.mjs` by the merge) that failed when the merge-gate total was gone.
  - **PRODUCT.md.** Line 30 of `apps/website/PRODUCT.md` says "type-checked against the ten packages packed from the
    commit", but twelve packages are public. It is reworded to name no count, because no gate reads that file any more.

  *Why:* an agreement check passes when the number disappears, and a prose count that no gate reads drifts.

- **D-06 The final check and its bookkeeping** (decided autonomously). The last plan does four things:
  - It runs all 36 steps one by one on the final tree, recording each step's command and exit status. That includes
    the Stryker steps 18 to 27, step 28 (`node scripts/check-mutation-files.mjs`) and the website e2e inside step 30.
  - It amends in place the DoD rows in `spec/process/definitions-of-done.md` for every step whose checks changed
    (steps 2, 14, 29, 30, 35 and 36), and bumps the file's Revision.
  - It records one CCR, reserved with `node scripts/next-id.mjs CCR`.
  - It adds no step, so `node scripts/check-dod-table.mjs` (step 11) stays green.

  *Why:* "full green on the merged tree" is checkable only as every step's own exit status.

### Quickstart (LEARN-01)

- **D-07 Page shape** (decided autonomously).
  - `/docs/` stays the entry URL.
  - `docs/index.md` becomes `index.mdx`, titled "Quickstart", with the sidebar label "Quickstart".
  - It states the requirements from facts (the Node floor and the effect peer).
  - Then come Starlight `<Tabs syncKey="api">` with an **Effect** tab and a **Promise** tab. Each tab holds, in order:
    1. the derived install block (D-24), for `@qadi/core` or `@qadi/promise`;
    2. the program, one ` ```typescript title="quickstart.mts" ` fence;
    3. the run command, one ` ```sh ` fence;
    4. the printed output, one ` ```text ` fence.
  - After the tabs: what just happened (with first-use glossary links), "open in playground" links, and next steps
    (the walkthrough, then Concepts).

  *Why:* one file, one command and one output per tab is the shortest path to a working decision, and the gate can
  check each part.

- **D-08 One scenario across the hero, the presets and the quickstart** (decided autonomously).
  - The program uses the landing hero's `canReadTitle`:
    `allOf([hasRole("editor"), hasPermission(readDoc, { fields: ["id", "title"] })])`.
  - An editor is allowed and an anonymous subject is denied. Both tabs print the same lines.
  - The page links to `/playground/#preset=editor-reads-title` and `/playground/#preset=anonymous-denied`.
  - Step 29 requires the quickstart's `canReadTitle` statement to equal the hero sample's (the
    `// landing-sample: hero` region of `apps/website/src/data/landing-samples.md`), after whitespace is normalised.
  - The website test "encodes the hero's builders to presets 1 and 2's policy" already ties the hero to those
    presets, so the three become one scenario.

  *Why:* the same example in three places is one source only if something fails when they drift apart.

- **D-09 The run command** (decided autonomously). The page shows `node --experimental-strip-types quickstart.mts`.
  Measured on this machine:
  - Node 22.12.0 runs it, with an `ExperimentalWarning` on stderr, and fails without the flag.
  - Node 22.18.0 and 26.13.0 run it with or without the flag.

  A `.mts` file is ESM whatever `package.json` says. The page states no Node version for this command.
  *Why:* it is the one command that works on every supported Node from the floor up. It gives the claims gate no
  version literal to dispute and needs no extra tool.

- **D-10 The gate runs what the reader runs** (decided autonomously).
  - Step 29 (`node scripts/check-website-doc-examples.mjs`) gains a run check, `[quickstart-run]`. It runs after the
    compile check, in the same packed sandbox (`.website-doc-examples`).
  - For each tab, it writes the program fence to the file its `title` names, in a subdirectory of its own inside the
    sandbox. It then runs `process.execPath --experimental-strip-types <file>` there, with a fixed timeout and a
    clean environment.
  - It requires:
    - exit status 0;
    - stdout equal to the tab's output fence, normalising only a final newline;
    - stderr empty apart from Node's own type-stripping `ExperimentalWarning` lines, matched exactly;
    - the page's run fence equal to the command it ran;
    - both tabs' stdout equal.
  - A meta key on all three fences ties them to their tab: `quickstart="effect"` or `quickstart="promise"`.
  - Planted cases run first:
    - a program that throws;
    - a program whose output differs;
    - a program that writes to stderr;
    - a missing output fence;
    - a run fence that differs from the command run;
    - tabs whose outputs disagree.
  - The existing compile check still compiles the program fences.

  *Why:* compiling proves the types, not the output. Only running the shown file with the shown command proves the
  page, on the gate's own Node on both CI legs (22.12.0 and 26).

- **D-11 It must also work from npm today** (decided autonomously).
  - The quickstart uses only API that exists in 0.12.0, the release on npm.
  - This is verified once during execution, like 131's one-off 0.12.0 compile: a scratch directory installs from npm
    exactly as the page says, runs both tabs, compares the output with the page, and records the result in the plan
    summary.
  - If no program can be correct on both 0.12.0 and HEAD, the page states which release it needs through the derived
    release status (D-35). It must not ship a command that fails.

  *Why:* a new reader installs from npm, not from main, and the gate cannot see that gap because it packs from HEAD.
  A gate against the released packages stays FUT-03.

- **D-12 `refuseRawDecisionReads` is not extended to `@qadi/promise`** (decided autonomously). Pitfall 19 assumed a
  fence that imports only `@qadi/promise`. Every Promise fence here also imports `@qadi/core`, which the rule already
  covers. The facade also returns settled `Decision`s, never an `AsyncResult`.
  *Why:* widening the rule to a case that cannot occur adds an `AGENTS.md` edit and catches nothing.

### Walkthrough (LEARN-02)

- **D-13 Page and path** (decided autonomously). The walkthrough is `docs/walkthrough.mdx`, second in Getting Started,
  under the label "The example app". It follows `examples/nextjs-newsroom` in teaching order:
  1. the domain: permissions, roles, policies, the article resource, subjects;
  2. the server: the layer, the ports, the guarded API, `decide`, the session;
  3. the client, reading decisions;
  4. field projection.

  It ends with a "Next: `examples/http-advanced`" section and a one-line pointer to the `@qadi/devtools-ui` page.
  Phase 137 owns the devtools walkthrough.
  *Why:* the newsroom is the stable example and has its own e2e (research §3.2); effect-ui-newsroom is not stable.

- **D-14 Excerpts come from named regions, with one region grammar for the repository** (decided autonomously).
  - **Markers.** Regions in the real files are marked `// docs-excerpt: <name>` … `// docs-excerpt: end`. This is
    the grammar `landing-samples.md` already uses (`// landing-sample: <name>` … `end`). Markers sit at statement
    level only, never inside JSX.
  - **Parser.** `mirrorRegions` in `scripts/lib/landing-samples.mjs` is generalised into one region parser, taking the
    marker prefix as a parameter and keeping its self-check. It serves the hero mirror, `Excerpt.astro` at build time
    and step 29.
  - **Component.** `Excerpt.astro` takes `file` (relative to the workspace root) and `region`. It:
    - reads the file and takes the region;
    - drops the marker lines and dedents;
    - renders the code through Starlight's `<Code>`, titled with the path, in the language the extension implies;
    - links the file on GitHub, on `main`, at the region's line range.

  *Why:* line ranges rot silently when anything above them changes. A named region moves with its code, and the
  repository already has one region grammar.

- **D-15 A missing region fails, in both directions** (decided autonomously).
  - `Excerpt.astro` throws, which fails `astro build` (step 30), on a missing file or on a region that is missing,
    duplicated, unterminated or nested.
  - Step 29 gains `[excerpt-region]`. Every `<Excerpt>` in the docs sources names an existing region, and every
    `docs-excerpt` region under `examples/` is used by at least one page. Planted cases run first.
  - The parser's own unit test, with planted cases, lives in the website vitest.

  *Why:* a deleted marker must stop the build, and a marker nobody reads is a stale promise.

- **D-16 `http-advanced` is compiled and excerpted** (decided autonomously).
  - `tsconfig.test.json`'s `include` gains `examples/http-advanced/*.ts`, so step 2 (`tsc -p tsconfig.test.json`)
    compiles the example the docs send readers to next.
  - Today `tsc -p examples/http-advanced/tsconfig.json` passes, but no step runs it.
  - A failure this finds is fixed in the example, not in the config.
  - The walkthrough's last section excerpts the example's typed client and guarded API, with the same mechanism.

  *Why:* a "next step" that no gate compiles is the next wrong example.

### Information architecture and guides (LEARN-03, LEARN-04)

- **D-17 Sidebar** (decided autonomously). The groups, in order:
  1. Getting Started: Quickstart, then The example app.
  2. Concepts.
  3. Guides.
  4. Packages, with the tiers unchanged.
  5. Reference: API Reference, Upgrading, Access control models, Glossary.

  Every group lists explicit slugs, and 130's `[orphan-page]` catches a page left out.
  *Why:* the explicit order is the teaching order, and Starlight's prev/next pagination follows the sidebar, so the
  order becomes a reading path.

- **D-18 Concepts order** (decided autonomously). One flat group, no sub-groups, in this order:
  1. tokens-permissions
  2. roles
  3. policy-adt
  4. matchers
  5. evaluation
  6. enforcement
  7. services-resolvers
  8. field-visibility
  9. rule-tables
  10. obligations
  11. witness-guard
  12. decision-lifecycle
  13. explanation-simplification
  14. predicates
  15. subject-sets
  16. actions-history
  17. signatures
  18. security-labels
  19. custom-predicates
  20. hydration-reactivity

  That is: what a check is made of, how it runs, where its facts come from, what an answer carries, what happens to an
  answer afterwards, the other surfaces, the specialised leaves, and finally the browser. Two neighbours may be swapped
  only where a page's prose needs a later page first, and the swap is recorded in the plan summary.
  *Why:* a flat list keeps one linear prev/next path.

- **D-19 Guides** (decided autonomously). Nine pages under `docs/guides/`, in this order:
  1. `error-handling`
  2. `testing`
  3. `persisting-policies`
  4. `multi-tenancy`
  5. `performance`
  6. `migrating-from-hand-rolled-checks`
  7. `migrating-from-casl`
  8. `migrating-from-opa`
  9. `faq`

  *Why:* this is the order in which a team meets the questions. One migration page per source lets `/compare/` link
  each one.

- **D-20 What each guide may claim** (decided autonomously). Every block of Qadi code is compiled (` ```typescript `
  or ` ```tsx `).
  - **Error handling.**
    - Covers `EvaluationError` versus `AccessDenied`, `classifyEnforcementError`, `errorCode`, `toAccessDeniedPublic`,
      the array form of `catchTag`, and the Promise rule (a denial resolves, a failure rejects).
    - Covers the HTTP mapping. Its statuses are pinned by a compiled fence that assigns `HTTP_STATUS_BY_CLASS`'s
      literal types (`403`, `502`, `500`; `as const` in `packages/http/src/QadiHttpError.ts`), so the table cannot
      drift. The same pin goes on the table in `http.md`.
    - Never turns a resolver outage into a deny.
  - **Persisting policies.** Covers `toJson`/`fromJson`, `definePolicies`, `PolicyDecodeTooDeep` and `WIRE_VERSION`.
    Roles live in code.
  - **Multi-tenancy.** The tenant is an attribute; `toPredicate` turns the policy into `WHERE tenant_id = …`; the
    decision cache applies. The guide says plainly that tenant hierarchies are wiring the reader writes.
  - **Performance.** Covers the mechanisms: the cache, short-circuiting, `decideEach`/`filter`/`filterStream`, the
    port wrappers and `toPredicate`. No throughput number appears on the page; it names `pnpm bench` so a reader
    measures on their own hardware.
  - **Testing.** Covers `@qadi/testing`, `TestClock`, `EvaluationId` and `CollectingTracer`.
  - **Migrations.** Every statement about CASL or OPA links the page of their docs it came from, with the version read
    and the date.
  - **FAQ.** Authentication is not Qadi's job. No Effect knowledge is needed, but `effect` is a required peer. Pre-1.0
    comes from facts. The license is MIT.

  *Why:* the research's truth catches came from exactly these kinds of claim: status codes, "no Effect required",
  unmeasured numbers, and competitor facts stated from memory.

- **D-21 `@qadi/devtools-ui` and `@qadi/cli` get package pages only** (decided autonomously). Their pages get the
  install block and an opening example (D-24, D-27), but no guide.
  *Why:* Phase 137 owns the devtools showcase, and a guide written here would be rewritten there.

- **D-22 The two deferred cross-links land** (decided autonomously).
  - **Playground links.** Docs pages link `/playground/#preset=<id>` where a preset shows the concept:

    | Page | Preset |
    | ---- | ------ |
    | quickstart | `editor-reads-title`, `anonymous-denied` |
    | services-resolvers | `unwired-resolver-denies` |
    | rule-tables | `suspended-editor-refused` |
    | matchers or predicates | `author-edits-own-draft` |
    | actions-history | `publish-needs-action` |

  - **Their check.** Step 35 (`node scripts/check-website-links.mjs`) gains `[playground-preset-link]`: every linked
    id exists in `playground-presets.json`, and every preset is linked from at least one docs page.
  - **`/compare/`.** The page links its CASL row, its OPA row and its hand-rolled framing to the three migration
    guides.

  *Why:* 132 and 134 deferred these links to this phase, and a link to a preset id that does not exist silently opens
  the default.

- **D-23 Wrong examples are found by a rule, not a list** (decided autonomously).
  - The 2026-12-05 review's own list of wrong examples is not in the repository. Its findings are rebuilt from
    `.planning/research/SUMMARY.md` ("Truth Catches Carried Forward"), FEATURES.md and PITFALLS.md.
  - Step 29 gains `[uncompiled-program]`: a ` ```ts ` fence on a docs page that holds an `import` statement fails.
    Today that is 55 fences, 32 of them on Upgrading.
  - Each such fence becomes one of:
    - a compiled ` ```typescript ` fence, with `declare` lines for context where needed;
    - an honest fragment with no imports;
    - for old-versus-new code on Upgrading, a ` ```diff lang="ts" ` block, which states a change and is not compiled.

  *Why:* "runnable-looking" becomes objective once it means "has imports", and a rule stops the next one from coming
  back.

### Package pages and install lines (LEARN-05, NPMD-02)

- **D-24 One derived install block** (decided autonomously). `PackageInstall.astro` takes a `pkg` prop and renders,
  from the packed manifests through `readFacts`:
  - Starlight `<Tabs syncKey="pkg-manager">` with pnpm, npm, yarn and bun. Each tab holds one command naming:
    - the package itself;
    - its required Qadi peers, bare (they ship as one release train, so the newest satisfies the caret);
    - its required third-party peers, each with its range in quotes (`"effect@~4.2.0"`), so the command never
      installs a peer outside a range narrower than "latest".
  - A table of every peer, its range, and whether it is optional.

  `readFacts` gains `packages[].peers`, each `{ name, range, optional }`. It resolves a `catalog:` range
  (`catalog:peer`, `catalog:peerUi`) through the workspace catalogs, as it already does for the effect range, and
  `workspace:^` to the caret of the fixed version. Every hand-written install fence on the package pages and the
  quickstart goes.
  *Why:* an install line is a fact about a manifest. Also, effect-ui, devtools-ui and cli need effect `~4.2.0`, so a
  bare `pnpm add effect` breaks them the day effect 4.3 ships.

- **D-25 The install kind is a closed row** (decided autonomously).
  - `packageBase` in `landing-content.js` gains `installAs: "dependency" | "dev" | "bin"`. The existing both-ways
    check against facts covers it.
  - `bin` must be exactly the bin-only packages (`isBinOnly`). `dev` is `@qadi/testing`.
  - A `bin` package renders `pnpm add -D @qadi/cli` and `npx @qadi/cli --help`, with the package's own Node floor
    (admitted on that page by D-03).

  *Why:* "dev only" is in no manifest, so it is stated once, in the table that already lists every package.

- **D-26 An unreleased package shows no command** (decided autonomously). While `packages[].released` is false, the
  block renders the peer table and one derived line saying the command appears with the release. It renders no
  command. 131's PageTitle notice stays as it is (131 D-07).
  *Why:* NPMD-02 forbids an install line that would 404. Deriving the block from `released` makes it flip with the
  release by itself.

- **D-27 Every package page opens the same way, and it is checked** (decided autonomously).
  - The 12 package overview pages become `.mdx`.
  - Each opens with, in order, before the first `##`:
    1. its lede;
    2. `<PackageInstall pkg="<its own name>" />`;
    3. its minimal example, as the page's first fence. That is a compiled ` ```typescript ` or ` ```tsx ` fence. For a
       bin-only package, it is a ` ```sh ` fence running a command from the Commands table in `spec/overview.md`.
  - Step 29 gains `[package-page-opening]`: every public package in facts has an overview page with exactly one
    install block, naming itself, and that opening. Planted cases run first.
  - Sub-pages (core/advanced, react/hooks, …) are not overview pages.
  - Any other page becomes `.mdx` only when it uses a component.

  *Why:* "opens with a minimal example" can be checked in the source. Converting to MDX only where needed keeps the
  conversion's risks (no HTML comments, escaped `{` and `<`) small.

- **D-28 `[unpublished-install]` is turned on** (decided autonomously). Step 36 refuses, on every built page and in
  the `llms*.txt` files, any install or run-from-registry command that names a package whose `released` is false:
  - the commands: `pnpm add`, `pnpm i`, `npm install`, `npm i`, `yarn add`, `bun add`, `npx`, `pnpm dlx`, `yarn dlx`,
    `bunx`;
  - in code and in prose;
  - planted cases run first.

  *Why:* 131 D-10 placed the rule in this phase, once the derived block makes the pages pass by construction.

### Prose hygiene and the glossary (LEARN-06)

- **D-29 Spec ids move to a "Design records" list** (decided autonomously).
  - A docs page names its records in frontmatter, for example `records: ["ADR-QD-099", "INV-QD-480"]`. An extended
    `docsSchema` validates them against `^(ADR|INV|BEH)-QD-\d{3}$`.
  - A `MarkdownContent` override renders a "Design records" list after the page's content. Each entry shows the id
    and its title, linked to its GitHub file or anchor. The titles come from:
    - `spec/decisions/index.yaml` for decisions;
    - the `## INV-QD-NNN: Title` headings in `spec/invariants.md` for invariants;
    - `spec/behaviors/*.md` for behaviours.
  - An unknown id fails the build.
  - Prose that cited an id as its reason now states the reason in words.
  - Today: 109 ADR and 5 INV references across 21 pages, 75 of them on Upgrading.

  *Why:* a reader learns from the sentence, a reviewer still finds the record, and a derived title cannot name the
  wrong decision.

- **D-30 `[spec-id-in-prose]`** (decided autonomously). Step 36 refuses an `ADR-QD-`, `INV-QD-`, `BEH-QD-` or `CCR-QD-`
  token in the prose of a built `/docs/` page outside the records list.
  - Code blocks are not prose, so an excerpt of real code keeps its comments.
  - Planted cases run first.

  *Why:* without a rule, the ids come back one page at a time.

- **D-31 Predecessor history moves into "Design note" asides** (decided autonomously).
  - Each passage about the predecessor library or the previous implementation becomes a short
    `:::note[Design note]`, placed after the teaching content of its section. Today such passages are on the
    evaluation, field-visibility, roles and promise pages, and twice on policy-adt.
  - Step 36 gains `[predecessor-in-prose]`. It refuses a closed list of phrases ("predecessor", "the previous
    implementation", tuned on the real build) on `/docs/` pages outside an aside titled "Design note". Planted cases
    run first.

  *Why:* the history is the "why". It stays for whoever wants it, but out of the sentence that teaches the current
  behaviour.

- **D-32 Glossary entries** (decided autonomously). Port, Obligation, Sink and Enforce versus report are added, each
  with a one-paragraph definition and a "See" link to its concept or package page. So is any term that the first-use
  table (D-33) needs and that has no entry.
  *Why:* LEARN-06 names these four, and a first-use link needs a target.

- **D-33 `[glossary-first-use]` is a gate** (decided autonomously). Step 35 gains the rule, over the built `/docs/`
  pages.
  - A closed table maps each term to its glossary anchor and its match forms. It covers every glossary entry, and is
    checked in both directions against the built glossary's headings.
  - For every term in the table, the first prose occurrence on a page must be a link to that entry.
  - Headings, code and existing links are not prose.
  - The glossary page and the term's own concept page are exempt.
  - The match forms are tuned on the real `dist/` (130's practice, with no allow-list), so an everyday use of a word is
    not read as the term.
  - Planted cases run first.

  *Why:* hand-editing is how the docs gathered 114 spec ids in prose. A link rule over the built pages is the only kind
  that stays true.

### Upgrading (LEARN-07, NPMD-02)

- **D-34 One unversioned page, split per version** (decided autonomously).
  - The page is `docs/reference/upgrading.mdx`, with the title and sidebar label "Upgrading".
  - It opens with a short "how to read this page".
  - Then come `## 0.13`, `## 0.12` and `## 0.11`, newest first. Each change is an `###` under its version. The
    unprefixed sections at the top of today's page are 0.11's.
  - The eight inbound links, on six pages, are updated to the new anchors. linkinator in step 35 already checks
    fragments.

  *Why:* one page is one place to search. The version belongs in the sections, not the title, so the title never goes
  stale.

- **D-35 A derived release status under each version** (decided autonomously).
  - `<ReleaseStatus version="0.13.0" />` sits right under each version heading.
  - It renders the unreleased notice when the version is newer than `facts.version`, and nothing otherwise.
  - Its wording matches the PageTitle notice ("… is not on npm yet. It ships in the next release …").
  - The release PR's version bump turns it off by itself.
  - Step 36's `[unreleased-notice]` gains the Upgrading page: the notice must sit under exactly the versions newer than
    `facts.version`.

  *Why:* the "unreleased" mark must flip with the release, not with an edit someone has to remember.

- **D-36 The NPMD-02 lines go** (decided autonomously). Two lines on Upgrading are replaced by links to the package
  pages, whose derived block shows the command once the package is released:
  - `pnpm add @qadi/effect-ui @qadi/core effect` (`upgrading.md:1938`);
  - `npx @qadi/cli tail …` (`upgrading.md:2771`).

  *Why:* 131 D-10 assigned exactly these lines to this phase.

- **D-37 The og digit fallback goes** (decided autonomously).
  - Once "Upgrading to 0.11" is renamed, no page title carries a digit. This was checked across the docs, the blog and
    the site pages.
  - `og-card.js` drops its site-card fallback and refuses a title with a digit, which fails the build.
  - `og-card.test.ts` gains a planted case.

  *Why:* 135 deferred this to here. Refusing keeps 135's rule that a card never bakes in a number, without a second
  path.

### Gate 14 on the shared pack-sandbox (LEARN-08)

- **D-38 One pack routine** (decided autonomously).
  - Gate 14 (`node scripts/check-package-install.mjs`) calls `packSandbox` from `scripts/lib/pack-sandbox.mjs` after
    its Check 0.
  - The sandbox moves into `.package-sandbox/`, a name the library's sandbox-name self-check already admits. The
    `.package-check/` line in `.gitignore` and the script's messages follow.
  - Where the library and gate 14 differ, gate 14's behaviour moves into the library, so both gates get it: the order
    dependencies are linked in (root first, then the package's own), `@types/react`, and extraction.
  - The library returns each package's packed manifest next to its directory, so Checks 1, 2 and 3/3b read it without
    a second read.
  - The library's "temporary copy" header goes.

  *Why:* 131 D-11 made the copy temporary until this phase, and the older, stricter consumer should define the routine.

- **D-39 Every v1.16 change to gate 14 survives** (decided autonomously). These run unchanged:
  - the `module.register` loader probes, so the probes still run on the 22.12.0 floor;
  - the bin-only filter (`isBinOnly`) in Checks 3 and 3b;
  - check 3l: the bin skip below the packed `engines.node` and on win32, the redis-hook self-check skipped along with
    it, and the `island-dist` checks;
  - checks 3c to 3k, and check 4.

  The proof: the gate's output before and after the move differs only in the sandbox path.
  *Why:* LEARN-08 is a refactor, so the gate must refuse exactly what it refused before.

- **D-40 No shared cache, and the dead branch goes** (decided autonomously).
  - Gates 14 and 29 still pack separately. 131 D-15 allows a HEAD-keyed cache only for measured pain, and a warm pack
    measured 7.11 s.
  - Step 29's `packed.reused` branch is removed, because the library never returns that field.

  *Why:* a shared cache would couple two steps by their order, and dead code reads like a feature.

### llms.txt (LEARN-09)

- **D-41 Use `starlight-llms-txt`, pinned exactly to 0.12.0** (decided autonomously).
  - It was released on 2026-09-15, 95 days ago, which is inside 133's rule of at least 14 days.
  - Its peers are `astro ^7.0.0` and `@astrojs/starlight >=0.41.0`; the installed versions are 7.3.5 and 0.42.10.
  - Its `@astrojs/mdx ^8.0.1` resolves to the installed 8.1.3, so no second copy is added.
  - It renders each docs entry and converts it to Markdown, so excerpts, tabs and install blocks appear as text.
  - It emits `/llms.txt`, `/llms-full.txt` and `/llms-small.txt` during `astro build`. The `404` page is excluded.

  *Why:* rendering MDX components to Markdown is not a few lines of code, and the plugin comes from Starlight's lead
  maintainer (npm author `delucis`, repository `delucis/starlight-llms-txt`), with 0.12.0 declaring the installed
  Astro and Starlight range.

- **D-42 What the page chrome says, llms.txt says too** (decided autonomously). `astro.config.mjs` derives the plugin's
  `details` from `readFacts`:
  - the "docs track main" line (`formatDocsBanner`);
  - the packages not yet on npm (`packages[].released`).

  The plugin does not render the banner or the PageTitle notice, because they are chrome.
  *Why:* an agent reading `llms-full.txt` must meet the same truth a human reader does.

- **D-43 llms.txt is gated** (decided autonomously).
  - Step 35 gains `[llms-txt]`, with planted cases:
    - all three files exist in `dist/`;
    - `llms.txt` lists every built docs page exactly once, and nothing that is not built;
    - `llms-full.txt` holds no raw MDX component tag.
  - Step 36 reads the three files as text, so a fact literal, an unpublished install command or a spec id there fails
    as it would on a page.

  *Why:* a generated file is only "from the docs" if something fails when it is not.

### Claude's Discretion
- The prose of every page, and the exact wording of titles and labels.
- The quickstart's printed lines, within D-08 to D-11: the same in both tabs, and the same on 0.12.0 and on HEAD.
  Verdict tags are safer than explanation text, which can change between versions.
- How the Effect tab prints (`Console.log` in the program or not) and how it runs the program.
- The new components' markup and styles, within DESIGN.md's tokens and Starlight's components. The new components
  are `PackageInstall`, `Excerpt`, `ReleaseStatus` and the Design records list.
- Two fallbacks, used only if a measurement shows the need:
  - if Starlight's nested synced tabs misbehave inside the quickstart's tabs, the install block's single-command form
    with a link to the package page;
  - if Expressive Code mishandles the `quickstart=` meta key, pairing the fences by their order inside the `TabItem`.
- The match forms of the glossary table, tuned on the real `dist/`.
- The region names, and which newsroom code each walkthrough step excerpts.
- The run check's timeout (30 or 60 s).
- The e2e coverage for the new pages. At least: the quickstart tabs switch by keyboard and both outputs show; an
  excerpt shows its GitHub link; the install tabs stay in sync across pages; the 0.13 notice shows on Upgrading.
- The plan and wave split. Specifics gives a suggested order.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- **`scripts/lib/website-facts.mjs`**
  - `readFacts(root)` returns `version`, `nodeFloor`, `applicationNodeFloors`, `effectPeer`, `packages[]`
    (`name`, `dir`, `effectPeer`, `released`), `coverage`, `gateCount` and `pendingChanges`.
  - Also provides `formatDocsBanner`, `workspaceRoot`, `peerRangeOf`, `floorOf` and `FACTS_SELF_CHECK`.
  - Read today: 0.12.0, `>=22.12.0`, `[">=22.19.0"]`, `^4.0.0`, 36, 178.
- **`scripts/lib/bin-only.mjs`** `isBinOnly`: a `bin` plus an `exports` map with no `"."`.
- **`scripts/lib/pack-sandbox.mjs`**
  - `packSandbox({ root, sandbox })` returns `{ modules, installed: [{ name, target, dir }], problems }`.
  - `sandboxRefusal` takes the name regex `^\.[a-z0-9]+(?:-[a-z0-9]+)*-(?:examples|sandbox)$`, for a direct child of
    root only.
  - `PACK_SANDBOX_SELF_CHECK` already admits `.package-sandbox`.
- **`scripts/check-package-install.mjs`** (gate 14, 4,578 lines).
  - Uses `SANDBOX = join(ROOT, ".package-check")`, which does not match the library's regex.
  - Its `installed` entries carry `source: manifest`.
  - The `module.register` hook is near line 955.
  - Check 3l's `nodeFloorOf` and `binSkipReason`.
- **`scripts/lib/extract-code-fences.mjs`**: `extractCodeFences` (the regex `^[ \t]*```(\w*)` captures only the
  language, so meta after it is free), `compileScratch` (`noEmit: true`, extends `tsconfig.react-base.json`),
  `compileFencedExamples` (exits the process), `PACKAGE_PATHS`.
- **`scripts/check-website-doc-examples.mjs`** (step 29). It runs, in order: the facts self-check, the landing-samples
  mirror check, `refuseRawDecisionReads`, the pack-sandbox self-check, `packSandbox` into `.website-doc-examples`, the
  planted src-only case, and `compileFencedExamples`. It also holds the dead `packed.reused` branch. It reads both
  `.md` and `.mdx`.
- **`scripts/lib/landing-samples.mjs`**: `mirrorRegions`, `compareLandingSamples` and
  `LANDING_SAMPLES_SELF_CHECK`. This is the region grammar D-14 generalises.
- **`scripts/lib/website-claims.mjs`** and `scripts/check-website-claims.mjs` (step 36).
  - The FAMILIES: the gate count, the package and released counts, pending changes, the version, pre-1.0, and Node
    forms.
  - `nodeLiteral(raw, { nodeFloor, applicationNodeFloors })`.
  - The presence rules `[docs-banner]` and `[unreleased-notice]` (`UNRELEASED_NOTICE`).
  - The preset evaluation (`scripts/lib/website-presets.mjs`).
- **`scripts/check-website-links.mjs`** with `scripts/lib/website-links.mjs` (`readBuiltPages`): step 35, linkinator
  with fragment checks, and `[orphan-page]`, which reads the sidebar from the built pages.
- **`scripts/lib/merge-gate.mjs`** `mergeGateSteps`: the 36-step expansion of `check`.
- **`apps/website/src/components/PageTitle.astro`**: the derived unreleased notice for `docs/packages/<dir>`
  (131 D-07).
- **`apps/website/src/route-middleware.ts`**: the docs banner and the og tags.
- **`apps/website/src/data/og-card.js`**: the digit fallback at line 42.
- **`apps/website/src/data/landing-content.js`**: `packageBase` and `proofBars(gateCount)`.
- **`apps/website/src/data/playground-presets.json`**: six presets: `editor-reads-title`, `anonymous-denied`,
  `unwired-resolver-denies`, `suspended-editor-refused`, `author-edits-own-draft`, `publish-needs-action`.
- **`apps/website/test/presets.test.ts`**: "encodes the hero's builders to presets 1 and 2's policy".
- **`packages/http/src/QadiHttpError.ts`**: `HTTP_STATUS_BY_CLASS` (`as const`: 403, 502, 500). From `@qadi/core`:
  `classifyEnforcementError`, `errorCode`, `toAccessDeniedPublic`.
- **Starlight 0.42.10** ships `@astrojs/mdx` 8.1.3 and `astro-expressive-code`. `Tabs`, `TabItem`, `Code` and `Aside`
  come from `@astrojs/starlight/components`.

### Established Patterns
- **The house gate skeleton** (129 to 135):
  - `[family]` prefixes;
  - a one-line pass summary;
  - planted self-checks before each real scan;
  - both-direction checks;
  - findings are fixed, never allow-listed;
  - patterns are tuned on the real `dist/`;
  - the built-site gates read `dist/` and never build.
- **Facts.** Facts reach pages through `readFacts` at build time, with no try/catch, so a missing source fails the
  build. They never reach the browser bundle through `landing-content.js`.
- **New dependencies** (133): the newest version must be at least 14 days old, and is pinned exactly.
- **Website code.** Data modules are `// @ts-check` JS. Website tests use vitest with `Effect.runPromise` (there is no
  `@effect/vitest` there).
- **Fence languages** (AGENTS.md §12): ` ```typescript ` and ` ```tsx ` are compiled; ` ```ts ` is an uncompiled
  fragment.
- **Gate numbers.** A gate number in prose names its command (§15).
- **Planning ids** (`[no-planning-id]`). No `D-NN` id goes in a comment or title in `packages/*`, `examples/*` or
  `features/`, so region names and code comments never cite these decisions.
- **`credential-on-argv`** (step 4) reads every `.md` and `.mdx` under `apps/website/src/content/docs/`. A `qadi`
  command in a new page takes credentials from `QADI_TOKEN` or `QADI_HEADERS`, never from a flag.
- **MDX.** No HTML comments; `{` and `<` in prose are escaped; components are imported per page.
- **DoD bookkeeping.** DoD rows are amended in place with a Revision bump and one CCR. A new check is a family inside
  an existing step.

### Integration Points
- **`apps/website/astro.config.mjs`**:
  - the `sidebar` block (Getting Started, explicit Concepts slugs in place of `autogenerate`, Guides, the "Upgrading"
    label);
  - the `starlight-llms-txt` plugin with `details` from facts;
  - the `MarkdownContent` override.
- **`apps/website/src/content.config.ts`**: `docsSchema({ extend })` for `records`.
- **New pages:**
  - `docs/index.mdx`, `docs/walkthrough.mdx`, `docs/guides/*.mdx|md`;
  - `docs/reference/upgrading.mdx`, which replaces `upgrading.md`;
  - 12 package overview pages renamed to `.mdx`.
- **New components:** `PackageInstall.astro`, `Excerpt.astro`, `ReleaseStatus.astro`, and the Design records list in
  the `MarkdownContent` override.
- **Region markers** in `examples/nextjs-newsroom/src/**` and `examples/http-advanced/*.ts`.
- **`tsconfig.test.json`**: `include` gains `examples/http-advanced/*.ts`.
- **The gates:**
  - `scripts/check-website-doc-examples.mjs` (step 29): `[quickstart-run]`, `[excerpt-region]`,
    `[uncompiled-program]`, `[package-page-opening]`, and the policy equality from D-08;
  - `scripts/lib/website-claims.mjs` and `check-website-claims.mjs` (step 36): `[gate-count-presence]`,
    `[unpublished-install]`, `[spec-id-in-prose]`, `[predecessor-in-prose]`, the keyed `nodeLiteral`, Upgrading in
    `[unreleased-notice]`, and reading the `llms*.txt` files;
  - `scripts/lib/website-links.mjs` and `check-website-links.mjs` (step 35): `[glossary-first-use]`,
    `[playground-preset-link]`, `[llms-txt]`.
- **`scripts/lib/website-facts.mjs`**: keyed `applicationNodeFloors`, `packages[].peers`, and the bin-only planted
  cases.
- **Gate 14:**
  - `scripts/lib/pack-sandbox.mjs` and `scripts/check-package-install.mjs`;
  - the `.package-check/` → `.package-sandbox/` line in `.gitignore`.
- **`apps/website/src/data/og-card.js`** and `apps/website/test/og-card.test.ts`.
- **`apps/website/src/pages/compare.astro`**: the migration links.
- **`apps/website/PRODUCT.md`** line 30.
- **`spec/process/definitions-of-done.md`**: rows 2, 14, 29, 30, 35 and 36, plus the Revision bump. The CCR goes in
  `spec/README.md`'s change table.
- **`apps/website/package.json`**: `starlight-llms-txt` `0.12.0`, an exact pin.

</code_context>

<specifics>
## Specific Ideas

- **Suggested plan order.** Gates come before copy, but each rule lands in the same plan as the content fixes it
  demands, so every commit keeps its steps green. Within a plan, the rule and its planted cases come first, then the
  real scan failing on the current content, then the fix.
  1. The baseline (D-01) and the three merge follow-ups (D-03 to D-05).
  2. Gate 14 on the pack-sandbox (D-38 to D-40). This is independent and can run in parallel with plan 1.
  3. The facts and component groundwork: `packages[].peers`, `PackageInstall`, the region parser and `Excerpt`,
     `ReleaseStatus`, and the `records` schema with its list.
  4. Package pages and install lines, with `[package-page-opening]` and `[unpublished-install]`.
  5. The quickstart and `[quickstart-run]`, with the one-off 0.12.0 run.
  6. The walkthrough, `[excerpt-region]`, and `http-advanced` in step 2.
  7. Sidebar order and the nine guides, with `[uncompiled-program]` and the error-handling status pin.
  8. Prose hygiene and the glossary: records, design notes, the four entries, `[glossary-first-use]`.
  9. Upgrading, the rest of NPMD-02, and the og digit refusal.
  10. llms.txt.
  11. The final full run and the DoD/CCR bookkeeping (D-06).
- **Measured during this discussion:**
  - Type stripping: Node 22.12.0 runs `node --experimental-strip-types q.mts` (with an `ExperimentalWarning`) and fails
    on `node q.mts`. Node 22.18.0 and 26.13.0 run both. This machine has nvm builds from 22.12.0 to 22.23.5 for
    checking the floor.
  - `npm view starlight-llms-txt@0.12.0`: peers `astro ^7.0.0` and `@astrojs/starlight >=0.41.0`. Its dependencies
    include `@astrojs/mdx ^8.0.1`, `rehype-remark`, `remark-gfm` and `hast-util-select`.
  - `tsc -p examples/http-advanced/tsconfig.json --noEmit` exits 0, resolving `@qadi/*` to `src` through
    `tsconfig.base.json` `paths`. No step compiles it.
  - Docs fences today: 122 ` ```ts `, of which 55 hold imports (32 on Upgrading; 3 on matchers; 2 each on
    enforcement, evaluation, roles, tokens-permissions, audit/capabilities and core/services; 1 each on 8 more pages).
    Also 158 ` ```typescript ` and 13 ` ```tsx `.
  - The only Node floor statements for the CLI are `cli.md:30` and `upgrading.md:2767`.
  - The only page title with a digit is "Upgrading to 0.11". The site pages, the blog and the docs have no other.
  - The eight inbound links into Upgrading are on six pages: `react/hydration.md` (twice),
    `decision-lifecycle.md`, `audit/capabilities.md` (twice), `rule-tables.md`, `devtools.md` and `devtools-ui.md`.
  - Install lines today:
    - `index.md:14`, `http.md:13`, `predicate-prisma.md:10`, `predicate-sql.md:11`, `react/index.md:11`,
      `testing.md:15`, `promise.md:10`;
    - `devtools-ui.md:15` and `cli.md:16` and `:25`, which are unreleased and would 404;
    - `upgrading.md:1938` and `:2771`.
  - `devtools-ui`'s peers: `@qadi/effect-ui` and `@qadi/react` (`workspace:^`, optional), effect
    (`catalog:peerUi`, `~4.2.0`), and `react`/`react-dom` (`>=19.2.4`).
- **A throwaway Next config.** It can import the real `playwright.config.ts` and override only the two ports and
  origins. Its header says "A run on other ports changes `startPort` and `devPort` and nothing else; no spec names an
  origin."
- **Quickstart tone.** No `declare const` in either tab: the research's truth catch was exactly "Quickstart with
  `declare const loadDocument` — cannot run". The document loader is a real in-memory value in the program.

</specifics>

<deferred>
## Deferred Ideas

- Versioned docs at 1.0 (FUT-01).
- A compile of the doc examples against the packages on npm (FUT-03). The quickstart's 0.12.0 run stays a one-off
  (D-11).
- The devtools showcase: guides for `@qadi/devtools-ui` and `@qadi/cli`, and a `qadi devtools` walkthrough
  (Phase 137).
- A HEAD-keyed pack cache shared by gates 14 and 29 (131 D-15), only if a measurement shows pain.
- Running every package page's minimal example. Only the quickstart is executed; the others are compiled.
- Glossary hover cards. First-use links are plain links.
- Tenant hierarchies as a library feature. The multi-tenancy guide shows the wiring.
- Per-package `llms.txt` sets, and a `<link rel="alternate">` to `llms.txt` from each page.
- Extending `refuseRawDecisionReads` to `@qadi/promise`, only if a fence that imports only the facade ever appears
  (D-12).
- The whole website e2e suite in Firefox and WebKit (135's deferral stands).

</deferred>
