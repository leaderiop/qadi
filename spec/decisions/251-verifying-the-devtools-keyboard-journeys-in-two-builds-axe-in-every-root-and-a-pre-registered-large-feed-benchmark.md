# ADR-QD-251 — Verifying the devtools: keyboard journeys in two builds, axe in every root, and a pre-registered large-feed benchmark

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-251                                                       |
> | Revision       | 1.10                                                                |
> | Effective Date | 2026-12-14                                                         |
> | Status         | Accepted — amends ADR-QD-242 (its known gap is judged here) and ADR-QD-034 (a bench reader may read measures from a browser harness); reads ADR-QD-245, ADR-QD-246, ADR-QD-247, ADR-QD-248, ADR-QD-249; superseded in part by ADR-QD-252 (F3's question only) |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.10 (2026-12-16): Section l and the reader: the run files are those of vitest's json reporter, `vitest bench --reporter=json --outputFile`, since vitest 5.1.0 has no `--outputJson` (CCR-QD-626)<br>1.9 (2026-12-16): Notes: the Next newsroom's added case, the timer rule, the plain page's refused sandbox and the started half in the Effect UI newsroom, the measured axe rules and the measure vocabulary (CCR-QD-623, extended)<br>1.8 (2026-12-16): Planner's choices (section n): the fixture cookie's mode field and grammar, the two support modules the list lacks, and the pointer guard's three event types, read against the code (CCR-QD-623)<br>1.7 (2026-12-15): Sections j and l: the live phase starts on POST /api/__bench-live, and the root bench script carries --maxWorkers=6 (CCR-QD-622)<br>1.6 (2026-12-15): Measured: a run after the fix wave removed the per-update walks, three repeats, every printed line kept; no bound changed (CCR-QD-615)<br>1.5 (2026-12-14): Superseded in part by ADR-QD-252: F3's question is asked as F6 there; F3's measure, bound and known gap stand (CCR-QD-609)<br>1.4 (2026-12-14): Amendments: ADR-QD-242's revision is done (CCR-QD-608 extended)<br>1.3 (2026-12-14): Measured: run 2 on the sightings fix; F1 and F4 pass, F3 a known gap, the run 1 F4 miss recorded (CCR-QD-608 extended)<br>1.2 (2026-12-14): Measured: the large-feed benchmark's first run, three repeats, every printed line (CCR-QD-608)<br>1.1 (2026-12-14): The ADR-QD-034 amendment is done: ADR-QD-034's 2026-12-14 addendum (CCR-QD-581)<br>1.0 (2026-12-14): Accepted, with the large-feed criteria pre-registered in `examples/plain-page/bench/feed.criteria.json` in the same commit and before any harness file (CCR-QD-580) |

---

## Context

Phases 120 to 127 built the devtools: the model, the island and its eleven tabs, the presets and on-demand loading, explaining,
policy work, exploring and the sandbox, the CLI and the MCP server. Each phase proved its own claims with unit tests, DOM tests and a
few browser specs. None proved the whole dock in a real browser by keyboard alone, on a large feed, in both builds a host ships.
The milestone's last phase owns that proof (DVVER-01 to DVVER-05):

- **DVVER-01**: every tab of the dock, and every sub-view, popover and control a tab holds, reached by keyboard alone, on a
  5,000-record backlog, in a development and a production build, inside `pnpm check`.
- **DVVER-02**: zero axe violations inside every root the island draws, in every state the journeys reach.
- **DVVER-03**: the large-feed benchmark that [ADR-QD-242](./242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md)
  carried here as a known gap: its spike harness, rebuilt as a permanent harness, judged by criteria fixed before it exists.
- **DVVER-04**: one review of the whole dock, starting from every finding the earlier reviews left open.
- **DVVER-05**: the website pages and the spec reconciled with what shipped.

ADR-QD-242's Measured section ends with a carried gap: the React renderer met every unthrottled bound of its C1, and two items went
forward, the 4x CPU throttle record at 500 records/s (focus lost on some frames, 16 of 60 presses never painting a new row) and the
`rate_500` frame p95 that sat exactly on its bound. This record says how that gap is judged.

This record decides how the devtools are verified. It adds no feature, route, public name or option: the public surface at the end
of the phase equals the surface at its start (`node scripts/surface-diff.mjs compare`).

## Decision

**The dock is verified by keyboard journeys in two builds of one strict-policy host, with axe scanning every root the island draws
in every state a journey reaches, and by a browser benchmark judged against criteria committed before its harness.**

### a. The hosts

The plain page (`examples/plain-page`) runs the every-tab keyboard journeys in both builds. It mounts through `mountDevtools`
directly, under the strict style policy (`style-src 'self'`) and the hostile stylesheet, and its preview already stands in for the
devtools routes. The island is one mount whatever the host (`packages/devtools-ui/test/host-kinds/HostKinds.test.tsx` shows a plain
page, a React render and an Effect UI element leave the same mount record), so one host covers the dock and the other hosts cover
their wrappers.

The Effect UI newsroom carries what only it has, in both of its projects: the time-travel pause by keyboard, the "caused by
Command" join, and one cross-host pass that opens every tab once through `devtoolsMount` with axe at each, so `effect/ui`'s
development checks run with the dock mounted. The CLI-served page (`qadi devtools`) gets axe and a keyboard pass in
`cli-devtools.spec.ts`. The Next newsroom gets no new spec: its wrapper hands its options to the one mount, which `HostKinds.test.tsx`
and its existing `island.spec.ts` already show.

Rejected: running every journey in every host, which triples the gate's browser time for one shared island; the Effect UI newsroom
as the only host, because its log capacity is 500 and its records are not deterministic per test; a Next development journey, which
would need the owner's tunnel port and would show nothing the plain page's development project does not.

> Superseded in part 2026-12-16 (CCR-QD-623): "The Next newsroom gets no new spec". It gets no new spec file, and one case in an existing
> one: `e2e/dev/sandbox.spec.ts` gained "the guard picked by keyboard, a sandbox started by keyboard, and Hold Pending and Hold
> Rechecking each pressed and released in its popover", because only a React host has a gate the lens can locate and a sandbox to hold
> it in. The case is judged by the same `step` and `finish` as the journeys, through `e2e/support/Journey.ts` and
> `Waits.ts` in that example, and runs from the throwaway 3298 configuration like the rest of that example's development specs.

### b. The two builds

The plain page gains a development build and a development project. `pnpm build:dev` builds with `vite build --mode development
--outDir dist-dev` under explicit `resolve.conditions` that include `development`, because `#mount`, `#sandbox`, `#timeTravel` and
`#joins` are package `imports` conditions, and a `NODE_ENV` define does not reach a condition (ADR-QD-242's harness note). A
second preview on `127.0.0.1:3232` serves `dist-dev` under the same policy and the same middleware. `playwright.config.ts` holds two
projects, `production` (the existing `chromium` project, renamed so a report says which build failed) and `development`, each with
its own `baseURL` and the same journeys.

The production bundle sentinel stays (`node scripts/check-bundle-sentinel.mjs dist`). The development bundle is checked the other
way: it must carry the sandbox's live marker, so a development project that silently served the production modules fails.

Rejected: a second example for the development build, because two copies of the hostile page drift; `vite dev`, because a dev server
transforms per request and is not what a host ships.

### c. The fixture: a per-test backlog over the real stream

A test sets one cookie, `qadi-fixture`, naming its namespace, its backlog size and a seed. The preview's `/api/__decisions` route
then serves that backlog through the real wire encoding (`@qadi/core`'s `encodeStoredRecordString` for each frame's data and
`effect/encoding/Sse`'s encoder for the frame text, the calls the real route makes), then one `synced` frame, and holds the stream
open as the real route does. Without the cookie the route answers exactly as it does today, one `synced` frame and no record, so no
existing spec changes.

The backlog is deterministic: record `i` of a namespace and a seed is the same record on every run, generated in the shape of
`packages/devtools/bench/Backlog.bench.ts` (a seeded mulberry32, one record in ten the second environment's copy, 2% obligation
records) from `@qadi/core`'s public constructors. Evaluation ids and subject ids carry the namespace, so an assertion names a row
without counting the page's other rows. A Playwright fixture (`test.extend`) derives the namespace from the test's id and sets the
cookie; every journey takes it. Playwright already isolates storage per context, so pins and preferences do not leak between tests,
and the namespace keeps a test's rows its own. The page's in-page records (40 decisions and a pair) stay, so the expected row count
is the backlog plus 42: 5,042 on a 5,000-record backlog. In the Effect UI newsroom, whose server log every test shares, a journey
names its rows by the article and persona its own actions used.

Rejected: generating the backlog in the page with `sourceFromRecords`, which never touches the stream decode or the per-frame
batching a real backlog goes through; one shared backlog for every test, which would make one test's assertion depend on test order.

### d. Waits are named states, and a house-style rule refuses the rest

Each example's e2e support exports the states a spec may wait for, each a function over a `Page` that resolves when the page shows
it: the backlog loaded (`aria-rowcount` equals the expected count), the stream connected (the status strip's connection sentence
from `dockText`), a tab shown, a run finished (its announcement), the lens on, the dock dormant. A spec waits only through these or
through Playwright's web-first `expect(...)` assertions. An absence ("nothing is fetched after a 403") needs time to pass, so each
example has one `quietFor(page, millis, reason)` helper, modelled on the Effect UI newsroom's `decideQuiet.ts`, and it holds the
example's only `waitForTimeout`.

A new syntax-tree rule, `e2e-waits`, in `scripts/check-house-style.mjs` reads `examples/*/e2e/**` and the examples' Playwright
configs. It refuses the string `networkidle` in any form and any `waitForTimeout` outside the one helper, whose calls are counted per
file in `E2E_QUIET_BUDGET` and checked in both directions with an AGENTS.md section 6 table. It refuses a `playwright*.config.ts`
under `examples/` whose `retries` is not the literal `0`, or that sets `retries` per project or through `test.describe.configure`.
It plants a violation of each form into a scratch copy on every run and requires each to be refused. It is the first house-style
rule that reads an example, and the rule's own doc comment says why.

The thirty-two existing `networkidle` and `waitForTimeout` call sites in the three examples' specs move to named states. That changes
how a spec waits, never what it asserts. The Next newsroom's specs are run from an uncommitted copy of its config on ports 3299 and
3298, never on its committed ports.

Rejected: a lint-comment convention, which nothing enforces; keeping `networkidle` where no stream is open, because the dock opens a
stream on every page that mounts it, and a rule with exceptions by page cannot be checked.

> Superseded in part 2026-12-16 (CCR-QD-623): "It refuses the string `networkidle` in any form and any `waitForTimeout` outside the one
> helper". The rule also refuses a timer sleep outside `quietFor`, `setTimeout` and `setInterval` as an identifier, an import or a member
> of `globalThis`, `window`, `self` or `global` (Playwright's `test.setTimeout` and `page.clock` are not read, and a deadline that ends a
> wait early is `AbortSignal.timeout`), and it reads every e2e file and every `examples/*/playwright*.config.ts` from the syntax tree
> (`scripts/lib/e2e-waits-scan.mjs`, CCR-QD-613). The Effect UI newsroom's `decideQuiet` waits through its `quietFor`.

### e. What the journeys cover, and what a production build is asserted not to have

Every tab, by keyboard only, in `TAB_ORDER` (`log`, `inspector`, `changes`, `policies`, `roles`, `services`, `simulator`, `pins`,
`access`, `sandbox`, `questions` labelled Guards), reached by Tab from the page, the toggle chord and the tablist's arrow keys; within
each tab every control the phase UI specifications list for it, operated with Enter, Space, the arrows, Home, End and Escape. A
journey never uses a pointer: a count of trusted `pointerdown` events must stay zero, so a step that needs a pointer fails.

Inside the tabs: the Log grid's roving focus to the last of 5,042 rows (End, PageDown) with `aria-rowindex` read back; the
Inspector's five sub-views, the sequence toggle and the copy actions; the point buttons and the Changes list; the Policies explorer,
the diff and the replay with Stop; Pins with an expectation and the tally; the Access matrix grid's keys and who-can; in development
the Sandbox's enter and leave, a fault armed and reset, and the banner; the lens, the pick popover's order on a linked gate, and
Escape's focus return. After every step the journey reads `shadowRoot.activeElement` and its computed outline (at least 2 px, the
measure of ADR-QD-242's C4), and a step that leaves focus on the host or nowhere fails. Under every journey a
`securitypolicyviolation` listener and the console are read: zero violations and zero errors, in both builds. The same tab pass runs
at a 320 px viewport (the 400% zoom reflow width of a 1,280 px window) and in the 280 px side dock. With a host `<dialog>` open
through `showModal()`, the behaviour ADR-QD-242's "Host modals" records holds in both builds: the dock is inert and closing the
dialog restores it. That is re-pinned as accepted, not changed.

A production build's differences are asserted, never skipped: the Sandbox tab holds its one sentence and no fault control, no
banner host is on `body`, the Log has nine columns and no caused-by line, and the routes a production preset does not mount read as
their absence sentences.

> Superseded in part 2026-12-16 (CCR-QD-623): the plain page's list "in development the Sandbox's enter and leave, a fault armed and reset,
> and the banner". `mountDevtools` carries no binding's sandbox seam (only the React and Effect UI wrappers hand one), so the plain
> page's development dock refuses `Start sandbox` with `sandboxText.tab.startRefusedNoBinding`, by design (T-126-95). Its journey
> (`e2e/journeys/sandbox.spec.ts`) reaches every control the refused tab draws, arms a fault and resets it from the strip, and asserts the
> refusal; the production half asserts the one sentence and no control. What a started sandbox asks of the keyboard (focus on the on
> heading, the banner region and the dock yielding to it by `--qd-banner-block`, `Show sandbox lane`, `Reset sandbox` in the tab and in
> the banner, and the banner under a host's `showModal()`) runs in the Effect UI newsroom's development project
> (`examples/effect-ui-newsroom/e2e/dev/sandbox-keyboard.spec.ts`), where the banner root is scanned by axe too.

The newsroom's journeys (section a): in its development project, the time-travel pause reached and released by keyboard at a past
log point, the page paused and resumed, the cause cell and the Inspector's caused-by line read by keyboard, axe at each; in both
projects, the cross-host pass. The CLI page's pass covers every tab of the production dock `qadi devtools` serves, in both schemes,
reusing the suite's spawned bin and its port-0 rule.

INV-QD-518 is the invariant: every tab and every control the dock draws is reached by keyboard alone, with focus visible and never
lost, in both builds.

### f. The journeys join `pnpm check` through the existing example step

The plain page's `check` script gains `build:dev`, the development sentinel and both projects. The Effect UI newsroom's `check`
already runs both of its projects. No step is added to `pnpm check`, so `check:pr` (derived by `scripts/run-check.mjs`) runs the
journeys without growing. The definitions-of-done rows for the two examples are reworded for what they now prove, in the same commit
as the script edit, and gate 11 (`node scripts/check-dod-table.mjs`) passes on that commit.

The plain page's step may grow by at most four minutes on the reference machine. Its duration at the phase's base commit
(`7931441274f992c8408e71432cc9b6abd2304b96`) was 29 seconds of wall time for `pnpm --filter @qadi/example-plain-page check`
(46 tests), recorded in plan 01's summary; each plan that grows it measures before and after, and a larger cost is a finding the
plan reduces (shared pages per describe, fewer redundant reloads) before it merges.

Rejected: a new `pnpm e2e` step, which lengthens `check:pr` and adds a definitions-of-done row for what an existing row already runs.

### g. Chromium only

[ADR-QD-245](./245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md) section h measured
Chromium 158, Firefox 159 and WebKit 27.2 on the claims that differ by engine (how a style policy treats an adopted sheet and a
`<style>` in an open shadow root) and found the three identical. Every engine is a browser install in `pnpm check`. The journeys run
in Chromium only. Rejected: a Firefox or WebKit project, recorded for the day an engine-specific defect is found.

### h. Axe in every root, in every state

Axe scans through `AxeBuilder.include({ fromShadowDom: [host, ...] })` into each root the island draws: the dock, the lens overlay
and the sandbox banner (its own host on `body`). The tags are `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` and `wcag22aa`, unchanged.
The page around the dock is never scanned: the hostile page breaks rules on purpose. The states are the pill; every tab, sub-view and
popover; the 5,042-row log scrolled to its middle and its end; the empty and error explanations (no source, connected but silent,
refused 403, sink absent, another process's log); a run in progress and finished; the sandbox on with its banner; in both schemes and
both builds.

The acceptance rule stays as `examples/plain-page/e2e/a11y.spec.ts` has it: a violation fails, and an `incomplete` result fails unless
`INCOMPLETE_ACCEPTED` names it with a reason or the measured scroll-edge rule accepts it. No rule is disabled and no scope narrowed to
make a state pass. The scan moves out of `a11y.spec.ts` into the plain page's e2e support as one helper every journey calls, and the
Effect UI newsroom and the CLI spec use the same shape.

> Superseded in part 2026-12-16 (CCR-QD-623): "an `incomplete` result fails unless `INCOMPLETE_ACCEPTED` names it with a reason or the
> measured scroll-edge rule accepts it". `INCOMPLETE_ACCEPTED` keeps its rows, each with a reason a reviewer can read back, and three
> measurements decide the rest, none by selector: the scroll-edge cut and the node scrolled into view and scanned there, an ancestor's
> edge through its text, and text over a background gradient, whose worst contrast is read from the drawn pixels behind the text and
> accepted only at WCAG's 4.5:1, or 3:1 for large text (`examples/plain-page/e2e/support/Axe.ts`, `MEASURED_CONTRAST`,
> `ANCESTOR_EDGE_CUT`, `cutByScrollEdge`). The Effect UI newsroom carries its own copy, with the banner root. INV-QD-517 is the invariant: the island's roots carry no axe violation at the
five tags, in any state the journeys reach, in either build.

Forced colours is not an axe state (axe judges author colours); it is judged by its own journey and its stylesheet test (section i).

### i. Four accessibility corrections

The journeys and the earlier reviews name four defects. Each is a behaviour of `spec/behaviors/36-devtools-island.md`:

- **Forced colours, BEH-QD-1076.** Every state the dock shows by colour has a `@media (forced-colors: active)` rule in system
  colours (`Highlight`, `CanvasText`, `ButtonText`, borders and outline styles): the selected log row, the `aria-pressed` fill, the
  selected tab's underline, the verdict tag fills and the status dots join the rules that exist (the lens outlines, the matrix cell,
  the coverage swatches, the banner). A closed table in the stylesheet test lists every class whose state is drawn by colour and
  requires a rule for each, so a class added without one fails; a journey under `page.emulateMedia({ forcedColors: "active" })`
  reads the computed style of each state. INV-QD-519 is the invariant, enforced by that test.
- **One description carrier, BEH-QD-1077.** An element's description is carried once, by `aria-describedby` naming a span in its
  own root. Where a `title` carries the same text it is dropped; a `title` stays only where it carries different text (the full
  value of an ellipsized cell) and no description names it. A test refuses any element whose `title` equals the text its
  `aria-describedby` names, and a journey reads Chromium's accessibility tree for the id and cause cells and finds the sentence
  once. Rejected: `title` as the only carrier, because a description from `title` is announced inconsistently across screen readers
  and the hidden span already exists for every case.
- **Reflow, BEH-QD-1078.** At 320 px and in the 280 px side dock no root scrolls sideways; both tablists carry a CSS-only overflow
  cue at the edge that has more (a background-attachment edge shade in the tokens, safe under the strict policy), and the focused
  tab is wholly in view with its ring not clipped.
- **Focus on open, BEH-QD-1079.** Opening the dock focuses the selected tab after the renderer's first commit, whatever the
  backlog. The ten-frame count (`FOCUS_FRAMES`) and its `shortcut:` comment go; a renderer that never commits moves nothing. The
  on-demand mount keeps its rule that a viewer who moved to a host field during the probe keeps it.

### j. The benchmark harness

The harness rebuilds ADR-QD-242's spike harness against the plain page. It lives in `examples/plain-page/bench/`, with its own
Playwright config (`playwright.bench.config.ts`: one worker, Chromium headless, no retries) against the production build on a third
preview, `127.0.0.1:3233`, so it measures the shipped mount end to end under the strict policy.

The preview's decisions route, in a bench mode the bench cookie `qadi-bench` selects, serves the 5,000-record backlog of section c
and then, once the harness posts `/api/__bench-live` (an exact `204`, sent when the backlog is drawn and a row focused), streams live
records at 50 and at 500 records/s for 10 s each, deterministic (record `i` is the same in every run), through
the real wire encoding and `sourceFromStream`.

> Superseded 2026-12-15 (CCR-QD-622): "serves the 5,000-record backlog of section c and then streams live records". The live phase
> waits for the harness's `POST /api/__bench-live` (`examples/plain-page/vite.config.ts`, `bench/feed.measure.ts`), so every run is
> measured from the same point after the backlog is drawn.
 The measures are ADR-QD-242's: one in-page `requestAnimationFrame` sampler (the frame
delta, the row elements in every open root, the focused row's index), a `longtask` observer, and keypress-to-paint from an
ArrowDown's `keydown` timestamp to the end of the first frame whose focused row differs; 60 scroll steps of 2,000 px and 60
ArrowDown presses, 80 ms apart. Two are added: open-to-interactive (the chord's `keydown` to the selected tab focused on a 5,042-row
log) and the JS heap after a forced collection (CDP `HeapProfiler.collectGarbage`, then `Runtime.getHeapUsage`), read after the
backlog and after the 500 records/s run. The judged runs are unthrottled and, where the criteria say, under a 4x CPU throttle through
CDP `Emulation.setCPUThrottlingRate`. The development build is measured and recorded, never judged: React's development checks are
not what a viewer's production dock runs.

Rejected: a `vitest bench` of the island's state functions, because the model's benches already cover the pure work and frame and
input latency exist only in a browser; `@vitest/browser`, a new dependency, where the requirements rule out bumping the test tools.

### k. The pre-registered criteria

The criteria are fixed here and committed as data in `examples/plain-page/bench/feed.criteria.json` in the same commit as this
record, before any harness file exists. **Git order is the proof**: a criterion fixed after a measurement proves nothing (the rule
of ADR-QD-242 section 2). **Bounds are inclusive**: a measured value exactly equal to a bound passes. **No bound is retuned after a
measurement; a miss is a miss.** **A measure with no value is a miss**, never a pass, and the reader prints it as `MISS`.

The inputs, the same for every criterion: a backlog of 5,000; rates of 50 and 500 records/s; 10 s per run; 60 scroll steps of
2,000 px; 60 ArrowDown presses, 80 ms apart; CPU throttle rates 1 and 4. The measure vocabulary is closed: `frame_p95_ms` (ms),
`keypress_to_paint_p95_ms` (ms), `longest_task_ms` (ms), `max_row_elements` (count), `focus_kept` (boolean),
`open_to_interactive_ms` (ms), `heap_growth_ratio` (ratio) and `presses_painted` (count).

- **F1**, unthrottled, after the 5,000-record backlog, at 50 and at 500 records/s: ADR-QD-242's C1 bounds, kept.
- **F2**, open to interactive on 5,042 rows, unthrottled.
- **F3**, bounded memory: the heap after the 500 records/s run is at most 1.5 times the heap after the backlog. Every model store
  is bounded (DVMOD-03), so growth past that is a leak.
- **F4**, under a 4x throttle at 50 records/s: the known gap ADR-QD-242 carried here.
- **F5**, under a 4x throttle at 500 records/s: every one of the 60 presses paints a new focused row and focus is kept. Input is
  never dropped, even when frames are slow; that run's frame p95 and latency are recorded, not judged.

One row per measure and per record; the table and the JSON state the same measures, bounds, units and scopes.

| Criterion | Measure | Operator | Bound | Unit | Scope | Judged |
| --------- | ------- | -------- | ----- | ---- | ----- | ------ |
| F1 | `frame_p95_ms` | `<=` | 33.4 | ms | `rate_50` | judged |
| F1 | `keypress_to_paint_p95_ms` | `<=` | 100 | ms | `rate_50` | judged |
| F1 | `longest_task_ms` | `<=` | 200 | ms | `rate_50` | judged |
| F1 | `max_row_elements` | `<=` | 100 | count | `rate_50` | judged |
| F1 | `focus_kept` | `==` | true | boolean | `rate_50` | judged |
| F1 | `frame_p95_ms` | `<=` | 33.4 | ms | `rate_500` | judged |
| F1 | `keypress_to_paint_p95_ms` | `<=` | 100 | ms | `rate_500` | judged |
| F1 | `longest_task_ms` | `<=` | 200 | ms | `rate_500` | judged |
| F1 | `max_row_elements` | `<=` | 100 | count | `rate_500` | judged |
| F1 | `focus_kept` | `==` | true | boolean | `rate_500` | judged |
| F2 | `open_to_interactive_ms` | `<=` | 1000 | ms | `backlog_5000` | judged |
| F3 | `heap_growth_ratio` | `<=` | 1.5 | ratio | `rate_500` | judged |
| F4 | `frame_p95_ms` | `<=` | 66.8 | ms | `cpu_4x_rate_50` | judged |
| F4 | `keypress_to_paint_p95_ms` | `<=` | 200 | ms | `cpu_4x_rate_50` | judged |
| F4 | `focus_kept` | `==` | true | boolean | `cpu_4x_rate_50` | judged |
| F5 | `presses_painted` | `==` | 60 | count | `cpu_4x_rate_500` | judged |
| F5 | `focus_kept` | `==` | true | boolean | `cpu_4x_rate_500` | judged |
| F5 | `frame_p95_ms` | none | none | ms | `cpu_4x_rate_500` | recorded, not judged |
| F5 | `keypress_to_paint_p95_ms` | none | none | ms | `cpu_4x_rate_500` | recorded, not judged |
| F2 | `open_to_interactive_ms` | none | none | ms | `dev_backlog_5000` | recorded, not judged |
| F1 | `frame_p95_ms` | none | none | ms | `dev_rate_50` | recorded, not judged |
| F1 | `keypress_to_paint_p95_ms` | none | none | ms | `dev_rate_50` | recorded, not judged |
| F1 | `longest_task_ms` | none | none | ms | `dev_rate_50` | recorded, not judged |
| F1 | `max_row_elements` | none | none | count | `dev_rate_50` | recorded, not judged |
| F1 | `focus_kept` | none | none | boolean | `dev_rate_50` | recorded, not judged |
| F1 | `frame_p95_ms` | none | none | ms | `dev_rate_500` | recorded, not judged |
| F1 | `keypress_to_paint_p95_ms` | none | none | ms | `dev_rate_500` | recorded, not judged |
| F1 | `longest_task_ms` | none | none | ms | `dev_rate_500` | recorded, not judged |
| F1 | `max_row_elements` | none | none | count | `dev_rate_500` | recorded, not judged |
| F1 | `focus_kept` | none | none | boolean | `dev_rate_500` | recorded, not judged |
| F3 | `heap_growth_ratio` | none | none | ratio | `dev_rate_500` | recorded, not judged |

The records are the `records` array of the JSON, each carrying `recorded_not_judged: true`: they are printed and never judged. A
development scope (`dev_backlog_5000`, `dev_rate_50`, `dev_rate_500`) records every measure its production scope judges.

**The owner's flag on these bounds.** The phase's context flagged them for the owner: "the bounds are this file's, set before
measurement. The owner may change any before the ADR commit; after it, only by a superseding ADR." F1 keeps ADR-QD-242's bounds;
F2 to F5 are new. The flag is settled under the owner's standing rule (decided autonomously): the bounds are accepted as written, and
from this commit on a bound changes only by a record that supersedes this one.

> **As built (2026-12-16, CCR-QD-623).** The bounds above stand as written, and the closed vocabulary grew by superseding records, as the
> sentence allows: `scripts/bench/criteria.mjs`'s `MEASURES` has fourteen names, the eight above and the six of
> [ADR-QD-252](./252-the-docks-heap-is-flat-at-capacity-a-pre-registered-leak-measure.md)'s F6 (`heap_window_ratio`,
> `heap_window_start_mb`, `heap_window_end_mb`) and [ADR-QD-253](./253-the-docks-live-set-is-flat-at-capacity-the-last-leak-measure.md)'s F7
> (`live_total_ratio`, `live_total_start_mb`, `live_total_end_mb`), and `feed.criteria.json` holds F6 and F7 beside the F1 to F5 rows
> of the table. F1 to F5 are unchanged in it.

### l. The reader

`pnpm bench` runs the harness. The root `bench` script becomes `vitest bench --run --maxWorkers=6 && pnpm --filter @qadi/example-plain-page bench`,
and the example's `bench` script builds, serves and runs the harness, which writes its run files into the git-ignored
`examples/plain-page/bench/results/`. The reader is the existing criteria reader: `scripts/bench/criteria.mjs` gains a `--measures`
input (a run file of named measures with scopes, the shape of ADR-QD-242's `results.json`) beside its `vitest bench --reporter=json --outputFile` input,
judged by the same rules extended to a measure (at most and equals, over a closed measure table) and printing ADR-QD-242's line format
(criterion, measure, value, operator, bound, `PASS` or `MISS`, scope; a record has no verdict). Its `--self-test` grows the measures
cases: a pass, a miss of each kind, a bound met exactly, a measure the criteria do not name and a criterion naming an unknown measure.

`pnpm bench` stays out of `pnpm check` (ADR-QD-034: a timing threshold on a shared runner fails for reasons unrelated to the
change). The reader's self-test is in it, as gate 34 (`node scripts/bench/criteria.mjs --self-test`); that row's text changes and
the step stays one. Rejected: a second reader script, because two readers of one criteria form drift.

> Superseded 2026-12-15 (CCR-QD-622): "`vitest bench --run && pnpm --filter @qadi/example-plain-page bench`". The root `bench` script
> in `package.json` carries `--maxWorkers=6` on its `vitest bench` step.

### m. A miss is a finding

The plan that first runs the harness records every printed line in this record's Measured section (the host, the versions, the git
blob of the criteria file, the lines), as ADR-QD-242 did. A miss of F1, F2, F3 or F5 is a defect: the phase fixes it (per-frame batch
bounds, yielding, a virtual window) and re-runs. A miss that cannot be fixed inside the phase is recorded as a known gap and goes to
the owner before the phase closes. A miss of F4 is recorded with its cause, and fixed if the cause is the island's.

### n. The planner's choices

Each with its reason:

- **The fixture cookie** is `qadi-fixture`, its fields joined by `|`: `ns:<ns>|backlog:<n>|seed:<s>`, with an optional
  `mode:<explanation>` field that selects an empty or error explanation. A `;` ends a cookie value in the `Cookie` header and `,` is
  not a cookie octet, so neither can join fields.
- **The bench cookie** is `qadi-bench`: `backlog:<n>|rate:<n>|seconds:<n>|seed:<s>`, by the same rule.
- **The modules**: `examples/plain-page/fixture/Backlog.ts` (the deterministic generator), `e2e/support/Waits.ts`,
  `e2e/support/Fixture.ts`, `e2e/support/Journey.ts` and `e2e/support/Axe.ts`, the journeys in `e2e/journeys/*.spec.ts`,
  `bench/feed.measure.ts` and `playwright.bench.config.ts`, and the git-ignored `bench/results/`. One support module per concern, so
  the house-style rule and a reader find each by its name.
- **The development build** is `NODE_ENV=development vite build --mode development --outDir dist-dev` with `resolve.conditions`
  `["module", "browser", "development"]`. Vite keeps `NODE_ENV` at `production` under `--mode development` alone, so React's and
  `effect`'s development checks would stay off without it.
- **The development sentinel** is `node scripts/check-bundle-sentinel.mjs --development`, a second mode of the existing script, not
  a second script: it requires `qadi-sandbox-live` in some chunk and skips the lazy-renderer rule, which the eager development mount
  does not meet by design.
- **The reader's measures form** is `--measures`, with a closed measure table, so a run file that names an unknown measure is a
  refusal and not a silent pass.
- **INV-QD-518** is assigned to keyboard reachability (section e); INV-QD-517 is axe (section h) and INV-QD-519 forced colours
  (section i).
- **The renderer's first-commit signal** is a `Deferred` named `committed` on `IslandInput`, completed by the `Dock`'s first layout
  effect. The renderer already owns that moment, and the mount reads it through the existing render input, so `mount/` imports no
  framework.
- **The pointer guard** of section e counts trusted `pointerdown` events during a journey, which must stay zero.
- **The review's screenshots** come from one throwaway script kept outside the repository: a one-time read, not a pixel-golden gate.

> **As built (2026-12-16, CCR-QD-623): the planner's choices read against the code.** The bench cookie, the development build
> command, the development sentinel, the reader's `--measures` form, the invariant ids and the first-commit signal hold as written
> (`examples/plain-page/package.json` `build:dev`, `scripts/check-bundle-sentinel.mjs --development`, `scripts/bench/criteria.mjs`,
> `packages/devtools-ui/src/Mount.ts` `committed`, completed by the `Dock`'s first layout effect through the renderer's
> `onFirstCommit`). Three of the choices above are narrower or wider than their sentences, and the old sentence is kept here:
>
> - **The fixture cookie.** "with an optional `mode:<explanation>` field that selects an empty or error explanation". The field's
>   value is one of four, `silent`, `refused`, `sink-absent` and `foreign` (`FIXTURE_MODES` in
>   `examples/plain-page/fixture/Backlog.ts`), and the whole value is one grammar: `ns` is one to 32 characters of `a-z`, `0-9` and
>   `-`, `backlog` at most five digits and at most `MAX_BACKLOG` (10,000), `seed` an optionally negative integer of at most ten digits.
>   A value outside the grammar, a mode outside the four included, is no fixture, and the route answers as it does without the cookie.
> - **The modules.** "One support module per concern" holds, with two more concerns than the list names: `e2e/support/Open.ts`
>   (opening the dock from the host, and the keys that walk to a named element or a Log row, moved out of `shell.spec.ts` when a
>   second spec needed them) and `e2e/support/Frames.ts` (holding the page's animation frames so a chunked run stays running). The
>   bench cookie's grammar and its live writer (`parseBench`, `streamBench`) live in `fixture/Backlog.ts` beside the fixture's, because
>   the one preview server reads both.
> - **The pointer guard.** "counts trusted `pointerdown` events during a journey, which must stay zero". The guard counts every
>   trusted `pointerdown`, `mousedown` and `touchstart` (`startJourney` in `e2e/support/Journey.ts`), reports through a binding so a
>   count survives a navigation, and `finish` fails on a count above zero.

## Consequences

- (+) Every claim of the devtools milestone is exercised in a real browser by keyboard, in the two builds a host ships, inside
  `pnpm check`, without a new step.
- (+) A wait in an example reads a state, and the rule that refuses the rest plants its own violations, so it cannot rot into a
  convention.
- (+) The benchmark's bounds are on record before anything can measure them, and the reader that judges them is the one the model's
  benches already use.
- (+) ADR-QD-242's carried gap is judged against bounds, not left as a record.
- (−) The plain page's step grows (bounded at four minutes over its 29-second base).
- (−) Only Chromium is driven; an engine-specific defect is found by a person, not the gate.
- (−) `pnpm bench` needs a browser and a free `127.0.0.1:3233`, and its numbers are this host's: a bound is judged on the reference
  machine, and a run elsewhere is a record.

## What enforces it

As decided, before it is built: the `e2e-waits` rule and `E2E_QUIET_BUDGET` in `scripts/check-house-style.mjs`, with an AGENTS.md
section 6 table checked in both directions and planted violations on every run; the journeys in the plain page's two projects, run
by its `check` script through gate 17 (`pnpm --filter @qadi/example-plain-page check`), and the newsroom's, run by gate 16
(`pnpm --filter @qadi/example-effect-ui check`), with the definitions-of-done table read by gate 11 (`node scripts/check-dod-table.mjs`);
the shared axe helper (INV-QD-517); the forced-colours table in the stylesheet test (INV-QD-519); the production and development
bundle sentinels (`node scripts/check-bundle-sentinel.mjs`); the reader's self-test, gate 34 (`node scripts/bench/criteria.mjs --self-test`);
and `node scripts/surface-diff.mjs compare` against the phase's base snapshot, which must report no change.

## Measured

The harness's measured runs, by plan 25 of phase 128 (CCR-QD-608): `pnpm --filter @qadi/example-plain-page bench < /dev/null`, three
times on one commit (run 1), then three times on the commit of the fix run 1 forced (run 2), every line the reader (`node scripts/bench/criteria.mjs --measures`, section l) printed kept verbatim. The plan
directory's `128-bench-run.txt` holds the same lines. No bound, measure or scope was changed after a measurement, and a miss is a miss.

**Host and inputs.** macOS 26.6.2 on an Apple M3 Pro (12 cores, 36 GB), `Darwin arm64`, Node v26.13.0, Chromium 158.0.8127.18
headless from Playwright 1.65.0, Vite 8.1.5. Run 1's commit is `a836e424f067bba5c748b87c6a15085f23a45ea4`, and
`feed.criteria.json` is the file committed in `f606771c7248ddd7086e63e895e8fcf812f37a7c`, unchanged since. The host was shared with
other work: the harness prints the load average (1, 5 and 15 minutes) as each scope starts, and the 1-minute figure was 10 to 31 over
run 1. A timing here is this host's on that day.

**Run 1's printed lines.** Columns, tab-separated: criterion, measure, value, operator, bound, verdict, scope. A record prints `-` for
its operator and bound and `RECORDED` for its verdict.

```text
# run 1 a836e424f067bba5c748b87c6a15085f23a45ea4 repeat 1 of 3; 2026-12-14; Darwin arm64; node v26.13.0; Chromium 158.0.8127.18; Playwright 1.65.0; HEAD a836e424f067bba5c748b87c6a15085f23a45ea4; feed.criteria.json f606771c7248ddd7086e63e895e8fcf812f37a7c
F1	frame_p95_ms	33.30000000000018	<=	33.4	PASS	rate_50
F1	keypress_to_paint_p95_ms	47	<=	100	PASS	rate_50
F1	longest_task_ms	0	<=	200	PASS	rate_50
F1	max_row_elements	24	<=	100	PASS	rate_50
F1	focus_kept	true	==	true	PASS	rate_50
F1	frame_p95_ms	33.40000000000009	<=	33.4	MISS	rate_500
F1	keypress_to_paint_p95_ms	66.60000002384186	<=	100	PASS	rate_500
F1	longest_task_ms	63	<=	200	PASS	rate_500
F1	max_row_elements	24	<=	100	PASS	rate_500
F1	focus_kept	true	==	true	PASS	rate_500
F2	open_to_interactive_ms	482.39999997615814	<=	1000	PASS	backlog_5000
F3	heap_growth_ratio	3.7342557640102867	<=	1.5	MISS	rate_500
F4	frame_p95_ms	116.60000000000036	<=	66.8	MISS	cpu_4x_rate_50
F4	keypress_to_paint_p95_ms	117.79999995231628	<=	200	PASS	cpu_4x_rate_50
F4	focus_kept	true	==	true	PASS	cpu_4x_rate_50
F5	presses_painted	60	==	60	PASS	cpu_4x_rate_500
F5	focus_kept	true	==	true	PASS	cpu_4x_rate_500
F5	frame_p95_ms	150	-	-	RECORDED	cpu_4x_rate_500
F5	keypress_to_paint_p95_ms	25.200000047683716	-	-	RECORDED	cpu_4x_rate_500
F2	open_to_interactive_ms	224.19999992847443	-	-	RECORDED	dev_backlog_5000
F1	frame_p95_ms	33.19999999999891	-	-	RECORDED	dev_rate_50
F1	keypress_to_paint_p95_ms	49.300000071525574	-	-	RECORDED	dev_rate_50
F1	longest_task_ms	0	-	-	RECORDED	dev_rate_50
F1	max_row_elements	24	-	-	RECORDED	dev_rate_50
F1	focus_kept	true	-	-	RECORDED	dev_rate_50
F1	frame_p95_ms	33.400000000001455	-	-	RECORDED	dev_rate_500
F1	keypress_to_paint_p95_ms	71.20000004768372	-	-	RECORDED	dev_rate_500
F1	longest_task_ms	84	-	-	RECORDED	dev_rate_500
F1	max_row_elements	24	-	-	RECORDED	dev_rate_500
F1	focus_kept	true	-	-	RECORDED	dev_rate_500
F3	heap_growth_ratio	3.5983345055224034	-	-	RECORDED	dev_rate_500
# run 1 a836e424f067bba5c748b87c6a15085f23a45ea4 repeat 2 of 3; 2026-12-14; Darwin arm64; node v26.13.0; Chromium 158.0.8127.18; Playwright 1.65.0; HEAD a836e424f067bba5c748b87c6a15085f23a45ea4; feed.criteria.json f606771c7248ddd7086e63e895e8fcf812f37a7c
F1	frame_p95_ms	33.29999999999927	<=	33.4	PASS	rate_50
F1	keypress_to_paint_p95_ms	42.799999952316284	<=	100	PASS	rate_50
F1	longest_task_ms	0	<=	200	PASS	rate_50
F1	max_row_elements	24	<=	100	PASS	rate_50
F1	focus_kept	true	==	true	PASS	rate_50
F1	frame_p95_ms	33.400000000000546	<=	33.4	MISS	rate_500
F1	keypress_to_paint_p95_ms	68.69999992847443	<=	100	PASS	rate_500
F1	longest_task_ms	79	<=	200	PASS	rate_500
F1	max_row_elements	24	<=	100	PASS	rate_500
F1	focus_kept	true	==	true	PASS	rate_500
F2	open_to_interactive_ms	300.2000000476837	<=	1000	PASS	backlog_5000
F3	heap_growth_ratio	3.7162670011294283	<=	1.5	MISS	rate_500
F4	frame_p95_ms	116.69999999999891	<=	66.8	MISS	cpu_4x_rate_50
F4	keypress_to_paint_p95_ms	127.10000002384186	<=	200	PASS	cpu_4x_rate_50
F4	focus_kept	true	==	true	PASS	cpu_4x_rate_50
F5	presses_painted	60	==	60	PASS	cpu_4x_rate_500
F5	focus_kept	true	==	true	PASS	cpu_4x_rate_500
F5	frame_p95_ms	150	-	-	RECORDED	cpu_4x_rate_500
F5	keypress_to_paint_p95_ms	23.799999952316284	-	-	RECORDED	cpu_4x_rate_500
F2	open_to_interactive_ms	226.09999990463257	-	-	RECORDED	dev_backlog_5000
F1	frame_p95_ms	33.19999999999982	-	-	RECORDED	dev_rate_50
F1	keypress_to_paint_p95_ms	37.799999952316284	-	-	RECORDED	dev_rate_50
F1	longest_task_ms	0	-	-	RECORDED	dev_rate_50
F1	max_row_elements	24	-	-	RECORDED	dev_rate_50
F1	focus_kept	true	-	-	RECORDED	dev_rate_50
F1	frame_p95_ms	50	-	-	RECORDED	dev_rate_500
F1	keypress_to_paint_p95_ms	91.89999997615814	-	-	RECORDED	dev_rate_500
F1	longest_task_ms	90	-	-	RECORDED	dev_rate_500
F1	max_row_elements	24	-	-	RECORDED	dev_rate_500
F1	focus_kept	true	-	-	RECORDED	dev_rate_500
F3	heap_growth_ratio	3.433806460066301	-	-	RECORDED	dev_rate_500
# run 1 a836e424f067bba5c748b87c6a15085f23a45ea4 repeat 3 of 3; 2026-12-14; Darwin arm64; node v26.13.0; Chromium 158.0.8127.18; Playwright 1.65.0; HEAD a836e424f067bba5c748b87c6a15085f23a45ea4; feed.criteria.json f606771c7248ddd7086e63e895e8fcf812f37a7c
F1	frame_p95_ms	16.80000000000109	<=	33.4	PASS	rate_50
F1	keypress_to_paint_p95_ms	43.89999997615814	<=	100	PASS	rate_50
F1	longest_task_ms	122	<=	200	PASS	rate_50
F1	max_row_elements	24	<=	100	PASS	rate_50
F1	focus_kept	true	==	true	PASS	rate_50
F1	frame_p95_ms	33.40000000000009	<=	33.4	MISS	rate_500
F1	keypress_to_paint_p95_ms	59	<=	100	PASS	rate_500
F1	longest_task_ms	64	<=	200	PASS	rate_500
F1	max_row_elements	24	<=	100	PASS	rate_500
F1	focus_kept	true	==	true	PASS	rate_500
F2	open_to_interactive_ms	393.09999990463257	<=	1000	PASS	backlog_5000
F3	heap_growth_ratio	3.7817319932502445	<=	1.5	MISS	rate_500
F4	frame_p95_ms	116.69999999999982	<=	66.8	MISS	cpu_4x_rate_50
F4	keypress_to_paint_p95_ms	104.69999992847443	<=	200	PASS	cpu_4x_rate_50
F4	focus_kept	true	==	true	PASS	cpu_4x_rate_50
F5	presses_painted	60	==	60	PASS	cpu_4x_rate_500
F5	focus_kept	true	==	true	PASS	cpu_4x_rate_500
F5	frame_p95_ms	133.29999999999927	-	-	RECORDED	cpu_4x_rate_500
F5	keypress_to_paint_p95_ms	20.799999952316284	-	-	RECORDED	cpu_4x_rate_500
F2	open_to_interactive_ms	196.29999995231628	-	-	RECORDED	dev_backlog_5000
F1	frame_p95_ms	16.800000000000182	-	-	RECORDED	dev_rate_50
F1	keypress_to_paint_p95_ms	37.5	-	-	RECORDED	dev_rate_50
F1	longest_task_ms	0	-	-	RECORDED	dev_rate_50
F1	max_row_elements	24	-	-	RECORDED	dev_rate_50
F1	focus_kept	true	-	-	RECORDED	dev_rate_50
F1	frame_p95_ms	33.399999999999636	-	-	RECORDED	dev_rate_500
F1	keypress_to_paint_p95_ms	58.200000047683716	-	-	RECORDED	dev_rate_500
F1	longest_task_ms	63	-	-	RECORDED	dev_rate_500
F1	max_row_elements	24	-	-	RECORDED	dev_rate_500
F1	focus_kept	true	-	-	RECORDED	dev_rate_500
F3	heap_growth_ratio	3.6797425160999455	-	-	RECORDED	dev_rate_500
```

**Run 1, each criterion, the same verdict in all three repeats.**

- **F1: MISS.** Every `rate_50` measure passes, and so does every `rate_500` measure but one: `frame_p95_ms` at `rate_500` is
  33.40000000000009, 33.400000000000546 and 33.40000000000009 against an inclusive 33.4.
- **F2: PASS.** Open to interactive on 5,042 rows took 482, 300 and 393 ms against 1,000.
- **F3: MISS.** The heap after the 500 records/s run was 3.73, 3.72 and 3.78 times the heap after the backlog, against 1.5.
- **F4: MISS** on `frame_p95_ms` at `cpu_4x_rate_50`: 116.6, 116.7 and 116.7 ms against 66.8. Its keypress-to-paint p95 (118, 127
  and 105 ms against 200) and focus pass.
- **F5: PASS.** All 60 presses painted under a 4x throttle at 500 records/s, and focus was kept, in every repeat.

The production `cpu_4x_rate_500` frame p95 (150 ms each time) and keypress-to-paint p95 (25, 23 and 24 ms) are records, printed and
not judged. The development build's scopes are recorded and not judged, as section k states: React's development checks are not
what a viewer's production dock runs.

**The cause of the run 1 misses.** One defect was behind the F1 and F4 frame misses and most of F3's growth. It was found with a
sampling heap profile of the live phase and a CPU profile of a `cpu_4x_rate_50` run, both scratch scripts outside the repository.
The sightings rail (`policiesSeen` in `packages/devtools/src/model/Catalogue.ts`) is recomputed over every held record whenever the
log moves. It grouped records by `Equal.equals` against the keys of its own walk, and the walk's first key was the newest record's
policy, which is new on every frame. So every recompute deep-compared every held policy again, and Effect's equality cache kept each
compared pair for as long as both policies lived. In the CPU profile, the rail took 2.2 s of the 7.1 s the store updates took
(structural equality 1.6 s of it). Of the 38 MB the live phase left on the heap, the sampling profile put 27.7 MB on the equality
cache's map writes under the rail. The fix keeps a weakly keyed stand-in for each policy the rail has matched. A walk resolves new
records oldest first against the keys of the records before them and then groups by identity, so a held policy is compared once and
never again. Its test, `a recompute after one new record compares none of the policies it already matched`
(`packages/devtools/test/model/Catalogue.test.ts`), counts the reads of a policy field on a recompute after one new record: 202
before the fix, under 10 after it. Fix commit `a3e448c69f5cffd33b3bbf7a8dca6abf9c1422e5`.

**Run 2, on the fix commit, three repeats** (the same command and host; the load average is printed above each repeat, and the
1-minute figure was 42 to 114).

```text
# run 2 a3e448c69f5cffd33b3bbf7a8dca6abf9c1422e5 repeat 1 of 3; 2026-12-14; Darwin arm64; node v26.13.0; Chromium 158.0.8127.18; Playwright 1.65.0; HEAD a3e448c69f5cffd33b3bbf7a8dca6abf9c1422e5 (the fix: policiesSeen matches each held policy once); feed.criteria.json f606771c7248ddd7086e63e895e8fcf812f37a7c
F1	frame_p95_ms	16.700000000000728	<=	33.4	PASS	rate_50
F1	keypress_to_paint_p95_ms	37.300000071525574	<=	100	PASS	rate_50
F1	longest_task_ms	0	<=	200	PASS	rate_50
F1	max_row_elements	24	<=	100	PASS	rate_50
F1	focus_kept	true	==	true	PASS	rate_50
F1	frame_p95_ms	16.700000000000728	<=	33.4	PASS	rate_500
F1	keypress_to_paint_p95_ms	33.5	<=	100	PASS	rate_500
F1	longest_task_ms	0	<=	200	PASS	rate_500
F1	max_row_elements	24	<=	100	PASS	rate_500
F1	focus_kept	true	==	true	PASS	rate_500
F2	open_to_interactive_ms	324.40000009536743	<=	1000	PASS	backlog_5000
F3	heap_growth_ratio	1.54577688199851	<=	1.5	MISS	rate_500
F4	frame_p95_ms	50.09999999999991	<=	66.8	PASS	cpu_4x_rate_50
F4	keypress_to_paint_p95_ms	69.60000002384186	<=	200	PASS	cpu_4x_rate_50
F4	focus_kept	true	==	true	PASS	cpu_4x_rate_50
F5	presses_painted	60	==	60	PASS	cpu_4x_rate_500
F5	focus_kept	true	==	true	PASS	cpu_4x_rate_500
F5	frame_p95_ms	99.90000000000055	-	-	RECORDED	cpu_4x_rate_500
F5	keypress_to_paint_p95_ms	121.19999992847443	-	-	RECORDED	cpu_4x_rate_500
F2	open_to_interactive_ms	206.89999997615814	-	-	RECORDED	dev_backlog_5000
F1	frame_p95_ms	16.799999999999272	-	-	RECORDED	dev_rate_50
F1	keypress_to_paint_p95_ms	37.700000047683716	-	-	RECORDED	dev_rate_50
F1	longest_task_ms	0	-	-	RECORDED	dev_rate_50
F1	max_row_elements	24	-	-	RECORDED	dev_rate_50
F1	focus_kept	true	-	-	RECORDED	dev_rate_50
F1	frame_p95_ms	33.399999999999636	-	-	RECORDED	dev_rate_500
F1	keypress_to_paint_p95_ms	53.800000071525574	-	-	RECORDED	dev_rate_500
F1	longest_task_ms	73	-	-	RECORDED	dev_rate_500
F1	max_row_elements	24	-	-	RECORDED	dev_rate_500
F1	focus_kept	true	-	-	RECORDED	dev_rate_500
F3	heap_growth_ratio	1.5262689838752832	-	-	RECORDED	dev_rate_500
# run 2 a3e448c69f5cffd33b3bbf7a8dca6abf9c1422e5 repeat 2 of 3; 2026-12-14; Darwin arm64; node v26.13.0; Chromium 158.0.8127.18; Playwright 1.65.0; HEAD a3e448c69f5cffd33b3bbf7a8dca6abf9c1422e5 (the fix: policiesSeen matches each held policy once); feed.criteria.json f606771c7248ddd7086e63e895e8fcf812f37a7c
F1	frame_p95_ms	16.799999999999272	<=	33.4	PASS	rate_50
F1	keypress_to_paint_p95_ms	33.5	<=	100	PASS	rate_50
F1	longest_task_ms	0	<=	200	PASS	rate_50
F1	max_row_elements	24	<=	100	PASS	rate_50
F1	focus_kept	true	==	true	PASS	rate_50
F1	frame_p95_ms	16.700000000000728	<=	33.4	PASS	rate_500
F1	keypress_to_paint_p95_ms	35	<=	100	PASS	rate_500
F1	longest_task_ms	0	<=	200	PASS	rate_500
F1	max_row_elements	24	<=	100	PASS	rate_500
F1	focus_kept	true	==	true	PASS	rate_500
F2	open_to_interactive_ms	335	<=	1000	PASS	backlog_5000
F3	heap_growth_ratio	1.5417679669042321	<=	1.5	MISS	rate_500
F4	frame_p95_ms	66.70000000000073	<=	66.8	PASS	cpu_4x_rate_50
F4	keypress_to_paint_p95_ms	90.79999995231628	<=	200	PASS	cpu_4x_rate_50
F4	focus_kept	true	==	true	PASS	cpu_4x_rate_50
F5	presses_painted	60	==	60	PASS	cpu_4x_rate_500
F5	focus_kept	true	==	true	PASS	cpu_4x_rate_500
F5	frame_p95_ms	116.69999999999891	-	-	RECORDED	cpu_4x_rate_500
F5	keypress_to_paint_p95_ms	23.899999976158142	-	-	RECORDED	cpu_4x_rate_500
F2	open_to_interactive_ms	231.30000007152557	-	-	RECORDED	dev_backlog_5000
F1	frame_p95_ms	16.799999999999272	-	-	RECORDED	dev_rate_50
F1	keypress_to_paint_p95_ms	38.199999928474426	-	-	RECORDED	dev_rate_50
F1	longest_task_ms	0	-	-	RECORDED	dev_rate_50
F1	max_row_elements	24	-	-	RECORDED	dev_rate_50
F1	focus_kept	true	-	-	RECORDED	dev_rate_50
F1	frame_p95_ms	33.399999999999636	-	-	RECORDED	dev_rate_500
F1	keypress_to_paint_p95_ms	58	-	-	RECORDED	dev_rate_500
F1	longest_task_ms	68	-	-	RECORDED	dev_rate_500
F1	max_row_elements	24	-	-	RECORDED	dev_rate_500
F1	focus_kept	true	-	-	RECORDED	dev_rate_500
F3	heap_growth_ratio	1.5243845094212716	-	-	RECORDED	dev_rate_500
# run 2 a3e448c69f5cffd33b3bbf7a8dca6abf9c1422e5 repeat 3 of 3; 2026-12-14; Darwin arm64; node v26.13.0; Chromium 158.0.8127.18; Playwright 1.65.0; HEAD a3e448c69f5cffd33b3bbf7a8dca6abf9c1422e5 (the fix: policiesSeen matches each held policy once); feed.criteria.json f606771c7248ddd7086e63e895e8fcf812f37a7c
F1	frame_p95_ms	16.700000000000728	<=	33.4	PASS	rate_50
F1	keypress_to_paint_p95_ms	36.5	<=	100	PASS	rate_50
F1	longest_task_ms	0	<=	200	PASS	rate_50
F1	max_row_elements	24	<=	100	PASS	rate_50
F1	focus_kept	true	==	true	PASS	rate_50
F1	frame_p95_ms	16.799999999999272	<=	33.4	PASS	rate_500
F1	keypress_to_paint_p95_ms	36.800000071525574	<=	100	PASS	rate_500
F1	longest_task_ms	0	<=	200	PASS	rate_500
F1	max_row_elements	24	<=	100	PASS	rate_500
F1	focus_kept	true	==	true	PASS	rate_500
F2	open_to_interactive_ms	344	<=	1000	PASS	backlog_5000
F3	heap_growth_ratio	1.9284037702284575	<=	1.5	MISS	rate_500
F4	frame_p95_ms	66.70000000000073	<=	66.8	PASS	cpu_4x_rate_50
F4	keypress_to_paint_p95_ms	82.29999995231628	<=	200	PASS	cpu_4x_rate_50
F4	focus_kept	true	==	true	PASS	cpu_4x_rate_50
F5	presses_painted	60	==	60	PASS	cpu_4x_rate_500
F5	focus_kept	true	==	true	PASS	cpu_4x_rate_500
F5	frame_p95_ms	100.09999999999854	-	-	RECORDED	cpu_4x_rate_500
F5	keypress_to_paint_p95_ms	121.89999997615814	-	-	RECORDED	cpu_4x_rate_500
F2	open_to_interactive_ms	757.8000000715256	-	-	RECORDED	dev_backlog_5000
F1	frame_p95_ms	16.799999999999272	-	-	RECORDED	dev_rate_50
F1	keypress_to_paint_p95_ms	36.299999952316284	-	-	RECORDED	dev_rate_50
F1	longest_task_ms	0	-	-	RECORDED	dev_rate_50
F1	max_row_elements	24	-	-	RECORDED	dev_rate_50
F1	focus_kept	true	-	-	RECORDED	dev_rate_50
F1	frame_p95_ms	33.399999999999636	-	-	RECORDED	dev_rate_500
F1	keypress_to_paint_p95_ms	61.200000047683716	-	-	RECORDED	dev_rate_500
F1	longest_task_ms	59	-	-	RECORDED	dev_rate_500
F1	max_row_elements	24	-	-	RECORDED	dev_rate_500
F1	focus_kept	true	-	-	RECORDED	dev_rate_500
F3	heap_growth_ratio	1.497491521631363	-	-	RECORDED	dev_rate_500
```

**Run 2, each criterion.**

- **F1: PASS** in all three repeats. The `rate_500` frame p95 is 16.7, 16.7 and 16.8 ms (it was 33.4 in run 1), and `rate_50` is
  16.7, 16.8 and 16.7 ms. Every other F1 measure passes.
- **F2: PASS**: 324, 335 and 344 ms against 1,000.
- **F3: MISS**: 1.55, 1.54 and 1.93 against 1.5. See the known gap below.
- **F4: PASS**: frame p95 50.1, 66.7 and 66.7 ms against 66.8, keypress-to-paint p95 70, 91 and 82 ms against 200, and focus kept.
  Two of the three frame p95 values are four frames, one frame-timer step under the bound, as ADR-QD-242's `rate_500` sat on its
  bound: on a slower host this measure could fall either side of it.
- **F5: PASS**: 60 of 60 presses painted and focus kept, in every repeat.

The records, printed and not judged: production `cpu_4x_rate_500` frame p95 99.9, 116.7 and 100.1 ms, keypress-to-paint p95 121,
24 and 122 ms. The development build's `dev_rate_500` frame p95 was 33.4 ms in each repeat, and its heap ratio 1.53, 1.52 and 1.50.

Recorded: F4 frame_p95_ms missed in run 1, at 116.6, 116.7 and 116.7 ms against 66.8 at `cpu_4x_rate_50`. The cause was the
island's: the sightings rail's per-frame structural comparison above. With the fix, run 2 passes. What the CPU profile shows a
throttled frame still spending, each a walk over every held entry on every update: the Changes tab's drop stamps
(`state/ChangesSession.ts`'s `stampAll`, which builds an entry key string per held entry, about 13% of the main thread), the
selection's `setTimeline` with the log filter's text of each entry (about 11%), the record pairing (about 7%) and the grid's focus
fallback set (about 3%). None of them misses a bound today.

Known gap: F3 heap_growth_ratio. The ratio is 1.55, 1.54 and 1.93 against 1.5 after the fix (3.73, 3.72 and 3.78 before it).
What is left is the held log, not a leak. Three measurements show it, with the sampling heap profiler and a forced collection,
on the same production build:

- The page with the dock open and its 42 own records holds 5.7 MB. The 5,000-record backlog adds 6.0 MB, about 1.2 KB per record.
- After the 500 records/s run the log holds 10,000 records (5,042 + 5,000, less the 42 the capacity evicts), and the heap is
  21.4 to 23.5 MB.
- Past capacity the heap stays flat. The same feed for 30 s ends at 27.35 MB and for 60 s at 27.63 MB, though 15,000 more records
  passed through and were evicted in between. A held live record costs about 2.2 KB, and an evicted one leaves nothing behind.
- What the live phase leaves alive, by the sampling profile at that flat state (18.1 MB sampled): the decoded records (about 31%,
  the codec's classes and decode), the Changes tab's per-entry key strings (about 23%), the record pairing's per-entry families
  (about 15%), and the maps, sets and weak maps of the per-entry indexes (about 20%).

The criterion as pre-registered did not measure what it meant to. Its premise is "every model store is bounded, so a growth past
1.5 is a leak". But the plain page's capacity is 10,000, so a 5,000-record backlog followed by 5,000 live records doubles the held
log by design, and the held log alone reads 1.8 to 2.0 on this measure in the scratch runs. The backlog heap there is steady at
11.7 MB, read at once and again 2 s later, and the post-run heap varied from 21.4 to 23.5 MB between identical runs. The harness's
two lower readings (1.55 and 1.54) imply a lower post-run heap than any scratch run read. This record does not explain that spread,
and every reading is above the bound. A measure of a
leak compares the heap at capacity with the heap after more traffic has passed through at capacity, as the 30 s and 60 s runs
above do. That measure, with the one defect fixed, shows none. Only a superseding record could change F3's measure or bound
(section k), and this record changes neither.

> **Superseded in part 2026-12-14 ([ADR-QD-252](./252-the-docks-heap-is-flat-at-capacity-a-pre-registered-leak-measure.md)):**
> F3's question, whether the dock's memory is bounded, is asked there as F6: the heap over a 60-second window of live traffic past
> a full, turned-over log, at most 1.05 times the heap at the window's start, pre-registered before any F6 run. F3's measure, bound
> and known gap above stand as written.
**Run 3: after the fix wave removed the per-update walks (2026-12-15, CCR-QD-615).** The walks the run 2 profile named above
were each removed with a test (plan 128-27): the Changes tab's drop stamps are taken per record by identity, once per timeline
snapshot, with no entry key string; a new timeline builds no search text or entry key per held entry, each built once per entry, and
unfiltered rows are the store's paired rows as they are; a fold rebuilds only the paired rows of the families it touched; and the
grid finds a surviving focus by index, with no set of the whole list. Then `pnpm --filter @qadi/example-plain-page bench < /dev/null`
ran three times on one commit, and every line the reader printed is kept verbatim below. Each repeat exits 1, as every earlier run
did, because F3 still misses. No bound, measure or scope was changed.

**Host and inputs.** The same host as the runs above: Darwin arm64, Node v26.13.0, Chromium 158.0.8127.18 headless from Playwright 1.65.0. The measured commit is `43f2d30d384e741160ed499fe30bbeb97e08df89`, which holds the four walk removals (`562b3eeb7`, `38fcaa24f`, `af1f5f04f`, `ad248b9b7`) and nothing after them that the benchmark reads, and `feed.criteria.json` is the file committed in `2ad6e9fbb314721e58f11ec6022594d4d2da1671`, unchanged. The host was quiet: the harness prints the load average as each scope starts, and the 1-minute figure over each whole repeat ranged 3.24 to 4.41, 2.49 to 3.56, 2.33 to 4.81.

```text
# run 3 43f2d30d384e741160ed499fe30bbeb97e08df89 repeat 1 of 3; 2026-12-15; Darwin arm64; node v26.13.0; Chromium 158.0.8127.18; Playwright 1.65.0; HEAD 43f2d30d384e741160ed499fe30bbeb97e08df89; feed.criteria.json 2ad6e9fbb314721e58f11ec6022594d4d2da1671; 1-minute load at capacity_sampled_rate_500 3.67
F1	frame_p95_ms	16.700000000000728	<=	33.4	PASS	rate_50
F1	keypress_to_paint_p95_ms	19.5	<=	100	PASS	rate_50
F1	longest_task_ms	0	<=	200	PASS	rate_50
F1	max_row_elements	24	<=	100	PASS	rate_50
F1	focus_kept	true	==	true	PASS	rate_50
F1	frame_p95_ms	16.700000000000728	<=	33.4	PASS	rate_500
F1	keypress_to_paint_p95_ms	18	<=	100	PASS	rate_500
F1	longest_task_ms	0	<=	200	PASS	rate_500
F1	max_row_elements	24	<=	100	PASS	rate_500
F1	focus_kept	true	==	true	PASS	rate_500
F2	open_to_interactive_ms	287.60000002384186	<=	1000	PASS	backlog_5000
F3	heap_growth_ratio	1.5721516135042966	<=	1.5	MISS	rate_500
F4	frame_p95_ms	16.799999999999272	<=	66.8	PASS	cpu_4x_rate_50
F4	keypress_to_paint_p95_ms	37	<=	200	PASS	cpu_4x_rate_50
F4	focus_kept	true	==	true	PASS	cpu_4x_rate_50
F5	presses_painted	60	==	60	PASS	cpu_4x_rate_500
F5	focus_kept	true	==	true	PASS	cpu_4x_rate_500
F6	heap_window_ratio	1.0117089319768193	<=	1.05	PASS	capacity_rate_500
F7	live_total_ratio	1.0240753348582152	<=	1.05	PASS	capacity_sampled_rate_500
F5	frame_p95_ms	33.40000000000009	-	-	RECORDED	cpu_4x_rate_500
F5	keypress_to_paint_p95_ms	49.799999952316284	-	-	RECORDED	cpu_4x_rate_500
F2	open_to_interactive_ms	194.59999990463257	-	-	RECORDED	dev_backlog_5000
F1	frame_p95_ms	16.799999999999272	-	-	RECORDED	dev_rate_50
F1	keypress_to_paint_p95_ms	21.700000047683716	-	-	RECORDED	dev_rate_50
F1	longest_task_ms	0	-	-	RECORDED	dev_rate_50
F1	max_row_elements	24	-	-	RECORDED	dev_rate_50
F1	focus_kept	true	-	-	RECORDED	dev_rate_50
F1	frame_p95_ms	16.700000000000728	-	-	RECORDED	dev_rate_500
F1	keypress_to_paint_p95_ms	34.60000002384186	-	-	RECORDED	dev_rate_500
F1	longest_task_ms	0	-	-	RECORDED	dev_rate_500
F1	max_row_elements	24	-	-	RECORDED	dev_rate_500
F1	focus_kept	true	-	-	RECORDED	dev_rate_500
F3	heap_growth_ratio	1.5297374124717842	-	-	RECORDED	dev_rate_500
F6	heap_window_start_mb	27.57876968383789	-	-	RECORDED	capacity_rate_500
F6	heap_window_end_mb	27.901687622070312	-	-	RECORDED	capacity_rate_500
F7	live_total_start_mb	13.772331237792969	-	-	RECORDED	capacity_sampled_rate_500
F7	live_total_end_mb	14.103904724121094	-	-	RECORDED	capacity_sampled_rate_500
# run 3 43f2d30d384e741160ed499fe30bbeb97e08df89 repeat 2 of 3; 2026-12-15; Darwin arm64; node v26.13.0; Chromium 158.0.8127.18; Playwright 1.65.0; HEAD 43f2d30d384e741160ed499fe30bbeb97e08df89; feed.criteria.json 2ad6e9fbb314721e58f11ec6022594d4d2da1671; 1-minute load at capacity_sampled_rate_500 3.56
F1	frame_p95_ms	16.700000000000728	<=	33.4	PASS	rate_50
F1	keypress_to_paint_p95_ms	20.799999952316284	<=	100	PASS	rate_50
F1	longest_task_ms	0	<=	200	PASS	rate_50
F1	max_row_elements	24	<=	100	PASS	rate_50
F1	focus_kept	true	==	true	PASS	rate_50
F1	frame_p95_ms	16.799999999999272	<=	33.4	PASS	rate_500
F1	keypress_to_paint_p95_ms	21.100000023841858	<=	100	PASS	rate_500
F1	longest_task_ms	0	<=	200	PASS	rate_500
F1	max_row_elements	24	<=	100	PASS	rate_500
F1	focus_kept	true	==	true	PASS	rate_500
F2	open_to_interactive_ms	278	<=	1000	PASS	backlog_5000
F3	heap_growth_ratio	1.566611977943865	<=	1.5	MISS	rate_500
F4	frame_p95_ms	33.30000000000018	<=	66.8	PASS	cpu_4x_rate_50
F4	keypress_to_paint_p95_ms	36.700000047683716	<=	200	PASS	cpu_4x_rate_50
F4	focus_kept	true	==	true	PASS	cpu_4x_rate_50
F5	presses_painted	60	==	60	PASS	cpu_4x_rate_500
F5	focus_kept	true	==	true	PASS	cpu_4x_rate_500
F6	heap_window_ratio	1.011662016524406	<=	1.05	PASS	capacity_rate_500
F7	live_total_ratio	1.0274373159494798	<=	1.05	PASS	capacity_sampled_rate_500
F5	frame_p95_ms	33.40000000000009	-	-	RECORDED	cpu_4x_rate_500
F5	keypress_to_paint_p95_ms	49.90000009536743	-	-	RECORDED	cpu_4x_rate_500
F2	open_to_interactive_ms	196.59999990463257	-	-	RECORDED	dev_backlog_5000
F1	frame_p95_ms	16.700000000000728	-	-	RECORDED	dev_rate_50
F1	keypress_to_paint_p95_ms	22.700000047683716	-	-	RECORDED	dev_rate_50
F1	longest_task_ms	0	-	-	RECORDED	dev_rate_50
F1	max_row_elements	24	-	-	RECORDED	dev_rate_50
F1	focus_kept	true	-	-	RECORDED	dev_rate_50
F1	frame_p95_ms	16.700000000000728	-	-	RECORDED	dev_rate_500
F1	keypress_to_paint_p95_ms	35.200000047683716	-	-	RECORDED	dev_rate_500
F1	longest_task_ms	0	-	-	RECORDED	dev_rate_500
F1	max_row_elements	24	-	-	RECORDED	dev_rate_500
F1	focus_kept	true	-	-	RECORDED	dev_rate_500
F3	heap_growth_ratio	1.5281579080803633	-	-	RECORDED	dev_rate_500
F6	heap_window_start_mb	27.678268432617188	-	-	RECORDED	capacity_rate_500
F6	heap_window_end_mb	28.001052856445312	-	-	RECORDED	capacity_rate_500
F7	live_total_start_mb	13.608150482177734	-	-	RECORDED	capacity_sampled_rate_500
F7	live_total_end_mb	13.981521606445312	-	-	RECORDED	capacity_sampled_rate_500
# run 3 43f2d30d384e741160ed499fe30bbeb97e08df89 repeat 3 of 3; 2026-12-15; Darwin arm64; node v26.13.0; Chromium 158.0.8127.18; Playwright 1.65.0; HEAD 43f2d30d384e741160ed499fe30bbeb97e08df89; feed.criteria.json 2ad6e9fbb314721e58f11ec6022594d4d2da1671; 1-minute load at capacity_sampled_rate_500 2.85
F1	frame_p95_ms	16.799999999999272	<=	33.4	PASS	rate_50
F1	keypress_to_paint_p95_ms	19.40000009536743	<=	100	PASS	rate_50
F1	longest_task_ms	0	<=	200	PASS	rate_50
F1	max_row_elements	24	<=	100	PASS	rate_50
F1	focus_kept	true	==	true	PASS	rate_50
F1	frame_p95_ms	16.700000000000728	<=	33.4	PASS	rate_500
F1	keypress_to_paint_p95_ms	17.5	<=	100	PASS	rate_500
F1	longest_task_ms	0	<=	200	PASS	rate_500
F1	max_row_elements	24	<=	100	PASS	rate_500
F1	focus_kept	true	==	true	PASS	rate_500
F2	open_to_interactive_ms	281	<=	1000	PASS	backlog_5000
F3	heap_growth_ratio	1.568592188458256	<=	1.5	MISS	rate_500
F4	frame_p95_ms	33.20000000000027	<=	66.8	PASS	cpu_4x_rate_50
F4	keypress_to_paint_p95_ms	36.39999997615814	<=	200	PASS	cpu_4x_rate_50
F4	focus_kept	true	==	true	PASS	cpu_4x_rate_50
F5	presses_painted	60	==	60	PASS	cpu_4x_rate_500
F5	focus_kept	true	==	true	PASS	cpu_4x_rate_500
F6	heap_window_ratio	1.0149927011682813	<=	1.05	PASS	capacity_rate_500
F7	live_total_ratio	0.9756714155918762	<=	1.05	PASS	capacity_sampled_rate_500
F5	frame_p95_ms	33.40000000000009	-	-	RECORDED	cpu_4x_rate_500
F5	keypress_to_paint_p95_ms	53	-	-	RECORDED	cpu_4x_rate_500
F2	open_to_interactive_ms	208.10000002384186	-	-	RECORDED	dev_backlog_5000
F1	frame_p95_ms	16.799999999999272	-	-	RECORDED	dev_rate_50
F1	keypress_to_paint_p95_ms	32.5	-	-	RECORDED	dev_rate_50
F1	longest_task_ms	0	-	-	RECORDED	dev_rate_50
F1	max_row_elements	24	-	-	RECORDED	dev_rate_50
F1	focus_kept	true	-	-	RECORDED	dev_rate_50
F1	frame_p95_ms	16.700000000000728	-	-	RECORDED	dev_rate_500
F1	keypress_to_paint_p95_ms	36.5	-	-	RECORDED	dev_rate_500
F1	longest_task_ms	0	-	-	RECORDED	dev_rate_500
F1	max_row_elements	24	-	-	RECORDED	dev_rate_500
F1	focus_kept	true	-	-	RECORDED	dev_rate_500
F3	heap_growth_ratio	1.5049283912896712	-	-	RECORDED	dev_rate_500
F6	heap_window_start_mb	27.69495391845703	-	-	RECORDED	capacity_rate_500
F6	heap_window_end_mb	28.11017608642578	-	-	RECORDED	capacity_rate_500
F7	live_total_start_mb	14.203792572021484	-	-	RECORDED	capacity_sampled_rate_500
F7	live_total_end_mb	13.858234405517578	-	-	RECORDED	capacity_sampled_rate_500
```

**Run 3, each criterion.**

- **F1: PASS** in all three repeats: frame p95 16.7 to 16.8 ms at `rate_50` and `rate_500`, keypress-to-paint p95 17.5 to 21.1 ms.
- **F2: PASS**: 288, 278 and 281 ms against 1,000.
- **F3: MISS**: 1.57, 1.57 and 1.57 against 1.5. The known gap above stands: the held log, not a leak, and F6 and F7 now pass.
- **F4: PASS**: frame p95 16.8, 33.3 and 33.2 ms against 66.8 (run 2: 50.1, 66.7 and 66.7), keypress-to-paint p95 37, 37 and 36 ms.
  The bound that run 2 met by one frame-timer step is now met by two steps or more.
- **F5: PASS**: 60 of 60 presses painted and focus kept in every repeat. Its records: frame p95 33.4 ms in each repeat (run 2: 99.9
  to 116.7), keypress-to-paint p95 50, 50 and 53 ms.

The development records: `dev_rate_500` frame p95 16.7 ms in each repeat (run 2: 33.4 in each), its heap ratio 1.53, 1.53 and 1.50.


## Amendments

- **ADR-QD-242.** Its "Known gap carried to the large-feed benchmark" is judged here: the 4x throttle at 50 records/s is F4, the
  input never dropped at 500 records/s is F5, and the `rate_500` frame p95 that sat on its bound is judged again under F1. Plan 25
  writes ADR-QD-242's revision pointing at this record's measured lines. Done: ADR-QD-242's revision 1.11 (CCR-QD-608) points its known gap at the Measured
  section above, and states the `rate_500` frame p95 judged again there: a miss in run 1, a pass at one frame in run 2.
- **ADR-QD-034.** `pnpm bench` stays a tool and not a gate. Its note gains that a bench reader may read named measures from a browser
  harness (the `--measures` form of section l) as well as `vitest bench` output; plan 02 writes that revision. Done: ADR-QD-034's addendum of 2026-12-14 (its revision 1.3, CCR-QD-581) states it, and keeps `pnpm bench` out of `pnpm check`.

## Related

[ADR-QD-034](./034-the-switch-exception-is-measured.md),
[ADR-QD-241](./241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md),
[ADR-QD-242](./242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md),
[ADR-QD-245](./245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md),
[ADR-QD-246](./246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md),
[ADR-QD-247](./247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md),
[ADR-QD-248](./248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md),
[ADR-QD-249](./249-beyond-the-browser-a-cli-a-loopback-proxy-and-a-read-only-mcp-server-over-the-same-models.md),
[ADR-QD-250](./250-the-cli-is-an-application-effect-as-a-dependency-the-runtime-in-one-bin-and-a-bundled-island.md) and
[ADR-QD-252](./252-the-docks-heap-is-flat-at-capacity-a-pre-registered-leak-measure.md).
