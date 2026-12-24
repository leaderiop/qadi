---
title: Server-Render Hydration
description: Why hydration rechecks a server-rendered decision on the client and reports mismatches, rather than trusting stale server output or re-deciding in silence.
records:
  - ADR-QD-017
  - ADR-QD-217
---

`QadiProvider` renders under `renderToString`. A [policy](/docs/reference/glossary/#policy) needing no [resolver](/docs/reference/glossary/#resolver)
decides during that first, synchronous pass; a policy that reaches a resolver
cannot, however fast it is — `renderToString` is one synchronous pass — and
renders its `pending` node instead. `dehydrateDecisions` and `hydrateDecisions`
close that gap: two pure, synchronous, React-free functions that carry a
server's answers to the client so the first paint does not have to be a flash
of `pending`. For the underlying concept — the [atom registry](/docs/reference/glossary/#atom-registry), why a
`waiting` result is treated as not decided, and [hydration](/docs/reference/glossary/#hydration) as a first-paint
seed rather than an authority — see
[Hydration & Reactivity](/docs/concepts/hydration-reactivity/).

```ts
export const dehydrateDecisions: (
  entries: ReadonlyArray<DecisionEntry>,
  options?: DehydrateOptions,
) => DehydratedDecisions;

export const hydrateDecisions: (
  atoms: { readonly hydrate: QadiAtoms["hydrate"] }, // an atom set, or anything that forwards its `hydrate`
  dehydrated: DehydratedDecisions,
  subject: AuthSubject,
  options?: HydrateOptions,
) => InitialValues;
```

The payload carries `version: 3`, and that is the only version
`hydrateDecisions` reads: the [trace](/docs/reference/glossary/#trace) it may carry has gained `undetermined`, so
deploy the server and the client together
([Upgrading](/docs/reference/upgrading/#a-deny-rule-that-cannot-get-an-answer-refuses)).
Any other `version` is dropped as
`UnsupportedPayloadVersion`, and so is a payload with no `version` at all, the
format 0.9 and earlier wrote. That is what a page cached by one deploy and
hydrated by the next looks like. 0.10 still read the version-less format; 0.11
does not (see [Upgrading](/docs/reference/upgrading/#hydration-payloads-from-older-servers)).

A payload nested past the decode bound outside its entries is dropped as
`PayloadTooDeep`, not `MalformedPayload`.

`hydrateDecisions` reads only the `hydrate` method of its first argument, so an
[atom](/docs/reference/glossary/#atom) set, a spread copy of one or a wrapper that forwards `hydrate` all work.
Its result is assignable to `QadiProvider`'s `initialValues` prop directly. Seeding through that prop, rather than through
an effect that runs after mount, is the whole point — a value written after
mount still shows the pending state for a frame, which is the problem being
solved.

## A decision being re-checked is not a decision

`@qadi/react` treats `AsyncResult`'s `waiting` flag as "not decided," even
when the value it is waiting to replace is a `Success`. The rule exists because
a [decision](/docs/reference/glossary/#decision) can be re-checked for reasons that specifically invalidate the
previous answer: the [subject](/docs/reference/glossary/#subject) signed out, a grant was just revoked, or the
subject was replaced and the new one's decision is still in flight. In each
case the value being held is the answer for an authority that no longer
applies, and showing it — even briefly, even labeled "last known" — is an
over-permission nobody authorized.

That is the same discipline hydration has to apply to a seed from the server:
a hydrated decision is a **first-paint cover**, not an authority. The server
answered earlier, with its own resolvers, about a subject whose grants may
have changed since. So once this client has produced its own answer — allow,
deny, or failure — that answer is what every consumer reads, and the seed is
never read again. A re-checking result already carries its own previous
decision, so falling back to the seed there would resurrect something even
older; and a seed never covers a client-side failure, because covering an
outage with the server's earlier allow would report the outage as [permission](/docs/reference/glossary/#permission).

For any policy that evaluates synchronously — everything needing no resolver —
the client answers on the very first read, so the seed is never observed at
all. There is no flash to cover when the answer was already there.

## Silently trusting stale output is not an option, and neither is silence about re-deciding

Two failure modes were rejected, not just one:

- **Trusting the server's seed indefinitely** would mean a client that never
  re-evaluates could keep granting powers the subject no longer has — the same
  problem re-checking exists to prevent, just moved to page load.
- **Re-deciding silently, with no report,** turns a real configuration problem
  into an invisible rendering glitch. A guarded control that renders on first
  paint and disappears once the client's own decision lands is easy to blame on
  "a grant that changed in the last two hundred milliseconds." The more common
  cause is a client wired differently from the server — most often one missing
  a `RelationshipResolver` the server has.

So a disagreement between the seed and the client's own answer is **reported**,
not hidden and not allowed to change the outcome:

```ts
export interface HydrationMismatch {
  readonly policy: Policy;
  readonly resource: Resource | undefined;
  readonly seeded: SeededDecision;
  readonly decided: Decision;
}

export type HydrationMismatchReporter = (mismatch: HydrationMismatch) => void;
```

Only a difference of *verdict* is reported — two allows differing in visible
fields or [obligations](/docs/reference/glossary/#obligation) is not a mismatch, and a client-side failure is never
reported as one, since there is nothing for the server's answer to disagree
with. The default reporter is a development-only `console.warn`; supplying
`onHydrationMismatch` (via `makeQadiAtoms`'s `QadiAtomsOptions`) replaces it and
runs in production too, since a server and client disagreeing about an
authorization question is signal worth watching in production — it can
indicate a caching bug serving one user's page to another as readily as a
wiring mistake.

`QadiProvider` has the same hook for the three situations it detects itself,
`onDeveloperSignal`. It receives `{ _tag: "InstrumentedInProduction" }`,
`{ _tag: "AtomsReplaced" }` or `{ _tag: "UnwritableGateRegistry" }`, replaces
the development console warning, and runs in production too.

## Bound to one subject, and every drop has a reason

A dehydrated payload carries the subject id it was produced for.
`hydrateDecisions` seeds nothing — without throwing — when that id does not
match the hydrating subject: the failure mode being guarded against is a page
cached or reused across users, where trusting the payload would be a privilege
escalation with no lookup to catch it. A refused payload leaves every atom
`Initial`, so the client re-decides properly; the page flashes, which is
exactly what would have happened with no hydration at all, and is the correct
outcome for a payload that cannot be verified.

The bound holds after the payload is accepted too. A seed is read only while the
provider's subject is the one it was hydrated for, or while no subject is known
yet. If the provider's subject becomes someone else, or a signed-in subject signs
out, the seed is spent for that provider and the question shows as pending until
the new subject's own answer arrives. A seed is spent once the provider has held
another subject, or its signed-in subject has signed out, whether or not a guard
was reading that question at the time. A spent seed never comes back: not when the first subject
returns, not when the provider's registry is recycled, and not when a host calls
`registry.refresh(atoms.subject)`, which keeps the [current subject](/docs/reference/glossary/#current-subject). Spending
a seed this way is not a mismatch, so nothing is reported or counted: another
subject's answer says nothing about the seed.

Every other way `hydrateDecisions` can decline to seed an entry — a policy
that no longer decodes, a payload naming the wrong subject or a `version` this
client does not read, a payload that is not an envelope at all — is announced
too, and `hydrateDecisions` never throws, whatever it is handed, with a reason rather than a bare count, so a
developer can tell a server-side cache bug from version skew from a wiring
mistake at the call site. `dehydrateDecisions` likewise reports what it drops:
an entry belonging to a different subject than the payload's is dropped, and
silently would have been the wrong choice for the same reason.

`dehydrateDecisions` never throws either. A policy the constructors build but
the policy schema refuses, such as `gte(NaN)`, `gte(-Infinity)` or a relationship
depth of `1.5`, cannot cross the network. Its entry is left out as
`UnencodablePolicy`, counted and reported, and the client asks that question
itself. The rest of the payload is written.

Both ends' `onDropped` take the same record, `{ reason, entries, wholePayload }`
(`HydrationDrop`), so one function can watch both:

```typescript
import type { HydrationDrop } from "@qadi/react";
import type { HydrationDropReason } from "@qadi/core";

// Called once per reason. `wholePayload` is always false on the dehydrate side.
export const reportDrop = (drop: HydrationDrop<unknown, HydrationDropReason>): void => {
  // forward drop.reason and drop.entries.length to your telemetry
};
```

A reporter you supply observes; it cannot change the outcome. If it throws,
the entries are still seeded, dropped and counted exactly as they would have
been, and the throw is announced on the console as the reporter you supplied
having thrown, naming the hook and the error and no entry. That announcement
is made in production too, because your reporter replaced the default. The
same holds for `onHydrationMismatch`.

A dehydrated decision withholds its trace and a denial's reason by default —
that detail names the policy's internal structure and which branch a specific
subject failed, which is not safe to ship to a browser unasked. What is rebuilt
from it is a `SeededAllow` or `SeededDeny`, not an `Allow` or `Deny`: a seed is a
[projection](/docs/reference/glossary/#projection) of the server's decision, carrying a `disclosure` that is `Withheld`
unless the server shipped the trace, and no trace or reason is invented to make
it look like an evaluation. Read its verdict with `permits`, which accepts every
case of the closed `ClientDecision` union; `isAllowed` does not accept one. Both,
and `isSeeded` and the seed records themselves, are `@qadi/core`'s. Obligations
are carried regardless, since a UI that has to discharge one needs to know
about it; a caller who has put something sensitive in an obligation attribute
should not hydrate that policy.

The fuller argument is in the design records below, and [behavior 19](https://github.com/leaderiop/qadi/blob/main/spec/behaviors/19-hydration.md)
holds the normative requirements this page describes.
