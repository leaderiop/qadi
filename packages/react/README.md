# @qadi/react

React bindings for [`@qadi/core`](https://www.npmjs.com/package/@qadi/core).
A `QadiProvider`, hooks, and `Can`/`Cannot` gates.

```sh
pnpm add @qadi/react @qadi/core effect @effect/atom-react react
```

## What it is, and what it is not

A binding over `effect/reactivity`, not a state manager of its own.
Decisions live in atoms; the React glue is `@effect/atom-react`'s own
`useAtomValue`, read through its `RegistryContext` (see AGENTS.md §13 and
ADR-QD-014 for why this package depends on that library rather than a
hand-rolled `useSyncExternalStore` call). `QadiProvider` owns its registry for
its whole life and never disposes it, so a subtree hidden in `<Activity>` reads
it again on reveal; `@effect/atom-react`'s own `RegistryProvider` disposes its
registry 500 ms after an effect cleanup, so do not wrap Qadi's atoms in one
under `<Activity>` (ADR-QD-195; reported upstream as
[Effect-TS/effect#11515](https://github.com/Effect-TS/effect/issues/11515)). One evaluation is shared by every
component asking the same question — the atom
family keys **structurally**, so two separately built but equal policies share
one atom.

```tsx
import type { AuthSubject } from "@qadi/core";
import { EvaluationServicesNone, hasPermission, permission } from "@qadi/core";
import { Can, QadiProvider, makeQadiAtoms } from "@qadi/react";

const canPublish = hasPermission(permission("post", "publish"));

const atoms = makeQadiAtoms(EvaluationServicesNone); // once, at module scope

export const App = ({ currentUser }: { readonly currentUser: AuthSubject | undefined }) => (
  <QadiProvider atoms={atoms} subject={currentUser}>
    <Can policy={canPublish} fallback={<span>Publishing disabled</span>}>
      <button type="button">Publish</button>
    </Can>
  </QadiProvider>
);
```

## A stale decision is not a decision

While a decision is being re-checked, this package reports **nothing** rather
than the previous verdict. For most data staleness is a feature; for
authorization it is an over-permission, however brief — the subject has logged
out, or their grants were just revoked, and the answer on screen is the old one.
Read decisions through `@qadi/core`'s `outcomeOf`, which is the single place that rule lives:
it reads a result into one of five outcomes — `Pending`, `Rechecking`,
`Allowed`, `Denied`, `Failed` — and only `Allowed` carries an allow. A failed
re-check keeps the previous answer too, as `previousSuccess`, and no outcome
has a field for it. `currentDecision` is its projection, for a caller that
wants a settled decision or nothing.

```tsx
import { DecisionOutcome, hasPermission, outcomeOf, permission } from "@qadi/core";
import { useDecision } from "@qadi/react";

const canEditDoc = hasPermission(permission("doc", "write"));

export const EditButton = () =>
  DecisionOutcome.$match(outcomeOf(useDecision(canEditDoc)), {
    Pending: () => null,
    Rechecking: () => null,
    Failed: () => <span>Could not check your permissions.</span>,
    Allowed: () => <button type="button">Edit</button>,
    Denied: () => null,
  });
```

## Server rendering

`"use client"` is applied per module, never to the barrel, so
`dehydrateDecisions` stays callable from a React Server Component while the
provider and hooks remain client modules. `<QadiProvider>` server-renders; a
policy needing a resolver renders its `pending` node, which is the correct
answer and the reason hydration exists.

Hydrate on the client with `hydrateDecisions`. A hydrated decision is bound to
one subject, and the client's own answer supersedes the server's seed the moment
it arrives.

## Feeding the devtools dock

Inside a `QadiProvider`, `<QadiDevtools url="/api" />` from `@qadi/devtools-ui/react` needs nothing
else from this package: it reads the provider through `useProvidedDevtoolsFeed()`, which returns
`undefined` outside a provider and never throws. Inside one it returns `{ gates, onInvalidate,
questions, diagnostics, subjectKey }`: the provider's gate registry, its invalidate function, the
asked questions (`atoms.asked`), a `diagnostics` whose `layer` is the provider's own built services,
and the subject's key, so a change of subject rebuilds the dock over its own fresh stream. A prop the
host passes explicitly wins over the provider's value, and an `undefined` prop leaves it.

`useDevtoolsFeed(extra)` is the same feed with your own fields added, for a host that passes
`diagnostics` itself (a `collector`, say). It requires a provider.

```ts
// const feed = useDevtoolsFeed({ collector });   // `collector` at module scope
// <QadiDevtools {...feed} url="/api" />
```

Because the layer is the registry's own build, the dock's wiring read sees the decision cache your
guards filled, with no layer hoisted out of the atom set. `runtimeLayer(atoms, registry)` is the same
thing without React. Nothing here reads a decision or registers a gate, and `@qadi/devtools` takes the
feed structurally, with no dependency on this package.

## Developer signals

Everything this package says to a developer is a development-mode
`console.warn` by default, and every one can be redirected. A server seed
superseded by the client goes to `onHydrationMismatch` and a gate id minted by
two roots to `onGateIdCollision` (both `makeQadiAtoms` options). The three
situations `<QadiProvider>` itself detects — `instrument` in a production
bundle, an `atoms` prop replaced after mount, and an unwritable `gates`
registry — go to its `onDeveloperSignal` prop as `{ _tag }`:

```tsx
import { QadiProvider } from "@qadi/react";
import type { AuthSubject } from "@qadi/core";
import type { QadiAtoms } from "@qadi/react";

declare const atoms: QadiAtoms;
declare const subject: AuthSubject;
declare const telemetry: (name: string) => void;

export const App = () => (
  <QadiProvider atoms={atoms} subject={subject} onDeveloperSignal={(signal) => telemetry(signal._tag)}>
    {null}
  </QadiProvider>
);
```

A reporter replaces the console default and runs in production too.

## License

MIT
