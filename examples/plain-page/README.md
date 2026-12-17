# Qadi on a plain, hostile page

A page with no framework that mounts the devtools dock with `mountDevtools` over a fixed set of records and one
gate registry, and then does its best to break it. The production build is Dormant at load and opens the dock on
demand through a probe ([ADR-QD-245](../../spec/decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md)).
It is the runnable evidence for the dock island
([ADR-QD-242](../../spec/decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md)):
the dock's styles do not leak out or in, it renders under a strict style policy, its keyboard works in a real
browser, the lens finds a guard inside a host component's own shadow root, and axe passes inside the dock's root.

```bash
pnpm build                                          # the packages this consumes
pnpm --filter @qadi/example-plain-page preview      # http://127.0.0.1:3231, under the policy below
pnpm --filter @qadi/example-plain-page check        # what `pnpm check` runs through `pnpm example`
```

The example consumes `@qadi/*` through their `exports` maps against the emitted `lib/`, so `pnpm build` comes first.
`vite preview` serves every response with `Content-Security-Policy: style-src 'self'; script-src 'self'`, which is
never relaxed to make the page render.

## Development and production

The page calls `mountDevtools(host, { url: "/api", source, gates })` and nothing else decides how it loads: the
package's `imports` map does (`#mount`).

- **Development** (`vite`, which resolves the `development` condition, or `pnpm build:dev`, which builds `dist-dev` under it and
  is served by `vite preview --outDir dist-dev --port 3232` under the same policy): the eager mount draws the pill at once, and
  `#sandbox`, `#timeTravel` and `#joins` resolve to their live modules.
- **Production** (`vite build`, served by `vite preview` on port 3231): the on-demand mount draws nothing at load, so the
  page is Dormant. The toggle chord (`Alt+Shift+KeyQ`) makes one request to `/api/__diagnostics`; only a 200 whose body
  decodes loads the dock's own chunk, and a 403 loads nothing and shows nothing. The preview stands in for a host's
  devtools routes: `/api/__diagnostics` answers 200 when the request carries the cookie `qadi-probe=allow` and 403
  without it, `/api/__who-can` and `/api/__remedies` answer the two grants (below), and `/api/__decisions` is an open event stream that
  never sends an event.

`pnpm --filter @qadi/example-plain-page check` builds the page and runs `scripts/check-bundle-sentinel.mjs dist`: it reads
the Vite manifest and fails when a chunk the entry loads holds the renderer's sentinel (`qadi-dock-renderer`), or when no
chunk behind the dynamic `import()` does, or when any chunk at all holds `qadi-sandbox-live`, the live sandbox's marker. It then builds `dist-dev` and runs
`scripts/check-bundle-sentinel.mjs --development dist-dev`, which fails unless some chunk holds that marker. The e2e then reads the network the same way: no script response holds the
sentinel before the probe's 200, and none ever after a 403.

## The Access tab and its cookies

