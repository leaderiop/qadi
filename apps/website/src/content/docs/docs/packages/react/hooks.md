---
title: Hooks & Can/Cannot
description: The hooks @qadi/react exposes over a decision, and the Can/Cannot components for gating what renders.
---

Every hook and component here reads an [atom](/docs/reference/glossary/#atom) built by
[`makeQadiAtoms`](/docs/packages/react/). `useDecision` is the primitive; the
rest collapse part of its state for convenience.

## The hooks

```ts
export const useSubject: () => AuthSubject | undefined;
export const useDecision: (policy: Policy, resource?: Resource) => DecisionResult;
export const useCan: (policy: Policy, resource?: Resource) => boolean;
export const useDecisionSuspense: (policy: Policy, resource?: Resource) => ClientDecision;
export const usePolicies: (
  policies: Readonly<Record<string, Policy>>,
) => Readonly<Record<string, DecisionResult>>;
export const useQuestions: (
  questions: Readonly<Record<string, AskedQuestion>>,
) => Readonly<Record<string, DecisionResult>>;
export const useProjected: <A extends Record<string, unknown>>(
  policy: Policy,
  data: A,
) => Partial<A>;
export const useInvalidate: () => () => void;
export const useGateInstances: () => ReadonlyArray<GateInstance>;
export const useDevtoolsFeed: <Extra>(extra: Extra) => DevtoolsFeed<Extra>;
```

`usePolicies` and `useQuestions` read several questions as one record: each entry is
still the shared [decision](/docs/reference/glossary/#decision), and the component re-renders once rather than once per
question. `useQuestions` takes a [policy](/docs/reference/glossary/#policy) and optionally a resource per entry
(`{ policy, resource }`); `usePolicies` is its policy-only case. Under an
`instrument`ed provider each entry is listed as its own guard in the devtools panel.

`DecisionResult` is an `AsyncResult<ClientDecision, EvaluationError>`, and
`outcomeOf` — `@qadi/core`'s, which `@qadi/react` does not re-export — reads it into one of five cases, where a naive
`{ allowed, loading, error }` shape keeps two and a half:

| State | Meaning | `outcomeOf` |
| ----- | ------- | ----------- |
| `Initial` | Not known yet — no [subject](/docs/reference/glossary/#subject), or the first evaluation is running | `Pending` |
| `Success`, `waiting: false` | Decided: allow or deny — or, before this client has answered, the server's seeded allow or deny | `Allowed` / `Denied` |
| `Success`, `waiting: true` | The previous decision, while a new one is computed | `Rechecking` |
| `Failure`, `waiting: false` | The question could not be answered at all | `Failed` |
| `Failure`, `waiting: true` | The previous failure, while a new answer is computed | `Rechecking` |

A re-check and a failure carry no verdict. Both still hold the last answer
underneath — a waiting `Success` as its `value`, a `Failure` as its
`previousSuccess`, which `AsyncResult.value` and `getOrElse` return — and
`outcomeOf` is the read that gives neither anywhere to go.

When the provider's `subject` changes, the registry takes the new subject after
the render commits, and until it does every guard and hook reads a decision as a
re-check. `<Can>` and `<Cannot>` render `pending`, `useCan` is `false`,
`useProjected` projects `{}`, and `useDecision`, `useQuestions` and `usePolicies`
return the result with `waiting: true`, so `outcomeOf` reads `Rechecking` and the
devtools panel lists the guard as re-checking. A subject rebuilt equal on every
render is not a change, and `useSubject` returns the subject decisions are
computed for. `useDecisionSuspense` suspends while the subject is changing until
the new subject's own decision settles, and never returns the outgoing subject's,
even inside a transition or under a boundary above the provider; a change to no
subject leaves it suspended, as it is with no subject at mount.

```ts
// @qadi/core
export type DecisionOutcome<E = EvaluationError> =
  | { readonly _tag: "Pending" }
  | { readonly _tag: "Rechecking" }
  | { readonly _tag: "Allowed"; readonly decision: Allow | SeededAllow }
  | { readonly _tag: "Denied"; readonly decision: Deny | SeededDeny }
  | { readonly _tag: "Failed"; readonly cause: Cause<E> };
export const outcomeOf: <E = EvaluationError>(result: DecisionResult<E>, current?: SubjectKey) => DecisionOutcome<E>;
export const currentDecision: <E = EvaluationError>(result: DecisionResult<E>, current?: SubjectKey) => ClientDecision | undefined;
```

`useCan` returning `false` covers every case but a plain `Allowed` — pending,
rechecking, denied, failed, and an allow that still owes a binding
(non-advisory) [obligation](/docs/reference/glossary/#obligation), which a component cannot discharge. An allow with only
advisory obligations is `true`. `<Can>` follows the same rule: it renders its
`fallback`, not its children, for an obligated allow. That is safe for hiding a control and useless
for explaining why it is hidden; reach for `useDecision` and `outcomeOf` when
the difference matters.

```tsx
import { DecisionOutcome, hasPermission, outcomeOf, permission } from "@qadi/core";
import { useCan, useDecision } from "@qadi/react";

const canEditDoc = hasPermission(permission("doc", "write"));

// Good enough for hiding a button.
export const useEditable = (): boolean => useCan(canEditDoc);

// Needed when a failure must read differently from a denial.
export const EditPanel = () =>
  DecisionOutcome.$match(outcomeOf(useDecision(canEditDoc)), {
    Pending: () => <span>Checking…</span>,
    // A re-check carries no verdict: the result still holds the old answer.
    Rechecking: () => <span>Checking…</span>,
    // A failure is not a denial.
    Failed: () => <span>Could not check your permissions. Try again.</span>,
    // This client's own allow, or a server-rendered page's seeded one.
    Allowed: () => <textarea />,
    Denied: () => <span>Read only</span>,
  });
```

`useProjected` applies the same policy to decide both whether a record may be
read and which of its fields come back — an absent field, not a blanked one.
Pending and denied both project to `{}`, and so does an allow that
still owes a binding (non-advisory) obligation, because the component cannot
discharge the duty; an allow with only advisory obligations still projects.

`useInvalidate` discards every decision in the provider's context and
re-evaluates the mounted ones, without the subject object changing — the tool
for "a [role](/docs/reference/glossary/#role) was granted server-side and this subject now holds different
powers." While the re-check runs, every consumer reports the decision as
pending, never as its previous value: a decision being re-checked is not a
decision (see [Server-Render Hydration](/docs/packages/react/hydration/) for
the fuller version of this rule).

Calling any of these hooks outside a `QadiProvider` throws
`MissingQadiProviderError`, naming the hook — a wiring mistake is not allowed
to present as a [permissions](/docs/reference/glossary/#permission) problem.

## Feeding the devtools dock

`useDevtoolsFeed(extra)` returns what a devtools dock reads from this provider:
the `gates`, the provider's effective registry (its `gates` prop, else
`atoms.gates`), which the dock subscribes to (`useGateInstances` stays the hook for
a component that wants the list itself), `questions`, which is `atoms.asked`, an
`onInvalidate` that is `useInvalidate`, and `diagnostics` (your `extra` plus a
`layer` that is the provider's own built [services](/docs/reference/glossary/#service)). Spread it
onto `<QadiDevtools />`. Hold `extra` at module scope. It reads no decision and
registers no gate, and `@qadi/devtools` takes it structurally with no dependency
on this package. See [Devtools](/docs/packages/devtools/) for the wiring.

## `Can` and `Cannot`

```ts
export type DeniedNode = ReactNode | ((decision: Deny | SeededDeny) => ReactNode);

export const Can: (props: {
  readonly policy: Policy;
  readonly resource?: Resource;
  readonly fallback?: DeniedNode;
  readonly pending?: ReactNode;
  readonly failure?: ReactNode;
  readonly children: ReactNode;
}) => ReactNode;

export const Cannot: (props: {
  readonly policy: Policy;
  readonly resource?: Resource;
  readonly pending?: ReactNode;
  readonly failure?: ReactNode;
  readonly children: DeniedNode;
}) => ReactNode;
```

`Can` renders its children when the policy allows, and `fallback` (or nothing)
otherwise; `Cannot` is the mirror, rendering `children` when the policy
denies. Where `fallback` (`Can`) or `children` (`Cannot`) is a function, it is
called with the denial that produced it — a guard is already holding that
value at the moment it decides to render nothing, so a caller wanting to
explain *why* a control is absent does not need a second lookup. It is a `Deny`
once this client has decided, and a `SeededDeny` while a server-rendered page's
seed stands in; the seed carries a reason and a [trace](/docs/reference/glossary/#trace) only if the server
disclosed them, so narrow with `isSeeded` before reading either.

```tsx
import { Can } from "@qadi/react";
import { hasPermission, isSeeded, permission } from "@qadi/core";

const canPublish = hasPermission(permission("article", "publish"));
const Spinner = () => <span>Loading…</span>;

export const PublishControl = () => (
  <Can
    policy={canPublish}
    pending={<Spinner />}
    failure={<span>Couldn't check — try again</span>}
    // A `SeededDeny` has no reason of its own unless the server disclosed one.
    fallback={(deny) => (
      <span title={isSeeded(deny) ? undefined : deny.reason}>Not available</span>
    )}
  >
    <button type="button">Publish</button>
  </Can>
);
```

Two rules keep `failure` from being confused with a denial:

- `Cannot` never renders its children on failure — "we could not determine
  whether you may edit this" is not grounds for telling the user they may
  not.
- A **function** `fallback`/`children` is never called for the failure branch,
  since it exists to explain a refusal, and no refusal happened during an
  outage. `Can` renders `failure ?? fallback` in that case, so an interface
  with no `failure` node still [fails closed](/docs/reference/glossary/#fail-closed) — supply one wherever an operator
  needs to tell an outage from a denial.

## Gating a specific resource

Pass `resource`; atoms are keyed by policy *and* resource, so each row gets
its own decision while two rows asking about the same document share one.

```tsx
import { Can } from "@qadi/react";
import { eq, hasResourceAttribute, subjectId } from "@qadi/core";

type Doc = { readonly id: string; readonly owner: string; readonly title: string };

const ownsIt = hasResourceAttribute("owner", eq(subjectId()));

export const DocRow = ({ doc }: { readonly doc: Doc }) => (
  <li>
    {doc.title}
    <Can policy={ownsIt} resource={doc}>
      <button type="button">Delete</button>
    </Can>
  </li>
);
```

`doc` must be referentially stable across renders for the atom to be reused —
rows rendered from a stable array are; rows freshly rebuilt on every render
(`items.map((d) => ({ ...d }))`) are not.

See the [React integration guide](https://github.com/leaderiop/qadi/blob/main/spec/appendices/react-integration.md)
for a complete worked application, including wiring the services `@qadi/react`
needs from `@qadi/core` and testing both with and without React.
