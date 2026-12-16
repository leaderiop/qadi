# Phase 128: Verification - Context

**Gathered:** 2026-12-14
**Status:** Ready for planning
**Mode:** smart discuss. Every grey area was decided autonomously (`/gsd-autonomous`). The owner's standing rule:
- decide, and prefer the complete and clean option ("the most clean solution, not the simplest");
- breaking changes are fine, because nothing is released;
- closed unions over widening, and no `Record<string, unknown>`;
- Effect-native modules from the installed `effect@4.2.0` first, and named;
- no `node:*` and no `process.env` in `packages/*/src`;
- never release or publish.

Each decision records what was rejected. Items marked "flagged for the owner" are decided here only as the default and are
NOT approved by this file: they are listed together at the end of `<specifics>`.

**No threat model.** This phase adds no trust-boundary surface. Everything it builds is verification (Playwright journeys,
axe scans, a benchmark harness), example server code that stands in for a host (the plain page's preview middleware), a
house-style rule, documentation, and accessibility and styling fixes inside the island's own shadow roots. No library route,
codec, decode site, credential path, storage key or import condition is added or widened. The one new input, the fixture
cookie the plain page's preview reads (D-03), is example code under Node that is never packed or published, and it only
chooses which deterministic records a test page is served. If a plan finds it must add a decode site, a route, an
import-condition branch or a storage key, it stops and a threat model is written first.

Ids reserved for this phase with `scripts/next-id.mjs` on 2026-12-14:
- ADR-QD-251;
- INV-QD-517 to INV-QD-519;
- BEH-QD-1076 to BEH-QD-1079.

No CCR was reserved; the planner reserves one each time a spec document changes. This file contains no id that is not
reserved: no `-NEXT` placeholder, and no phase decision id outside this file's own decision list.

<domain>
## Phase Boundary

Every claim of phases 120 to 127 is exercised in a real browser by keyboard, is accessible, is fast on a large feed, is
reviewed, and is documented. Requirements: DVVER-01, DVVER-02, DVVER-03, DVVER-04, DVVER-05.

In the phase:
- **Keyboard journeys (DVVER-01).** Playwright journeys reach every tab of the dock, and every sub-view, popover and
  control a tab holds, by keyboard alone, on a 5,000-record backlog, in a development and a production build. They run in
  `pnpm check` through the existing `pnpm example` step, with the DoD table edited in the same change (gate 11,
  `node scripts/check-dod-table.mjs`).
- **Axe in the shadow roots (DVVER-02).** Zero violations at WCAG 2.0, 2.1 and 2.2 A and AA inside every root the island
  draws (the dock, the lens overlay, the sandbox banner), in every state the journeys reach, in both schemes and both builds.
- **The large-feed benchmark (DVVER-03).** The ADR-QD-242 spike harness, rebuilt as a permanent harness under `pnpm bench`,
  judged by criteria pre-registered in ADR-QD-251 before any harness code exists.
- **The UI review (DVVER-04).** One `/gsd-ui-review` pass over the whole dock with screenshots, starting from a ledger of
  every finding the phase 122 to 127 reviews left open, each fixed or recorded.
- **Documentation (DVVER-05).** Website pages for the presets, the island, the CLI and the MCP server; `spec/devtools-spec/`,
  `spec/behaviors/28-devtools-screens.md` (with 36 to 41) and the devtools ADRs reconciled with what shipped.
- **The accessibility defects the journeys and the carried items name**: forced colours, one description carrier, reflow at
  narrow widths and the focus on open (BEH-QD-1076 to BEH-QD-1079).

Not in this phase:
- any new feature, route, public name or option (the surface compare at the end equals 127's end state, D-32);
- a Firefox or WebKit project (D-10);
- a TUI or a richer terminal layout (`qadi tail` padding is recorded, D-24);
- deferred to v2 as before: DVV2-01 (MCP over HTTP), DVV2-02 (a view-as server route), DVV2-03 (server pin storage).

Already settled, cited and not re-decided:
- **The renderer is React in an open shadow root** (ADR-QD-242). A closed root is out of scope (REQUIREMENTS "Out of
  Scope": it breaks Playwright, axe and the lens).
- **Which mount a host gets is the `#mount` condition**: eager under `development`, on demand everywhere else, loading only
  after the diagnostics route's exact 200 (123 D-11, D-12). `#sandbox`, `#timeTravel` and `#joins` resolve to their live
  modules only under `development` (126 D-22, 124 D-20, 127 D-36), so a production journey sees the Sandbox tab's one
  sentence and no fault control.
- **The plain page is the strict-policy host** (`style-src 'self'`, a hostile stylesheet, 123 D-14). Its header is never
  relaxed to make a page pass.
- **Axe accepts an `incomplete` result only by row or by measured geometry** (`examples/plain-page/e2e/a11y.spec.ts`,
  `INCOMPLETE_ACCEPTED` and the scroll-edge rule, owner decision 2026-12-10 "Check by position").
- **`pnpm bench` is not a gate** (ADR-QD-034, `spec/process/definitions-of-done.md`): a timing threshold on a shared runner
  fails for reasons unrelated to the change. A reader's self-test is the gate (steps 32 and 34).
- **Ports.** Plain page 3231; Effect UI newsroom 3221 and 3222; Next newsroom 3211 and 3212, which the owner's ssh tunnel
  also uses: never kill either, and any plan that runs Next's e2e here runs it from a throwaway copy on 3299 and 3298 that is
  never committed.
- **A changed existing expectation (RED, characterisation, value or type pin) needs one owner approval first, even in
  autonomous mode** (120 D-24, 122 D-39). Phase 126's standing approval 8 (an additive closed-union pin that weakens
  nothing) is not carried over; changing how a spec waits is mechanics, not an expectation (D-04).

</domain>

<decisions>
## Implementation Decisions

All decisions below were made autonomously on 2026-12-14 under the owner's standing instruction (see the Mode line).

### Area 1: The journeys and the builds (DVVER-01)

- **D-01 — The plain page is the journey host; the newsrooms carry what only their hosts have.** (decided autonomously)
  - **The plain page** runs the every-tab keyboard journeys in both builds. It mounts through `mountDevtools` directly, under
    the strict style policy and the hostile stylesheet, and its preview already stands in for the devtools routes. The island
    is one mount whatever the host (`test/host-kinds/HostKinds.test.tsx` shows the three host kinds leave the same mount
    record), so one host covers the dock and the others cover their wrappers.
  - **The Effect UI newsroom** carries the Effect UI–only claims, in both of its projects: the time-travel pause by keyboard
    (DVEXP-06), the "caused by Command" join (DVJOIN-02), and one cross-host journey that opens every tab once through
    `devtoolsMount` with axe at each, so `effect/ui`'s development checks run with the dock mounted (the roadmap note).
  - **The CLI-served page** (`qadi devtools`) gets axe and a keyboard pass in `cli-devtools.spec.ts` (127's deferral).
  - **The Next newsroom** gets no new spec (D-08).
  - Rejected: running every journey in every host (three times the gate's browser time for one shared island); the
    Effect UI newsroom as the only host (its log capacity is 500, and its records are not deterministic per test).

- **D-02 — The plain page gains a development build and project.** (decided autonomously)
  - `pnpm build:dev` builds with `vite build --mode development --outDir dist-dev` and explicit `resolve.conditions` that
    include `development`, because `#mount`, `#sandbox`, `#timeTravel` and `#joins` are package `imports` conditions and a
    `NODE_ENV` define does not reach them (the ADR-QD-242 harness note).
  - A second preview on **3232** serves `dist-dev` under the same policy and the same middleware. `playwright.config.ts`
    gains a `development` project (its own `baseURL`, `testMatch` of the journeys shared by both projects) beside
    `chromium`, renamed `production` so a report says which build failed.
  - The production bundle sentinel stays (`check-bundle-sentinel.mjs dist`), and the development bundle is checked the
    other way: it must carry the sandbox's live marker, so a development project that silently served the production
    modules fails.
  - Rejected: a second example for development (two copies of the hostile page drift); `vite dev` (a dev server transforms
    per request and is not what a host ships).

- **D-03 — The 5,000-record backlog arrives over the real stream, from a per-test fixture.** (decided autonomously)
  - **The fixture.** A test sets one cookie, `qadi-fixture`, naming its namespace, the backlog size and a seed. The
    preview's `/api/__decisions` route then serves that backlog through the real wire encoding (the same encoder a
    `devtoolsServer` stream uses), then `synced`, and holds the stream open, as the real route does. Without the cookie the
    route answers exactly as today (no record, one `synced` frame), so no existing spec changes.
  - **Deterministic.** Record `i` of a namespace and seed is the same record on every run (the generator follows
    `packages/devtools/bench/Backlog.bench.ts`: a seeded mulberry32, one in ten records the second environment's copy, 2%
    obligation records). Evaluation ids and subject ids carry the namespace, so an assertion can name a row without
    counting the page's other records.
  - **Namespaced per test.** A Playwright fixture (`test.extend`) derives the namespace from the test's id and sets the
    cookie; every journey takes it. Playwright already isolates storage per context, so pins and preferences do not leak
    between tests; the namespace keeps a test's rows its own. In the Effect UI newsroom, whose server log all tests share,
    a journey names its rows by the article and persona its own actions use, as its specs already do (`listing.ts`'s
    per-spec drafts).
  - The in-page records the page already merges (40 decisions and a pair) stay, so the expected row count is the
    backlog plus 42.
  - Rejected: generating the backlog in the page with `sourceFromRecords` (it never touches the stream decode or the
    per-frame batching a real backlog does); one shared backlog for all tests (an assertion on one test's rows would depend
    on test order).

- **D-04 — Waits are named states; `networkidle` and fixed sleeps are refused by a house-style rule.** (decided
  autonomously)
  - **Named wait states.** Each example's e2e support module exports the states a spec may wait for, each a function over a
    `Page` that resolves when the page shows it: the backlog loaded (`aria-rowcount` equals the expected count), the
    stream connected (the status strip's connection sentence from `dockText`), a tab shown, a run finished (its
    announcement), the lens on, the dock dormant. A spec waits only through these or through `expect(...).toBe…` web-first
    assertions.
  - **An absence window is one named helper.** "Nothing is fetched after a 403" needs time to pass. Each example has one
    `quietFor(page, millis, reason)` helper (the Effect UI newsroom's `decideQuiet.ts` is the model), and it holds the
    example's only `waitForTimeout`.
  - **The rule.** A new syntax-tree rule, `e2e-waits`, in `scripts/check-house-style.mjs`, reads `examples/*/e2e/**`:
    - it refuses the string `networkidle` in any form, and any `waitForTimeout` outside the one helper, which is counted
      per file in `E2E_QUIET_BUDGET`, checked in both directions with an AGENTS.md section 6 table;
    - it refuses a `playwright*.config.ts` under `examples/` whose `retries` is not the literal `0`, or that sets
      `retries` per project or through `test.describe.configure`;
    - it plants a violation of each form into a scratch copy on every run and requires each to be refused.
  - **Migration.** The 32 existing call sites (`networkidle` and `waitForTimeout` across the three examples' specs; a 33rd
    match is `decideQuiet.ts`'s doc comment, which a syntax-tree rule does not read) move to named
    states. This changes how a spec waits, not what it asserts, so no expectation changes. Next's specs are run from the
    3299/3298 copy. Flagged for the owner as information (item 1).
  - Rejected: a lint comment convention (not enforced); keeping `networkidle` where no stream is open (the dock opens one on
    every page that mounts it, and a rule with exceptions by page is not checkable).

- **D-05 — What the journeys cover.** (decided autonomously)
  - **Every tab, by keyboard only**, in `TAB_ORDER` (`log`, `inspector`, `changes`, `policies`, `roles`, `services`,
    `simulator`, `pins`, `access`, `sandbox`, `questions` labelled Guards), reached by Tab from the page, the toggle chord
    and the tablist's arrow keys; within each tab every control the UI-SPECs list for it, operated with Enter, Space,
    arrows, Home, End and Escape. A pointer is never used, and a journey fails if a step needs one.
  - **Inside tabs**: the Log grid's roving focus to the last of 5,042 rows (End, PageDown) with `aria-rowindex` read back;
    the Inspector's five sub-views (`whyNot`, `explanation`, `trace`, `rawJson`, `test`), the sequence toggle and the copy
    actions; the point buttons and the Changes list; the Policies explorer, the diff and replay with Stop; Pins with an
    expectation and the tally; the Access matrix grid's keys and who-can; in development the Sandbox's enter and leave, a
    fault armed and reset, and the banner; the lens, the pick popover's order on a linked gate (125 ledger row 3), and
    Escape's focus return.
  - **Focus is always visible and never lost**: after every step the journey reads `shadowRoot.activeElement` and its
    computed outline (at least 2 px, the ADR-QD-242 C4 measure), and a step that leaves focus on the host or nowhere fails.
  - **Under every journey**, a `securitypolicyviolation` listener and the console are read: zero violations and zero errors,
    in both builds (123 D-14's re-assertion).
  - **Widths**: the same tab pass at a 320 px viewport (the 400% zoom reflow width of a 1,280 px window) and with the 280 px
    side dock (D-15).
  - **The host modal**: with a host `<dialog>` open through `showModal()`, the recorded platform behaviour holds in both
    builds (the dock is inert, closing the dialog restores it, ADR-QD-242 "Host modals"). This closes the 125 and 126
    `showModal()` rows as accepted and re-pinned, not changed.
  - **Production differences are asserted, not skipped**: the Sandbox tab's one sentence and no fault control; the routes a
    production preset does not mount read as their absence sentences.

- **D-06 — The Effect UI newsroom's journeys.** (decided autonomously)
  - In its `development` project: the time-travel pause reached and released by keyboard at a past log point, the page
    paused and resumed; the cause cell and the Inspector's caused-by line read by keyboard; axe on each.
  - In both projects: the cross-host pass (D-01) over every tab once, with axe at each, through `devtoolsMount`.
  - The 5,000-row backlog is the plain page's claim; here each journey reads only the rows its own actions made (D-03),
    and the log capacity stays 500.

- **D-07 — The CLI-served page.** (decided autonomously)
  - `cli-devtools.spec.ts` gains a keyboard pass over every tab of the served dock and axe at each, in the production dock
    `qadi devtools` serves (127 D-21), both schemes. It reuses the suite's spawned bin and port-0 rule.

- **D-08 — No new Next spec.** (decided autonomously)
  - The React wrapper (`QadiDevtools`) hands its options to the one mount, which `HostKinds.test.tsx` and Next's existing
    `island.spec.ts` already show. Next's specs change only by D-04's migration, run from the 3299/3298 copy.
  - Rejected: a Next development journey on 3212 (the owner's tunnel port, and nothing it would show that the plain page's
    development project does not).

- **D-09 — The journeys join `pnpm check` through the existing example step.** (decided autonomously)
  - `examples/plain-page`'s `check` script gains `build:dev`, the development sentinel and both projects. The Effect UI
    newsroom's `check` already runs both of its projects. No new `pnpm check` step, so `check:pr` (derived by
    `scripts/run-check.mjs`) runs the journeys without growing a step.
  - `spec/process/definitions-of-done.md`: rows 16 and 17 are reworded for what they now prove (both builds, every tab by
    keyboard on a 5,000-record backlog, axe in every root), in the same commit as the script edit, and gate 11
    (`node scripts/check-dod-table.mjs`) passes on that commit. Row 34 changes with D-20.
  - **Budget.** The plain page's step may grow by at most four minutes on the reference machine, measured before and after
    and written in the plan's SUMMARY; a larger cost is a finding the plan reduces (shared pages per describe, fewer
    redundant reloads) before it merges.
  - Rejected: a new `pnpm e2e` step (it lengthens `check:pr` and adds a DoD row for what an existing row already runs).

- **D-10 — Chromium only.** (decided autonomously)
  - 123's three-engine measurement found Chromium, Firefox and WebKit identical on the claims that differ by engine, and
    each engine is a browser install in `pnpm check`. Recorded as rejected, with that measurement cited.

### Area 2: Accessibility (DVVER-02)

- **D-11 — Axe scans every root, in every state a journey reaches.** (decided autonomously)
  - **Scope.** `AxeBuilder.include({ fromShadowDom: [host, ...] })` into each root the island draws: the dock, the lens
    overlay, and the sandbox banner (its own host on `body`). Tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`,
    unchanged. The page around the dock is never scanned: the hostile page breaks rules on purpose.
  - **States**: the pill; every tab, sub-view and popover; the 5,000-row log scrolled to its middle and its end; the empty
    and error explanations (no source, connected but silent, refused 403, sink absent, another process's log); a run in
    progress and finished; the sandbox active with its banner; in both schemes and both builds.
  - **The rule stays**: a violation fails; an `incomplete` result fails unless `INCOMPLETE_ACCEPTED` names it with a reason
    or the measured scroll-edge rule accepts it. No rule is disabled and no scope narrowed to make a state pass.
  - **One scan helper** moves out of `a11y.spec.ts` into the plain page's e2e support so every journey calls it, and the
    Effect UI newsroom and the CLI spec use the same shape.
  - INV-QD-517: the island's roots carry no axe violation at the five tags, in any state the journeys reach, in either
    build; enforced by the journeys in step 17 and step 16 of the DoD table.

- **D-12 — Forced colours: every state the dock shows by colour has a forced-colours rule.** (decided autonomously)
  - The 122 review found rules only for the lens outlines; 125, 126 and 127 added coverage, the matrix cell and the banner.
    Still missing: the selected log row (background and inset shadow, both dropped), the `aria-pressed` fill, the selected
    tab's underline, the verdict tag fills and the status dots.
  - **The fix**: a `@media (forced-colors: active)` rule for each, in system colours (`Highlight`, `CanvasText`,
    `ButtonText`, borders and outline styles), so meaning never rests on an author colour. The text tags (ALLOW, DENY,
    ERROR) already carry meaning and stay.
  - **Held two ways**: a closed table in the stylesheet test lists every class whose state is drawn by colour and requires
    a forced-colours rule for each (a class added without one fails); and a journey under
    `page.emulateMedia({ forcedColors: "active" })` reads the computed styles of each state.
  - BEH-QD-1076 states it; INV-QD-519 is the invariant (every colour-carried state has a forced-colours rule), enforced by
    the stylesheet test.

- **D-13 — One description carrier per element.** (decided autonomously)
  - 127 deferred the cause cell's double read; it is 124's id-cell pattern, and the same pairing appears on the erased
    cell, the trace copy button and the Policies diff button.
  - **The rule**: an element's description is carried once, by `aria-describedby` naming a span in its own root. Where a
    `title` carries the same text, the `title` is dropped. A `title` stays only where it carries different text (the full
    value of an ellipsized cell) and no description names it.
  - **Held by a test** in `packages/devtools-ui/test/dock/` that renders each panel's states and refuses any element whose
    `title` equals the text its `aria-describedby` names, and by a journey that reads Chromium's accessibility tree for the
    id and cause cells and finds the sentence once.
  - BEH-QD-1077 states it. Flagged for the owner (item 3): a mouse user loses the hover tooltip on the cells where the two
    duplicated; the sentence stays visible in the Inspector.
  - Rejected: `title` as the only carrier (a description from `title` is announced inconsistently across screen readers,
    and the hidden span already exists for every case).

- **D-14 — Reflow at 320 px and in the 280 px side dock; both tablists show that they scroll.** (decided autonomously)
  - 125's review saw the sub-tablist clip `Explanation` mid-word with no scroll cue at 320 px, and the UI-SPECs of 124 to
    127 left the scrolling tablists and the ten Log columns at 720 to 900 px as "unresolved until 128's journeys".
  - **The fix**: both tablists carry a CSS-only overflow cue at the edge that has more (a background-attachment edge shade
    in the tokens, CSP-safe), and the focused tab is always wholly in view (the existing `scrollIntoView` calls, with the
    focus ring not clipped: 122's `outline-offset: -2px` fix is checked by the journey).
  - **Held by the journeys**: at 320 px and in the 280 px side dock no root scrolls sideways (the `scrollWidth` read of
    `access-widths.spec.ts`, extended to every tab), every focused control is wholly inside its scroll box, and the Log at
    720 to 900 px keeps every column header readable or described.
  - BEH-QD-1078 states it.

- **D-15 — Opening the dock focuses the selected tab after the renderer's first commit, whatever the backlog.**
  (decided autonomously)
  - `mount/Eager.ts` counts ten frames for the first draw (`FOCUS_FRAMES`, a `shortcut:` comment that says to raise it
    when a slow first draw is measured), and a 5,000-record backlog is that measurement.
  - **The fix**: the focus waits for the renderer's first commit (a signal the renderer already owns), not a frame count, and
    the `shortcut:` comment goes. The on-demand mount keeps its rule (focus stays on a host field the viewer moved to during
    the probe, `production.spec.ts`).
  - Held by the journey that opens on 5,042 rows in both builds and by a unit test of the signal. BEH-QD-1079 states it.
    If an existing test pins the frame count, its change goes to the owner first.

- **D-16 — A real screen-reader pass is a human-verification item.** (decided autonomously)
  - 122's review left a screen-reader pass open: the two live regions, the pill's generated content, the grid's hidden-cue
    spans, the popover's focus return. The journeys read the accessibility tree; how VoiceOver speaks it is a person's check.
  - It goes into `128-VERIFICATION.md`'s human-verification list with exact steps (macOS VoiceOver over the plain page's
    development build: the pill, Log rows, a run's announcement, the popover, the id and cause cells after D-13).

### Area 3: The large-feed benchmark (DVVER-03)

- **D-17 — The harness rebuilds the ADR-QD-242 spike harness against the plain page.** (decided autonomously)
  - **Home.** `examples/plain-page/bench/`, with its own Playwright config (`playwright.bench.config.ts`, one worker,
    Chromium headless, no retries), against the production build on a third preview port, **3233**. The plain page already
    has Playwright, Vite, the island and the strict policy, and a harness there measures the shipped mount end to end.
  - **Traffic.** The preview's decisions route, in a bench mode the bench cookie selects, serves the 5,000-record backlog of
    D-03 and then streams live records at 50 and at 500 records/s for 10 s each, deterministic (record `i` is the same in
    every run), through the real wire encoding and `sourceFromStream`.
  - **Measures**, as ADR-QD-242 defined them: one in-page `requestAnimationFrame` sampler (frame delta, row elements in
    every open root, the focused row index), a `longtask` observer, keypress-to-paint from an ArrowDown's `keydown`
    timestamp to the end of the first frame whose focused row differs; 60 scroll steps of 2,000 px and 60 ArrowDown presses,
    80 ms apart. Added: open-to-interactive (the chord's `keydown` to the selected tab focused on a 5,042-row log) and the JS
    heap after a forced collection (CDP `HeapProfiler.collectGarbage` then `Runtime.getHeapUsage`) after the backlog and
    after the 500 records/s run.
  - **Runs.** Unthrottled (judged), and 4x CPU throttled through CDP `Emulation.setCPUThrottlingRate` (judged where D-18
    says, otherwise recorded). The development build is measured and recorded, never judged: React's development checks
    are not what a viewer's production dock runs.
  - Rejected: a `vitest bench` of the island's state functions (the model's benches already cover the pure work, and frame
    and input latency exist only in a browser); `@vitest/browser` (a new dependency, and REQUIREMENTS rules out bumping
    the test tools).

- **D-18 — The criteria are pre-registered in ADR-QD-251 before any harness file exists.** (decided autonomously)
  - Committed as data, `examples/plain-page/bench/feed.criteria.json`, in the same commit as ADR-QD-251 and before the first
    harness file. Git order is the proof (the 122 rule). Bounds are inclusive. No bound is retuned after a measurement, and a
    miss is a miss.
  - **F1, unthrottled, after the 5,000 backlog, at 50 and at 500 records/s** (ADR-QD-242 C1's bounds, kept): frame p95
    `<=` 33.4 ms; keypress-to-paint p95 `<=` 100 ms; longest task `<=` 200 ms; row elements `<=` 100 at every sample; focus
    kept for the whole run.
  - **F2, open to interactive on 5,042 rows, unthrottled**: `<=` 1,000 ms from the chord to the focused selected tab.
  - **F3, bounded memory**: the heap after the 500 records/s run is `<=` 1.5 times the heap after the backlog (every
    model store is bounded, DVMOD-03, so a growth past that is a leak).
  - **F4, 4x throttle, at 50 records/s** (the known gap ADR-QD-242 carried here): frame p95 `<=` 66.8 ms, keypress-to-paint
    p95 `<=` 200 ms, focus kept.
  - **F5, 4x throttle, at 500 records/s**: every one of the 60 presses paints a new focused row, and focus is kept. Input is
    never dropped, even when frames are slow. Frame p95 and latency there are recorded, not judged.
  - Flagged for the owner (item 2): the bounds are this file's, set before measurement. The owner may change any before the
    ADR commit; after it, only by a superseding ADR.

- **D-19 — `pnpm bench` runs it, and the reader is the existing criteria reader.** (decided autonomously)
  - Root `bench` becomes `vitest bench --run && pnpm --filter @qadi/example-plain-page bench`, and the example's `bench`
    script builds, serves and runs the harness, which writes its run files.
  - `scripts/bench/criteria.mjs` gains a measures input (a run file of named measures with scopes, the ADR-QD-242
    `results.json` shape) beside its `vitest --outputJson` input, judged by the same `decide` rules (`under` and a new
    `atMost`/`equals` over a measure), printing the ADR-QD-242 line format. Its `--self-test` grows the measures cases (a
    pass, a miss of each kind, a bound met exactly, a measure the criteria do not name, a criterion naming an unknown
    measure), so DoD row 34's text changes and the step stays one.
  - `pnpm bench` stays out of `pnpm check` (ADR-QD-034); the reader's self-test is in it.
  - Rejected: a second reader script (two readers of one criteria form drift).

- **D-20 — A miss is a finding, fixed or recorded, and the measured run is written into the ADRs.** (decided
  autonomously)
  - The plan that first runs the harness records every printed line in ADR-QD-251's "Measured" section (host, versions,
    git sha of the criteria file, the lines), as ADR-QD-242 did.
  - A miss of F1 to F3 or F5 is a defect: the phase fixes it (per-frame batch bounds, yielding, virtual window) and re-runs.
    If a miss cannot be fixed inside the phase it is recorded as a known gap and goes to the owner before the phase closes.
    A miss of F4 is recorded with its cause and fixed if the cause is the island's.
  - ADR-QD-242 gains a revision whose note points its "Known gap carried to the large-feed benchmark" at ADR-QD-251's
    measured lines, and its `rate_500` frame p95 that sat on its bound is judged again there.

### Area 4: The UI review (DVVER-04)

- **D-21 — One review pass over the whole dock, with screenshots.** (decided autonomously)
  - `/gsd-ui-review` on the island, after the accessibility fixes (Area 2), against the UI-SPECs of 122 to 127. 127's
    review was code-only; this one reads screenshots.
  - **The screenshot set** is captured by a throwaway Playwright script over the plain page (never committed): every tab
    and sub-view, both schemes, both builds, the bottom dock at 320 px and full width, the 280 px side dock, forced colours,
    the 5,000-row log, the sandbox banner, and the lens over the hostile host. The newsroom adds the time-travel bar and the
    cause column; the CLI page adds the upstreams strip.
  - Output: `128-UI-REVIEW.md`, scored on the six pillars, with a ledger row per finding.

- **D-22 — The review starts from a ledger of everything earlier reviews left open.** (decided autonomously)
  - The first plan builds `128-ui-ledger.md`: every finding of `122-UI-REVIEW.md` to `127-UI-REVIEW.md` and every
    "verified in Phase 128" or "unresolved until 128" row of `122-UI-SPEC.md` to `127-UI-SPEC.md`, each marked fixed (with
    its commit), open, or recorded (with its reason). The ones known open are listed in `<specifics>`.
  - The review checks every open row in the screenshots and either fixes it in the fix wave or records it with a reason.

- **D-23 — Each finding is fixed or recorded; BLOCKERs and WARNINGs are fixed.** (decided autonomously)
  - BLOCKER and WARNING findings are fixed in the fix wave, each with a test where a test can hold it (a stylesheet row, a
    DOM test, a journey step). A minor finding is fixed or recorded with a reason.
  - A fix that changes an existing expectation (a pinned word, a snapshot, a value pin) goes to the owner first (the
    standing rule).
  - Words stay `@qadi/devtools`' (`dockText` and the `*Text` modules, `dock-panel-words`): a copy fix is an edit there.

- **D-24 — Terminal layout items are recorded, not changed.** (decided autonomously)
  - 127's review item 8 (`qadi tail` at 80 columns): padding subject and action to the widest cell seen so far moves
    columns mid-stream, which is worse than ragged fields, and the contract says fields are capped, not padded. Recorded with
    that reason.
  - The terminal's colours were passed by the owner on 2026-12-14 (127 human verification 2).

### Area 5: Documentation (DVVER-05)

- **D-25 — Website pages: three updated, one new.** (decided autonomously)
  - `docs/packages/devtools.md`: the server preset (`devtoolsServer`, its required `redact` and `permission`,
    `allowInProduction`, the capability options `whoCan`, `remedies`, `whyNot`), the client preset, production loading.
  - `docs/packages/devtools-ui.md`: the island (`mountDevtools`, `QadiDevtools`, `devtoolsMount`), the tabs, the lens, the
    import conditions and what a production dock withholds, the strict-policy note and the nonce option.
  - **New** `docs/packages/cli.md`: install and Node floor, `qadi tail`, `qadi explain`, `qadi devtools` (loopback, the
    per-run secret, the link is the key), `qadi mcp` (the seven tools and their grants, `--redact`, `--dev-writes` only
    against a development server, registering it in an MCP client), exit codes, credentials through `QADI_TOKEN` and
    `QADI_HEADERS` and never argv.
  - `docs/reference/upgrading.md`: the v1.16 breaking changes, from the changesets.
  - **Compiled**: every TypeScript fence is a runnable example compiled by gate 29 (`node scripts/check-website-doc-examples.mjs`),
    and gate 30 (`node scripts/check-website-build.mjs`) builds the site. Shell and JSON fences are not compiled; every
    command and flag a page names is checked against `spec/overview.md`'s Commands and Tools tables (127 D-01) by the plan's
    review, and a new page claim that something is absent follows the devtools claims rule.
  - Rejected: one devtools page for everything (the CLI is its own package and its own install).

- **D-26 — The website branch is coordinated, not merged here.** (decided autonomously)
  - v1.17 (branch `website`, worktree `../qadi-website`) restructures `apps/website` and holds its docs phases until v1.16
    merges. This phase writes into this branch's existing structure, keeps `astro.config.mjs` to one sidebar line for the
    CLI page, and writes no landing or design change. The merge is the website milestone's.
  - Flagged for the owner (item 5): expect a conflict in `astro.config.mjs` and in the four pages when `devtools` merges
    into `website`.

- **D-27 — The spec matches what shipped, claim by claim.** (decided autonomously)
  - A reconciliation plan reads `spec/devtools-spec/` (`00-overview.md`, `01-shell.md`, `02-screens.md`, the README's
    claims table), `spec/behaviors/28-devtools-screens.md` and 36 to 41, and ADR-QD-239 to ADR-QD-251 against the code,
    and keeps a claims ledger: each claim true, corrected, or historical (kept as a `>` blockquote with its correction).
  - Known drift already: BEH 28's island note counts ten tabs ending in `Guards`, while `TAB_ORDER` holds eleven with
    `Sandbox`. The ledger finds the rest.
  - Each corrected document gets its revision and a CCR. Gate 12 (`node scripts/check-devtools-claims.mjs`), gate 10
    (`bash spec/scripts/verify-traceability.sh --strict`), gate 11 and gate 13 (`node scripts/check-api-surface.mjs`) pass
    at the end.

- **D-28 — ADR-QD-251, one record for the phase's choices.** (decided autonomously)
  - "Verifying the devtools: keyboard journeys in two builds, axe in every root, and a pre-registered large-feed
    benchmark". It records D-01 to D-04 (the host, the builds, the fixture, the wait rule), D-11, D-17 to D-20 (the
    criteria first, then a "Measured" section), and amends ADR-QD-242 (the known gap) and ADR-QD-034's note (a bench
    reader may read measures from a browser harness).
  - BEH-QD-1076 to BEH-QD-1079 go into `spec/behaviors/36-devtools-island.md` (the island's document); INV-QD-517 to
    INV-QD-519 into the invariants register, each naming its enforcement.

### Area 6: Plans, judges and records

- **D-29 — Plan order.** (decided autonomously)
  1. **Records first**: ADR-QD-251 with `feed.criteria.json` (before any harness file), the BEH and INV drafts, the UI
     ledger (D-22), `node scripts/surface-diff.mjs snapshot`. No `src` edit.
  2. **The wait rule and the migration** (D-04): `e2e-waits`, `E2E_QUIET_BUDGET` and its AGENTS.md table, the named states
     in each example, every existing site moved. Next run from the 3299/3298 copy.
  3. **The plain page's development build and fixture** (D-02, D-03), the development sentinel, the namespaced fixture.
  4. **Keyboard journeys** (D-05), one plan per three or four tabs, both projects.
  5. **Axe everywhere** (D-11), with the shared scan helper.
  6. **Accessibility fixes** (D-12 to D-15), each with its test, before the review.
  7. **The Effect UI newsroom and the CLI page** (D-06, D-07).
  8. **The benchmark** (D-17 to D-20): the harness, the reader's measures form, `pnpm bench`, the first measured run, any
     fix it forces, ADR-QD-251 Measured, ADR-QD-242's revision.
  9. **The UI review** (D-21, D-22), then its fix wave (D-23).
  10. **The website** (D-25, D-26).
  11. **The spec reconciliation** (D-27).
  12. **The gate records**: DoD rows 16, 17 and 34 with their scripts (D-09, D-19), AGENTS.md section 6's new table and a
      section 13b sentence on the journeys, `spec/traceability.md`, changesets.
  13. **Re-verification and close** (D-30), then `pnpm check:pr` green after the review fixes.

- **D-30 — Re-verify every earlier phase whose covered files this phase moves.** (decided autonomously)
  - The roadmap expects four or more earlier phases to read stale. This phase edits files that 122 to 127 cover (the
    stylesheet, `Log.tsx`, `Eager.ts`, the examples' specs and configs, the spec documents). The last plan lists, from each
    `VERIFICATION.md`'s `covered_files`, which phases moved, and re-verifies each one (expected: 122, 123, 124, 125, 126,
    127), refreshing its fingerprint and stating what changed, as 127's re-verification did.

- **D-31 — The judges: every new rule is seen failing once.** (decided autonomously)
  - `e2e-waits` (each planted form), the forced-colours table (a class without a rule), the description-carrier test (a
    duplicated `title`), the development sentinel (a development bundle without the marker), the criteria reader's measures
    cases, and the journeys' focus-loss and CSP-violation checks (a planted step that drops focus, a planted inline
    style) are each seen failing in the run that adds them (126 review class 29).
  - Every "never, only, absent" claim this phase adds has a negative assertion (126 review class 26).

- **D-32 — No public surface change; changesets for the fixes.** (decided autonomously)
  - No package gains or loses a public name. The final `node scripts/surface-diff.mjs` compare equals the snapshot of plan 1.
  - Patch changesets for `@qadi/devtools-ui` (forced colours, the description carrier, reflow, focus on open) and for any
    package a review fix touches. No release.

### Claude's Discretion
- The names of the named wait states, the fixture's cookie fields and the support modules' file names.
- The overflow cue's exact technique, within CSS only and the existing tokens.
- How the journeys are split into spec files, within one plan per three or four tabs and the D-09 budget.
- The renderer's first-commit signal's shape (D-15), within the renderer's directory and the island's import rows.
- The screenshot script's layout, and the website pages' headings and order.
- The measures run file's field names, within the ADR-QD-242 shape.

</decisions>

<canonical_refs>
## Canonical References

- **Planning:**
  - `.planning/ROADMAP.md`: Phase 128's goal, success criteria and notes (both projects, namespaced fixtures, `retries: 0`,
    named wait states, never `networkidle` on a stream, the DoD edit and the example step, budgeted re-verifies).
  - `.planning/REQUIREMENTS.md`: DVVER-01 to DVVER-05, and the "Out of Scope" rows (a closed shadow root; bumping
    `effect`, Playwright or Vite).
  - `.planning/PROJECT.md` and `.planning/STATE.md`.
- **Earlier phases:**
  - `.planning/phases/QD-122-dock-island/122-CONTEXT.md` (D-03, D-04, D-16, D-18, D-23, the deferred list),
    `122-UI-SPEC.md`, `122-UI-REVIEW.md` (forced colours, ring clipping, needs_human_review).
  - `.planning/phases/QD-123-presets-and-production/123-CONTEXT.md` (D-11, D-12, D-14 and its re-assertion note, the
    deferred list), `123-UI-REVIEW.md` (the focus-frame cap).
  - `.planning/phases/QD-124-explaining/124-UI-SPEC.md` (forced colours, the scrolling tablist), `124-UI-REVIEW.md`.
  - `.planning/phases/QD-125-policy-work/125-VERIFICATION.md` (three items deferred to 128), `125-UI-REVIEW.md` (ledger rows
    2 and 3), `125-VALIDATION.md` (manual-only rows).
  - `.planning/phases/QD-126-exploring/126-UI-SPEC.md` (the banner under a host modal), `126-UI-REVIEW.md`,
    `deferred-items.md` (the axe geometry rule).
  - `.planning/phases/QD-127-beyond-the-browser/127-CONTEXT.md` (D-21, D-44), `127-UI-REVIEW.md` (items 7, 8),
    `deferred-items.md` (the description carrier), `127-VERIFICATION.md` (human validation, passed 2026-12-14).
- **Project rules:** `AGENTS.md` sections 6 (budgets and their tables), 10, 12, 13b, 13c, 15 and 16.
- **Decisions:** `spec/decisions/034-*` (bench is not a gate), `242-*` (the renderer, the spike harness, Measured, Host
  modals), `245-*` (presets and on-demand loading), `246-*` to `250-*`.
- **Specification:** `spec/devtools-spec/README.md` (the claims table), `00-overview.md`, `01-shell.md`, `02-screens.md`;
  `spec/behaviors/28-devtools-screens.md`, `36-devtools-island.md` to `41-devtools-beyond-the-browser.md`;
  `spec/process/definitions-of-done.md` (rows 15 to 17, 32 and 34, and the bench paragraph).
- **Tools:** `node_modules/@axe-core/playwright` 4.14.1 and `@playwright/test` 1.65.0 in the examples (`include({
  fromShadowDom })`, `page.emulateMedia({ forcedColors })`, CDP sessions); Vite 8.1.5.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- **Plain page** (`examples/plain-page/`): `src/main.ts` (the mount with `url: "/api"` merged with 42 in-page records,
  the catalogue, the gate registry, the host dialog), `vite.config.ts` (the strict policy, the `?csp=nonce` variant, the
  stand-in routes `/api/__diagnostics`, `/api/__who-can`, `/api/__decisions`), `e2e/dock.ts` (locators, `openDock`,
  `focusedInDock`, `TOGGLE_CHORD`), `e2e/a11y.spec.ts` (the axe scan with `INCOMPLETE_ACCEPTED` and the scroll-edge geometry
  rule, eleven tabs today, production only), `e2e/keyboard.spec.ts`, `e2e/access-widths.spec.ts` (the `scrollWidth`
  check), `e2e/csp-and-modal.spec.ts`, `e2e/production.spec.ts` (the probe, the renderer sentinel, focus after load).
- **Effect UI newsroom**: two projects (3221 production, 3222 development), `e2e/dev/` (sandbox, explaining, exploring,
  policy-work, page-pause, joins, banner), `e2e/decideQuiet.ts` (the quiet-window model for D-04), `e2e/cli-devtools.spec.ts`
  and `e2e/support/QadiProcess.ts` (the spawned bin), the e2e handle installed only in `--mode e2e`, `scripts/e2e.mjs` (the
  Node-floor skip).
- **Next newsroom**: two projects (3211 production, 3212 `next dev`); run here only from the 3299/3298 copy.
- **The island**: `packages/devtools-ui/src/state/Tabs.ts` (`TAB_ORDER`, eleven tabs), `state/InspectorView.ts` (five
  sub-views), `styles/Stylesheet.ts` (the forced-colours rules that exist: lens outlines, matrix cell, coverage swatches,
  banner), `dock/Log.tsx` (the id, cause and erased cells' `title` and `aria-describedby`), `mount/Eager.ts`
  (`FOCUS_FRAMES`), `test/styles/theme.contrast.test.ts`, `test/host-kinds/HostKinds.test.tsx`.
- **Bench**: `packages/devtools/bench/Backlog.bench.ts` (the seeded 5,000-record generator to reuse),
  `bench/model.criteria.json` and `model.workloads`, `scripts/bench/criteria.mjs` (`decide`, `--self-test`),
  `scripts/bench/analyze.mjs`; ADR-QD-242's harness description and Measured section.
- **Gates**: `scripts/check-house-style.mjs` (rules that read the syntax tree and plant their own violations; budgets with
  AGENTS.md tables), `scripts/check-bundle-sentinel.mjs`, `scripts/check-dod-table.mjs`, `scripts/run-check.mjs`,
  `scripts/check-devtools-claims.mjs`, `scripts/check-website-doc-examples.mjs`, `scripts/check-website-build.mjs`.
- **Website**: `apps/website/src/content/docs/docs/packages/{devtools,devtools-ui}.md`, `reference/upgrading.md`,
  `astro.config.mjs` (the sidebar).

### Established Patterns
- Waits read a named state; an absence is a bounded quiet window in one helper (`decideQuiet.ts`).
- An axe result that is not a violation is still a failure unless a row with a reason, or the measured geometry rule,
  accepts it.
- Criteria are data committed before the code that measures them, read by a script, never off a chart; a miss is a miss.
- Development-only code is an `imports` condition with a type-identical off module, checked by a sentinel in both
  directions.
- Every word the dock shows is `@qadi/devtools`' (`dock-panel-words`), so a test names the sentence it expects from there.
- House rules plant their own violations each run and keep their budgets in AGENTS.md tables checked both ways.

### Integration Points
- `examples/plain-page/`: `package.json` (`build:dev`, `check`, `bench`), `playwright.config.ts` (two projects, two
  previews), `playwright.bench.config.ts`, `vite.config.ts` (the fixture and bench modes of the decisions route, the 3232 and
  3233 previews), `e2e/` (support, waits, journeys), `bench/` (criteria, harness).
- `examples/effect-ui-newsroom/e2e/` and `examples/nextjs-newsroom/e2e/` (the migration; new journeys only in the first).
- `packages/devtools-ui/src/styles/Stylesheet.ts`, `src/dock/Log.tsx` and the panels with duplicated descriptions,
  `src/mount/Eager.ts`, `src/dock/Renderer.tsx`; their tests.
- Root: `package.json` (`bench`), `scripts/check-house-style.mjs` (`e2e-waits`, `E2E_QUIET_BUDGET`),
  `scripts/bench/criteria.mjs`, `spec/process/definitions-of-done.md`, `AGENTS.md`.
- `apps/website/` and `spec/`.

</code_context>

<specifics>
## Specific Ideas

- **A journey step reads like:** press `ArrowRight` on the tablist; wait for the state "tab shown: Pins"; read
  `focusedInDock` (role `tab`, selected `true`); read the computed outline (`2px solid`); run the axe helper on the dock root.
- **A fixture cookie:** `qadi-fixture=ns:t-3f2a;backlog:5000;seed:7`. The rows read `ev-t-3f2a-0000` to `ev-t-3f2a-4999`.
- **The benchmark prints, like ADR-QD-242:**

  ```
  F1  frame_p95_ms              16.7   <=  33.4  PASS  rate_50
  F2  open_to_interactive_ms    412    <=  1000  PASS  backlog_5000
  F5  presses_painted           60     ==  60    PASS  cpu_4x_rate_500
  ```
- **Deferred to phase 128 by earlier phases, each with its decision:**
  1. 127 `deferred-items.md` and UI review 7, the cause and id cells read twice: in scope, D-13.
  2. 127 human-verification items 1 to 3 (the Effect DevTools trace, the terminal and served-dock look, a real MCP client):
     passed by the owner on 2026-12-14; covered, nothing to do.
  3. 127 UI review 8, `qadi tail` at 80 columns: recorded with its reason, D-24.
  4. 127 UI-SPEC, ten Log columns at 720 to 900 px: in scope, D-14 and the review.
  5. 127 deferred: keyboard journeys and axe on the served page, the website pages for the CLI and MCP: in scope, D-07 and
     D-25.
  6. 126 UI-SPEC and 125 UI-SPEC, a host `showModal()` makes the dock and the banner inert: re-pinned as accepted, D-05.
  7. 126 UI review 8, the matrix cell's forced-colours mark: already fixed (`Stylesheet.ts`); re-checked by D-12's table.
  8. 126 deferred: axe and keyboard on the Access and Sandbox tabs, a large matrix in a browser: in scope, D-05 and D-11;
     the matrix at its bound is one of the screenshots (D-21).
  9. 125 VERIFICATION deferred 1, the coverage shade, hatch and swatch in both themes and forced colours (the reached shade
     unseen): in scope, the review's screenshots with a fixture that keeps the loaded revision, and D-12.
  10. 125 VERIFICATION deferred 2, the lens popover order on a linked gate in a real browser: in scope, D-05.
  11. 125 VERIFICATION deferred 3 and VALIDATION rows 2 to 4, keyboard through Pins, Diff, Replay and Coverage, and the
      Test sub-tab and toolbar at 280 to 320 px: in scope, D-05 and D-14.
  12. 125 UI review 97, the sub-tablist clipped mid-word with no cue: in scope, D-14.
  13. 124 UI-SPEC, forced colours of the trace bars, the eight-tab overflow, the sequence view's drawing: in scope, D-12,
      D-14 and a journey step on the sequence view.
  14. 124 REVIEW-FIX, the a11y limit (section tabs, not the Inspector's sub-views): superseded, the journeys cover the
      sub-views too (D-05).
  15. 123 UI review 4, the ten-frame focus cap: in scope, D-15. 123 UI review 1 to 3, 5 and 6 (the empty-registry lens on
      Next, lens geometry in production, the pill inset, the renderer sentinel's value, an inline style in the Next demo):
      ledger rows, checked in the review (D-22).
  16. 123 CONTEXT, the CSP re-assertion in the journeys of both builds: in scope, D-05; a Firefox or WebKit project:
      rejected, D-10; the website pages for the presets: in scope, D-25.
  17. 122 UI review, forced colours of the selected row, `aria-pressed`, the tab underline, verdict tags and status dots:
      in scope, D-12. The tab and rail ring clipping: re-checked by D-14's journey. A real screen-reader pass: D-16.
      The lens halo over varied page colours: a review screenshot over the hostile page.
  18. 122 CONTEXT, the hostile-host journeys, 400% zoom, the large-feed benchmark and ADR-QD-242's carried gap: in scope,
      D-05, D-14, D-17 to D-20.
  19. 122 UI-SPEC, the differing-pair visual state and the lens over arbitrary hosts: a review screenshot and a journey
      step.

**Flagged for the owner (not approved by this file):**
1. **D-04, the wait migration.** 32 existing `networkidle` and `waitForTimeout` sites in the three examples' specs move to
   named states, and the rule forbids them from then on. No assertion changes. Recommended: accept.
2. **D-18, the benchmark bounds.** F1 keeps ADR-QD-242's C1 bounds; F2 (1,000 ms to interactive), F3 (heap at most 1.5
   times), F4 (66.8 ms and 200 ms under a 4x throttle at 50 records/s) and F5 (no press dropped at 500 records/s under 4x)
   are this file's. Recommended: accept before the ADR commit; after it they change only by a superseding ADR.
3. **D-13, one description carrier.** Where `title` repeats the `aria-describedby` text, the `title` goes, so a mouse user
   loses that hover tooltip; the sentence stays in the Inspector. Recommended: accept.
4. **D-15, focus after the first commit.** Replaces the ten-frame cap. If a test pins the frame count, that pin changes.
   Recommended: approve that pin change with the plan.
5. **D-26, the website branch.** The four pages and one `astro.config.mjs` line will conflict when `devtools` merges into
   `website`. Recommended: accept; v1.17's phase 136 resolves it.
6. **D-16, a screen-reader pass by a person** (VoiceOver), listed in the verification's human items. Recommended: accept.


### Owner approvals (2026-12-14, AskUserQuestion)

These are the owner's answers, binding for every plan; a plan that changes a pre-phase expectation cites the item and records it in its SUMMARY as "owner-approved expectation change (2026-12-14, item N)".

1. **One description carrier (D-13).** Approved: an element with `aria-describedby` carries no `title` (the id, cause and erased cells, the trace copy button, the Policies `Diff` button, the Lens button while paused or with no guard registry). Pre-phase tests that pin those `title` attributes are updated to the no-title state. The strip items keep their `title` (128-UI-SPEC records why).
2. **Focus on open (D-15).** Approved: `FOCUS_FRAMES` is removed; the dock focuses after the renderer's first commit, and a chunk that fails moves nothing. The pre-phase pin on the 10-frame cap becomes a pin on the first-commit behaviour.

3. **Matrix cell names lead with their visible word (2026-12-14, after 128-13).** Approved: `matrixText.cellName` leads with the cell's visible word (`…: DENY, denied.`, `…: ERROR, could not be answered, X failed.`, `…: NOT CAPTURED, …`, and likewise every other cell word), fixing WCAG 2.5.3 label-in-name; the pre-phase pins in `packages/devtools/test/model/MatrixText.test.ts` (MT14) and the names `devtools-ui/test/dock/MatrixGrid.test.ts` reads are updated. Record as "owner-approved expectation change (2026-12-14, item 3)".
4. **Axe's undecided contrast results are judged in view (2026-12-14, after 128-13).** Accepted as the phase-126 "check by position" rule: the scan scrolls each undecided element inside a dock scroller into view, re-runs the same rules there and restores every scroll position; nothing is accepted by selector, an element still undecided in view fails, and log-grid rows are never scrolled.

5. **F3 closes as a known gap plus a new pre-registered leak measure (2026-12-14, after 128-25).** F3 (heap after the live phase <= 1.5x the heap after the backlog) stays recorded in ADR-QD-251's Measured section as `Known gap: F3 heap_growth_ratio`, its bound untouched. A superseding ADR (a new id from `scripts/next-id.mjs`) pre-registers F6: the heap is flat once the log is at capacity (growth over a fixed window past capacity within a small stated bound, the window and bound written in the ADR before any F6 run), measured by the harness and judged by the criteria reader, in its own criteria entry; ADR-QD-251 gains a "superseded in part by" link for F3's question only.

6. **F6 closes as a recorded gap plus one final measure F7 (2026-12-14, after ADR-QD-252's run).** F6 stays a known gap in ADR-QD-252 (bound untouched; no leak found; misses from V8 bytecode-flush dips in single used-heap readings). One final superseding ADR pre-registers F7: the sampling heap profiler's live total, read as the median of 5 readings at each end of the window, its bound written before any F7 run. If F7 also misses, it is recorded and the phase moves on; no further superseding ADR for this question.

7. **Log column tracks (2026-12-15, L-121).** Approved: the verdict track fits `NO DECISION` (88px), id `minmax(0, 1fr)`, policy `minmax(0, 0.6fr)`, overrides kept in step; the pre-phase pins at `LogColumns.test.ts:171-178` are updated. Record as "owner-approved expectation change (2026-12-15, item 7)".
8. **The absent status dot (2026-12-15, L-08).** Approved: `.qd-strip-dot--absent` fills with `var(--qd-muted)`, not the deny colour; the pre-phase pin at `ShellStyles.test.ts:140` is updated. Record as "owner-approved expectation change (2026-12-15, item 8)".

9. **Sentence-case dock button labels (2026-12-15, L-122).** Approved: every dock button label is sentence case (`Live`, `Clear view`, `Replay in simulator`, …), its words in `dockText`; the pre-phase pins that look buttons up by name (`Log.test.ts:258,260,326`, `ChangesPanel.test.ts:91`, `ported/Dock.test.ts:146-156`, `InspectorViews.test.ts:230`, `RemediesAbsent.test.ts:96`, `ported/Simulator.test.ts:68`, and any journey/e2e that names them) are updated. Record as "owner-approved expectation change (2026-12-15, item 9)".

10. **CLI refusals name their fix (2026-12-16, BEH-QD-1047).** Approved: `cliText.refusals.redirected`, `cliText.startup.headersLine` and `cliText.startup.headerFlag` each end with a one-clause fix; the pre-phase pins naming them (e.g. `packages/cli/test/Upstream.test.ts:383`) are updated and BEH-QD-1047's As-built note goes. Record as "owner-approved expectation change (2026-12-16, item 10)".

11. **The Log's policy track has one floor on every row (2026-12-16, T-128-36, review WR-02).** Approved: the header and every body row use the same policy track, `minmax(<floor>, 0.6fr)`, the floor sized to the `POLICY` header word, replacing item 7's `minmax(0, 0.6fr)` and the header-only `min-width: max-content` floor (94e3e36cd), so headers line up with their columns and the header is never cut; the approved weights and fixed tracks are unchanged. The pin at `LogColumns.test.ts:171-178` is updated. Record as "owner-approved expectation change (2026-12-16, item 11)".

12. **The Next.js newsroom's committed Playwright servers bind loopback (2026-12-16).** Approved: `examples/nextjs-newsroom/playwright.config.ts` adds `--hostname 127.0.0.1` to `next start --port 3211` and `next dev --port 3212`. Record as "owner-approved change (2026-12-16, item 12)".

13. **The Log's pause toggle has one name and says its state by `aria-pressed` (2026-12-16, review P-IN-04).** Approved: the toggle's accessible name is one constant word from `dockText` (`Pause`), and `aria-pressed` alone says whether the Log is paused; a visible Live/Paused state word beside it may stay for sighted readers but is not the button's name. The pre-phase pins at `packages/devtools-ui/test/dock/Log.test.ts:246-261` and `packages/devtools-ui/test/ported/Dock.test.ts:145-149` (and any journey that names the toggle) are updated; as applied (ed5041e68) that also covered `ported/Lifetimes.test.ts` L4, which looks the toggle up by name, and `packages/devtools/test/model/DockText.test.ts`, which pins the `dockText.log` keys (`live`/`paused` replaced by `pause`, recorded in the devtools changeset). Record as "owner-approved expectation change (2026-12-16, item 13)".

The other owner flags listed by the discuss step (the wait migration, the F2–F5 benchmark bounds, the website merge conflict, the VoiceOver pass by a person) are settled under the standing rule (decided autonomously); none changes a pre-phase expectation.
</specifics>

<deferred>
## Deferred Ideas

- A Firefox or WebKit Playwright project (D-10), if an engine-specific defect is ever found.
- A visual-regression suite (pixel goldens); the review's screenshots are a one-time read, not a gate.
- Padding `qadi tail`'s columns (D-24).
- An MCP server over HTTP (DVV2-01), a view-as server route (DVV2-02), server-side pin storage (DVV2-03).
- Judging the development build's frame budget (D-17 records it only).

</deferred>