The page's catalogue declares two roles (`editor`, `reader`) and four policies: `docRead`, the policy every record carries
(listed first, so the Policies tab keeps opening on it); `docEdit`, which lets an editor in by role and anyone else in by
the `clearance` attribute; `docShare`, which lets an editor in by role and anyone else in by a `team` list that is empty, so the
Simulator's what-if names that requirement under `no remedy could be built for`; and `docReview`, the newest of three revisions,
two earlier ones of which decided a record each (the Policies tab's Diff compares them). The Access tab asks `docEdit` about the declared roles and the no-role subject: the viewer types the
actions and resources (the catalogue declares none), presses `Run matrix`, and reads a grid. Over fixtures an editor is allowed
without a port call and the other two read `AttributeResolver`, so a fault armed on that port in the toolbar turns exactly those
cells to `Failed`, and `Reset faults` in the status strip clears the list and marks the grid stale.

Three cookies stand for three permissions, each set by the spec that needs it:

| Cookie | What the preview does |
| ------ | --------------------- |
| `qadi-probe=allow` | `/api/__diagnostics` answers 200, so the chord loads the dock. |
| `qadi-who-can=allow` | `/api/__who-can` answers an exact 204, the status the dock grants the **Who can** view on and on nothing else. |
| `qadi-remedies=allow` | `/api/__remedies` answers an exact 204, the status the dock builds remedies on (the Simulator's what-if rows); without it the route is not answered and the what-if builds none. |

With `qadi-who-can=deny` the route answers 403, and with no cookie it is not answered at all (the preview's fallback page, a
200 that is no grant, as it was before the route existed): in both the dock has no **Who can** button and no word of it, and the
page's one request to the route is the grant probe's own. A 403 on every load would put a network error in the console of every
spec that pins a quiet console, so a refusal is one a spec asks for.

## The three style policies

The preview picks the policy per request, and none of them is `unsafe-inline`:

| Request | Policy | The dock |
| ------- | ------ | -------- |
| `/` | `style-src 'self'; script-src 'self'` | Adopts one constructed stylesheet: styled, no violation. |
| `/?csp=nonce` | `style-src 'nonce-<fresh per response>'; script-src 'self'` | Where a root cannot adopt a constructed sheet, the `<style>` fallback carries `shell.styleNonce` (read from the entry script's `nonce`) and applies. |
| `/` with `adoptedStyleSheets` removed | `style-src 'self'` | **The documented limit**: the fallback `<style>` has no nonce, so the browser refuses it with one `style-src-elem` violation and the dock draws unstyled. A host whose roots cannot adopt constructed stylesheets needs a nonce. |

No current browser needs the fallback; the specs remove `adoptedStyleSheets` with an init script to exercise it. The
three-engine measurement is in the phase's threat model.

## What the page is

- `src/hostile.css`: `* { all: unset; color: red !important; box-sizing: content-box }`, a custom property named like
  one of the dock's tokens, and a 30 px root font size.
- `src/HostWidget.ts`: a custom element with its own open shadow root holding a marker. A guard is registered for it,
  so the lens has to descend into a root it does not own.
- `src/main.ts`: forty-two fixed records (some with a 300-character resource id, and one evaluation seen by the server
  and by the client that disagree), the registry, the catalogue, and the mount. `?hostile=off` drops the stylesheet, and
  `?mount=button` leaves mounting to a host button, so a spec can read a host element before and after.

## What it proves

| Spec | Claim |
| ---- | ----- |
| `e2e/isolation.spec.ts` | The dock's computed styles equal a reference captured without the hostile stylesheet; a host element's computed styles are the same before and after mounting; the pill is `position: fixed` and 36 px high, the open dock `position: fixed`, the bottom separator `cursor: ns-resize`; at a 320 px viewport nothing but the two tablists (the dock's sections and the Inspector's sub-views) scrolls sideways on any of the eleven tabs. |
| `e2e/policies-toolbar.spec.ts` | The Policies tab's explorer toolbar is one 32 px line in the default bottom dock at 1280 px, with no draft (the `Diff` reason shown), with a draft held and with coverage on, and the reason lies on the `Diff` segment's own line, to its right; with the dock placed right at 280 px the reason sits under the segment, within the view group. |
| `e2e/access.spec.ts` | The Access tab on this page (the on-demand mount): a matrix over the declared roles fills a grid with a row per candidate and a cell per action, and a cell opens its explanation (DVEXR-01); under the grant cookie the **Who can** view lists allowed and denied candidates with each one's way in or closest miss, and without it (a 403, or a route that does not answer) there is no view, no word of it and one request to the route, the probe's own (DVEXR-02); a fault armed on `AttributeResolver` turns the cells that read it to `Failed` with `Under faults: AttributeResolver fails.` in the head, and `Reset faults` clears it and marks the grid stale (DVEXR-04). |
| `e2e/access-widths.spec.ts` | The Access tab's widths at 1280×800: the toolbar is one 32 px row in the Matrix view and the Who can view (pin 1); a twelve-action matrix scrolls inside a grid box at least 144 px tall and the page stays 1280 px wide (pin 2); in a 280 px side dock nothing of the panel passes the dock's right edge, the toolbar wraps by group in at most four lines, and the corner header stays in view with the box scrolled right and down (pin 3). The sandbox banner (pin 4) needs a host that binds the sandbox and is the Effect UI newsroom's. |
| `e2e/toolbar.spec.ts` | The Log's toolbar is one 32 px line in the default bottom dock at 1280 px with no row selected (both point buttons disabled and the one shared reason shown on their line, to their right), with a row selected, and with a point A marked (BEH-QD-988). |
| `e2e/keyboard.spec.ts` | `Alt+Shift+KeyQ` toggles the dock by code and is ignored inside a host input; the tablist and grid keys work with focus read through the dock's root; every keyboard stop draws a solid 2 px accent ring; Escape returns focus to the `Lens` toggle; the lens outlines the marker in the host widget's shadow root with `pointer-events: none` and the pick's popover takes a pointer. |
| `e2e/a11y.spec.ts` | Axe at WCAG 2.0 and 2.1 A and AA, scoped into the dock's root, in both colour schemes: collapsed, open on each tab, and with the lens popover open. The collapsed pill is an open finding and is marked `test.fail()` (see the ADR's "Chromium findings"). |
| `e2e/production.spec.ts` | The page is Dormant at load; the chord opens it through the probe. The three style policies above hold with the counts stated; the lens overlay from the lazily loaded chunk renders styled with no violation; focus stays where the viewer moved it during the probe, and otherwise lands on the selected tab; the network holds no renderer before the 200 or after a 403; the page's global property names and symbols are the same after the dock loads; the Sandbox tab's panel holds only `The sandbox is available in development builds only.` with no control, and no script response holds `qadi-sandbox-live` (ADR-QD-248). |
| `e2e/csp-and-modal.spec.ts` | The pill, the open dock and the lens overlay render styled under `style-src 'self'` with no violation; a policy violation is observable, so a clean run is not vacuous; a host `showModal()` dialog puts the dock out of reach until it closes (the ADR's "Host modals"). |

Chromium only, two workers, no retries. The `production` project runs every spec against the production build on port 3231; the
`development` project runs the specs under `e2e/journeys/` against the development build on port 3232, and
`e2e/journeys/build.spec.ts` shows each project serves its own build. Every spec that needs the pill or the open dock
sets the `qadi-probe` cookie, presses the chord and waits for the dock (`openDock`, and `showPill` to collapse it again).

## The journeys and their judge

`e2e/journeys/` holds one keyboard journey per tab or state of the dock, and each runs in both builds (the Sandbox tab's started
half needs a guard binding this page does not have, and is the Effect UI newsroom's). A journey presses keys only: it calls
`startJourney` before the page loads, then `step` after every key and `finish` last (`e2e/support/Journey.ts`). `step` reads the
focused element through the dock's root and asserts that focus is on an element of it and not on nothing, that the element wears a
solid ring at least 2 px wide in the root's accent (in the system `Highlight` under forced colours), and that the element and its
ring lie wholly inside every scrolling ancestor and the viewport. `finish` fails on a pointer press, a console error or a policy
violation. `scanned` runs one axe scan (`e2e/support/Axe.ts`, `@axe-core/playwright`) over every root the island draws, in both
colour schemes, at the five WCAG tags, in each state the journey reaches. `e2e/journeys/judges.spec.ts` plants a focus loss, an
inline style, a pointer press and a too-faint tab and shows the judge refusing each. A journey waits on a named state of
`e2e/support/Waits.ts` or a web-first `expect`, never on `networkidle`, a sleep or a retry, and `node scripts/check-house-style.mjs`
(its `e2e-waits` rule) refuses those. `pnpm --filter @qadi/example-plain-page check` runs all of it.

### The fixture cookie

Each journey owns a backlog of decisions the preview serves over the real decision stream, so the dock decodes and batches it as
it would a server's. `e2e/support/Fixture.ts` sets the cookie `qadi-fixture` before the page loads, and the preview's
`/api/__decisions` route reads it (`fixture/Backlog.ts`): `ns:<namespace>|backlog:<n>|seed:<s>`, with an optional `|mode:<state>`.

| Field | Meaning |
| ----- | ------- |
| `ns` | The test's namespace, derived from its id, so a test names its own rows and the same test sees the same ids on every run. |
| `backlog` | How many decisions the stream sends before `synced`, at most 10,000. The default is 5,000, so a loaded log shows 5,042 rows beside the page's own 42; `test.use({ backlog: 0 })` for a test that needs none. |
| `seed` | The seed the subjects and verdicts are drawn with (7 by default); record `i` is the same record on every run. |
| `mode` | A state the dock must explain in place of a backlog: `refused`, `silent`, `sink-absent` or `foreign`. A value outside that set is refused with the route's ordinary answer. |

The cookie only chooses which records the preview serves; a value outside the grammar is the route's ordinary answer, never an error.

## The benchmark

`pnpm bench` at the repository root runs the package benchmarks and then this page's browser harness
(`pnpm --filter @qadi/example-plain-page bench`). The harness builds both bundles, serves each with `vite preview` on port 3233 and
measures the dock in Chromium (`bench/feed.measure.ts`, configured by `playwright.bench.config.ts`): a 5,000-record backlog through the
wire encoding, then live records at 50 and 500 records/s, with each scope on a fresh page and one worker. The feed is chosen by the
cookie `qadi-bench=backlog:<n>|rate:<r>|seconds:<s>|seed:<k>`, and the live phase starts when the harness posts `/api/__bench-live`. Each
build writes `bench/results/<build>.json` (ignored by git), and `node scripts/bench/criteria.mjs --measures bench/feed.criteria.json
bench/results/production.json bench/results/development.json` judges them against the criteria F1 to F7 pre-registered in
`bench/feed.criteria.json` ([ADR-QD-251](../../spec/decisions/251-verifying-the-devtools-keyboard-journeys-in-two-builds-axe-in-every-root-and-a-pre-registered-large-feed-benchmark.md)):
a measure that misses is a finding, and a bound is never retuned. The benchmark is not a merge gate and `pnpm check` does not run it;
its reader's own self-test, `node scripts/bench/criteria.mjs --self-test`, is step 34 of `pnpm check`.
