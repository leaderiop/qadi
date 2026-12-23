# Phase 137: Devtools showcase - Context

**Gathered:** 2026-12-23
**Status:** Ready for planning
**Mode:** autonomous. Every decision below was decided autonomously, on a reading of the code and one browser spike.

<domain>
## Phase boundary

One docs page tells four debugging stories with real captures of the dock in `examples/nextjs-newsroom` (DEVX-01). The landing
links to it and the devtools package page opens with one story (DEVX-02). Every feature the page names exists and works.
The spike found two dock bugs and several false statements in the example that these stories would run into; fixing them is in scope.
</domain>

<spike>
## What the spike established (2026-12-23, `next dev` on port 3298)

Candidate captures and scripts: `.scratch/v117-kit/137/` (git-ignored, throwaway).

- Browse `http://localhost:<port>`, not `127.0.0.1`. The dock goes `right` at a set width through its preferences key.
- A 720px panel reads well in the docs column and is too small on a 360px screen; a 480px panel looked
  readable there, but its labels render at 7.6px, so the UI-SPEC uses a 360px panel (412px for the Log pair).
- Ids, milliseconds and log counts vary between runs. The words did not, in the runs repeated.
- `next dev`'s own overlay covers the dock's corner, so those controls are pressed by keyboard.
- **Bug A**, `packages/devtools/src/model/WhyNotRun.ts:84`: "Evaluate all branches" calibrates on the verdict only. On an embargo
  denial the deny row short-circuits, the replay has no permissions, calibration passes, and the panel says
  "denied: article:publish" of a subject who holds it.
- **Bug B**, `packages/devtools/src/model/Simulation.ts` (`clockLayer`): "Deterministic clock" provides a `TestClock` nothing advances,
  so a Slow or Timeout fault never finishes and Run stays disabled until a reload.
- False in the example: `app/edge/divergent/page.tsx:67-71` and `README.md:3-4` (both halves in one Log), `src/client/Divergent.tsx:77-80`
  (an outdated "known discrepancy"), `src/domain/policies.ts:96` ("legal has not signed it off" tests whether this subject reviewed it),
  `src/server/ports.ts:77` (says an article fails the embargo row; its embargo is lifted).
</spike>

<decisions>
## Decisions

### Dock bugs, fixed first
- **D-01:** Both bugs are fixed in `packages/devtools` before any capture, each from a failing test, with its spec, changeset and
  mutation floor kept in step. They ship in 0.13.0 otherwise.
- **D-02 (bug A):** The panel never states a denial that rests on a field the record does not carry. A leaf whose answer depends on an
  unseeded field reads as not measured, names the field, and says it is the reviewer's to supply. Once supplied, it is evaluated.
  The heading and the "requirements away" count follow the same rule and account for a blocking deny row.
- **D-03 (bug B):** A simulation under the deterministic clock always finishes: virtual time advances to the next timer, so Slow shows
  its exact virtual duration and Timeout its typed error, without real waiting. Use Effect's own `TestClock`. Changing the clock, the
  fault or the policy always leaves Run usable. The same holds in every caller of `clockLayer`.
- **D-04:** The calibration refusal that reads "gave Deny where the record says Deny" says instead what differs.
- **D-05:** The Log calling a catalogued policy "inline" is recorded as deferred: it is a feature of record labelling, not a false step
  in a story.

### The example made true
- **D-06:** `devtoolsServer` is handed `services: ports`, so the Services tab lists the real ports.
- **D-07:** The dock gets the page's own client log through a client component (`source={clientLog}`), so a server and browser pair
  appears in one Log with "differs". This makes the divergent page's claim true.
- **D-08:** The false statements the spike lists are corrected, and the review row's label says what it tests.

### The stories
- **D-09 (why denied):** Yasmine is refused publishing `the-tender`; Hakim opens the row on Why not. The blocker is the embargo, and
  Verify remedies says the permission does not suffice. A short second example, the source contact, shows a remedy verified as sufficient.
- **D-10 (which port):** Captioned as a rehearsal: the failure is one the reader arms with Show port faults. Fail is the main capture,
  because it shows that an outage is an error and not a denial. A real port call in Trace, and the Services tab, show the healthy side.
- **D-11 (server versus hydration):** `/edge/divergent`: the Guards tab's hydration block and the Log pair with "differs". Any count a
  development-only double run inflates is explained truthfully or not quoted; the plan establishes the cause first.
- **D-12 (different subject):** Replay in simulator on the `night-shift` read with the Editor role, then ALLOW, with the panel's own
  warning about data the record does not carry. The Sandbox is named as the tool for viewing the whole page as someone else.
