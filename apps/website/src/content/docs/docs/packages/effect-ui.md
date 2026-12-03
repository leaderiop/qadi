---
title: "@qadi/effect-ui"
description: The Effect UI binding for @qadi/core — decisions asked as queries, a headless Can and Cannot, and a guarded reader for a server page's state.
---

`@qadi/effect-ui` binds Qadi to Effect UI (`effect/ui`). A decision is a query:
it is keyed by a policy reference and the subject's key, answered by one layer,
shared by every component that asks the same question, and read through
`@qadi/core`'s `outcomeOf`, so a decision being re-checked is never shown as a
decision. **A decisions allow is presentation, never enforcement.** It decides
what a page shows, and the server still enforces every request itself
([`@qadi/http`](/docs/packages/http/)).

```sh
pnpm add @qadi/effect-ui @qadi/core effect
```

`effect/ui` is `@stability unstable` and may change in a minor release of
`effect`, so this package peers `effect ~4.2.0` and not the caret range the
other packages use.

## A first gate

A catalog names each policy and gives out references to it, so a query is keyed
by a short reference and never by a policy tree. `decisionLayer` answers the
queries over that catalog, and `remoteEvaluation` is the browser's choice of
how: the decision is made on the server, behind `@qadi/http`'s decisions route.
`Can` renders what a decision allows.

```typescript
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import { Component } from "effect/ui";
import { DECISIONS_ROUTE_PATH, definePolicies, hasRole } from "@qadi/core";
import { Can, decisionLayer, remoteEvaluation } from "@qadi/effect-ui";

export const catalog = definePolicies({ editDocument: hasRole("editor") });

// The browser asks the server; the host chooses the transport and any header its session needs.
export const qadiLayer = decisionLayer(catalog, {
  role: "client",
  evaluate: remoteEvaluation({ url: DECISIONS_ROUTE_PATH }),
}).pipe(Layer.provide(FetchHttpClient.layer));

export const EditButton = Component.define({
  name: "EditButton",
  model: Schema.Number,
  message: Schema.Never,
}).make({
  init: () => 0,
  update: ($) => $.model,
  view: (h) =>
    Can(h, {
      props: { policy: catalog.ref("editDocument") },
      view: ({ render }) =>
        h.el("button").children(render({ allowed: () => "Edit", denied: () => "Read only", pending: () => "…" }) ?? ""),
    }),
});
```

`render` takes one arm per way a decision can read, and only `allowed` is
required. Nothing is asked until the page knows its subject, which the next
sections cover.
