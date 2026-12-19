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

Install it with your package manager, next to its two peers, `@qadi/core` and
`effect`.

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

## The subject

Every decision is asked for one subject, held as one shared, read-only state:
`undefined` until it is known, then the subject's **key** and the subject
itself, redacted. The key is `@qadi/core`'s `SubjectKey` (`subjectKeyOf` makes
it), and **the app supplies it**: the binding never computes a key, and never
reads one from page state. Logged out is not `undefined`; it is core's
`anonymous` subject under its own key, a known state.

A component reads the subject by listing `qadiReads` in its `reads`, and the
only write is `SetSubject`. Its arguments hold the subject as `Schema.Redacted`,
so the message log prints a placeholder and never a grant or an attribute.
`subjectInitialValue` seeds the state through the registry's `initialValues`.

`qadiReads` lists two values. `qadiSubject` is the page's subject, for your own code: a query of yours keyed on it
is asked again only when the page's subject changes. `qadiAsking` is what `decision`, `decisions` and the gates ask
for, and equals `qadiSubject` except while a development sandbox is on (see
[the development sandbox seam](#the-development-sandbox-seam)), when it is the sandbox's subject; the readers below take it.

```typescript
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import * as Schema from "effect/Schema";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Component, UiSchema } from "effect/ui";
import { AuthSubjectWire, SubjectKey } from "@qadi/core";
import { SetSubject, qadiReads, subjectInitialValue } from "@qadi/effect-ui";

// A page whose session is known at start: the key and wire form the server computed for it.
export const knownAtStart = (key: SubjectKey, subject: AuthSubjectWire) =>
  AtomRegistry.layerOptions({
    initialValues: [subjectInitialValue({ key, subject: Option.some(Redacted.make(subject)) })],
  });

const Message = UiSchema.TaggedEnum({
  SignedIn: { key: SubjectKey, subject: Schema.Redacted(AuthSubjectWire) },
});

// A sign-in switches the subject with one command, and every decision keyed on the old subject is for someone else.
export const Session = Component.define({
  name: "Session",
  model: Schema.Number,
  message: Message,
  reads: qadiReads,
}).make({
  init: () => 0,
  update: ($, message) =>
    Message.match(message, {
      SignedIn: ({ key, subject }) => $.run(SetSubject.make({ key, subject: Option.some(subject) })),
    }),
  view: (h) => h.el("span").children(h.reads.qadiSubject === undefined ? "signed out" : "signed in"),
});
```

After a switch, a single decision opens `Initial` under the new key and the last
subject's answer is never shown under it; every row of a list reads pending until
its own answer lands.

## Asking

Two constructors build a decision entry, and they are the only ones that do:
`decision(ref, { resource })` is one question, `decisions(ref, { resources })` is
one per resource. Each builds its arguments from the asking subject's key (`qadiAsking`), a
policy reference and, when the policy reads a resource, a projection of it, so
two components asking one question share one entry and one fetch. The arguments
never hold the subject, and never a policy tree. A component that does not list
`qadiReads` in its `reads` does not compile, and with the subject not yet known
nothing is asked.

A resource reaches them only as a `ProjectedResource`, which `projectFor` makes:
the resource cut to the keys the policy reads, in its JSON wire form. A `Date`, a
`bigint`, a `NaN` or a class instance is a typed `ResourceWireRefusal`, never a
throw, and a projection cut for one policy is refused where another is asked,
at compile time.

**`projectFor` cannot narrow every policy.** For a policy with a `HasCustom` leaf or
a root `ResourceRef` it keeps the whole resource, and that resource then travels in
the entry's arguments, in page state and in the decisions POST body. Such a resource
should hold nothing the page may not see.

```typescript
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import { Component } from "effect/ui";
import { definePolicies, eq, hasResourceAttribute, hasRole, subjectId } from "@qadi/core";
import { decision, decisions, projectFor, qadiReads } from "@qadi/effect-ui";

export const catalog = definePolicies({
  editDocuments: hasRole("editor"),
  ownDocument: hasResourceAttribute("ownerId", eq(subjectId())),
});

const own = catalog.ref("ownDocument");

const documents = [
  { id: "a", ownerId: "alice", title: "Plan" },
  { id: "b", ownerId: "carol", title: "Budget" },
];

// A refusal is a value: leave the row out, and the page asks nothing about it.
export const projections = documents.flatMap((document) => {
  const projected = projectFor(catalog, own, document);
  return Result.isSuccess(projected) ? [projected.success] : [];
});

export const Documents = Component.define({
  name: "Documents",
  model: Schema.Number,
  message: Schema.Never,
  reads: qadiReads,
  queries: {
    canEdit: decision(catalog.ref("editDocuments")),
    rows: decisions(own, { resources: () => projections }),
  },
}).make({
  init: () => 0,
  update: ($) => $.model,
  view: (h) => h.el("ul"),
});
```

A `QadiDecision` entry you write by hand, with `{ query: QadiDecision, args }`, is
**not covered** by what `decision` and `decisions` guarantee: it can be restored
from history, show the last subject's answer after a switch, or carry a whole
resource. Ask through the constructors, or place `Can` and `Cannot`.

## Reading

A view never reads a decision result's fields. It reads it through the readers,
each pure and each taking the subject state last (`h.reads.qadiAsking`), because a
hydrated seed counts as its verdict only for the subject key it was decided for.
A decision being re-checked, a first ask and an unknown subject all read as pending.

`gate(result, arms, subject)` renders the arm a result selects. Only `allowed` is
required, and an omitted arm renders nothing:

| A decision reads as | Renders |
| ------------------- | ------- |
| a first ask, a re-check | `pending` |
| a failed evaluation | `failed`, else `denied` |
| a denial | `denied` |
| an allow carrying a binding obligation | `obligated`, else `denied`, never a plain allow |
| any other allow | `allowed` |

`isAllowed(result, subject)` is true only for an allow with nothing binding left.
`visibleOf(result, subject)` is an allow's visible fields, and it returns
`undefined` both when the decision is not an allow and when an allow names no
restriction, so it cannot answer a yes or no. **Use `isVisible(result, field,
subject)` for that.** An allow that carries a binding (non-advisory) obligation is
not visible: `visibleOf` is `undefined` and `isVisible` is `false` for it, as
`@qadi/react`'s `useProjected` projects `{}` for it, because the view cannot
discharge the duty (check the `obligated` arm to render it). An allow with only
advisory obligations still shows its fields. `decisionAt(results, ref, row, subject)` reads one row of a
`decisions` list by its arguments, never by position, as one of core's
`DecisionOutcome`s.

```typescript
import * as Schema from "effect/Schema";
import { Component } from "effect/ui";
import { definePolicies, eq, hasResourceAttribute, hasRole, subjectId } from "@qadi/core";
import type { ProjectedResource } from "@qadi/effect-ui";
import { decision, decisionAt, decisions, gate, isAllowed, isVisible, qadiReads } from "@qadi/effect-ui";

const catalog = definePolicies({
  editDocuments: hasRole("editor"),
  ownDocument: hasResourceAttribute("ownerId", eq(subjectId())),
});
const own = catalog.ref("ownDocument");

export const rowsOf = (rows: ReadonlyArray<ProjectedResource<typeof own>>) =>
  Component.define({
    name: "Rows",
    model: Schema.Number,
    message: Schema.Never,
    reads: qadiReads,
    queries: {
      canEdit: decision(catalog.ref("editDocuments")),
      rows: decisions(own, { resources: () => rows }),
    },
  }).make({
    init: () => 0,
    update: ($) => $.model,
    view: (h) =>
      h
        .el("section")
        .children(
          gate(
            h.queries.canEdit,
            { allowed: () => "You can edit", denied: () => "Read only", pending: () => "…" },
            h.reads.qadiAsking,
          ) ?? "",
          isAllowed(h.queries.canEdit, h.reads.qadiAsking) ? "editor tools" : "",
          isVisible(h.queries.canEdit, "salary", h.reads.qadiAsking) ? "salary column" : "",
          ...rows.map((row) => (decisionAt(h.queries.rows, own, row, h.reads.qadiAsking)._tag === "Allowed" ? "mine" : "")),
        ),
  });
```

## Can and Cannot

Most views need no query of their own. `Can` renders what a decision allows and
`Cannot` what it refuses, each a headless component that owns one decision and
reads the shared subject. A consumer places one with a `view`, which receives
`{ result, subject, render }`, where `render` is `gate` for that result and
subject. `Can`'s `render` requires `allowed`; `Cannot`'s requires `denied`, takes
optional `pending` and `failed`, and renders nothing for an allow, an obligated
one included.

```typescript
import * as Schema from "effect/Schema";
import { Component } from "effect/ui";
import { definePolicies, hasRole } from "@qadi/core";
import { Can, Cannot } from "@qadi/effect-ui";

const catalog = definePolicies({ editDocuments: hasRole("editor") });

export const Toolbar = Component.define({
  name: "Toolbar",
  model: Schema.Number,
  message: Schema.Never,
}).make({
  init: () => 0,
  update: ($) => $.model,
  view: (h) =>
    h.el("nav").children(
      Can(h, {
        key: "edit",
        props: { policy: catalog.ref("editDocuments") },
        view: ({ render }) => h.el("button").children(render({ allowed: () => "Edit" }) ?? ""),
      }),
      Cannot(h, {
        key: "notice",
        props: { policy: catalog.ref("editDocuments") },
        view: ({ render }) => h.el("p").children(render({ denied: () => "You cannot edit this" }) ?? ""),
      }),
    ),
});
```

Component props are not generic per instance, so a gate's `resource` prop takes a
projection made for any one policy: **the compile-time tie between a projection and
its policy holds for `decision` and `decisions` and does not reach `Can` and
`Cannot`**. A projection cut for another policy reads fewer keys than the policy
needs and the decision is for the wrong resource, so give a gate the projection
`projectFor` cut for the policy it asks.

## Evaluation

`decisionLayer` takes a required `role` and an `evaluate`, because a server render
and a browser answer the same query under different rules and a default would pick
one silently. `remoteEvaluation({ url })` is **the browser's choice**: entries asked
within a 5 millisecond window go out as one `POST` to `@qadi/http`'s
`decisionsRoute`, at most 100 rows each, through the ambient `HttpClient`, so the
host chooses the transport and any header its session needs. The route evaluates
for the session's own subject and refuses a request naming another key; an entry
never carries a subject the server did not itself read from the session. A failed
request, a missing row or a reply the client cannot decode fails only the entries
it concerns, closed, as `DecisionUnavailable`.

`localEvaluation(services)` is the opt-in alternative: it evaluates in this
process with core's `decide` and no network, so a browser that uses it holds the
subject's whole record and runs the policy itself. A server render uses it, with
`role: "server"`, which turns every failure into an interrupt so a failed decision
is never stored, dehydrated or serialized.

```typescript
import { EvaluationServicesNone, definePolicies, hasRole } from "@qadi/core";
import { decisionLayer, localEvaluation } from "@qadi/effect-ui";

const catalog = definePolicies({ editDocuments: hasRole("editor") });

// One layer per request, so a request's subject never reaches another's registry.
export const serverLayer = decisionLayer(catalog, {
  role: "server",
  evaluate: localEvaluation(EvaluationServicesNone),
});

// `disclose` is development-only: it puts each decision's trace in the page's state.
export const developmentLayer = decisionLayer(catalog, {
  role: "server",
  evaluate: localEvaluation(EvaluationServicesNone),
  disclose: true,
});
```

**`disclose` is development-only.** It puts the decision's trace, the rules that
were evaluated and what they read, into the page state a browser receives. Leave
it off in production; the client role ignores it.

## Re-checking

A seed a server rendered is a projection, never this client's answer. A layer
cannot re-check it: its build has no query cache and runs before the page adopts
its server render. So every `Can` and `Cannot` re-checks: after the page adopts its
server render, the first gate to start re-checks every hydrated decision once; on a
page that was not hydrated it does nothing. **A page that asks only through
`decision` or `decisions`, with no gate, places `RecheckOnAdoption` once under its
root** to do the same. Without either, its hydrated seeds are re-checked only when
something else asks again, and the client layer logs one warning when that happens. `onSeedSuperseded`, an option of the client
role, is called with a `SeedSuperseded` for each seed whose re-checked verdict
differs. A throw from it is contained and logged as one warning naming the thrown value.

A decision can also change while the page is open. List `QadiDecision` in the
`invalidates` of any mutation that can change one, and its decisions are re-asked
when it runs. `invalidates` is a function, so it is `() => [QadiDecision]` and a
plain array fails at run time. `Query.invalidatesEntry` is the cheap test that a
mutation covers a decision entry. `RecheckDecisions` re-checks on demand, with no
mutation. `reactivityKeys` are not used, because no `effect/ui` host provides
`Reactivity`.

```typescript
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { Command, Component, Query, UiSchema } from "effect/ui";
import type { PolicyRefWire, SubjectKey } from "@qadi/core";
import { QadiDecision, RecheckDecisions, RecheckOnAdoption } from "@qadi/effect-ui";

// A mutation that can change what a decision says lists the query it changes.
export class GrantRole extends Command.Service<GrantRole>()("app/GrantRole", {
  args: { role: Schema.String },
  invalidates: () => [QadiDecision],
}) {}

export const GrantRoleLayer = GrantRole.toLayer(() => Effect.void);

// The check: does this mutation re-ask the decision for this subject and policy?
export const reaches = (subject: SubjectKey, policy: PolicyRefWire) =>
  Query.invalidatesEntry(GrantRole.make({ role: "editor" }), QadiDecision, { subject, policy });

const Message = UiSchema.TaggedEnum({ Granted: {}, Refresh: {} });

export const Admin = Component.define({
  name: "Admin",
  model: Schema.Number,
  message: Message,
}).make({
  init: () => 0,
  update: {
    Granted: ($) => $.run(GrantRole.make({ role: "editor" })),
    Refresh: ($) => $.run(RecheckDecisions.make({})),
  },
  // Once, under the root: without it a hydrated page's seeds are never re-checked.
  view: (h) => h.el("main").children(RecheckOnAdoption(h, { props: {} })),
});
```

## Server render

A server render under `role: "server"` embeds its state in the page. That state is
untrusted text by the time a browser reads it: a cache, a proxy or an attacker may
have altered it. `readPageState` is its one reader. It never fails, and answers
`Adopt` with the state to hydrate with, or `Fresh` with the refusal and how many
decision entries went with it. A client adopts the server render whole or reads
nothing from it: any disagreement (another subject's entry, a seed naming another
key than its arguments, a failure, a static render, a payload nested past the decode
bound) refuses the whole payload. `PageStateRefusal` is closed over `NotJson`,
`TooDeep`, `Malformed`, `Static`, `ForeignSubject` and `Failure`, and each refusal is
counted as one `qadi_hydration_dropped_total` under the reason it maps to
(`MalformedPayload`, `PayloadTooDeep`, `PayloadSubjectMismatch`, `StaticPayload` or
`PayloadWithFailure`) before it is returned. An adopted page counts its decision
entries on `qadi_hydration_seeded_total`.

The app's branch is one line: hydrate with the state on `Adopt`, mount fresh on
`Fresh`. **On a refusal the fresh branch calls `container.replaceChildren()` first**,
because `mountEffect` appends to its container and does not adopt what is there:
without it the page renders twice, the server's markup beside the client's.

```typescript
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as EffectHtml from "effect/ui/html";
import { definePolicies, hasRole } from "@qadi/core";
import { Can, RecheckOnAdoption, readPageState } from "@qadi/effect-ui";

const catalog = definePolicies({ editDocuments: hasRole("editor") });

export const Page = EffectHtml.Html.component({
  name: "Page",
  props: Schema.Struct({}),
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: ($) => $.set({}),
  update: ($) => $.model,
  view: (h) =>
    h.el("main").children(
      RecheckOnAdoption(h, { props: {} }),
      Can(h, {
        props: { policy: catalog.ref("editDocuments") },
        view: ({ render }) => h.el("p").children(render({ allowed: () => "editor", denied: () => "reader", pending: () => "…" }) ?? ""),
      }),
    ),
});

// On the server, inside the request's layer: the markup and the text to embed beside it.
export const serverPage = EffectHtml.HtmlServer.renderToHtml(Page, {}).pipe(
  Effect.map(({ html, state }) => ({ html, stateText: EffectHtml.HtmlServer.serializeState(state) })),
);

// In the browser: read the embedded text, then hydrate with the state or mount fresh.
export const start = (container: Element, stateText: string) =>
  Effect.gen(function* () {
    const reading = yield* readPageState(stateText);
    return yield* reading._tag === "Adopt"
      ? EffectHtml.HtmlHydrate.hydrateEffect(Page, {}, container, reading.state)
      : Effect.suspend(() => {
          container.replaceChildren();
          return EffectHtml.BrowserHost.mountEffect(Page, {}, container);
        });
  });
```

See it running: [`examples/effect-ui-newsroom`](https://github.com/leaderiop/qadi/tree/main/examples/effect-ui-newsroom)
renders a desk of 200 rows per request on the server, hydrates it without a flash,
and enforces every action with `@qadi/http`.

## The development sandbox seam

The dock's Sandbox tab (the [`@qadi/devtools-ui` page](/docs/packages/devtools-ui/)) decides a page's guards as another subject without touching the
page's own state, and for an Effect UI page it does so through a seam on the decision layer. Built with `decisionLayer(catalog, { gates })` in the client
role, the layer registers a seam that can hold an override. While one is set, every `Can`, `Cannot` and `decision` entry is decided in the override's own
services under a subject key minted for that activation, never through your `evaluate`, your decisions route or `SetSubject`. A hydration seed of the real
subject is never read for it and the hydration counters do not move. The override ends when it is left, when the page's own subject changes and when
the layer's scope closes.

`QadiSubject` stays the page's real subject for the whole sandbox: only the binding's own entries read the sandbox's key (through `qadiAsking`), so a
query of yours keyed on `h.reads.qadiSubject` is asked once, not again because a sandbox started, switched or ended, and leaving asks the host nothing.

`sandboxSeamOf(gates)` is the one public name for it: the seam of the layer built over that gate registry. It exists only under the `development`
package condition, through an internal `#sandbox` import condition, and answers `undefined` under every other condition, for a layer built without
`gates` and when none is built over the registry, so a production bundle holds no override and nothing on the page can set one. The seam's type is
package-private, and the dock is its only caller.

```typescript
import { makeGateRegistry } from "@qadi/core";
import { sandboxSeamOf } from "@qadi/effect-ui";

const gates = makeGateRegistry();

// `undefined` until a client-role `decisionLayer(catalog, { gates })` is built over this registry, and always outside development.
export const seam = sandboxSeamOf(gates);
```

An Effect UI page that holds its subject as a key only (as the newsroom does) is refused `Yourself` (`KeyOnly`): start it as a declared role, a typed or a pinned subject. A page whose shared subject value carries the full subject can start as itself.
The sandbox's key is made with Web Crypto, which a browser offers only in a secure context (`https` or `localhost`): a development page opened on a LAN address over plain `http` is refused with `KeyNotMinted`.
`@qadi/effect-ui` is an optional peer of `@qadi/devtools-ui`, read only by its Effect UI wrapper.

## What the binding does not do

It does not enforce anything: a decisions allow is presentation, and every request
is still enforced by the server. It has no route guard, no `persist`, no policy tree
in a query's arguments and no `useCan`-style hook. Nothing secret reaches page state
by default: the subject is redacted in the shared state, the message log and the
history, and a decision's trace stays on the server unless `disclose` is on.
