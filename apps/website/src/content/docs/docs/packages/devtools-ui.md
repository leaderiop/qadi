---
title: "@qadi/devtools-ui"
description: The Qadi devtools dock as an island — one mount into an open shadow root on any host, over the headless dock model of @qadi/devtools.
---

The Qadi devtools dock as an island: one mount into an open shadow root on any element,
drawn over the headless dock model of [`@qadi/devtools`](/docs/packages/devtools/).

It is observability tooling, not enforcement. The dock shows the decisions a process made and
the gates a page renders. It decides nothing, and a policy's outcome does not depend on whether
it is installed, imported or mounted. The host decides whether to mount it at all, and every byte
the dock shows comes through a route the server guards.

```sh
pnpm add @qadi/devtools-ui @qadi/devtools @qadi/core effect react react-dom
```

A host that serves the dock in production installs it as a regular dependency, because the dock
loads from the host's own bundle on demand (see "Production"). A host that uses it only in
development may install it with `-D`. `@qadi/react` is an optional peer, read only by the React
wrapper.

## Two calls

Devtools is two calls. The first is on the server: `devtoolsServer` (from
[`@qadi/devtools/server`](/docs/packages/devtools/)) owns the process's decision log, its port-call collector
and the guarded routes that serve them.

```typescript
import { NO_REDACTION, permission } from "@qadi/core";
import { PermissionRegistryLive, subjectExtractorBearer } from "@qadi/http";
import { devtoolsServer } from "@qadi/devtools/server";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServer from "effect/http/HttpServer";

const viewer = permission("devtools", "read");

// Call one, on the server: the log, the collector and the four guarded routes under /api.
const server = devtoolsServer({
  environment: "App",
  redact: NO_REDACTION,
  permission: viewer,
  deployment: "development",
  prefix: "/api",
});

/** Provided to whatever evaluates, so the log sees every decision. */
export const sink = server.layer;

/** The guarded routes, served through the host's router. */
export const { handler } = HttpRouter.toWebHandler(
  server.routes.pipe(
    Layer.provideMerge(PermissionRegistryLive),
    Layer.provideMerge(subjectExtractorBearer(() => Effect.die("no subject extractor in this example"))),
    Layer.provideMerge(HttpServer.layerServices),
  ),
);
```

The second is in the browser, and in React it is one element. Inside a `QadiProvider` it reads the
provider's gates, questions and subject itself:

```tsx
import { QadiDevtools } from "@qadi/devtools-ui/react";

// Call two, in the browser: the stream, the diagnostics reading, the role graph and the layout are the preset's.
export const Dock = () => <QadiDevtools url="/api" />;
```

