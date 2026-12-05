# ADR-QD-230 — The Effect UI binding asks for decisions as queries and reads them through core

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-230                                                       |
> | Revision       | 1.2                                                                |
> | Effective Date | 2026-12-03                                                         |
> | Status         | Accepted; amended 2026-12-05 (ADR-QD-240: the layer's `gates` option and the two gates' registration) |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.2 (2026-12-05): the ADR-QD-240 note no longer says a gate registers once<br>1.1 (2026-12-05): Amendment note: Effect UI registers its gates and writes its hydration counters to the default registry, with two payload drop rows (ADR-QD-240, CCR-QD-536)<br>1.0 (2026-12-03): accepted (CCR-QD-511)                            |

---

## Context

Effect UI (`effect/ui`, shipped in `effect@4.2.0` and marked `@stability unstable`) is an Elm-architecture host: a component
owns a model, asks for data through queries and writes through commands, and a server render is serialised into the renderer's
own state and adopted by the client. It has no guard concept. A decision there is data a component fetches, so the binding does
not wrap a component in a gate that evaluates; it asks the server a question and reads the answer.

The server end already exists. `answerDecisions` decodes a request, refuses one for any subject but the session's and evaluates
the rest ([BEH-QD-886](../behaviors/19-hydration.md#beh-qd-886-a-decisions-request-is-answered-for-the-sessions-own-subject-or-refused-before-any-evaluation)),
and `decisionsRoute` carries it over HTTP ([ADR-QD-229](229-the-decisions-route-answers-only-the-sessions-own-decisions.md)).
The reading rule exists too: `outcomeOf(result, current?)` reads a waiting seed as its verdict only for its own subject key
([ADR-QD-228](228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md), [INV-QD-463](../invariants.md#inv-qd-463-a-waiting-seed-is-a-decision-only-for-the-subject-key-it-was-decided-for)).
What is missing is the client that asks, and the places a component reads what was asked.

Two facts about the installed `effect/ui` were checked before this record.

- Client hydration of a server render is reachable only through `effect/ui/html` (`HtmlHydrate.hydrate`) and
  `effect/ui/html/testing` (`Ssr.ssr`, which builds a DOM with `new DOMParser()` and needs an `Html.component` root).
  `effect/ui/testing` has no hydration path, and the query cache's hydrate is internal. So a test of a late-mounted gate, and of
  Effect's own hydrate-decode strictness, cannot run without `effect/ui/html*`.
- No `effect/ui` host provides `Reactivity`, so a query that declares `reactivityKeys` reports `ReactivityMissing`. A mutation's
  `invalidates` list is the one invalidation path that works in every host.

## Decision

**1. A new package, `@qadi/effect-ui`.** It has one root entry point, a named barrel, at version 0.12.0 with `effect` as a peer
dependency through the `peerUi` catalog entry (a tilde range, because the API is unstable and may change in a minor release) and
`@qadi/core` as its one runtime dependency through `workspace:^` ([ADR-QD-099](099-entry-points-are-a-closed-list.md)).

**2. The import rule.** In the package's `src`, an `effect/<Module>` path outside `effect/ui` is allowed, and so are exactly
`effect/ui` and `effect/ui/testing`; `effect/ui/html*`, `effect/ui/kit*`, `effect/ui/internal*` and any other `effect/ui/<Module>`
deep path (reachable only through the `./*` wildcard) are refused, and so is `runSync`. `effect/ui` and `effect/ui/testing`
are imported by name, the form the installed guide uses throughout; every other `effect/*` import stays a namespace import. In
`@qadi/core`, `@qadi/http`, `@qadi/react` and `@qadi/testing` every `effect/ui*` specifier is refused. Tests import the same set,
with one allowance: a test in `packages/effect-ui/test/hydration/`, and only there, may also import `effect/ui/html` and
`effect/ui/html/testing` and runs under a DOM environment, because `effect/ui/html/testing` is the one public way to drive the
adoption of a server render. Every other test and all of `src` stay `effect/ui/html*`-free. The allowance is test scope and
reversible: it can go once an example application owns those tests.

**3. A query, not a guard.** A decision is a `Query.Service` entry, `QadiDecision`. Enforcement stays `addGuardedRoute` and
`guardApi`, which re-evaluate on server-held resources on every request; a decisions allow is presentation, never enforcement
([ADR-QD-229](229-the-decisions-route-answers-only-the-sessions-own-decisions.md) item 11).

**4. One layer with a required role.** `decisionLayer(catalog, { role, evaluate, disclose? })` provides the fetcher, the write for
the subject and the client's re-check. `role` is `"server"` or `"client"` and has no default. Remote evaluation
(`remoteEvaluation`, one grouped resolver per layer build, a 5 millisecond window, 100 rows a batch) is the documented browser
choice; `localEvaluation` is an opt-in that needs the whole subject in the browser.

**5. The server role never ships a failure.** It turns every failure, typed or not, into an interrupt, so nothing is stored,
dehydrated or serialised; the client asks again ([INV-QD-464](../invariants.md#inv-qd-464-the-server-role-never-ships-a-failed-decision)).

**6. Every reader's single read is `outcomeOf` with the current subject key.** The five readers take the subject state as their
last parameter, because without the key a waiting seed reads `Pending` and every hydrated page would flash during the startup
re-check, and the stale-allow protection would rest on `dropPrevious` alone.

**7. `readPageState` is the only parse of page state.** It decodes through `untrustedDecoder` and refuses the whole payload on any
disagreement ([INV-QD-465](../invariants.md#inv-qd-465-page-state-is-adopted-whole-or-not-at-all), [INV-QD-305](../invariants.md)).

**8. `Query.Service` and `Command.Service` are Effect UI's own constructors,** so AGENTS.md §2's `Context.Service` shape does not
apply to them, and their layers are top-level constants (§3), never `static layer`.

**9. `invalidates` is the invalidation path.** Every mutation that can change a decision lists `QadiDecision` in its own
`invalidates`; `RecheckDecisions` exists for the cases that have no such mutation. `reactivityKeys` is not used.

### Alternatives rejected

- Route guards in the binding: Effect UI has none, and a guard that renders is enforcement that cannot be.
- `persist` on the query: a decision would outlive the subject that made it.
- Policy trees in the arguments: see [ADR-QD-231](231-an-effect-ui-decision-is-keyed-by-a-policy-reference.md).
- Namespace imports of `effect/ui`: they contradict every example in the installed guide.
- A deep `effect/ui/Query` path: undocumented, and resolvable only through the wildcard.
- Keyless readers: they flash `Pending` over every hydrated seed.
- Reading the key off the seed itself: it makes the key check a tautology.
- A page-level batch query: it reopens the one-grouped-resolver design for no gain.
- DOM-free hydration tests: no public API allows them.

## Consequences

- A consumer of `@qadi/react` or `@qadi/core` never loads `effect/ui`; the import rule is a house-style check with a planted
  self-test, not a convention.
- A drift in the unstable `effect/ui` API surfaces in `packages/effect-ui/test/v4-ui-smoke.test.ts`, and a move of the `latest`
  `effect` past the `peerUi` range fails there until the range is widened on purpose.
- The package is specified before it is built ([BEH-QD-889](../behaviors/35-effect-ui.md#beh-qd-889-the-package-and-what-it-imports) to
  [BEH-QD-897](../behaviors/35-effect-ui.md#beh-qd-897-nothing-secret-is-in-page-state)), with six prototypes whose outcomes are
  recorded in the behaviour document before the code they decide.

---

_Related: [ADR-QD-231](231-an-effect-ui-decision-is-keyed-by-a-policy-reference.md) · [ADR-QD-229](229-the-decisions-route-answers-only-the-sessions-own-decisions.md) · [ADR-QD-228](228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md) · [ADR-QD-099](099-entry-points-are-a-closed-list.md) · [ADR-QD-001](001-effect-v4-as-effect-system.md) · INV-QD-463 · INV-QD-464 · INV-QD-465_

> **Note (2026-12-05, ADR-QD-240, CCR-QD-536).** `decisionLayer` takes an optional `gates: GateRegistry`, and each mounted `Can` or
> `Cannot` is listed in it, as an `"effect-ui"` instance holding `GatePolicy.Ref({ ref: props.policy })`, with its state read
> from the same `outcomeOf` the gate reads; the server role never registers and nothing registers when the option is absent. Effect UI
> also writes core's five hydration counters through one module, `HydrationCounts.ts`, into the default registry, and a refused page
> state is counted as a hydration drop in place of `pageStateRefusalsTotal`, which is deleted. The text above is history and stays as
> written ([ADR-QD-240](./240-effect-ui-registers-its-gates-and-counts-its-hydration-where-the-dock-reads-it.md)).
