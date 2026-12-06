---
title: "@qadi/devtools-ui"
description: The Qadi devtools dock as an island — one mount into an open shadow root on any host, over the headless dock model of @qadi/devtools.
---

The Qadi devtools dock as an island: one mount into an open shadow root on any element,
drawn over the headless dock model of [`@qadi/devtools`](/docs/packages/devtools/).

It is observability tooling, not enforcement. The dock shows the decisions a process made and
the gates a page renders. It decides nothing, and a policy's outcome does not depend on whether
it is installed, imported or mounted. The host decides whether to mount it at all.

```sh
pnpm add -D @qadi/devtools-ui @qadi/devtools @qadi/core effect react react-dom
```

## One mount, three host kinds

Every host reaches the same function. `mountDevtools(element, options)` creates one host element
inside `element`, attaches an open shadow root to it, runs the dock model in a scope it owns and
returns `{ configure, unmount }`. A second mount on the same element is refused. The two wrappers
only forward to it.

A page with no framework calls it directly:

```typescript
import { sourceFromRecords } from "@qadi/devtools";
import { mountDevtools } from "@qadi/devtools-ui";

export const start = (host: Element) => {
  const handle = mountDevtools(host, { source: sourceFromRecords([]), capacity: 200 });
  // A later change of options is one call; the model decides what actually moved.
  handle.configure({ source: sourceFromRecords([]), capacity: 500 });
  return handle.unmount;
};
```

A React host renders `QadiDevtools` from `@qadi/devtools-ui/react`. Its props are the options, and
a render that changed them configures the mount it already holds:

```tsx
import { QadiDevtools } from "@qadi/devtools-ui/react";
import { sourceFromRecords } from "@qadi/devtools";

export const Dock = () => <QadiDevtools source={sourceFromRecords([])} capacity={200} />;
```

An Effect UI host puts `devtoolsMount` from `@qadi/devtools-ui/effect-ui` on an element. It runs on
the client once the element is committed, so a server render sends the bare element and adoption
sees the same markup on both sides:

```typescript
import * as Schema from "effect/Schema";
import { devtoolsMount } from "@qadi/devtools-ui/effect-ui";
import type { MountDevtoolsOptions } from "@qadi/devtools-ui";
import { Html } from "effect/ui/html";

const options: MountDevtoolsOptions = { shell: { placement: "bottom" } };

export const Page = Html.component({
  name: "Page",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => h.div.onMount(devtoolsMount({ options })),
});
```

Each entry point is separate so a host that renders with one framework never loads the other.

## Options

`MountDevtoolsOptions` is the dock model's inputs (`DockModelInputs` from `@qadi/devtools`:
`source`, `capacity`, `gates`, `questions`, `diagnostics` and the rest), two props the screens read
(`unknownParents`, the parent names `resolveRoleGraph` dropped, and `onInvalidate`, usually the
host's invalidate function) and `shell`, the dock's own options:

| `shell` field | Default | What it sets |
| ------------- | ------- | ------------ |
| `placement` | `"bottom"` | `"bottom"` or `"right"` of the page |
| `theme` | `"system"` | `"system"` follows the colour scheme; `"light"` or `"dark"` fix it |
| `toggleKey` | `{ code: "KeyQ", alt: true, shift: true }` | the chord that opens and collapses the dock |
| `styleNonce` | none | the nonce for the `<style>` fallback (see below) |

A value that can never be right (an unknown placement or theme, a toggle key without a
`KeyboardEvent.code`) is refused with an `Error` naming the field, before anything moves.

The dock starts collapsed to a pill that states its counts and its chord. **Alt+Shift+Q** toggles
it from anywhere on the page: the key is matched by its `code`, so it works on every keyboard
layout and on macOS, where Alt changes the typed character, and it is left alone while focus is in
an input, a textarea, a select or an editable element. The placement, size and theme a user picks
are kept in local storage under `qadi:devtools-ui:preferences`, and read back as untrusted input.

## Content Security Policy

The island writes no inline style. Its CSS is one constant text, adopted into its shadow root as a
constructed stylesheet, and every dynamic size is a custom property set through the CSSOM. A page
served under `style-src 'self'` renders the dock styled with nothing added. Where constructed
stylesheets are unavailable the same text goes into one `<style>` element in the root; pass
`shell.styleNonce` and that element carries the nonce your policy names.

Host styles neither reach into the dock nor out of it, and the lens overlay, which outlines a picked
guard on the page, draws in its own open shadow root.

## The renderer

The dock renders with React 19. The renderer was chosen by a spike whose criteria were committed
before any of its code ([ADR-QD-242](https://github.com/leaderiop/qadi/blob/main/spec/decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md)).
`react` and `react-dom` are required peers for that reason, also for a plain page or an Effect UI
host. `effect` is a peer at `~4.2.0`, a tilde range like [`@qadi/effect-ui`](/docs/packages/effect-ui/)'s, because `effect/ui` may
change in a minor release of `effect`.

## Coming from `DevtoolsDock`

`DevtoolsDock` was removed from `@qadi/devtools/react`. Its props are `QadiDevtools`'s, field for
field, plus `shell`. The tab that was called "React" is "Guards", and an empty log now says why it is
empty and what to do about it. The upgrade guide has the
[before and after](/docs/reference/upgrading/#013-the-react-dock-is-replaced-by-the-island).