`url` is the base of the routes the server mounted (the server's `prefix`). It is a **host
constant**: write it as a literal, and never read it from the page, a query string or anything a
visitor can influence. The mount sends the host's `headers` (and, same origin, the session cookie)
to that URL's routes, so a `url` a visitor chose is a place the visitor can send them. A token goes
in `headers`, never in the URL. A dock on another origin needs the server's `cors` option with that
origin spelled out exactly, and authenticates by a token in `headers` or, for a session cookie, by
`credentials: "include"` together with `cors: { origins, credentials: true }`; without either, every
request to the server is answered 403 and nothing loads.

## One mount, three host kinds

Every host reaches the same function. `mountDevtools(element, options)` creates one host element
inside `element`, attaches an open shadow root to it, runs the dock model in a scope it owns and
returns `{ configure, open, unmount }`. A second mount on the same element is refused. The two
wrappers only forward to it.

A page with no framework calls it directly:

```typescript
import { mountDevtools } from "@qadi/devtools-ui";

export const start = (host: Element) => {
  const handle = mountDevtools(host, { url: "/api" });
  // A later change of options is one call; the model decides what actually moved.
  handle.configure({ url: "/api", capacity: 500 });
  return handle.unmount;
};
```

A React host renders `QadiDevtools` from `@qadi/devtools-ui/react`, as above. Its props are the
options, a render that changed them configures the mount it already holds, and a prop you leave
`undefined` keeps the value the enclosing `QadiProvider` gave it.

An Effect UI host puts `devtoolsMount` from `@qadi/devtools-ui/effect-ui` on an element. It takes the
same options as flat arguments, and runs on the client once the element is committed, so a server
render sends the bare element and adoption sees the same markup on both sides:

```typescript
import * as Schema from "effect/Schema";
import { devtoolsMount } from "@qadi/devtools-ui/effect-ui";
import { Html } from "effect/ui/html";

export const Page = Html.component({
  name: "Page",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => h.div.onMount(devtoolsMount({ url: "/api", shell: { placement: "bottom" } })),
});
```

Given `gates` and a policy `catalog` and no `questions`, `devtoolsMount` derives the asked questions
from the gate registry. Each entry point is separate so a host that renders with one framework never
loads the other.

## Options

`MountDevtoolsOptions` is eighteen options, all optional:

| Option | What it sets |
| ------ | ------------ |
| `url` | The base of the host's devtools routes. The mount streams decisions from it, polls its diagnostics route and, in production, probes it before it loads the dock. Without it the dock reads only the options below |
| `headers` | An `Effect` of the request headers, run for every request to `url`: a refreshed token is the next request's. Hold it stable (module scope or `useMemo`): a new effect reopens the stream and restarts the poll |
| `credentials` | `"omit"`, `"same-origin"` or `"include"` for every request to `url`, the probe included. `"include"` sends the session cookie to a `url` on another origin, which also needs the server's `cors` option with `credentials: true`. Absent, the fetch default sends cookies to the same origin only |
| `source` | An in-process decision source, merged with `url`'s stream when both are given |
| `catalogue` | The policy catalogue; the mount builds the role graph from its `roles` itself |
| `gates`, `questions`, `questionsIntervalMillis` | The gate registry and the questions the Guards screen lists, and how often they are read |
| `diagnostics`, `ports` | The in-process diagnostics sampling and the ports the Services screen lists |
| `onInvalidate` | Usually the host's invalidate function |
| `capacity` | How many records the timeline keeps: 500 unless given, as the server's log. The oldest goes when a new one arrives past it |
| `shell` | The dock's own options, below |
| `subjectKey` | An opaque key for who is looking. A `configure` that changes it closes the dock's run and draws the next subject's over a fresh stream, so no record of one subject shows under the next. Key it on the subject's id, never on the subject object |
| `onLoad` | Told how each attempt to load the dock came out, in production (see below) |
| `testExport` | `{ catalog: { module, exportName } }`: where your policy catalogue lives, so a test exported from the dock imports a named policy from it instead of embedding its JSON. Host code, never read from the page; a `configure` with another value is used by the next export. `module` is written into the exported text as given, so it resolves from wherever the developer saves that text: give the path from the folder your exported tests live in (for example `test/`) to the catalogue module, or a package specifier |
| `subjects` | The host's list of subjects, `{ list(limit) }`, which the Access tab names as candidates once the viewer presses `Load directory subjects` and the who-can grant is held. Host code: the dock never calls it at mount or on a `configure`, reads at most the bound it is told, and shows a failed read as a failure, never as an empty list. Absent, the Access tab evaluates the catalogue's roles and the subjects the viewer types |
| `upstreams` | The labels of the upstreams a CLI-served dock reads, each a scheme, host and prefix and never a credential; the `qadi devtools` page sets it. With two or more, the status strip adds `{n} upstreams · grants from upstream 1 of {n}` after the source item. At most 16 labels |

| `shell` field | Default | What it sets |
| ------------- | ------- | ------------ |
| `placement` | `"bottom"` | `"bottom"` or `"right"` of the page |
| `theme` | `"system"` | `"system"` follows the colour scheme; `"light"` or `"dark"` fix it |
| `toggleKey` | `{ code: "KeyQ", alt: true, shift: true }` | the chord that opens and collapses the dock |
| `styleNonce` | none | the nonce for the `<style>` fallback (see below) |

A value that can never be right (an unknown placement or theme, a toggle key without a
`KeyboardEvent.code`, a `url` that is not a non-empty string, `headers` that are not an `Effect`) is
refused with an `Error` naming the field, before anything moves.

The dock starts collapsed to a pill that states its counts and its chord. **Alt+Shift+Q** toggles
it from anywhere on the page: the key is matched by its `code`, so it works on every keyboard
layout and on macOS, where Alt changes the typed character, and it is left alone while focus is in
an input, a textarea, a select or an editable element. `handle.open()` opens a collapsed dock the
same way. The placement, size and theme a user picks are kept in local storage under
`qadi:devtools-ui:preferences`, and read back as untrusted input. The pins are kept under a second key (see "Policy work").

## Production

The package's `#mount` import condition picks one of two mounts, and the default is the safe one:

- Under the **`development`** condition (Vite's dev server, `next dev`, webpack in development mode)
  the eager mount draws the pill at once.
- Under **every other** condition (a production build, Node without flags, a toolchain that says
  nothing, a test runner that does not set `development`: Vitest and other Vite-based runners do, unless
  `NODE_ENV` is `production`) the **on-demand** mount draws nothing and loads no dock code. It holds only the
  toggle-chord listener, so the page is Dormant.

The chord, or `handle.open()`, starts one probe: a `GET` of the diagnostics route under `url`, with the
host's `headers`. **Only an exact 200 whose body decodes loads the dock**, by one `import()` with a
literal specifier, which a bundler splits into its own chunk. Any other answer (a 403, a redirect, a
body that is not a diagnostics reading, a network failure) fetches nothing and returns the mount to
Dormant, and the next activation probes again; no answer is kept. Without a `url` the on-demand mount
never loads the dock. The loaded dock opens expanded, with no pill first.

A host that wants to know how an attempt came out passes `onLoad`, which is told a closed
`DevtoolsLoad`: `Loaded`, `Refused { status }` (the status the route answered, 0 for a redirect) or
`Failed { stage }` (`"probe"` for a route that could not be reached, a `headers` effect that died, or a chord or `open()` with no `url`; `"chunk"` for a dock that did not
load; `"options"` for an option the dock's model refuses, whose error also goes to the page's handler). The library prints nothing. A callback that throws cannot strand the mount: its error is rethrown on a fresh
microtask, where the page's own error handling sees it.

```typescript
import { mountDevtools } from "@qadi/devtools-ui";

declare const report: (line: string) => void;

export const start = (host: Element) =>
  mountDevtools(host, {
    url: "/api",
    onLoad: (outcome) => report(outcome._tag),
  });
```

A change of `subjectKey` while the mount is Dormant changes nothing; while it is probing or loading it
supersedes that attempt and probes again under the new key; with the dock open it tears the dock down
and probes at once, so a signed-out viewer's dock does not outlive the sign-out. The mount writes
nothing to `globalThis`, `window` or any other global object, and mints no `Symbol.for` key.

On the server, `devtoolsServer` in production mounts only the routes the host names in
`allowInProduction`, and every route stays guarded by the permission; the 200 the probe waits for
is the server's own answer, made for this viewer, on every request.

**The host's duty.** A toolchain that sets the `development` condition in a **production** build gets the
eager mount, and the dock's code in the initial bundle. Nothing in the dock then decides anything, and
the guarded routes still refuse a viewer who may not read them, but the code ships to everyone. Catch it
in the build: the renderer carries one sentinel string, `qadi-dock-renderer`, and the example builds
fail when a chunk the entry loads statically holds it (`scripts/check-bundle-sentinel.mjs`). Copy that
check, or search your own initial chunks for the string.

### Four import conditions

`#mount` is one of four internal import conditions in the package's `imports` map. Each resolves to its real module under
`development` and to an off module under every other condition, so what a production dock lacks is absent from its bundle, not
hidden by a flag: library code cannot read the build mode, and a flag defaults to whatever its author thought.

| Condition | Under `development` | Under every other condition | Why the production dock goes without |
| --------- | ------------------- | --------------------------- | ------------------------------------ |
| `#mount` | The eager mount: the pill at once | The on-demand mount: nothing until the probe's exact 200 | No visitor pays for dock code before the server says they may read it |
| `#sandbox` | The sandbox, its banner and the port-fault controls | No sandbox: the Sandbox tab is one sentence and no control, and no fault can be armed | The sandbox decides the page's own guards as another subject, and a fault changes what the dock's runs answer: tools for the page's developer |
| `#timeTravel` | `devtoolsTimeTravel()` records the page and the Inspector offers `Pause page here` | `devtoolsTimeTravel()` is an empty layer: no recorder, no pause | The recorder holds the page's recent messages (1,000 by default) for a pause, which is a development tool |
| `#joins` | The Inspector's trace-id chip and, on an Effect UI page with the recorder, the Log's `cause` column | Neither: the Log keeps nine columns | The joins point at Effect DevTools and at the Commands a development build records |

The matrix and who-can run in production under their grants, because they are sealed reads; the pins a production dock keeps
live in `sessionStorage`, for the tab (see "Policy work").

## Content Security Policy

The island writes no inline style. Its CSS is one constant text, adopted into its shadow root as a
constructed stylesheet, and every dynamic size is a custom property set through the CSSOM. Measured in
Chromium, Firefox and WebKit, which agreed:

- Under `style-src 'self'` the dock, loaded lazily in production, renders styled with no violation.
- Where the shadow root has no constructed stylesheets, the same text goes into one `<style>` element in
  the root, and under `style-src 'self'` with **no nonce** that element is refused. Pass `shell.styleNonce`
  and it carries the nonce your policy names, and renders styled.
- A host that serves a **fresh nonce per response** hands the current one to the mount as
  `shell.styleNonce`.

So a host that removes constructed stylesheets (or serves a browser without them) under a strict policy
needs the nonce. No current engine needs the fallback.

Host styles neither reach into the dock nor out of it, and the lens overlay, which outlines a picked
guard on the page, draws in its own open shadow root.

## The tabs

The dock has eleven tabs, in this order, and every one works in both builds except where its row says otherwise:

| Tab | What it shows |
| --- | ------------- |
| `Log` | Every decision the timeline holds, as a grid of rows; the tab's count is the rows it lists |
| `Inspector` | The selected row explained, in five sub-views (see "Explaining a decision") |
| `Changes` | The questions whose decision changed between two marked rows; its count is how many, once a compare is shown |
| `Policies` | The catalogue's policies as a tree or as JSON, a `Diff` against a draft or another revision, and coverage |
| `Roles` | The role inheritance as a tree, every permission with the path that granted it, and `Never asked this session` |
| `Services` | One card per port: what is behind it, whether anything reached it, and what a default means; a service that is not a port reads `not a port` |
| `Simulator` | A policy run against a subject you describe, in the sealed environment, which reaches none of your ports, sinks or caches |
| `Pins` | The questions you kept, each a re-runnable assertion; its count is the pins held |
| `Access` | Who can do what: a matrix of candidates against actions and, under the who-can grant, a `Who can` view |
| `Sandbox` | The page's own guards decided as another subject (development only; in production one sentence and no control); its count reads `on` while a sandbox runs |
| `Guards` | The questions the page asked and the guards asking each, `Highlight {n}` to outline a question's guards on the page, `Show decision` for a guard, and `Invalidate all` |

Under the toolbar and the status strip the panel is the one scroller, so moving deep into a tab never scrolls the tabs, the
`Lens` toggle or the dock's own controls away, and the panel leaves room after a tab's last control for its focus ring.

## The keyboard

Every tab and every control the dock draws is reachable by keyboard alone, with its focus ring shown and never cut by a scroll
edge, in the development and the production build alike; the keyboard journeys of `examples/plain-page` walk each one in both
builds.

| Where | Keys |
| ----- | ---- |
| Anywhere on the page | The toggle chord, **Alt+Shift+Q** by default (`shell.toggleKey`), opens and collapses the dock. It is matched by `KeyboardEvent.code`, so it works on every layout, and it is left alone while focus is in an input, a textarea, a select or an editable element. Opening focuses the selected tab once the dock has drawn it, however many records it holds |
| The tablist, and the Inspector's `Decision views` | ArrowLeft and ArrowRight move to the previous and next tab, wrapping; Home and End go to the first and last. Tab leaves the list for its panel |
| The Log | One tab stop for the whole grid. ArrowUp and ArrowDown move a row, PageUp and PageDown a screen, Home and End the first and last row shown; Ctrl+Home goes to the oldest row and Ctrl+End returns to the newest and follows the tail. Enter or Space opens the row in the Inspector, `p` opens its pair partner, `m` marks it as point A and `c` compares it with point A. A key held with Alt or Meta is left to the page |
| The Access matrix | One tab stop for the grid. The arrows move a cell, Home and End go to the row's ends, Ctrl+Home to the corner and Ctrl+End to the last cell; Enter or Space selects a cell |
| The separator | The arrow toward the page grows the dock by 16 px and the other shrinks it, four times that with Shift; Home and End go to the smallest and largest size |
| The lens | Enter or Space on a focused guard picks it. Escape closes a pick's open popover first and keeps the pick; with no popover open it leaves the lens and returns focus to the `Lens` toggle |

## The lens

The toolbar's `Lens` toggle works from every tab. While it is on, a one-line legend at the top of the page reads `Lens on. Hover
a guard to outline it, click to pick. Esc exits.` with the four line styles, and every guard the page renders is outlined, the line style carrying the
verdict so it survives forced colours: Allowed solid, Denied dashed, Checking dotted, Failed double. A re-decided guard flashes
for 600 ms. The outlines are drawn in a second host on `body`, with its own open shadow root, that takes no pointer except its
popover and adds nothing to the page's accessibility tree; it exists only while something is drawn and leaves no listener
behind.

Picking a guard opens a non-modal popover, `Guard: {kind}`: the verdict, the policy's name, the top of its explanation and
`Open in inspector`, which selects the decision the guard rendered and opens it in the Inspector. A guard whose decision the log
does not hold offers `Open in Guards` instead, so the action is never a dead end. With a sandbox running in a React host, the
popover also offers `Hold Pending`, `Hold Rechecking` and `Release hold`.

With no gate registry handed to the dock the toggle is disabled, and its description says why: there is nothing to pick. While
an Effect UI page is paused it is off, because the painted copy has no guard to outline. A guard the lens cannot outline is
listed, never missing, with its reason: `not locatable: headless, it has no node of its own` for an Effect UI gate, which renders
no element of its own, and `not locatable: inside a closed shadow root` for one the hit-test may not enter.

## Explaining a decision

Select a row in the Log and the Inspector explains it, from the models `@qadi/devtools` exports (`whyNot`,
`traceView`, `rawRecordJson`, `exportTest`) and their sentences. It holds a labelled `tablist`, "Decision views", with five
sub-views, moved with the arrow keys (wrapping), Home and End:

| Sub-view | What it shows |
| -------- | ------------- |
| Why not | Only for a recorded denial, and the view a denial opens on: the blockers, then every branch that could have allowed, closest first, with the count of requirements each is away. A branch the trace never measured offers "Evaluate all branches", which states the number of evaluations and whether they reach your stores before it runs. For a viewer holding the remedies grant, it also offers verified remedies |
| Explanation | The explanation tree and the panels the dock had before, the view every other entry opens on |
| Trace | A waterfall of the evaluation and its port calls, or the same numbers as a sequence of messages between lanes (the toggle is view state and is not stored) |
| Raw JSON | The record as the sink received it, in a selectable block, with "Copy raw JSON" and "Select JSON". Where the Clipboard API is refused (an insecure context, a denied permission) the block is still there to select, and a record that cannot be encoded says why |
| Test | The decision written as an `@effect/vitest` test, in a selectable block with "Copy as test" (see "Policy work") |

The Log grows to nine columns, `env`, `subject`, `action`, `resource`, `verdict`, `ms`, `pair`, `id` and `policy`:
the `id` cell is the evaluation id, with the trace and span ids in its accessible description, `policy` is the
record's policy ref (or `inline`), and a record whose redaction took something out carries an `(erased)` mark in its
`resource` cell, whose accessible description lists what was taken out. A description is carried once, by
`aria-describedby` and never also by a `title`, so a screen reader says it once; a pointer user reads the whole
sentence in the Inspector's ids line instead of a hover tooltip. The columns give way by the width of the dock itself
and not of the page: `policy` hides below 720 px, `ms` and `id` below 560 px and `pair` below 400 px.

**Changes.** `Changes` is the third tab. In the Log, **`m`** marks the selected row as
point A (pressed on point A it clears both marks), and **`c`** compares the selected row with point A; the
toolbar has the same two actions as buttons, and key and button follow one rule, so they never disagree. A
compare opens the Changes tab, which lists every question whose decision changed between the two points, each
with both explanations side by side and the node that flipped, and states what the diff cannot know: the
records the log dropped between the points, those it could not key, and that it covers only what the timeline
still holds. Before any mark the tab explains how to mark. The lens popover for a denied gate shows the closest
branch, and never a remedy.

**Remedies need a grant.** A remedy is a recipe for gaining access, so the dock shows one only when the server
says the viewer may: with `url`, the mount probes `url`'s `/__remedies` route once per activation and per
`subjectKey`, and only an exact `204` grants. Without the grant there is no remedy section, button or text in
the page (not hidden, absent), in Why not or in the Simulator's what-if. The route exists only when the host
gives `devtoolsServer` a `remedies` option, which is its own permission, separate from the one that reads the
dock. Its default policy requires both, the read policy and the remedies permission, so a viewer who may not
read decisions is never told they may see how to change them. A policy of your own replaces it:

```typescript
import { NO_REDACTION, allOf, hasPermission, labeled, permission } from "@qadi/core";
import { devtoolsServer } from "@qadi/devtools/server";
import { mountDevtools } from "@qadi/devtools-ui";

const viewer = permission("devtools", "read");
const verifier = permission("devtools", "remedies");

// On the server: `/api/__remedies` answers 204 to a viewer who holds both permissions, 403 to anyone else.
export const server = devtoolsServer({
  environment: "App",
  redact: NO_REDACTION,
  permission: viewer,
  deployment: "development",
  prefix: "/api",
  remedies: {
    permission: verifier,
    policy: labeled("may verify fixes for denials", allOf([hasPermission(viewer), hasPermission(verifier)])),
  },
});

// In the browser: nothing to add. The mount probes the route and shows remedies only on a 204.
export const start = (host: Element) => mountDevtools(host, { url: "/api" });
```

The remedies permission does not hide the policy: every record a read viewer receives carries its policy (a sink's redaction never touches the policy body), and Why not's branches and the Simulator read it. To keep a policy's structure from a viewer, do not grant them the read permission.

In production, name `"remedies"` in `allowInProduction` as well, or the route is not mounted and no viewer is
granted. A dock with no `url` (the development-only in-process source) has no server to ask and reads as
granted, as its read side does.

## Policy work

Five more readings of `@qadi/devtools`' policy-work models are drawn here, and none of them decides anything: every verdict and every re-run is
`@qadi/core`'s `evaluate`, through `simulate` under `Fixtures`, so nothing the dock runs reaches your ports, sinks or caches.

**The `Pins` tab** (the eighth, between `Simulator` and `Access`; its label carries the count, "Pins 3") lists the questions you kept.
Three buttons make one: **Pin question** in the Simulator (the form's current question; while a pin is open from the tab for editing, the button reads
**Update pin** and changes that pin instead), **Pin question** in the Inspector for a Log row, and the same in a gate's popover for the decision it links. A pin holds
the question as data and the policy as a name and its hash when your `catalogue` declares the policy, so it runs against the current revision
of that name, or as an inline body otherwise. Each pin shows a badge (what its last run gave), an **Expectation** (None, Allow or Deny, which
makes it an assertion that passes or fails), **Open in Simulator** (disabled, with its reason, for a pin whose policy is not resolved: an undecodable body or
a name your catalogue no longer declares), **Rename pin**, **Remove pin** and **Copy as test**. A held draft gives each
pin it touches a second badge marked draft, with its own tally, so a draft that breaks an assertion is seen before it is loaded. A pin made from
a recorded decision exists at once and is upgraded under the same id when the record's seed has been calibrated.
The list holds at most 200 pins, and the dock says so when it is full. Pinning a record that was withheld from you is allowed, and the dock says that
its outcome is not the pin's expectation. The status strip's pins item reads healthy only while an asserted pin has passed and none cannot run.

**Where pins are kept.** One key, `qadi:devtools-ui:pins`, as a versioned envelope, separate from the preferences key. The eager mount (the
`development` condition) uses `localStorage`, so pins outlast the tab; the on-demand mount (every other condition) uses `sessionStorage`,
so they last the tab. A value the dock cannot read, a newer build's included, is shown as such and never written over until you choose
**Clear stored pins**; a blocked or full storage keeps the pins in memory and says they will not be kept. Nothing is stored under a key derived
from the subject, and a `subjectKey` change keeps the list.

Two tabs of one origin converge. The mount follows the page's `storage` event for the pins key, in its own scope, and when another tab changes
the key it reads the value again through `decodeStoredPins` and adopts a list that decodes; the tab that wrote hears no event, and a value the
dock cannot read leaves the list as it was and is never written over. A write made before the other tab's event arrives can still lose to it: the
event is asynchronous, so that window is stated and not closed. A tab on `sessionStorage` has no other writer.

**What the pins key exposes.** Pins are kept in the page's storage, so any script that runs on the origin can read them and can write them, and
the next person to use the browser can read a `localStorage` list. A pin holds the question as data (a subject, an action, a resource and the
Simulator's fixtures) and a named policy as its name and hash, never a captured answer or a named policy's body; what reads the key back is
`decodeStoredPins`, which refuses anything it does not recognise and never trusts it. Do not pin a question that holds a value you would not leave
in the browser's storage.

**Copy as test.** **Copy as test** on a pin or an Inspector row, and **Export pins** on the tab, write an `@effect/vitest` file in the Inspector's
**Test** sub-view (a selectable block with **Copy as test**, **Select test** and **Hide test**, so it can be taken where the Clipboard API is
refused). Give the mount `testExport` and the text imports a named policy from your module instead of embedding its JSON; a value a redaction
erased or a replay could not seed is a named stand-in, and a case whose question the dock's own run does not give the asserted outcome for is
written `it.effect.skip`, with the stand-ins named (a pin with no expectation whose question cannot run is skipped the same way). **Export pins**
writes the pins that have an expectation and says how many it left out.

```typescript
import { mountDevtools } from "@qadi/devtools-ui";

// `testExport` is host code, a literal: the module that exports your catalogue, and the name it exports it under.
export const start = (host: Element) =>
  mountDevtools(host, {
    url: "/api",
    testExport: { catalog: { module: "../src/catalog.ts", exportName: "catalog" } },
  });
```

**The `Policies` tab's `Diff` view.** The tab's toolbar has a `Tree | JSON | Diff` segment. `Diff` needs a held draft or a second revision of the
policy, and says why while it has neither. **Run the diff** (it states its cost first and stops with **Stop the diff**, which keeps the questions that finished and marks the lists partial) lists what the draft would
newly allow, what it would no longer allow and what neither policy could answer, each row one branch with the subjects it reaches, a witness with
both explanations side by side, and the changed nodes on request. A subject is named by one phrase wherever it appears (`omar without role editor`,
`omar with role reader`, `any subject holding role contractor`), so a row never names a subject its question did not ask about. The limits (the
questions looked at, any left out, the clock fixed, a custom predicate answered by its default) are shown whenever a result is, and the dock never says
"no new access": it says how many questions it found no widening among. Subjects a draft would reach only after granting a role are synthesised
for a viewer holding the remedies grant and for nobody else; without it the limits say so. A result stays until the draft, the base or the grant
changes, and then it is dropped; when only the questions it asked have moved (the Simulator's, a pin, a timeline decision) it stays and one line says
how many questions changed since it ran and offers **Run the diff** again, and nothing is re-run for you. A run that finishes or is cancelled while
you are on another tab is announced to a screen reader all the same.

Below the limits, **Replay decisions** asks how the draft would have answered the decisions the timeline already holds. It calibrates each
record first and runs the draft only on records whose recorded leaves reproduce the decision they came from; any other record, every denied
relationship or acted-on record and every record of a "has not acted" check among them, reads **Unreplayable** with its reason and is never
answered. The scope is one line: how many records it replayed of how many, counting only the records the draft was compared on, over what window (in the
lower-case environment's own clock), what the timeline dropped, and the revisions it left out; when none could be compared, the summary says why.

**Coverage.** A **Coverage** toggle in the Policies toolbar shades the nodes the recorded decisions reached and hatches the ones they never did, and
every node says which in words as well. The source is the recorded decisions or the asserted pins; **Reset coverage** asks before it clears the
count. On a draft the recorded source says a draft serves no decisions, instead of listing every node as unreached. On the `Roles` tab, **Never asked this session** lists the declared permissions and roles no reached leaf named, and says "this session"
each time, because a permission nobody asked for here may be used elsewhere. Where the counts were bounded (2,000 nodes per revision, 50
revisions), the dock says what it shed.

## Exploring access

Two more tabs ask questions of the host's policies, and neither decides anything: every verdict is `@qadi/core`'s `evaluate`, run in
the sealed environment, which writes no sink, cache, metric, span or log line of the host's. Every word of both tabs is
`@qadi/devtools`' (`dockText`, `matrixText`, `whoCanText`, `sandboxText`); the renderer paints them as text nodes, and the
`dock-panel-words` house rule refuses an English word written in a panel.

**Access** sits between `Pins` and `Sandbox`. With no policy to ask about (the catalogue names none and the Simulator holds none) it is one
card that says so and names its fix. Otherwise it has a **Matrix** view: candidate subjects (the declared roles, no role, subjects the viewer
types and, under the who-can grant, directory subjects; pinned subjects are offered by the Sandbox tab's subject select only) against actions on a resource, each cell one closed state, and a result that says what it was measured under (the
source, the faults, the clock) and is marked stale when that changes. A cell opens the explanation it holds, and **Open in Simulator** hands the Simulator the cell's own snapshot, so the re-run answers from what the cell was measured on. A stopped run draws the whole grid: the cells it never reached read as not run, with no verdict and nothing to open, and the partial line stays. Under the who-can grant it also
has a **Who can** view: the same question, answered as three lists (allowed, denied, could not be answered) among the candidates asked, never as
a total.

Who-can lists the subjects a policy admits, which is an enumeration oracle, so it is behind its own permission: the dock reads
`@qadi/http`'s `GET /__who-can` for an exact `204` and offers the view, and the host's `subjects` directory, only then, and a withdrawn
grant clears what it allowed. A row's **Stop verifying** stops the verification it started. The matrix and who-can run in production under their grants, because they are sealed reads.

```typescript
import * as Effect from "effect/Effect";
import { makeSubject } from "@qadi/core";
import { mountDevtools } from "@qadi/devtools-ui";

declare const listUsers: (
  limit: number,
) => Effect.Effect<ReadonlyArray<{ readonly id: string; readonly roles: ReadonlyArray<string> }>>;

// The directory is read only when the viewer presses `Load directory subjects`, only under the who-can grant, and at most `limit` rows.
export const start = (host: Element) =>
  mountDevtools(host, {
    url: "/api",
    subjects: {
      list: (limit) =>
        listUsers(limit).pipe(Effect.map((users) => users.map((user) => makeSubject({ id: user.id, roles: user.roles })))),
    },
  });
```

**Faults.** The Simulator, the matrix, who-can and the sandbox run under one list of armed port faults, at most one per port: `Fail`,
`Kill`, `Timeout` or `Slow`, each injected through a scripted double that says it was injected. The status strip is never healthy while one
is armed, and a result records the faults it ran under, so a faulted answer is never read as a real one. `Slow` under a `Live` source is
refused, because it replays an answer the dock holds. Pins, the policy diff, impact replay, an exported test, why-not's evaluate-all and a
remedy verification take no faults. Port faults are armed under the `development` condition only: a production dock draws no fault control and arms none, while the matrix and who-can run there unfaulted.

**Sandbox.** The Sandbox tab decides the page's own guards in the dock's sealed environment instead of the host's, as yourself or as
another subject (view-as: a declared role, no role, a typed or pinned subject and, only under the who-can grant, a directory subject loaded
from the Access tab), over fixtures or a snapshot and never over the page's real stores. It holds a question `Pending` or `Rechecking`
as a latch in the sealed evaluation, lists the faults, and keeps what it decided in a lane of its own that no traffic consumer reads.
While it is on the page carries a banner, a region labelled `Devtools sandbox` on the top layer in a shadow root of its own, with the
subject, the faults and the holds and a `Reset sandbox` control; it stays visible whether the dock is open or collapsed and over a host's
own `!important` rules, and the dock starts under it. Nothing is persisted: the sandbox writes no storage key, and a reload, a
`subjectKey` change, the dock's unmount or `Reset sandbox` ends it and releases every hold.

The sandbox is development only, and by a package condition, not a flag. `@qadi/devtools-ui`, `@qadi/react` and `@qadi/effect-ui` each resolve an
internal `#sandbox` import condition: the real module under `development`, an off module under every other condition. A production
bundle therefore holds none of the sandbox, the banner or either binding's override slot, and the Sandbox tab there is one sentence and
no control. The binding is one of two. A React host gets the provider's override (`@qadi/react`); an Effect UI host gets the decision
layer's (`@qadi/effect-ui`, an optional peer of this package), registered by `decisionLayer({ gates })`. In both, a guard keeps its
question with the host mounted, so leaving the sandbox asks the host nothing again, and the host's own subject and `SetSubject` are never written.

Two hosts differ. A React page holds its subject, so `Yourself` works and a hold can be pressed from the lens popover. An Effect UI page
that holds its subject as a key only (as the newsroom does) is refused `Yourself` (`KeyOnly`), while one whose shared subject value carries
the full subject can start as itself; its gates register no element either way, so start as a declared role and press a hold from the
Sandbox tab's held-question rows.

An Effect UI sandbox makes its key with Web Crypto, which a browser offers only in a secure context (`https` or `localhost`): a development page
opened on a LAN address over plain `http` is refused with `KeyNotMinted`, and the Sandbox tab says so. A React page mints no key.

## Pausing an Effect UI page

An Effect UI host can add one layer in its development build and the Inspector gains **Pause page here**: select a row in
the Log and the page paints as it was when the dock first held that row. The copy is Effect UI's frozen one, which runs no
Command, query, fetch, subscription or element mount and registers no gate, so nothing on a paused page can act. The
status strip leads with `page paused at {time}` and a **Resume page** button, and the lens is off until the page resumes. The
page also resumes on a collapse, an unmount and a `subjectKey` change; there is one pause at a time. The pause is a development
tool and enforcement is unchanged: the server re-checks every request.

`devtoolsTimeTravel()` records the page into a log of 1,000 entries (`devtoolsTimeTravel({ size })` changes it) and registers
the page's roots. A host that keeps a log of its own composes the two with `MessageLog.fanout`, which sends each entry to both:

```typescript
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { MessageLog } from "effect/ui";
import { devtoolsTimeTravel } from "@qadi/devtools-ui/effect-ui";

// The host's own log, which it keeps reading (a test handle, a console panel).
const hostLog = MessageLog.makeMemory({ size: 10_000 });

// `development` is the host's own test for a development build, such as `import.meta.env.DEV`.
export const withPageLogs = <A, E, R>(development: boolean, program: Effect.Effect<A, E, R>) =>
  development
    ? program.pipe(Effect.provide(MessageLog.fanout([Layer.succeed(MessageLog.MessageLog, hostLog), devtoolsTimeTravel()])))
    : program.pipe(Effect.provideService(MessageLog.MessageLog, hostLog));
```

The layer resolves to nothing outside the `development` condition, so a production bundle holds the empty one, and a host that
adds it only under its own development test ships no pause control either way. Mount the dock in a root of its own: pausing hides
the paused root's container, so a dock mounted by an element inside the page it pauses would disappear on the first pause. The
dock's root shares only the `DevtoolsTimeTravel` service, and `examples/effect-ui-newsroom` shows it. React hosts get no pause,
because the paused page is Effect UI's own frozen copy of a root, which React has no counterpart of.

## Joining a decision to its trace and its Command

Two joins tie a decision to what made it, in development only. The package's `#joins` import condition resolves to the live
joins under the `development` condition and to an off module under every other one, so a production bundle holds neither
the chip nor the column, and the Log reads exactly as it did.

- **The trace-id chip.** In the Inspector, a record with a trace id shows it as a chip below the ids line, with one action,
  `Copy for Effect DevTools`. It copies the full trace id, the id Effect DevTools shows for that evaluation when the app that
  made the decision provides Effect's DevTools layer, and says how the copy ended (`Copied`, or `Unavailable` and `Refused`
  with `Select trace id` to select it by hand). It copies and identifies; it never opens or drives Effect DevTools, and
  nothing on screen says it does. A record with no trace id shows no chip.
- **The cause column.** On an Effect UI page that adds `devtoolsTimeTravel()` (see "Pausing an Effect UI page"), the recorder
  indexes the Commands the page runs by the trace id each began, and `devtoolsMount` hands that index to the dock. The Log
  then gains a tenth column, `cause`, after `policy`, and the Inspector a `caused by` line under the ids: `caused by Command
  {name} ({path})` when the decision ran under a trace that Command began, `none recorded` when no recorded Command began that
  trace (a query refetched after a Command's invalidation runs under its own trace and reads so, and so does a trace a Command
  only continued through `Command.withParentSpan`, because the decisions made in it before that Command ran are not its own),
  `not covered` for a decision the index cannot speak for (older than it, or possibly a dropped Command's, while that
  Command still runs), and `no trace` for a decision whose record carries no trace id, which nothing can be joined to.
  The join is by trace id alone, never by a time window, and it changes no verdict, row or
  order. A React host and a plain page hand no index, so their Log keeps nine columns and no `caused by` line.

A sandbox lane entry is never joined: it was decided in the sandbox, not by the app. The model's side of the join,
`CommandIndex` and `causedBy`, is `@qadi/devtools`'.

## Large feeds

The Log draws only the rows in view, and every store the dock model holds is bounded, so a long session costs what `capacity`
allows and no more. The dock was measured in Chromium on `examples/plain-page`, with a 5,000-record backlog and its capacity at
10,000, against criteria committed before the harness existed
([ADR-QD-251](https://github.com/leaderiop/qadi/blob/main/spec/decisions/251-verifying-the-devtools-keyboard-journeys-in-two-builds-axe-in-every-root-and-a-pre-registered-large-feed-benchmark.md)):
the chord to a focused tab in about 280 ms against a bound of 1,000; a frame p95 of 16.8 ms while 50 and 500 records a second
arrive, against 33.4; 33 ms under a 4x CPU throttle at 50 a second, against 66.8; and every one of 60 key presses painted under
that throttle at 500 a second. One criterion misses and is recorded as a known gap: after the 500-a-second phase the heap is
1.57 times what it was after the backlog, against 1.5, because the log is still filling to the capacity it is allowed. Once the
log is at capacity the heap stays flat
([ADR-QD-252](https://github.com/leaderiop/qadi/blob/main/spec/decisions/252-the-docks-heap-is-flat-at-capacity-a-pre-registered-leak-measure.md)),
and so does the live set a sampling heap profiler reads
([ADR-QD-253](https://github.com/leaderiop/qadi/blob/main/spec/decisions/253-the-docks-live-set-is-flat-at-capacity-the-last-leak-measure.md)).
These are one machine's numbers, not a promise for yours.

## Stability

The presets are the stable surface, and a change to one is a reviewed edit with a type test that fails
first: `devtoolsServer` and its option and result types (`DevtoolsServerOptions`, `DevtoolsDeployment`,
`DevtoolsServer`, from `@qadi/devtools/server`), `mountDevtools`, `QadiDevtools`, `devtoolsMount`,
`MountDevtoolsOptions`, `DevtoolsHandle` and `DevtoolsLoad`.

The feeds, the dock model and the per-route constructors (`decisionStreamRoute`, `permissionRegistryRoute`
and the rest) stay public but advanced: a host that builds the model itself, or mounts one route behind
its own guard, keeps doing so. They are not held by the presets' exact-shape type pins, so reach for
them when the presets do not fit, not as the default.

## The renderer

The dock renders with React 19. The renderer was chosen by a spike whose criteria were committed
before any of its code ([ADR-QD-242](https://github.com/leaderiop/qadi/blob/main/spec/decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md)).
`react` and `react-dom` are required peers for that reason, also for a plain page or an Effect UI
host. `effect` is a peer at `~4.2.0`, a tilde range like [`@qadi/effect-ui`](/docs/packages/effect-ui/)'s, because `effect/ui` may
change in a minor release of `effect`.

## Coming from the earlier options

`DevtoolsDock` was removed from `@qadi/devtools/react`. Its props are `QadiDevtools`'s, field for
field, plus `shell`. The tab that was called "React" is "Guards", and an empty log now says why it is
empty and what to do about it.

`MountDevtoolsOptions` is now the explicit list above: `unknownParents` and `reading` are gone (the mount
derives the role graph from `catalogue.roles`, and reads the diagnostics from `url`), `devtoolsMount`
takes flat arguments in place of `{ options }`, and the production default is on demand. The [upgrade guide](/docs/reference/upgrading/#013-devtools-in-two-calls-and-the-dock-loads-on-demand-in-production)
has the before and after, and the decision is
[ADR-QD-245](https://github.com/leaderiop/qadi/blob/main/spec/decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md).
