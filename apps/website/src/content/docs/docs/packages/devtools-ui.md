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

`MountDevtoolsOptions` is fifteen options, all optional:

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
| `capacity` | How many records the timeline keeps |
| `shell` | The dock's own options, below |
| `subjectKey` | An opaque key for who is looking. A `configure` that changes it closes the dock's run and draws the next subject's over a fresh stream, so no record of one subject shows under the next. Key it on the subject's id, never on the subject object |
| `onLoad` | Told how each attempt to load the dock came out, in production (see below) |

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
`qadi:devtools-ui:preferences`, and read back as untrusted input.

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