- **D-13:** Each story says who, where and which controls, in order, so a reader can repeat it, and which parts need a development build.

### Captures
- **D-14:** PNG sources live with the site, are served through `astro:assets` as WebP with intrinsic size and lazy loading, and never
  carry a personal path, token or email. Each story has a wide crop and a narrow crop, chosen by viewport with `<picture>`.
- **D-15:** The dock is captured in the dark theme if its contrast holds, since the site is dark only; the UI-SPEC decides on sight.
- **D-16:** One Playwright spec under the example's `e2e/dev/` walks all four stories and asserts every quoted word on each run. It
  writes images only when asked through an environment variable. It runs inside the existing step 15
  (`pnpm --filter @qadi/example-nextjs check`), so the merge gate gains no step.
- **D-17:** A manifest records for each image its story, quoted words, command, commit and date. Step 36
  (`node scripts/check-website-claims.mjs`) fails when a quoted word is not in the
  source its row names (a dock text module, core, or the example's own file), an image has no manifest row, or a row has
  no image or page. Each rule plants a violation on every run, as the others do. Pixels are never compared.
- **D-18:** Every image has alt text that says what it shows, and the prose carries every fact, so the page works without images.
  The gate refuses a docs image with no alt text.
- **D-19:** The page has an image weight budget, measured on the built files and enforced where the site's other budgets are.

### Placement
- **D-20:** The page is `docs/devtools-showcase`, in Getting Started after "The example app". The landing links to it under
  `#architecture`, within the recorded height headroom. No landing card, footer or header entry changes.
  - **Amended 2026-12-23 (decided autonomously):** measured again, the landing is 13,166px on a phone (Firefox) before the link, so
    neither form of the link fits. The ceiling's own rule says spacing gives way before copy (`landing-budget.spec.ts`), so on phones
    each `.landing-section`'s bottom padding goes from 32px to 16px, about 160px over ten sections, and the block link goes in as the
    UI-SPEC draws it. No copy, card, section or desktop spacing changes, and the ceiling does not move.
- **D-21:** `packages/devtools.mdx` opens with the "why denied" story as its first `##`, before the server call, and links to the
  full page. The walkthrough links to it too.
- **D-22:** No test expectation from before this phase changes. If one must, the owner is asked once, first.
  - **Owner's answer (2026-12-23): Approve.** Asked once, through AskUserQuestion, for these three lines and no others:
    1. `packages/devtools-ui/test/dock/WhyNotPanel.test.ts:70`, `expect(byId(dock, "qadi-whynot-unmeasured")).toBeNull();` becomes one
       branch listed there.
    2. `packages/devtools-ui/test/dock/WhyNotPanel.test.ts:71`, `expect(branchLines(dock, "qadi-whynot-measured").length).toBe(2);`
       becomes `1`.
    3. `examples/plain-page/e2e/journeys/inspector.spec.ts:158`, the focused heading is `qadi-whynot-unmeasured`'s, not
       `qadi-whynot-measured`'s.

### Gap closure (after the code and visual reviews, 2026-12-23)
Source: `137-REVIEW.md` and `137-UI-REVIEW.md`. Each finding was reproduced against the built packages, and each fix below was
tried in a scratch copy with the packages' own suites before it was planned. All of these are decided autonomously, except
where D-34 says the owner was asked.

- **D-23 (CR-01):** A remedy's result is judged by what its own run read. `RemedyResult` gains a fourth member,
  `RestsOnUnsupplied { verdict, fields }`: the run answered `verdict`, and that answer rests on fields the record does not carry.
  It is neither "verified" nor "does not suffice".
  - Supply is judged on the input **before** the edit. Only the exact requirement the edit satisfies is exempt.
  - An answer rests on a leaf only when that leaf decided it: under a denied `allOf` the surest denied part, under an allowed `anyOf`
    the surest allowed part, in a table the row that decided and the rows of the other effect that come before it. So a deny row
    or a negation that decided on the record's own data still reads "does not suffice".
  - A leaf the recorded decision asked and answered the same way needs no supply.
  - The dock, `qadi explain`, its `--json`, the MCP answer, the announcement's counts and the sort order all carry it. Order:
    verified, would allow, still denied but uncertain, does not suffice, could not verify.
- **D-24 (CR-02):** A blocker leads only when it holds every listed branch. A deny row holds a branch when its table is on the
  branch's path to the root, or is a part of the branch, and the row wins there under that table's own combining. Otherwise the
  closest open branch leads, as before this phase, and the summary says how many more are blocked.
  - Each branch says what holds it (`WhyNotBranch.blockedBy`). Measured branches still come first, then open ones before blocked.
  - The rule looks through nested alternatives, at any depth. A part with alternatives (an `anyOf`, a table's permit rows) is held
    when every one of them is held, and open when any is open. So
    `allOf([reader, anyOf([allOf([not(banned), editor]), allOf([not(banned), author])])])`, denied for a banned editor-author, still
    leads with the negation. A negation is never looked into.
  - A part with no open alternative that hides a negation or a deny row nobody asked is not known to be held. That negation or row
    joins the branch's `neverAsked`, so the branch is not called measured, and "Evaluate all branches" runs it.
  - After "Evaluate all branches" the same rule reads the decision's tree with the new answers in it, so a negation that turns out to
    hold joins `blockedBy`.
  - When every branch is held, the summary names a blocker and states no distance: "Without it, 1 branch could have allowed." What a
    branch still lacks behind a blocker was often never asked, and the generated questions found "it is 1 requirement away" false
    there. "None was fully measured by this decision" is still said when it is so.
  - A deny row over a branch that was never asked is named as `never asked: the deny row …`, inside `neverAsked`, and that
    branch is not called measured.
  - A deny row that wins over no permit row blocks nothing, so it is no longer listed under `blocked by`.
  - The guard popover and who-can read the same branch. A who-can row says when its closest branch is blocked.
- **D-25 (CR-02, where the rule lives):** `@qadi/core`'s `AlignedNode` gains `precedence`: where a row stands in the order its
  table's rows win. Core already owns that order (`rulesDecisiveEffect`), so devtools reads it from `foldAligned` and holds no copy.
  The walk reads `InspectNode`s, so `POLICY_WALK_BUDGET` gets no new row and no new count.
- **D-26 (CR-03):** Under a `Live` or `Snapshot` source a custom predicate needs the subject's roles, permissions and attributes
  supplied. Under `Fixtures` it is answered by its default, as before, and stays not measured.
- **D-27 (WR-01):** A record that was never compared says so. `NotCalibrated.difference` is `{ _tag: "Differs" | "NotCompared", sentence }`.
  `NotCompared` reads "This record was redacted, so it was not compared: …" and its fix names keeping the resource (`--redact` for
  the MCP), not supplying fields. It is carried whichever verdicts the two runs gave.
- **D-28 (WR-02):** "What differs" names the first differing node by its label and path, with both readings, then counts the
  others. `Replay.ts`'s own summary keeps its words, because tests from before this phase pin them.
- **D-29 (IN-05, IN-06):** Choosing another source ends a run in flight and keeps a finished result. A field listed and left empty
  shows `none`, because an emptied list is an answer. The `takes` cell of the trace table does not wrap (visual finding 13).
- **D-30 (visual finding 1):** A tenth capture, `dock-log`: the open dock with its Log, in "Before you start", wide and narrow. Its
  narrow panel is 412px like `pair-differs`, with the same recorded exception for small labels.
- **D-31 (visual findings 2, 3, 11):** `hydration-counts` starts at the `Hydration` heading. `port-wired` lists the same calls in both
  crops; if that cannot be made stable, the page's words change instead. `pair-differs` ends at its last row's bottom border. All
  twenty files are retaken once, in one run, after every dock change.
- **D-32 (visual findings 4 to 10, 15):** The page and the landing link say what the review asks, in the words the fixed dock shows.
- **D-33 (accepted, with the reason):**
  - Finding 12, the tab strip's fade in two narrow crops: it is the dock's own cue that more tabs scroll, so a crop without it would
    show a dock no reader has.
  - Finding 14, alt text touching the frame when images are blocked: padding would shrink every image, and the contract asks for none.
  - Findings 16 to 18 are older than this phase and outside the showcase.
  - IN-03, a capture's commit may not be on `main` after a squash merge: GitHub keeps a pull request's commits reachable through its
    `refs/pull` ref.
- **D-34 (expectations from before this phase):** D-23 changes eight expectations: seven values in
  `packages/devtools/test/model/WhyNotRemedies.test.ts` and one type pin in `packages/devtools/test/surface.tst.ts`. D-24 to D-29 change
  none. With these eight changed and this phase's own tests set aside, a scratch copy of the fixes passes all twelve packages' suites,
  the type check of the tests, the type tests, the acceptance suite and the examples' unit tests. It lacks one fix, D-28's naming of the
  first differing node, whose words only this phase's tests pin. The browser specs were read against it, not run.
  The eight change only after the owner's answer is recorded here.
  In `WhyNotRemedies.test.ts`:
  - `:117` `["single", undefined, "with role editor", "DoesNotSuffice"],` becomes `"RestsOnUnsupplied"`.
  - `:123` `[undefined, "Deny", "Deny"],` becomes `[undefined, undefined, "Deny"],`.
  - `:161` `["single", undefined, "with role editor", "DoesNotSuffice"],` becomes `"RestsOnUnsupplied"`.
  - `:243` `["combined", 1, "with role editor", "DoesNotSuffice"],` becomes `"RestsOnUnsupplied"`.
  - `:244` `["single", undefined, "with role editor", "DoesNotSuffice"],` becomes `"RestsOnUnsupplied"`.
  - `:247` `["combined", 1, "with role editor", "VerifiedAllow"],` becomes `"RestsOnUnsupplied"`.
  - `:248` `["single", undefined, "with role editor", "VerifiedAllow"],` becomes `"RestsOnUnsupplied"`.

  In `surface.tst.ts`:
  - `:1227` `expect<RemedyResult["_tag"]>().type.toBe<"VerifiedAllow" | "DoesNotSuffice" | "CouldNotVerify">();` becomes
    `…toBe<"VerifiedAllow" | "RestsOnUnsupplied" | "DoesNotSuffice" | "CouldNotVerify">();`, and that test's title (`:1226`) names the
    fourth result: "a remedy's result is a verified allow, a verdict that rests on what the record does not carry, one that does not
    suffice, or a run that failed (DVEXP-01, ADR-QD-246)".
  - **Owner's answer:** approved on 2026-12-23 for exactly these eight expectations (with the title on `surface.tst.ts:1226`). It covers
    no other expectation.
- **D-35 (left by plan 12, decided autonomously, for plan 14):** D-24 holds for every reader. The MCP's `who_can` says when a row's
  closest branch is blocked, as the dock and the CLI do. Branches past `WHY_NOT_BRANCH_BOUND` are never counted as ones that could have
  allowed when they are blocked: the summary counts open and blocked branches over the whole list, before the bound cuts it.
- **D-36 (second review, decided autonomously; plan 18, before the captures):** `137-REVIEW-2.md` is closed before plan 16 runs.
  - **CR-04:** under a live or snapshot source, the relationship, event or signature a remedy adds is answered before the source's own
    port, and every other question passes through. The remedy is then really run, not hedged.
  - **CR-05:** listing a resolver attribute never makes the subject's own attributes known; both are needed, as under a live source.
  - **CR-06:** "with role X" adds the name only, and what the host's role brings is not known here. So a result that a permission or a
    role brought by X could turn is not certain, whatever the form lists, and the line says that is why. The label stays. Hedging was
    chosen over a "name only" label because a reader grants the role, not its name.
  - **WR-04 to WR-08:** fixed as the review proposes. IN-08: the README says how to take the answer back; no new control.
  - The soundness property's world gains what it lacked: roles that carry permissions and inherit roles, attributes the subject owns
    beside resolver attributes, all three sources, and forms that list some fields. It must fail on the code as it stands first.
- **D-37 (found while planning plan 18, decided autonomously):** the class had two more members, both in every source. The widened property
  and one hand-made case each show them on today's code.
  - **An added relationship may make others true.** A store may answer `viewer` from an `owner` edge. So after "with relationship owner" a
    relationship requirement that still denies is not certain. One that allows is, because a relationship only adds.
  - **A custom predicate may read a store the added row is not in.** So once the edit adds a relationship, an event or a signature, an
    answer a custom predicate could turn is not certain.
  - `RestsOnUnsupplied` says which of these it is in a second list, `beyond`: `"RoleGrants" | "DerivedRelationships" | "PredicateInputs"`.
    `fields` keeps naming only what a reader could supply. The union is closed, and it is empty when the fields are the only reason.
  - Under a live or snapshot source a row typed in the form was never read, so it no longer hides a remedy as "already met".
  - **Stated limit:** events and signatures are facts on file, so one that is added proves only itself. A host store that computes any
    answer from the subject's roles is asked as it stands. The spec and the README say so.
  - **Expectations from before this phase that change: none.** A scratch copy of the whole fix passes every package's suite, the type check of
    the tests, both type-test passes, the acceptance suite and the examples' type checks and unit tests, except the two cases of the
    Next.js example's `SandboxBundle.test.ts`, which need a production build the scratch copy has not got. The remedy browser specs were
    read, not run: each one's "verified" line is a single requirement its own edit meets, and each "does not suffice" follows a permission.
</decisions>

<deferred>
## Deferred
- Naming catalogued policies in the Log (D-05).
- A slow port in the example's real traffic.
- Video or animated captures.
</deferred>
