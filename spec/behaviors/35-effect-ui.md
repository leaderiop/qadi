# 35 — Effect UI

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-BEH-35                                    |
> | Revision       | 1.36                                            |
> | Effective Date | 2026-12-03                                     |
> | Status         | Effective                                      |
> | Author         | Qadi Engineering                               |
> | Classification | Functional Specification                       |
> | Change History | 1.36 (2026-12-10): BEH-QD-892: an entry's args are built from reads.qadiAsking, and QadiSubject stays the page's real subject while a sandbox is set (CR-C-01, CCR-QD-568)<br>1.35 (2026-12-06): BEH-QD-921: a registered gate also carries decisionId, and no marker was built, so an Effect UI gate is not locatable (CCR-QD-547)<br>1.34 (2026-12-05): BEH-QD-921: a changed state ends the registration and starts the next, so the gate is not said to register once<br>1.33 (2026-12-05): BEH-QD-921 and BEH-QD-922 new: gate registration and hydration counts (ADR-QD-240, CCR-QD-539)<br>1.32 (2026-12-05): BEH-QD-896: readPageState counts a refusal as a hydration drop and an adoption as seeded entries through HydrationCounts (ADR-QD-240, CCR-QD-536)<br>1.31 (2026-12-04): BEH-QD-895: every gate issues the start-up re-check, once per layer build, and a late re-check is warned of (AR-118-01, CCR-QD-524)<br>1.30 (2026-12-04): BEH-QD-891: the batch key is the pair; a throwing onSeedSuperseded logs one warning (code review IN-03, IN-06, CCR-QD-515)<br>1.29 (2026-12-04): BEH-QD-895, BEH-QD-896 and BEH-QD-897: end-to-end evidence lines naming the Effect UI example's tests (CCR-QD-514)<br>1.28 (2026-12-03): BEH-QD-893: an allow carrying a binding obligation is not visible to visibleOf and isVisible (owner decision D-13b); BEH-QD-892: a projection that cannot narrow keeps the whole resource (W-1)<br>1.27 (2026-12-03): BEH-QD-896: the server marker must sit under the args key {} the client peeks; a decoy key is refused (review WR-01 iter 2)<br>1.26 (2026-12-03): BEH-QD-892: a projection's policy name is an invariant phantom field, so the brand is made by a generic Brand.nominal with no overload (CCR-QD-511)<br>1.25 (2026-12-03): BEH-QD-891, BEH-QD-895: a throwing onSeedSuperseded is contained and the entry keeps its decision (CCR-QD-511)<br>1.24 (2026-12-03): BEH-QD-896: decision entries are adopted only beside a server marker, so a payload cannot turn off the re-check of its own seeds (CCR-QD-511)<br>1.23 (2026-12-03): BEH-QD-891: a batch's request is bounded to 10 seconds and a hung request completes every entry with Evaluation (CCR-QD-511)<br>1.22 (2026-12-03): BEH-QD-894: a gate's resource prop is a ResourceWire, not a ProjectedResource brand the props cannot check (CCR-QD-511)<br>1.21 (2026-12-03): BEH-QD-897 as built: the places the canary searches, and the test that pins them (CCR-QD-511)<br>1.20 (2026-12-03): BEH-QD-896 as built: the entries rule, the non-qadi rule, the app's one-line branch, pinned by (CCR-QD-511)<br>1.19 (2026-12-03): BEH-QD-891: SeedSuperseded as built and the re-check counted by the fetcher; BEH-QD-895: the startup re-check is RecheckOnAdoption, a component the app places, hydrated-only through a marker query, pinned by StartupRecheck.test.ts and Recheck.test.ts (CCR-QD-511)<br>1.18 (2026-12-03): BEH-QD-894: Can and Cannot as built and pinned by Gates.test.ts and Gates.tst.ts (CCR-QD-511)<br>1.17 (2026-12-03): BEH-QD-893: decisionAt as built and pinned by DecisionAt.test.ts; the raw-read self-test; the queryMany prototype retired (CCR-QD-511)<br>1.16 (2026-12-03): BEH-QD-893: the readers as built, the denied arm's payload, the unknown-subject rule, pinned by<br>1.15 (2026-12-03): BEH-QD-882: a ref's type names its policy (PolicyRefOf); BEH-QD-892: the constructors as built, the projection rule and the export enumeration (CCR-QD-511)<br>1.14 (2026-12-03): BEH-QD-891: the remote evaluation as built, its per-entry completion table and tests; the listing corrected to localEvaluation's as-built signature; the resolver-window prototype's evidence names the batcher's tests (CCR-QD-511)<br>1.13 (2026-12-03): BEH-QD-891: the query, its layer and the fetcher's guards as built, and the tests that pin them (CCR-QD-511)<br>1.12 (2026-12-03): BEH-QD-890: the subject as built, its tests and type pins (CCR-QD-511)<br>1.11 (2026-12-03): the Prototype outcomes table records the headless invocation prototype: parts read their own queries and reads<br>1.10 (2026-12-03): the Prototype outcomes table records the hydrate-decode strictness prototype: undecodable entries are skipped, a malformed tuple ignores the whole ~query<br>1.9 (2026-12-03): the Prototype outcomes table records the Redacted prototype: a reader of a Redacted shared value is not deferred<br>1.8 (2026-12-03): BEH-QD-895 states the re-check mechanism the late-gate prototype chose<br>1.7 (2026-12-03): the Prototype outcomes table records the late-mounted gate prototype: a public edge after adoption, by-query invalidation reaches a late watcher, the entry reads a waiting seed<br>1.6 (2026-12-03): the Prototype outcomes table records the queryMany switch prototype: as read, restore false accepted<br>1.5 (2026-12-03): row one of the Prototype outcomes table records the resolver-window prototype: 152 fetches in one render pass, two batches of 100 and 52, branch yes<br>1.4 (2026-12-03): BEH-QD-889's pinned-by text names the one named-import exemption of the namespace-import rule and its self-test plants<br>1.3 (2026-12-03): BEH-QD-889 and BEH-QD-890 name the scaffold's tests: surface.test.ts, Subject.test.ts and the package-install consumer (CCR-QD-511)<br>1.2 (2026-12-03): BEH-QD-889 names the house-style rules that pin it (CCR-QD-511)<br>1.1 (2026-12-03): ADR-QD-230 and ADR-QD-231 linked; the Pending rule's prototype row leads with a word (CCR-QD-511)<br>1.0 (2026-12-03): the Effect UI binding specified before it is built (ADR-QD-230, ADR-QD-231, CCR-QD-511) |

_Previous: [34 — Remote Ports](./34-remote-ports.md)_

---

`@qadi/effect-ui` binds Qadi to Effect UI (`effect/ui`, shipped in `effect@4.2.0`), an Elm-architecture host with no
guard concept: a decision there is data a component fetches. The binding asks for decisions as Effect UI queries,
serves them from one layer that evaluates remotely through `@qadi/http`'s `decisionsRoute` by default, and reads every
result through `@qadi/core`'s `outcomeOf` ([ADR-QD-230](../decisions/230-the-effect-ui-binding-asks-for-decisions-as-queries.md)).
A query is keyed by a policy reference, never a policy tree
([ADR-QD-231](../decisions/231-an-effect-ui-decision-is-keyed-by-a-policy-reference.md)).

**A decisions allow is presentation, never enforcement.** What a component shows because a decision allowed it is a
convenience for the person looking at the page. Enforcement stays `addGuardedRoute` and `guardApi`, which re-evaluate on
server-held resources on every request ([BEH-QD-888](./23-http.md#beh-qd-888-the-decisions-route-answers-only-the-sessions-own-decisions-and-enforces-nothing),
[INV-QD-006](../invariants.md#inv-qd-006-failure-is-not-denial)). Nothing in this document makes a hidden button a
protected action.

Every contract below is a `ts` listing (an API signature, not a compiled example) because the package is specified
before it exists; a listing becomes a compiled `typescript` example in the documentation once its export does.

## BEH-QD-889: The package and what it imports

> **Decision:** [ADR-QD-230](../decisions/230-the-effect-ui-binding-asks-for-decisions-as-queries.md)

```ts
// packages/effect-ui/package.json (the facts the gates read)
//   name: "@qadi/effect-ui"          version: "0.12.0"
//   exports: { ".": … }              no "./*" wildcard
//   peerDependencies: { effect: "catalog:peerUi" }
//   dependencies:     { "@qadi/core": "workspace:^" }
```

```
REQUIREMENT: `@qadi/effect-ui` MUST be a public package at version 0.12.0 with one entry point, its root,
             a named barrel (`export { … } from`, never `export *`), and no `./*` exports wildcard. Its
             `effect` MUST be a peer dependency through the `peerUi` catalog entry and a development
             dependency through the plain `catalog:` entry; its one runtime dependency MUST be
             `@qadi/core` through `workspace:^`.

REQUIREMENT: A module in the package's `src` MUST import `effect` only through `effect/<Module>` paths
             outside `effect/ui`, plus exactly two paths inside it: `effect/ui` and `effect/ui/testing`.
             It MUST NOT import `effect/ui/html*`, `effect/ui/kit*`, `effect/ui/internal*` or any other
             `effect/ui/<Module>` deep path, and it MUST NOT call `runSync`. `effect/ui` and
             `effect/ui/testing` MUST be imported by name; every other `effect/*` import stays a
             namespace import.

REQUIREMENT: `@qadi/core`, `@qadi/http`, `@qadi/react` and `@qadi/testing` MUST NOT import any
             `effect/ui*` specifier in their `src`, so the binding is the only place `effect/ui` is
             reached and a consumer of any other package never loads it.

REQUIREMENT: A test in the package MUST import only the set `src` may, with one exception: a test in
             `packages/effect-ui/test/hydration/`, and only there, MAY also import `effect/ui/html` and
             `effect/ui/html/testing`, which are the one public way to drive the adoption of a server
             render, and MUST run under a DOM environment. Every other test, and all of `src`, stays
             free of `effect/ui/html*`.
```

The import rule reads specifiers from the syntax tree (a static `import`, `export … from`, `import type` and a dynamic
`import()`, where a non-literal specifier in the package's `src` fails), so a line break or a type-only import is no
way round it. It is the house-style rule `effect-ui-imports`, with a planted self-test that runs every time.
Pinned by `scripts/check-house-style.mjs`'s `effect-ui-imports` rule (`effectUiImportRefusal`, read through
`scripts/lib/signature-leaf-scan.mjs`) and its `effectUiImportPlants`, which `[effect-ui-imports-self-test]` runs on
every pass: the refused paths are `effect/ui/html`, `effect/ui/html/testing`, `effect/ui/kit`, `effect/ui/internal/x`,
`effect/ui/Query`, a non-literal `import()`, a specifier on the line after `from`, and `effect/ui` in each of core, http,
react and testing `src`; the accepted ones include `effect/ui`, `effect/ui/testing`, `effect/Effect`,
`effect/http/HttpClient` and, only under `test/hydration/`, `effect/ui/html/testing`. The `runSync` refusal is the
second rule, `effect-ui-no-run-sync` and its `[effect-ui-no-run-sync-self-test]` plants; the engine's existing `under`
prefix form scopes it to `packages/effect-ui/src/`, so the engine itself is unchanged
([ADR-QD-230](../decisions/230-the-effect-ui-binding-asks-for-decisions-as-queries.md)).
The named import of `effect/ui` and `effect/ui/testing` is the one exemption in `scripts/check-house-style.mjs`'s
`no-named-effect-submodule-import` rule (`namedEffectSubmoduleImportRefusals`): it skips a match only when the file is under
`packages/effect-ui/` and the specifier is exactly one of those two, and its `[no-named-effect-submodule-import-self-test]`
plants run on every pass: a named `effect/ui` and `effect/ui/testing` import in effect-ui are accepted; a named
`effect/Effect` import and a named `effect/ui/Query` import in effect-ui, and a named `effect/ui` import in
`packages/react/src`, are refused.
The package scaffold is pinned by `packages/effect-ui/test/surface.test.ts` (the root's value list), by the package-install
gate's consumer in `scripts/check-package-install.mjs`, which imports `SubjectState` from the packed `@qadi/effect-ui` and
calls `Schema.is` on `undefined`, and by the `named-barrel` rule, which lists `packages/effect-ui/src/index.ts` in
`NAMED_BARRELS`.

## BEH-QD-890: The subject is one shared, read-only state, written only by `SetSubject`

> **Decision:** [ADR-QD-230](../decisions/230-the-effect-ui-binding-asks-for-decisions-as-queries.md)

```ts
export type SubjectState =
  | { readonly key: SubjectKey; readonly subject: Option.Option<Redacted.Redacted<AuthSubjectWire>> }
  | undefined;

export const SubjectState: Schema.Codec<SubjectState, …>;       // UndefinedOr(Struct({ key, subject: Option(Redacted(AuthSubjectWire)) }))
export const QadiSubject: UiAtom.Shared<SubjectState>;          // shared, kept alive, read-only: no `set`
export const SetSubject: Command.Service<…>;                    // "qadi/SetSubject", the only write
export const subjectInitialValue: (state: SubjectState) => readonly [Atom.Atom<SubjectState>, SubjectState];
export const qadiReads: {
  readonly qadiSubject: typeof QadiSubject;   // the page's subject, for host code
  readonly qadiAsking: UiAtom.Shared<SubjectState>;   // the subject the binding's entries are asked for (private to the binding; equals qadiSubject outside a development sandbox)
};
```

```
REQUIREMENT: `SubjectState` MUST be `undefined` ("not yet known") or `{ key, subject }`. While it is
             `undefined`, every decision entry MUST be disabled and every reader MUST read `Pending`.
             A logged-out visitor MUST be core's `anonymous` subject under its own key, evaluated and
             denied, never `undefined`.

REQUIREMENT: `QadiSubject` MUST be a shared state with no `set`, and no `qadi/Subject.set` command MUST
             exist. The one write MUST be `SetSubject`, a command whose arguments are the `SubjectState`
             struct with the subject redacted, so a message log records the redaction placeholder and
             never the subject.

REQUIREMENT: The key MUST come from the caller of `SetSubject` (the server's `subjectKeyOf`, or the
             browser's `qadi_subject` cookie read by the application). The binding MUST NOT compute a key
             in a browser and MUST NOT read a key from page state or from a component's props.

REQUIREMENT: `subjectInitialValue(state)` MUST return the pair an application hands to the registry's
             `initialValues`, and `qadiReads` MUST be spread into a component's `reads`. A test double
             for the state is `@qadi/testing`'s `subjectState`, which returns a `SubjectState` value
             built from core's types only.
```

The subject is pinned by `packages/effect-ui/test/Subject.test.ts` (titles): `SubjectState` accepts `undefined` (the
subject not yet known) and refuses a key that is not a `SubjectKey`; a component reading `qadiReads` renders the key
`subjectInitialValue` seeded; `SetSubject` switches every reader to the new key; the message log shows `SetSubject`'s
subject redacted, never an attribute; the logged-out subject is `anonymous` with its own key, a known state; a subject
state of `undefined` reads as `undefined`, not yet known; and setting the state already held changes no key. The
types are pinned by `packages/effect-ui/test/Subject.tst.ts`: `QadiSubject` has no `set` (its twin, a shared writable
atom, has one), `SetSubject.make` refuses a subject that is not redacted (stated through its parameter type, with two
positive twins), and `subjectState`'s return type is `SubjectState` without its `undefined` member.
`packages/testing/test/SeededFixtures.test.ts` pins `subjectState`'s defaults: `nobody`, redacted, under a fixed key.

**As built.** The writable atom is a module-private, kept-alive `Atom.make<SubjectState>(undefined)`; `QadiSubject` is
`UiAtom.share` of a read-only projection of it, named `qadi/Subject`, with the locked schema (the Redacted prototype
found no reason to deviate). `SetSubject` is a `Command.Service` named `qadi/SetSubject` whose layer,
`setSubjectLayer`, captures the `AtomRegistry` at build and writes the private atom; with `currentSubjectState`, the
registry's present state, it is package-private and out of the barrel. `subjectState` is a fixture, so its key is a
fixed digest and not computed from its subject: a test that needs the two to agree passes `subjectKeyOf`'s result.

## BEH-QD-891: A decision is one query served by one layer, and an allow it answers is a seed

> **Decision:** [ADR-QD-230](../decisions/230-the-effect-ui-binding-asks-for-decisions-as-queries.md), [ADR-QD-231](../decisions/231-an-effect-ui-decision-is-keyed-by-a-policy-reference.md)
> **Invariant:** [INV-QD-464](../invariants.md#inv-qd-464-the-server-role-never-ships-a-failed-decision), [INV-QD-463](../invariants.md#inv-qd-463-a-waiting-seed-is-a-decision-only-for-the-subject-key-it-was-decided-for)

```ts
export const QadiDecision: Query.Service<…>;                     // "qadi/Decision"
//   args:    { subject: SubjectKey, policy: PolicyRefWire, resource?: ResourceWire }
//   success: ClientDecisionWire        error: DecisionUnavailable
//   staleTime "5 minutes", idleTimeToLive "1 minute"

export interface SeedSuperseded {                                // what onSeedSuperseded is called with
  readonly policy: PolicyRefWire;                                // refs and wire values, never policies
  readonly resource: ResourceWire | undefined;
  readonly seeded: SeededDecision;                               // the seed the server gave
  readonly decided: SeededDecision;                              // the answer this client got
}

export interface DecisionLayerOptions<R> {
  readonly role: "server" | "client";                            // required
  readonly evaluate: DecisionEvaluation<R>;                      // remoteEvaluation(…) or localEvaluation(…)
  readonly disclose?: boolean;                                   // development only, server role only
  readonly onSeedSuperseded?: (report: SeedSuperseded) => void;  // client role only
}
export type DecisionEvaluation<R> = Effect.Effect<DecisionEvaluator, never, R>;   // run once per layer build
export const decisionLayer: (catalog: PolicyCatalog, options: DecisionLayerOptions<R>) => Layer.Layer<…>;
export const remoteEvaluation: (options: { readonly url: string }) => DecisionEvaluation<HttpClient.HttpClient>;
export const localEvaluation: (services: Layer.Layer<StandingEvaluationServices>) => DecisionEvaluation<Scope.Scope>;
```

```
REQUIREMENT: `QadiDecision` MUST have exactly the arguments `subject`, `policy` and an optional
             `resource`, MUST succeed with `ClientDecisionWire` and fail with `DecisionUnavailable`,
             and MUST declare a `staleTime` of 5 minutes and an `idleTimeToLive` of 1 minute. It MUST
             NOT declare `persist`, `reactivityKeys` or `tags`, and nothing in its arguments, success
             or error MUST be `Redacted`, so every entry dehydrates.

REQUIREMENT: Its `refetchInterval` MUST be the function form: a success refetches after 5 minutes, a
             `DecisionUnavailable("Evaluation")` after 5 seconds, and a
             `DecisionUnavailable("UnknownPolicy")` never, because catalog drift heals only on a reload
             and a poll of an unknown policy is a retry storm. The fetcher MUST NOT retry.

REQUIREMENT: `decisionLayer(catalog, { role, evaluate, disclose? })` MUST require `role`. It MUST provide
             `QadiDecision`'s fetcher, `SetSubject`'s layer and the client role's re-check. `evaluate`
             has no default value; `remoteEvaluation` is the documented browser choice and
             `localEvaluation` an opt-in. `disclose` MUST default to off and MUST take effect only in
             the server role; with it on, the trace is in page state, so it is development-only.

REQUIREMENT: The fetcher MUST apply three guards in this order. (1) An entry whose `subject` differs from
             the registry's current key MUST be interrupted, storing nothing, and the mismatch MUST be
             counted; it MUST NOT fail with a "subject changed" error. (2) An entry whose policy
             reference `catalog.resolve` refuses MUST fail `DecisionUnavailable("UnknownPolicy")`
             without evaluating and without sending anything. (3) Otherwise the entry MUST be
             evaluated.

REQUIREMENT: In the server role every failure, typed or not, MUST be turned into an interrupt, so a
             failed decision is never stored, dehydrated or shipped. The client role MUST store the
             typed failure.

REQUIREMENT: `remoteEvaluation({ url })` MUST send each entry as a request to one grouped resolver built
             once per layer build, with a 5 millisecond window and at most 100 entries per batch
             (`DECISIONS_MAX_ROWS`), keyed by the pair of the subject key and the policy reference, compared by `Equal`.
             One batch MUST be one `POST` of a `DecisionsRequest` through `effect/http/HttpClient`. The
             reply MUST be read only through `decodeDecisionsAnswer`, whatever the status. A batch's
             request, its reply body included, MUST be bounded to 10 seconds, after which it is a
             transport failure, so a request that never answers does not leave its entries waiting.

REQUIREMENT: Every entry of a batch MUST be completed on its own, matched by row id and never by
             position. A matched row MUST complete with its decision or its `DecisionUnavailable`; a
             missing row, an undecodable reply, a non-`Answered` body, a transport failure and a 5xx
             MUST complete that entry with `DecisionUnavailable("Evaluation")`; an extra or duplicate
             row MUST be ignored; a reply under another subject key, and a `Refused` with
             `SubjectMismatch`, MUST interrupt every entry of its batch and be counted. No entry may
             be left uncompleted.

REQUIREMENT: `localEvaluation(services)` MUST evaluate with core's `decide` over the resolved policy and
             the services layer, using the whole subject held in `SubjectState`; a state with no
             subject MUST fail closed as `DecisionUnavailable("Evaluation")` without evaluating. Its
             rows MUST NOT be batched.

REQUIREMENT: A client-role re-check that changes the verdict a seed held MUST call `onSeedSuperseded`
             with a `SeedSuperseded` and move core's `hydrationMismatchesTotal`; every re-check of a
             seed MUST move `hydrationRechecksTotal`. The fetcher finds the seed by reading the entry
             it is about to replace (a keyed seed is a hydrated one) and counts after its own answer
             is in. A callback that throws MUST NOT lose the decision it reports: the throw is contained
             and the entry keeps the decision it evaluated, and the layer MUST log one warning,
             `qadi/effect-ui: onSeedSuperseded threw`, annotated `qadi.thrown` with the thrown value's
             name (core's `thrownName`) and nothing of its message; what causes the re-check is the start-up re-check a gate or `RecheckOnAdoption` issues (BEH-QD-895), not the layer. The binding MUST also declare two metrics of its own, a counter
             of fetcher subject-key mismatches and a frequency of page-state refusals by reason
             (BEH-QD-896), each declared once.
```

The query, its layer and the fetcher's guards are pinned by `packages/effect-ui/test/DecisionLayer.test.ts` (titles):
`QadiDecision.get` for the current subject answers the local evaluation's verdict; args for another subject key are
interrupted with nothing stored, nothing evaluated and one mismatch counted; an unknown policy ref fails `UnknownPolicy`
without evaluating; a mismatched key with an unknown ref is interrupted, not `UnknownPolicy`; local evaluation with no
subject fails closed as `Evaluation` without evaluating; a policy that reads the action fails `Evaluation`, never an
allow; the server role turns an `Evaluation` failure and a defect into an interrupt; the server role's seed carries the
args' subject key and the client role's answer carries none; `disclose` puts the trace in a server seed and is ignored in
the client role; `refetchInterval` is a success 5 minutes, `Evaluation` 5 seconds and `UnknownPolicy` none, so an unknown
policy is fetched once in an hour of `TestClock` time (a failed evaluation, the control, is fetched again); and two equal
args share one entry and one fetch.

**As built (the local half).** `DecisionEvaluation<R>` is an `Effect` run once per layer build that yields the per-entry
evaluator `(ask: { args, policy, state, includeTrace }) => Effect<SeededDecision, DecisionUnavailable>`, so the remote
evaluator can build its one grouped resolver per layer build. `localEvaluation` takes the standing services only
(`StandingEvaluationServices`: the subject comes from the state, never from the layer), builds them once per layer build
and so needs a `Scope`; `decisionLayer`'s requirement excludes it, since a layer build provides one. A failure that is no
`DecisionUnavailable` (a defect) is not polled by the refetch rule, and in the server role it is an interrupt like every
other failure. `subjectMismatchesTotal` is `BindingMetrics.ts`'s counter, a row of the inspection metric table.

How a reply completes the entries of its batch, each on its own and matched by row id (`DecisionBatcher.ts`):

| What the reply is | Each entry of the batch |
| ----------------- | ----------------------- |
| `Answered` under the batch's key, a row with the entry's id holding a decision | that decision |
| the same, the row holding a `DecisionUnavailable` | fails with that row's own reason (`UnknownPolicy` stays `UnknownPolicy`) |
| `Answered` under the batch's key, no row with the entry's id | fails `DecisionUnavailable("Evaluation")`; the entries that have a row are not affected |
| a row naming no entry, or a repeated id | ignored; the first row of an id is the one read |
| `Answered` under another subject key, or `Refused` with `SubjectMismatch` | interrupted, every entry of the batch, and `subjectMismatchesTotal` moves by one for the batch |
| any other `Refused`, a body that does not decode (whatever its status), a transport failure (a request, its body read included, that has not answered within 10 seconds is one), a 5xx | fails `DecisionUnavailable("Evaluation")` |
| anything the read above did not complete | fails `DecisionUnavailable("Evaluation")`, by one final step after the batch's whole body |

A batch is one `POST` and is never retried; a refetch is the query's rule, and the `Evaluation` failure is what that rule
asks again after 5 seconds, so a request that never answers is asked again and never left `Pending`. Entries are grouped by the pair of the
subject key and the policy reference, compared by `Equal` (`makeGrouped` matches pending batches in a `MutableHashMap`),
whose strings compare by code unit, so two keys that differ only in Unicode normalization form are two batches and a
separator inside a key cannot join two.

The remote half is pinned by `packages/effect-ui/test/DecisionBatcher.test.ts` (titles): 200 rows for one subject and
policy are two POSTs of 100; no rows send no POST; rows of two policies for one subject are two batches; two subject keys
differing only in normalization form are two batches; a subject key and a policy name that would collide joined with a pipe
are two batches, each sent under its own subject; a reversed reply answers each row by its id; a missing row fails only
its entry with `Evaluation`; an extra or duplicate row is ignored; a row's `UnknownPolicy` is that entry's own failure; an
undecodable reply, a body that decodes to no answer, a non-`Answered` body, a transport failure and a 5xx each complete
every entry with `Evaluation`; a reply naming another subject key, and `Refused` `SubjectMismatch`, interrupt every entry
and are counted once; no scripted reply leaves an entry waiting after the window; and a client that never answers completes
every entry with `Evaluation` once 10 seconds have passed and not before (a `TestClock` test). `packages/effect-ui/test/RemoteEvaluation.test.ts`
serves `@qadi/http`'s real `decisionsRoute` over `HttpRouter.toWebHandler` and reaches it through `FetchHttpClient.Fetch`:
three rows asked in one pass are one POST, each answered with its own verdict; an unknown ref is not sent; and a session for
another subject has its entry interrupted.

**As built (the remote half).** `remoteEvaluation({ url })` is a `DecisionEvaluation<HttpClient.HttpClient>`: its effect
captures the ambient client and builds the one grouped resolver (`RequestResolver.makeGrouped`, `setDelay("5 millis")`,
`batchN(DECISIONS_MAX_ROWS)`) once per layer build, in `makeDecisionBatcher`, the only place it is built. The reply is read
through `HttpClientResponse.json` and `decodeDecisionsAnswer` alone, so the module holds no decode of its own.
A batch's subject is its group key's, which every entry of the batch shares by construction, never read from an entry.
The batch's rows carry ids that are the entries' indexes in the batch; the request is encoded through `DecisionsRequest`.

## BEH-QD-892: A decision is asked through `decision` and `decisions`, and nothing else

> **Decision:** [ADR-QD-230](../decisions/230-the-effect-ui-binding-asks-for-decisions-as-queries.md), [ADR-QD-231](../decisions/231-an-effect-ui-decision-is-keyed-by-a-policy-reference.md)

```ts
export type ProjectedResource<Ref extends PolicyRefWire> =
  ResourceWire & Brand.Brand<"Projected"> & ProjectedForPolicy<PolicyNameOf<Ref>>;   // the policy's name, in a phantom field

export const projectFor: <N extends string>(
  catalog: Pick<PolicyCatalog<never>, "resolve">,
  ref: PolicyRefOf<N>,
  resource: Resource,
) => Result.Result<ProjectedResource<PolicyRefOf<N>>, ResourceWireRefusal>;

export const decision: <Ref extends PolicyRefWire, Props = unknown, Model = unknown>(
  ref: Ref,
  options?: { readonly resource?: ($: Asker<Props, Model>) => ProjectedResource<NoInfer<Ref>> | undefined },
) => DecisionEntry<Props, Model>;     // { query: QadiDecision, args, restore: false, dropPrevious: true }
export const decisions: <Ref extends PolicyRefWire, Props = unknown, Model = unknown>(
  ref: Ref,
  options: { readonly resources: ($: Asker<Props, Model>) => ReadonlyArray<ProjectedResource<NoInfer<Ref>>> },
) => DecisionsEntry<Props, Model>;    // { queryMany: QadiDecision, args, restore: false }

// What an entry's args are built from: the props, the Model and `reads.qadiAsking`.
export interface Asker<Props, Model> {
  readonly props: Props;
  readonly model: Model;
  readonly reads: { readonly qadiAsking: SubjectState };
}
```

```
REQUIREMENT: `decision` and `decisions` MUST be the only exports of the package that return a
             `QadiDecision` entry. A `decision` entry MUST set `restore: false` and
             `dropPrevious: true`; a `decisions` entry MUST set `restore: false` and MUST NOT accept
             `dropPrevious`. An entry written by hand is not covered by the binding's guarantees.

REQUIREMENT: An entry's arguments MUST be built inside the constructor from `reads.qadiAsking` and
             nothing else (the policy reference, and the resource when given). A component whose `reads`
             lacks `qadiAsking` MUST NOT compile, and an `undefined` subject state MUST disable the
             entry. `qadiAsking` MUST equal `qadiSubject` except while a development sandbox is set
             (BEH-QD-1034), when only `qadiAsking` is the sandbox's key; `QadiSubject` MUST stay the
             page's real subject throughout, so a host query keyed on it is never asked again because a
             sandbox started, switched or ended.

REQUIREMENT: A resource MUST reach an entry only as a `ProjectedResource`: core's
             `projectResource(resourceKeyProjection(policy), resource)` then `encodeResourceWire`, so
             a `Date`, a `bigint` or `NaN` is a typed `ResourceWireRefusal` the caller handles before the
             arguments are built, never a throw inside them, and the full resource never reaches a key
             or page state.

REQUIREMENT: A projection MUST be branded by the policy name of the reference it was made for, and
             `decision(ref, …)` and `decisions(ref, …)` MUST accept only a projection branded for that
             reference, so projecting for one policy and asking about another does not compile.
```

**As built.** `ProjectedResource` is the resource's JSON wire object carrying the `Projected` brand and the policy's name, read from
`PolicyRefOf<N>` (BEH-QD-882), in an optional phantom field that is invariant in the name (`ProjectedForPolicy`). No brand
key holds the name, so the brand's one constructor, `Brand.nominal`, is generic in the policy and `projectFor` needs no
overload and no assertion. A reference that names no policy in its type (a plain `PolicyRefWire` decoded from text)
carries the name `string`, which no projection made for a named policy satisfies, so such a reference is asked
with no resource. `projectFor` resolves the reference through the catalog and projects what it resolves to; a policy
that reads no resource key projects `{}`, and a reference the catalog does not resolve also projects `{}`, because the
decision layer fails that reference as `UnknownPolicy` before evaluating, so nothing is learned from the projection and
the error channel stays the wire refusal alone. A policy the projection cannot narrow, one with a `HasCustom` leaf or a
root `ResourceRef`, keeps the whole resource (W-1): that resource then travels in the entry's args, in page state and in the
decisions POST body, so such a resource should hold nothing the page may not see. An entry's `args` return `undefined` (a `query` entry) or `[]` (a
`queryMany` entry) while the subject state is `undefined`, and carry a `resource` key only when a resource was built.
The `decision` entry's `args` return exactly `subject`, `policy` and, when given, `resource`; it reads the subject's key
and nothing else of the subject, and holds no `Schema.Redacted`.

**The export enumeration.** A type pin maps over the package root's exports and selects those that are functions
returning an entry of `QadiDecision` (a `query` or a `queryMany` of it); the selection is exactly `decision` and
`decisions`, so a third constructor, or an export that builds an entry by hand, fails the pin.

Pinned by `packages/effect-ui/test/Asking.test.ts` (a component asks one decision and holds the answer; an entry asks again
under the new key after `SetSubject`; an equal `SetSubject` does not refetch; an undefined subject state disables the
entry; `restore: false` and `dropPrevious: true` on `decision`; the three keys of three projected resources; an empty
`resources` list asks nothing; `decisions` carries no `dropPrevious`; exact args keys; `projectFor` keeps only the keys
the policy reads, projects `{}` for a policy that reads none and for an unresolved reference, and refuses a `Date`, a
`bigint` and a `NaN` as a typed value) and `packages/effect-ui/test/Asking.tst.ts` (a component without `qadiReads` is
refused, a full `Resource` is refused, a projection made for another policy is refused, `decisions` refuses
`dropPrevious`, each with its positive twin; the args keys; the export enumeration).

## BEH-QD-893: Every reader reads through `outcomeOf` with the current subject key

> **Decision:** [ADR-QD-230](../decisions/230-the-effect-ui-binding-asks-for-decisions-as-queries.md)
> **Invariant:** [INV-QD-463](../invariants.md#inv-qd-463-a-waiting-seed-is-a-decision-only-for-the-subject-key-it-was-decided-for), [INV-QD-094](../invariants.md#inv-qd-094-a-decision-being-re-checked-or-that-failed-never-reads-as-a-verdict)

```ts
export interface GateArms<V> {
  readonly allowed: (decision: Allow | SeededAllow) => V;                          // required
  readonly denied?: (outcome: DeniedOutcome) => V;
  readonly obligated?: (decision: Allow | SeededAllow) => V;
  readonly pending?: () => V;
  readonly failed?: (cause: Cause.Cause<DecisionUnavailable>) => V;
}
/** The three outcomes the `denied` arm can stand in for: a `Denied`, a `Failed`, an obligated `Allowed`. */
export type DeniedOutcome = Extract<DecisionOutcome<DecisionUnavailable>, { readonly _tag: "Denied" | "Failed" | "Allowed" }>;
export const gate: <V>(result: DecisionResult<DecisionUnavailable>, arms: GateArms<V>, subject: SubjectState) => V | undefined;
export const isAllowed: (result: DecisionResult<DecisionUnavailable>, subject: SubjectState) => boolean;
export const decisionAt: (
  results: KeyedResults<…>, ref: PolicyRef, row: ProjectedResource, subject: SubjectState,
) => DecisionOutcome<…>;
export const visibleOf: (result: DecisionResult<DecisionUnavailable>, subject: SubjectState) => ReadonlyArray<string> | undefined;
export const isVisible: (result: DecisionResult<DecisionUnavailable>, field: string, subject: SubjectState) => boolean;
```

```
REQUIREMENT: Each reader MUST be pure and MUST read a result only through core's `outcomeOf` (or
             `currentDecision`) with the subject state's key. A reader MUST NOT read an `AsyncResult`
             field itself, and MUST NOT read the key off the seed it is reading. An `undefined`
             subject state MUST read `Pending`.

REQUIREMENT: Every reader takes the subject state as its last parameter because a waiting seed reads as
             its verdict only for its own key and as `Pending` without the key (INV-QD-463): a keyless
             reader would flash `Pending` over every hydrated seed during the startup re-check and
             would rest the stale-allow protection on `dropPrevious` alone.

REQUIREMENT: `gate` MUST choose its arm by this table: `Pending` and `Rechecking` are `pending`;
             `Failed` is `failed`, else `denied`, else nothing; `Denied` is `denied`; `Allowed` with any
             non-advisory obligation is `obligated`, else `denied` (an obligated allow is never shown as
             a plain allow); `Allowed` otherwise is `allowed`. An omitted arm MUST render `undefined`,
             and `allowed` MUST be required by type.

REQUIREMENT: `isAllowed` MUST be `gate` with `allowed` true and everything else false (an obligated
             allow is false). `visibleOf` MUST return an allowed decision's `visibleFields` and
             `undefined` for every other outcome, and `isVisible` MUST be false outside `Allowed`.
             An allow carrying any non-advisory obligation MUST NOT be visible (owner decision
             D-13b, T-118-33): `visibleOf` is `undefined` and `isVisible` false for it, as `gate`
             and `isAllowed` read it, and an allow with only advisory obligations still shows its
             fields.

REQUIREMENT: `decisionAt` MUST recompute the row's arguments from the subject state, the reference and
             the row, and MUST read an absent entry, an `Initial` one, and an entry held under another
             subject's key as `Pending`; any other entry MUST be read through `outcomeOf`.
```

**As built.** `gate`, `isAllowed`, `visibleOf` and `isVisible` are in `packages/effect-ui/src/Reading.ts`; `decisionAt` is too. Every reader reads through one module-private function: an `undefined` subject
state is `Pending` whatever the result holds, and any other state is core's `outcomeOf(result, subject.key)`. `gate`
selects its arm with one hoisted `Match.tagsExhaustive` over `DecisionOutcome<DecisionUnavailable>`, whose arms are
functions of the caller's arms (the `foldMatcherCases` shape), because a `Match` over a generic result cannot state its
return type; a sixth outcome is a compile error there.

The `denied` arm is a fallback as well as the denial's own arm: when it stands in for a `Failed` with no `failed` arm, or
for an `Allowed` carrying a binding obligation with no `obligated` arm, it receives that outcome and not a denial, because
a fallback has no denial to pass. `DeniedOutcome` is that closed union of three, and the caller tells them apart by `_tag`.
`failed` receives the failure's `Cause<DecisionUnavailable>`; `allowed` and `obligated` receive the allowed decision.

`decisionAt(results, ref, row, subject)` finds a row's entry with `results.get({ subject: subject.key, policy: ref, resource: row })`,
the args `decisions` builds, so the order the resources were given in does not matter and a row is never read by position.
No entry (a row not asked, and every key of the last subject after a switch, where `get` of an old key is `None`) reads
`Pending`; an `Initial` entry reads `Pending` through `outcomeOf`; any other entry reads through the same module-private
`read` as the other readers. No rule beyond that is needed for a subject switch: an old key's result is never offered under a
new key. An `undefined` subject state reads `Pending` before `get` is asked.

`visibleOf` is `undefined` for every outcome but `Allowed`, and also for an allow that names no restriction, which shows
every field (`VisibleFields`' top): `isVisible` is the yes or no, true for such an allow, true for a listed field and
false for an unlisted one or an empty list. Both read an allow carrying a binding obligation as no allow at all, through the same `bindingObligations`
check `gate` uses, as `useProjected` does in `@qadi/react` (owner decision D-13b): the view cannot discharge the duty, so
the obligated allow's fields are never shown, and an advisory-only allow still shows them.

Pinned by `packages/effect-ui/test/Reading.test.ts` (`gate` over every outcome, an allow with no, only advisory and a
binding obligation, against every set of optional arms present and absent; the three payloads the `denied` arm receives;
a failure's previous allow never shown; a waiting seed read as its verdict for its own key and as `pending` for another
key or for none; an unknown subject read as `pending` by every reader; `isAllowed` false for an obligated allow;
`visibleOf` and `isVisible`, an obligated allow, a mixed one and an advisory-only one included), `packages/effect-ui/test/Reading.play.test.ts` (a component gating on its decision, mounted
on `TestHost`: across `SetSubject(B)` every recorded frame is `pending`, A's allow, `pending`, then `denied`, none of them
A's allow after the switch) and `packages/effect-ui/test/Reading.tst.ts` (`gate` is refused without `allowed`, with its
positive twin; each reader's last parameter is `SubjectState`),
`packages/effect-ui/test/DecisionAt.test.ts` (a list of three rows reads each row's own answer by its args, asked in either
order; after `SetSubject` every row reads `Pending` until the new answers land and no frame shows A's allow on any row; a row
not asked reads `Pending`; a list asking nothing reads `Pending`; an unknown subject reads `Pending` whatever the list holds).

No reader reads an `AsyncResult` field, and the rule is held by the gate and not by this document: `DECISION_READ_BUDGET`
(`scripts/check-house-style.mjs`) counts every raw read in library source under `packages/`, so one added to
`packages/effect-ui/src/Reading.ts` is refused, and its budget entries are unchanged. `[decision-read-budget-self-test]` plants a
raw read at that path and sees it refused, plants the same line in an effect-ui test file and an `outcomeOf(` line and sees
neither counted, and plants a read in a budgeted core file and sees it counted without being refused for being there; the
scan it plants into is the function `rawDecisionReadsIn`, the one the scan itself calls.

## BEH-QD-894: `Can` and `Cannot` are headless and each own one query

> **Decision:** [ADR-QD-230](../decisions/230-the-effect-ui-binding-asks-for-decisions-as-queries.md)

```ts
export const Can: HeadlessComponent<{ policy: PolicyRefWire; resource?: ResourceWire }, CanView>;
export const Cannot: HeadlessComponent<{ policy: PolicyRefWire; resource?: ResourceWire }, CannotView>;
//   view: (can: { result: DecisionResult<…>; subject: SubjectState; render: (arms) => V }) => V
```

```
REQUIREMENT: `Can` and `Cannot` MUST be headless components defined with `Component.define` and no
             elements, each owning one `decision()` query and reading `qadiReads`, with no model state of
             their own and nothing `Redacted`. The consumer's `view` MUST receive
             `{ result, subject, render }`, where `render` is `gate` bound to that result and subject.

REQUIREMENT: `Can`'s `render` MUST require `allowed`. `Cannot`'s `render` MUST require `denied` and take
             optional `pending` and `failed`; an allow, obligated or not, MUST render nothing in
             `Cannot`.
```

**As built.** `Can` and `Cannot` are in `packages/effect-ui/src/Gates.ts`: `Component.define` with no elements, a Model
of `{}` that never changes (`define` needs one), `Schema.Never` for their message, `reads: qadiReads` and one query,
`decision`, built by `decisionEntry`. That is the constructor `decision` delegates to, taking the policy and the
resource as functions of the props where `decision` passes a constant: no gate builds an entry by hand, and the export
enumeration in `Asking.tst.ts` still finds exactly `decision` and `decisions` building one. Their props are `policy`
(`PolicyRefWire`) and an optional `resource`, a `ResourceWire`: the prop's schema decodes any JSON object and cannot show
which policy it was projected for, so it does not claim the `ProjectedResource` brand (a projection `projectFor` cut is a
`ResourceWire` and is accepted as it is).

The parts are `{ result, subject, render }`. `Can`'s `render` is `gate(result, arms, subject)`. `Cannot`'s is `gate`
too, with an arm of nothing for `allowed` and for `obligated`, so an allow, a binding obligation included, renders
nothing there; leaving `obligated` out would let an obligated allow fall through to `denied`, and `Cannot` would show
its denied content for an allow. Its `denied` arm still receives `Denied`, and a failure with no `failed` arm
(`CannotArms`), as in `gate`. A gate declares no slot and a page places it with props and a `view` alone.

A component's props are not generic per instance, so the compile-time tie between a projection and its policy
(`ProjectedResource<NoInfer<Ref>>`, BEH-QD-892) holds for `decision` and `decisions` only: a gate takes any resource's wire form.
A full `Resource` (a `Date`, an instance) is still not a `ResourceWire`, so it stays out of the props.

Pinned by `packages/effect-ui/test/Gates.test.ts` (a page placing `Can` renders its allowed arm for an allowed policy
and its denied arm for a denied one, through the real decision layer; four gates over one scripted evaluation, `Can` and
`Cannot` each with every arm and with only the required arm, under a first ask, a failure being asked again, an allow,
an advisory-only allow, an obligated allow, a denial and a failure; neither gate declares a slot) and
`packages/effect-ui/test/Gates.tst.ts` (`Can`'s `render` is refused without `allowed` and `Cannot`'s without `denied`,
each with its positive twin; the subject the parts hand over is `SubjectState`; a gate's resource prop takes a
projection made for any one policy). The scene and story steps cannot load a headless component's own query (its names
are `never`, and `Story.parts` builds parts from a Model, props and shared values only), so the outcomes are driven
through `TestHost` and a scripted `DecisionEvaluator`.

## BEH-QD-895: A decision is re-checked when it may have changed

> **Decision:** [ADR-QD-230](../decisions/230-the-effect-ui-binding-asks-for-decisions-as-queries.md)

```ts
export const RecheckDecisions: Command.Service<…>;               // "qadi/RecheckDecisions": no arguments, invalidates [QadiDecision]
export const RecheckOnAdoption: Component<…>;                    // "qadi/RecheckOnAdoption": no props, empty view; the app places it once
```

```
REQUIREMENT: `RecheckDecisions` MUST take no arguments, do nothing when run, and list `QadiDecision` in
             its `invalidates`, so issuing it re-checks every watched decision and flags the rest.

REQUIREMENT: Every mutation that can change a decision MUST list `QadiDecision` in its own `invalidates`;
             that is the primary path, and `reactivityKeys` MUST NOT be used (no `effect/ui` host
             provides `Reactivity`, and a declared key reports `ReactivityMissing`).

REQUIREMENT: Every `Can`, every `Cannot` and `RecheckOnAdoption` MUST issue the start-up re-check from
             `init`, and the first of them to run after the page adopts its server render MUST, only on
             a page that was hydrated, invalidate `QadiDecision` by query once; every later one in the
             same layer build MUST do nothing. A page that was not hydrated MUST issue no re-check fetch,
             and a hydrated page with no seed none either. A page that asks decisions only through
             `decision` or `decisions` and places neither a gate nor `RecheckOnAdoption` leaves its seeds
             un-rechecked until something asks again: the layer cannot do it for the app, because a
             layer's build has no query cache and can issue no Command. When a held seed is then
             re-checked before any start-up re-check ran, the client layer MUST log one warning per
             build, `qadi/effect-ui: a hydrated seed was re-checked before any start-up re-check ran; …`.

REQUIREMENT: On the client every hydrated seed MUST be re-checked on its first watch after adoption,
             a gate mounted late included, and no frame MUST read a stale allow. While a re-check runs
             the entry MUST read the seed's verdict only for the seed's own subject key (BEH-QD-893) and
             `Pending` otherwise. `onSeedSuperseded` MUST fire exactly when the re-check's verdict
             differs from the seed's, and a throw from it MUST NOT change what the entry holds.
```

The mechanism, as built: every gate issues the start-up re-check, and an app whose pages ask through `decision` or
`decisions` with no gate places `RecheckOnAdoption` once. A latch the layer owns lets only the first invalidate,
so a page of many gates re-checks once. It is a component and not a layer because the
first public edge after adoption is component-issued, an adopted instance's `init` Command or a Subscription
started on mount; both start after every hydrated instance adopted and with the fetch-free window closed, where
an element's `onMount` runs inside the window and is not an edge. Its `init` Command invalidates `QadiDecision` by
query, which refetches every watched hydrated entry and flags every other shipped entry, so an entry first watched
later, a gate mounted late included, refetches on its first watch with no listener of its own, and while a
re-check runs the entry reads `Success` with `waiting`, never `Initial`. It invalidates by the query and never by
`Tag`, because a `Tag` target also clears the shipped entries not yet decoded.

A fresh page must not invalidate: an invalidation restarts the fetches already in flight and doubles them. So the
Command acts only on a hydrated page, which it knows from a package-private marker query the server role answers
`"server"` and the client role `"client"`; the entry travels in page state, the Command peeks it without fetching,
and only a settled `"server"` entry invalidates. The server role's Command never does. The marker holds nothing
secret (BEH-QD-897).

> **Amended in CCR-QD-524 (2026-12-04, AR-118-01).** The first requirement above read: "`RecheckOnAdoption`, placed
> once under the app's root, MUST … invalidate `QadiDecision` by query once … An app that does not place the
> component leaves its seeds un-rechecked until their entries go stale". Forgetting it was accepted risk AR-118-01.
> A root wrapper that provided `decisionLayer` and rendered `RecheckOnAdoption` was weighed first and rejected: the
> layer differs per side (a local evaluation over the server's ports, a remote one over a URL), so a wrapper in the
> shared tree that provided it would carry the server's evaluation requirements into the browser's `R`, and the
> type-level guarantee it was meant to buy needs `decisionLayer` to stop providing `QadiDecision`, which every host
> would have to rewire. Instead each gate issues the start-up re-check and declares the marker, a latch keeps it to
> one invalidation per layer build, and the one case left, a page with no gate and no `RecheckOnAdoption`, is warned
> of the first time a held seed is re-checked by anything else.

Pinned by `packages/effect-ui/test/hydration/StartupRecheck.test.ts` (titles): its gates re-check every hydrated seed once
after adoption, by one invalidation, and warn of nothing; with no gate either, held seeds re-checked by something else are
warned of once; with no gate and nothing else asking, a held seed is not re-checked and nothing is warned; every hydrated seed is re-checked
once after adoption and the changed one is reported; a callback that throws does not lose the decision it was told about
(the gate shows the re-check's denial); a callback that throws is logged once, by the thrown value's name and nothing of its message; an answer that agrees with its seed reports nothing; once the
re-check's denial lands no later frame shows the seed's allow and none reads pending meanwhile; a page with no seed
issues no startup re-check fetch; a gate that leaves right after adoption is re-checked on its first watch after
the window; a second gate for a question already asked joins the seed and is re-checked with it. And by
`packages/effect-ui/test/Recheck.test.ts`: issuing `RecheckDecisions` re-fetches every watched decision; a mutation
listing `QadiDecision` in `invalidates` re-checks after it runs; one that lists nothing re-checks nothing;
`Query.invalidatesEntry` says a mutation listing `QadiDecision` covers a decision entry; a page that was not
hydrated issues no startup re-check fetch.

Also pinned end to end by `examples/effect-ui-newsroom/test/Hydration.test.ts` (a seeded page asks `/__decide` nothing inside the adoption window and re-checks each seed once after it), `examples/effect-ui-newsroom/test/Desk.test.ts` (the desk's 200 rows are re-checked after the window in exactly two `/__decide` requests for `editArticle`), `examples/effect-ui-newsroom/test/Switch.play.test.ts` (after a switch the desk's 200 rows are re-asked in exactly two requests under the new key) and, in Chromium against the production build, `examples/effect-ui-newsroom/e2e/hydration.spec.ts` (a seeded page fetches nothing inside the adoption window; the desk re-checks its 200 rows in two requests for `editArticle`).

## BEH-QD-896: Page state is read once, whole or not at all

> **Decision:** [ADR-QD-230](../decisions/230-the-effect-ui-binding-asks-for-decisions-as-queries.md)
> **Invariant:** [INV-QD-465](../invariants.md#inv-qd-465-page-state-is-adopted-whole-or-not-at-all), [INV-QD-464](../invariants.md#inv-qd-464-the-server-role-never-ships-a-failed-decision), [INV-QD-305](../invariants.md)

```ts
export type PageStateRefusal = Data.TaggedEnum<{
  NotJson: {}; TooDeep: {}; Malformed: {}; Static: {}; ForeignSubject: {}; Failure: {};
}>;
export type PageStateReading = Data.TaggedEnum<{
  Adopt: { readonly state: PageState };                           // the decoded renderer state, branded
  Fresh: { readonly refusal: PageStateRefusal; readonly entries: number };
}>;
export const readPageState: (text: string) => Effect.Effect<PageStateReading>;   // never fails
```

```
REQUIREMENT: `readPageState(text)` MUST be the only parse of page state in the binding, and MUST decode
             only through core's `untrustedDecoder` (a JSON parse, the depth guard, then a strict
             decode). It MUST be an `Effect` that never fails and answers `Adopt({ state })` or
             `Fresh({ refusal, entries })`, where `entries` is the number of decision entries discarded.

REQUIREMENT: The whole text MUST be depth-guarded, so a payload nested tens of thousands of levels deep
             is `TooDeep` and never a `RangeError`. A payload marked static MUST be refused `Static`.
             Every decision entry MUST be decoded strictly: its key text as `QadiDecision`'s arguments,
             a success value through `decodeClientDecision`, the seed's subject key equal to the
             arguments' `subject`, and every entry naming one subject key. An entry holding a failure
             MUST be refused, because the server role never ships one.

REQUIREMENT: Decision entries MUST come with the `qadi/HydrationMarker` entry the server role writes: exactly
             one settled tuple, under the args key `{}` that `RecheckOnAdoption` peeks, answering `"server"`.
             Decision entries with no such marker MUST be refused
             `Malformed`, because the marker decides whether `RecheckOnAdoption` re-checks the seeds, and a
             payload must not be able to turn the re-check of its own seeds off. A marker with no decision
             entries MUST be adopted whatever it says.

REQUIREMENT: Any disagreement MUST refuse the whole payload: the refusal union is closed over
             `NotJson`, `TooDeep`, `Malformed`, `Static`, `ForeignSubject` and `Failure`. The binding
             MUST NOT drop only the bad entry, because a payload that mixes subjects has no safe
             reading. Content that is not the binding's own MUST be checked as far as the prototype
             outcome for Effect's hydrate decode requires.

REQUIREMENT: A `Fresh` reading MUST move the page-state refusal metric by one for its reason, so no
             caller can forget to report, and an application MUST answer it with a fresh client render
             (no state handed to hydration). The binding MUST NOT call the hydrator, which lives in
             `effect/ui/html`.
```

### As built

`readPageState` (`packages/effect-ui/src/PageState.ts`) decodes the text through one `untrustedDecoder` per shape
and holds no counted token of the untrusted-decode budget: the envelope, which is `Renderer.State`'s own shape (its
named keys and a string-keyed rest, so an instance path is accepted by key), the list of one query's dehydrated
tuples, and `QadiDecision`'s arguments for each entry's key text; a seed goes through `decodeClientDecision`. The
depth guard runs over the whole text before any decode, and `MAX_DECODE_DEPTH` is the bound: the envelope object is
the root at depth 0, so a value nested that many levels under a key is read and one more is `TooDeep`.

An entry whose arguments are not the binding's, whose seed is not a seed, or whose list is not a list of
dehydrated tuples is `Malformed`: a key text that is not JSON counts there, and `NotJson` is the whole payload's
refusal only. A seed with no subject key is `Malformed`, because it cannot be told from another subject's. A seed
whose key differs from its arguments' `subject`, or entries whose arguments name more than one `subject`, are
`ForeignSubject`; keys are compared as code units, so two that differ only in normalization form are different
keys. `Failure` is a tag-1 tuple. Entries are read in order and the first refusal decides; the payload is refused
whole, never the one entry.

`entries` is the number of tuples in the decision list: it is 0 for `NotJson` and `TooDeep` (the payload was
never read far enough to count), for an envelope that is `Malformed` and for a decision list that is not a list, and
every tuple of the list otherwise, counting the one at fault. A payload with no decision entries is adopted with zero
entries. The payload's subject key is compared with nothing outside the payload: a page for one subject read under
another's cookie adopts nothing already, because the other subject's gates ask with their own key.

The non-binding content is checked as the prototype outcome for Effect's hydrate decode allows: `effect/ui` skips
an undecodable entry of another query (`HydrationDecodeFailed`) and never throws, and ignores the whole `~query` for
a tuple that is not the dehydrated shape, which costs availability and never safety. So the envelope and the
`qadi/Decision` entries are the only content refused for its shape, and the `qadi/HydrationMarker` entry (BEH-QD-895)
is refused only beside them: when the list holds at least one entry, the marker MUST be one tuple, settled, answering
`"server"`, and any other marker (absent, `"client"`, empty, more than one tuple, not a list) is `Malformed`, which the
union already has, so no arm is added and the metric's series are unchanged. Every other query's entries are accepted
as they are. The check exists because a forged seed would otherwise ship with a `"client"` marker, and the re-check,
which is the only thing that corrects a seed's verdict, would not run; a forced `"server"` marker only causes a re-check.

`readPageState` counts a `Fresh` reading itself, as one drop on `qadi_hydration_dropped_total` under the reason its
refusal maps to (`NotJson` and `Malformed` to `MalformedPayload`, `TooDeep` to `PayloadTooDeep`, `ForeignSubject` to
`PayloadSubjectMismatch`, `Static` to `StaticPayload`, `Failure` to `PayloadWithFailure`), and an `Adopt` reading as the
decision entries it adopts on `qadi_hydration_seeded_total`, before it returns. Both are written to the default
registry by `HydrationCounts.ts`, the only effect-ui module that names core's five hydration counters
([ADR-QD-240](../decisions/240-effect-ui-registers-its-gates-and-counts-its-hydration-where-the-dock-reads-it.md)). The app's one-line branch hands the adopted
state to the hydrator or renders fresh. `HtmlHydrate.hydrateEffect` takes a state, and `BrowserHost.mountEffect`
appends to its container and adopts nothing there, so the fresh branch empties the container first:

```
reading._tag === "Adopt"
  ? HtmlHydrate.hydrateEffect(App, props, container, reading.state)
  : Effect.suspend(() => { container.replaceChildren(); return BrowserHost.mountEffect(App, props, container) })
```

Pinned by `packages/effect-ui/test/PageState.test.ts` (titles): a server-rendered page's state is adopted; empty text
is `NotJson`; a 50 000-level payload is `TooDeep`, never a `RangeError`; a payload exactly `MAX_DECODE_DEPTH` deep is
read and one level deeper is `TooDeep`; an envelope that is not the renderer's is `Malformed`; `~static` true is
`Static`, counting the entries it discards; a payload with no decision entries is adopted with zero entries; a
decision failure entry is `Failure`; an undecodable seed, a seed with no subject key, an undecodable args key and a
decision list that is not a list of tuples are `Malformed`; decision entries with an absent, `"client"`, empty,
repeated or non-list marker are `Malformed`, and a marker with no decision entries is adopted whatever it says; one entry naming another subject key refuses the whole
payload as `ForeignSubject`, counting every decision entry; a seed whose key differs from its arguments' subject is
`ForeignSubject`; keys that differ only in normalization form are `ForeignSubject`; another query's entries are
accepted as they are; each `Fresh` reading counts one under its refusal's tag and an adopted one counts none. And by
`packages/effect-ui/test/hydration/PageStateFresh.test.ts`: an untouched server render is adopted, and a refused
payload leads to a fresh client render in which every gate asks for itself.

Also pinned end to end by `examples/effect-ui-newsroom/test/Adoption.ssr.test.ts` (`Ssr` adopts every instance of the desk and the article page with no stored fetch inside the window), `examples/effect-ui-newsroom/test/Hydration.test.ts` (HTML rendered for one subject and hydrated under another's cookie reads no seed), `examples/effect-ui-newsroom/test/Fresh.test.ts` (a page state that does not read as ours renders the app once from an emptied container) and `examples/effect-ui-newsroom/e2e/hydration.spec.ts` (a tampered page state renders the app once).

## BEH-QD-897: Nothing secret is in page state

> **Decision:** [ADR-QD-230](../decisions/230-the-effect-ui-binding-asks-for-decisions-as-queries.md)
> **Invariant:** [INV-QD-464](../invariants.md#inv-qd-464-the-server-role-never-ships-a-failed-decision)

```
REQUIREMENT: With `disclose` off (the default), a subject attribute and a decision trace MUST be absent
             from the serialized page state, from every message log entry (`SetSubject`'s arguments are
             redacted), from history and router snapshots (`restore: false`), and from every result
             snapshot the cache emits.

REQUIREMENT: With `disclose` on, the trace MUST be in page state, so the option's effect is pinned and
             never silent, and `disclose` MUST be documented as development-only.

REQUIREMENT: No `Redacted` value MUST appear in any component model or query schema of the binding; the
             subject's redaction lives in the shared value's schema and `SetSubject`'s arguments only.
```

A sentinel string placed in a subject attribute and in a disclosed-trace leaf is how the canary test proves this: it
renders a page and runs a client mount, then asserts the sentinel is in none of the places above. The leaf is a policy
label, which is what a disclosed trace carries and what a denial's reason never does (a reason names an attribute and
never its value).

The places the canary searches, each as serialized text by substring, each beside a control that the thing searched
exists:

- on a server render of two `Can` gates and `RecheckOnAdoption` in the server role with `disclose` off: the page state,
  the rendered nodes and the render's message log. The control is the two decision entries and the marker in the state;
- on a client mount of a two-route app under `Router.memory` over a `Router.memoryHistory`, which signs a subject in
  through `SetSubject`, switches to another subject and navigates away and back: every message log entry (the control
  is the `SetSubject` entries and the redaction placeholder in them), the state of every history entry the walk reached
  (the control is a snapshot holding state), and every result `QadiDecision`'s cache held for either subject and either
  policy, read after every commit (the control is a read allow).

`restore: false` on a decision entry is why a history snapshot holds no decision at all; the canary reads the live
cache as well, so a result that reached history some other way would still be found. A mutation that made the client
role include the trace turned the canary red in both the page state and the message log.

Pinned by `packages/effect-ui/test/Canary.play.test.ts` (titles): the server's page state never holds the sentinel; a
subject switch and a navigation leave the sentinel out of the log, history and every result; with disclose on the trace
is in page state.

Also pinned end to end by `examples/effect-ui-newsroom/test/Canary.test.ts` (a denied draft's sentinel reaches no HTML, page state, content result, `/__decide` reply or message log, and an allowed reader receives it) and `examples/effect-ui-newsroom/e2e/hydration.spec.ts` (the canary reaches nothing the browser receives for a reader, and does for the author).

## BEH-QD-921: A mounted `Can` or `Cannot` registers in a core gate registry, opt-in and on the client only

> **Decision:** [ADR-QD-240](../decisions/240-effect-ui-registers-its-gates-and-counts-its-hydration-where-the-dock-reads-it.md)
> **See:** [BEH-QD-918](./28-devtools-screens.md#beh-qd-918-the-gate-registry-contract-is-cores-and-two-bindings-write-it),
> [BEH-QD-919](./28-devtools-screens.md#beh-qd-919-a-guard-joins-its-question-by-one-key-gatekeyof),
> [INV-QD-474](../invariants.md#inv-qd-474-one-key-gatekeyof-joins-every-guard-to-its-question)
>
> **Amended 2026-12-06 (ADR-QD-243, CCR-QD-547).** A registered gate also carries `decisionId`, read from the same
> `readKeyed` outcome through core's `decisionIdOf`, and a settled seed answers its own `evaluationId`, so an Effect UI
> gate links to its decision in the dock's log and flashes on a re-decision
> ([BEH-QD-952](./36-devtools-island.md#beh-qd-952-a-gate-instance-carries-the-id-of-the-decision-it-renders-and-the-dock-joins-it-to-the-log-by-that-id)).
> **No marker element was built**: ADR-QD-243 first specified a `display: contents` marker a registered gate hands to the
> registry as `element`, through an `effect/ui` `Mount`, and the phase recorded `marker-unsafe` (a headless gate has no
> element of its own, its view and parts get no services to learn they are registered, and the workarounds break the pinned
> `Gates.tst.ts` types or the dehydrated output). The owner chose `unlocatable-effect-ui` on 2026-12-06: `element` stays
> `undefined`, the unregistered render is unchanged, and the dock lists the gate as `not locatable: headless, it has no
> node of its own` ([BEH-QD-954](./36-devtools-island.md#beh-qd-954-an-effect-ui-gate-renders-no-marker-so-the-lens-lists-it-as-not-locatable)).
> The dock itself mounts under an Effect UI app through `devtoolsMount` from `@qadi/devtools-ui/effect-ui`
> ([BEH-QD-956](./36-devtools-island.md#beh-qd-956-devtoolsmount-is-a-thin-effect-ui-mount-over-mountdevtools)), whose
> notes for a host author (wait for `POST /__decide` to go quiet and never for `networkidle`, derive the Guards tab's
> `questions` from the registered gates because no `@qadi/effect-ui` helper does, a subject switch needs a reload) are stated there.

```ts
// @qadi/effect-ui
export interface DecisionLayerOptions {
  // … the existing options …
  /** A core registry the gates write to. Absent: no gate registers. Used only under `role: "client"`. */
  readonly gates?: GateRegistry | undefined;
}
// package-private (packages/effect-ui/src/GateRegistration.ts)
export interface GateRegistrationShape {
  readonly writer: GateWriter;
  readonly nextId: () => string;
}
```

```
REQUIREMENT: `decisionLayer` MUST accept an optional `gates: GateRegistry`. Under `role: "client"` with a registry
             `gateWriterFor` can write to, it MUST provide the package-private registration service, holding that
             writer and an id counter. With no `gates`, with a registry that has no writer (a hand-built
             `{ instances, subscribe }`), and under `role: "server"`, the service MUST be absent, no gate MUST
             register and a gate MUST render exactly as it does without the option. The layer's type MUST NOT
             require the service.

REQUIREMENT: Each mounted `Can` and `Cannot` MUST be listed in that registry as one instance at a time, with
             `binding: "effect-ui"`, `kind: "Can"` or `"Cannot"`, `policy: GatePolicy.Ref({ ref })` for the
             `PolicyRefWire` its `policy` prop names, `resource` the `ResourceWire` its prop carries (or
             `undefined`), `element: undefined`, `state` the `GateState` read from the one `outcomeOf(result,
             subjectKey)` its render reads (`readKeyed`, `Reading.ts`), and `decisionId` the `decisionIdOf` of that same outcome. It MUST unregister when the component
             unmounts, is interrupted or its scope closes, and a page's scope closing MUST unregister every gate it
             mounted. An unchanged state MUST write nothing. A changed state MUST end the registration and start the
             next, so the instance takes a fresh id and moves to the end of the registry's order (the mechanism below).

REQUIREMENT: A gate's registration MUST be the only write an `@qadi/effect-ui` module makes to a registry, from
             `GateRegistration.ts` alone (the third file of `react-free-write-side`); it MUST import nothing from
             React, and a registry MUST hold who is asking and never a verdict beyond the state the gate renders.

REQUIREMENT: An id MUST come from a counter held in the layer's construction closure, under the prefix
             `qadi-effect-ui-gate-`, so it cannot equal a React `useId` form and no module-scope state is added.
```

**The mechanism.** A keyed `Subscription` (`Subscription.make(name, deps, build)`), listed in each gate's `subscriptions`.
The runtime closes a key's `Scope` when the key leaves the list and starts the new key in a child `Scope`, and the build
never runs on the server, so unmounting, interruption and a changed state each end one registration and a changed state
starts the next. The build reads the service with `Effect.serviceOption`, registers inside `Effect.acquireRelease`
(`handle.unregister` is the release) and holds with `Stream.never`. A `Mount` was rejected (it needs a host element, and a
headless gate has none) and so was a query entry (it has no `Scope` of its own).

**Three consequences a reader will meet.**

1. **A state change is a close and a start, not an in-place `update`.** The deps carry the state, so the instance takes a
   fresh id and moves to the end of the registry's order. The registry's `update` is not used by Effect UI.
2. **A `Subscription` sees the model, the props and the query results, never `reads`.** So the gate's Model, which was
   `{}`, is now `{ subject: NullOr(SubjectKey) }` and the gate's message is `Checked` or `SubjectChanged`: the subject
   key the gate last saw is set on the start-up re-check's `Checked` and on `SubjectChanged`, which the
   `reads.qadiAsking` entry's `onChange` sends. The key was already in the query's arguments and so in page state; no
   verdict and no subject reaches the Model.
3. **One read.** `read` (behind `gate`, `isAllowed`, …) and the registration both read through `readKeyed(result, key)`, so
   the registry cannot state what the gate did not render. The outcome tags are core's `GateState` words
   ([BEH-QD-581](./28-devtools-screens.md#beh-qd-581-a-guards-render-states-are-stated-once-in-core)).

A gate's `element` is `undefined` this release: it is enumerable and not locatable, and the lens's marker element is a later
phase's. Subject keys are not in the instance or the join key (BEH-QD-919).

Pinned by `packages/effect-ui/test/GateRegistration.test.ts` (a mounted `Can` registers once with the fields it
renders and leaves when unmounted, a `Cannot` registers with its kind, a gate moving from `Pending` to `Allowed` updates
its registered state, an unchanged state writes nothing, a subject switch moves the state with what the gate renders,
no option and a writer-less registry and the server role leave the registry empty, a page's scope closing unregisters its
gates, two layers over one registry mint distinct ids none of them a React form),
`packages/effect-ui/test/v4-ui-smoke.test.ts` (a keyed `Subscription`'s lifetime, `Effect.serviceOption` in a build),
`scripts/check-house-style.mjs` (`react-free-write-side` lists exactly `GateRegistry.ts`, `GateWriter.ts` and
`GateRegistration.ts`), and `features/features/gate-instances/gate-instances.feature` ("A react guard and an Effect UI
gate on one question are one question in the dock's model": one registry, a React `Can` and an Effect UI `Can`, one
question row read from a `makeDockModel`'s `questions` store, one instance per binding).

> **Amends BEH-QD-894.** A gate's Model is no longer `{}`: it holds the subject key last seen, as above. Everything else
> BEH-QD-894 states stands, including "nothing `Redacted`".

## BEH-QD-922: Effect UI writes core's five hydration counters through one module, and a refused page state is a hydration drop

> **Decision:** [ADR-QD-240](../decisions/240-effect-ui-registers-its-gates-and-counts-its-hydration-where-the-dock-reads-it.md),
> [ADR-QD-052](../decisions/052-hydration-is-counted-where-both-ends-can-see-it.md),
> [ADR-QD-152](../decisions/152-each-hydration-drop-reason-is-stated-once-with-its-kind.md)
> **See:** [BEH-QD-896](#beh-qd-896-page-state-is-read-once-whole-or-not-at-all),
> [BEH-QD-761](./28-devtools-screens.md)

```ts
// @qadi/core — HYDRATION_DROP_TABLE gains two rows of kind "payload" (eleven reasons in all)
//   StaticPayload: a page state that carries a static payload instead of the dehydrated tuple list
//   PayloadWithFailure: a page state that carries a failed decision
// @qadi/effect-ui (package-private, HydrationCounts.ts)
export const countDehydrated: () => void;
export const countSeeded: (count: number) => void;
export const countDropped: (reason: HydrationDropReason) => void;
export const countRecheck: () => void;
export const countMismatch: () => void;
```

```
REQUIREMENT: `HydrationCounts.ts` MUST be the only module in `packages/effect-ui/src` that names
             `hydrationDehydratedTotal`, `hydrationSeededTotal`, `hydrationDroppedTotal`,
             `hydrationRechecksTotal` or `hydrationMismatchesTotal`, and every write MUST be an off-fiber
             `updateUnsafe` with `Context.empty()`, so it lands in the default registry the dock reads and a host's
             own `MetricRegistry` on the fiber MUST NOT detach the reader.

REQUIREMENT: The server role MUST count one dehydrated entry for each decision it answers for a page; `readPageState`
             MUST count an `Adopt` reading as the decision entries it adopts on `seeded`, and a `Fresh` reading as
             one drop on `dropped` under the core reason its refusal maps to; a re-check and a mismatch MUST count on
             `rechecks` and `mismatches` as before.

REQUIREMENT: The refusal-to-reason mapping MUST be one closed table, `PageState.ts`'s `dropReasonOf`, written with
             `Match.tagsExhaustive`: `NotJson` and `Malformed` to `MalformedPayload`, `TooDeep` to `PayloadTooDeep`,
             `ForeignSubject` to `PayloadSubjectMismatch`, `Static` to `StaticPayload`, `Failure` to
             `PayloadWithFailure`. A refusal added without a row MUST NOT compile.

REQUIREMENT: `pageStateRefusalsTotal` and its metric-table row MUST NOT exist: a refused page state is counted once, as a
             hydration drop.
```

One event, one counter. `qadi_effect_ui_page_state_refusals_total` counted the same refusal as `hydrationDroppedTotal`
would have, in a second place no reader looked at, so it is deleted and `[metric-table]` follows. `dropReasonOf` lives in
`PageState.ts` beside `PageStateRefusal`, not in `HydrationCounts.ts`: `PageState.ts` imports the counters, and the table
importing the refusal type back would be a cycle `pnpm circular` refuses. React's `PayloadRefusalReason` is
`Exclude<HydrationDropReasonOf<"payload">, "StaticPayload" | "PayloadWithFailure">`, stated once in `HydrationEvent.ts`,
because a React payload cannot receive those two (ADR-QD-183, amended by ADR-QD-240). The dock's hydration block watches
all eleven reasons ([BEH-QD-761](./28-devtools-screens.md)); a page state refused for any of the six refusals appears in
it.

The rule that holds the single writer is `effect-ui-hydration-counts` in `scripts/check-house-style.mjs`, with planted
self-tests in both directions.

Pinned by `packages/effect-ui/test/HydrationCounts.test.ts` (a page state that is not JSON counts one `MalformedPayload`
drop; each refusal is counted under its reason by one table and the table covers all six; a server-role seed counts one
dehydrated entry and a client-role one none; a re-check and a mismatch each move their own counter by one; a refusal read
under a host `MetricRegistry` still counts in the default one), `packages/effect-ui/test/PageState.test.ts` (each `Fresh`
reading counts one under its refusal's mapped reason and an adopted one counts none),
`packages/core/test/HydrationMetrics.test.ts` and `packages/core/test/HydrationMetrics.tst.ts` (the eleven reasons),
`packages/react/test/HydrationBuckets.test.ts` and `packages/react/test/HydrationConformance.test.ts` (React receives
every reason core states but those two), `packages/devtools/test/model/Hydration.test.ts` (eleven reasons are watched), and
`features/features/effect-ui-page-state/effect-ui-page-state.feature` ("Every page-state refusal is counted as a hydration
drop the dock reads": six refusals and one adoption read through `hydrationActivity`).

## Prototype outcomes

Each prototype runs before the code it decides. A prototype whose outcome is a fact about Effect is pinned in
`packages/effect-ui/test/v4-ui-smoke.test.ts`, the drift canary for the unstable API; a prototype whose outcome is a
binding rule is rewritten as a test through the real `decisionLayer` in the plan that builds that code, and its
prototype file is then deleted. The table is filled in as each prototype runs.

| Prototype | Question | Branches | Observed | Evidence | Branch taken | Date |
| --------- | -------- | -------- | -------- | -------- | ------------ | ---- |
| One resolver window per page | When a page mounts N `queryMany` keys and single entries in one render pass, do all their fetchers' requests reach one grouped resolver built with a 5 millisecond window and a batch size of 100? | Yes: `decisions` relies on request batching and a 200-row table issues two requests. No, because fetches start in separate ticks inside 5 ms: record the spread and, if a window of at most 10 ms holds them, take it and amend the number. No, because the cache serialises fetches: stop and ask the owner | A page of one `queryMany` over 150 keys and two single entries started 152 fetches in one render pass, all at the same host clock time (a spread of 0 ms), and every fetcher's request reached the one grouped resolver (`makeGrouped`, `setDelay("5 millis")`, `batchN(100)`) as two batches, of 100 and 52: the first ran when the hundredth request arrived, before the window elapsed, and the remaining 52 after the 5 ms window. An empty `queryMany` started no fetch and no batch. A mounted tree owns its cache, so its fetches are read from the root (`root.fetches()`, entries carrying `at`); `TestQuery.fetches` reads a standalone cache and stays empty under a mount. | `packages/effect-ui/test/DecisionBatcher.test.ts`: "200 rows for one subject and policy are two POSTs of 100", "no rows send no POST"; `packages/effect-ui/test/RemoteEvaluation.test.ts`: "three rows asked in one pass are one POST, each answered". The prototype's own file was retired once the batcher pinned the rule through the real layer. | Yes: `decisions` relies on request batching and a 200-row table issues two requests; the window stays 5 ms and no number is amended | 2026-12-03 |
| The Pending rule of `decisionAt` for `queryMany` | After a subject switch, what do `KeyedResults.get(args)` and each entry's result show for the new keys and for the old ones, and is `restore: false` accepted on a `queryMany` entry? | As read: `None` and `Initial` read `Pending`, anything else through `outcomeOf`. An old key's result survives under a new key: also read an entry whose arguments' subject differs from the current key as `Pending`. `restore: false` refused on `queryMany`: keep `queryMany` and prove no snapshot holds a decision some other way, as a recorded deviation | As read. `restore: false` is accepted on a `queryMany` entry (it compiles and mounts). With the subject read from a shared atom and three keys, the first render shows each key `Initial` and waiting; once they settle each is `Success`; after the subject changes the entries are the new subject's three keys, each `Initial` and waiting (the old keys' `Success` is not offered under them), and `KeyedResults.get` of an old key is `None`; when the new keys settle they read `Success`. The same holds when the switch lands while the old keys are still in flight. An old key's result never survives under a new key. | `packages/effect-ui/test/DecisionAt.test.ts`: "after SetSubject every row reads pending until the new answers land" (the prototype, `prototypes/QueryManySwitch.test.ts`, is retired; it ran against a bare `Query.Service` and its four assertions, `get(oldArgs)` is `None` and each new key is `Initial` and waiting, are what that test pins through the real layer); `packages/effect-ui/test/Asking.test.ts`: "a decisions entry is restore: false and carries no dropPrevious"; `packages/effect-ui/test/v4-ui-smoke.tst.ts`: "a queryMany entry takes restore: false and refuses dropPrevious, which only a query entry takes" | As read: `decisionAt` reads `None` and `Initial` as `Pending` and anything else through `outcomeOf`; `restore: false` stays on `queryMany`, no deviation. `dropPrevious` is a type error on a `queryMany` entry, so the binding never sets it | 2026-12-03 |
| The late-mounted gate against the startup re-check | On a hydrated client, what public edge marks adoption, does invalidating the query once after adoption flag every hydrated decision entry so one first watched later refetches, and does the entry read the seed with `waiting` while that refetch runs? | A public edge exists and invalidation holds: the client role invalidates once on that edge. Invalidation fails for late watchers: the client role also invalidates an entry on its first watch. The entry reads `Initial` instead of a waiting seed: accepted, the frame reads `Pending`. No public adoption edge: stop and ask the owner | The edge is public and invalidation holds. (i) An adopted instance's `init` Command (`$.set(model).run(command)`) starts once, after every hydrated instance logged `Mounted` with `adopted`, and with the fetch-free window already closed: the fetches its invalidation causes log `inWindow: false`. A Subscription started on mount does the same. An element's `onMount` runs while the window is still open, so an invalidation there is a fetch inside the window, which `Ssr.ssr` refuses. (ii) A by-query `Probe.invalidate()` on that edge refetched each of four watched hydrated entries once (trigger `invalidation`, stored). Issued while one entry had no watcher, it flagged that entry: when a row watched it again later, its first watch refetched once (trigger `watch`). Without the invalidation, the same entry read its seed unflagged and was not refetched. A gate mounted between adoption and the edge joins an entry's seed (no fetch of its own) and the edge's invalidation reaches it with the other watchers. (iii) While each of these refetches ran, the entry read `Success` with `waiting` set (the seed), never `Initial`, and the first frame after the edge already read waiting, so no frame shows an invalidated entry settled. Two facts the re-check reads: from adoption until the edge's invalidation commits, the seed reads `Success` without `waiting`, as the server's markup did; and a fetcher that settles in the tick that starts it can skip the waiting frame of the first entry (the batched resolver of BEH-QD-891 settles after its window). A `Tag` target also clears every shipped entry not yet decoded, so the mechanism invalidates by the query. | `packages/effect-ui/test/hydration/v4-ui-smoke.hydration.test.ts`: "an adopted query entry causes no client fetch inside the fetch-free window", "an init Command starts once, after every hydrated instance adopted, with the window closed", "a Subscription started on mount starts after every hydrated instance adopted, with the window closed", "an element's onMount runs inside the window, so an invalidation there is refused as a window fetch", "refetches each watched hydrated entry once, and each reads Success with waiting meanwhile", "reaches an entry first watched later: its first watch refetches", "without it, an entry first watched later reads its seed and is not refetched", "makes an entry first watched later read Success with waiting while it refetches, never Initial", "reaches a gate mounted between adoption and the edge, which reads the seed until then" | A public edge exists and invalidation holds: the client role invalidates once on that edge, by query and never by `Tag`, from an adopted instance's `init` Command or a Subscription started on mount; no first-watch listener is needed. `Initial` is not read, so no branch is accepted | 2026-12-03 |
| A `Redacted` in a Model against server-render adoption | Is a component that only reads a shared value whose schema holds `Schema.Redacted` deferred (built fresh on the client) the way a component whose own model or query schemas hold one is? | Readers are not deferred: `QadiSubject` keeps the redacted subject. Readers are deferred: the shared value becomes the key only, and the whole subject moves to a non-shared service read by `localEvaluation` alone, recorded as a deviation | Readers are not deferred. A page of a reader that lists in `reads` a read-only atom shared with `UiAtom.share` (its share `schema` holding `Schema.Option(Schema.Redacted(Schema.String))`), a control whose own Model schema is `Schema.Redacted(Schema.String)`, a reader of a query whose success schema is `Schema.Redacted(Schema.String)` and a reader of a plain query, run through `Renderer.prerender` under `TestHost` with the shared atom holding a redacted subject: `~deferred` listed the control and the Redacted-query reader and not the shared-value reader, which is in the state with its own Model (`0`) and rendered the shared value's key. The shared value is never in the state at all (a share's `schema` encodes a reader's message, not the page state), and the serialised state contained none of the three secret strings. `~query` held the plain query's entry only: the Redacted query's entry is left out, so its client fetches it. `UiAtom.share` of a read-only atom returns a `Shared` with `refresh` and no `set`. | `packages/effect-ui/test/v4-ui-smoke.test.ts`: "an instance whose own Model holds Schema.Redacted is deferred", "a reader of a shared value whose schema holds Schema.Redacted is not deferred", "the shared value's redacted subject is absent from the prerendered state", "a query whose success holds Schema.Redacted is left out of ~query, and its reader is deferred"; `packages/effect-ui/test/v4-ui-smoke.tst.ts`: "UiAtom.share of a read-only atom returns a Shared with no set, which a writable atom's Writable has" | Readers are not deferred: `QadiSubject` keeps the locked schema, a shared value of the key and the redacted subject; no deviation. No `Schema.Redacted` goes in any Model or query schema, because a Model or query holding one is deferred and a query holding one is not shipped | 2026-12-03 |
| Effect's hydrate-decode strictness | When the dehydrated query map holds an entry for another query that does not decode, or an instance path whose state does not decode, does the client skip it or throw? | Skips: `readPageState` validates the structural envelope and the binding's entries only. Throws or defects: it also refuses a payload whose other query tuples are not the dehydrated tuple shape | Nothing throws and nothing defects. A page of two query readers and a counter instance was server-rendered with `HtmlServer.renderToHtml`, its state altered, and hydrated over the server's markup with `HtmlHydrate.hydrateEffect`, the client's `Query.Problems` sink and log collecting what happened. (i) An entry of another query whose args do not decode (`{"n":"x"}` for a number) is reported `HydrationDecodeFailed` with part `args`; its reader is built fresh and fetches, and the page's other query keeps its adopted entry. (ii) An entry whose value does not decode is reported `HydrationDecodeFailed` with part `value`, with the same effects. (iii) A tuple that is not the dehydrated shape (a tag that is neither 0 nor 1, or a value that is not a list) is reported `HydrationMalformed`, and the whole `~query` is ignored, not just the entry: the page's other, valid entry is cold as well, so its reader is built fresh and fetches. An entry of a query the client never registers is never read, and so never reported. (iv) An instance path whose state does not decode is built fresh with no problem reported: its `init` runs and its `Mounted` entry says `adopted: false`, where the control, a state that decodes, is adopted over `init`'s value. | `packages/effect-ui/test/hydration/v4-ui-smoke.hydration.test.ts`: "a ~query entry of another query whose args do not decode is skipped as HydrationDecodeFailed", "a ~query entry of another query whose value does not decode is skipped as HydrationDecodeFailed", "a ~query value that is not the Dehydrated tuple shape is reported HydrationMalformed and ignored whole", "an instance path whose state does not decode is built fresh: its init runs" | Skips: `readPageState` validates the structural envelope and the binding's entries only, and does not refuse a payload for another query's tuples. A foreign malformed tuple costs availability, never safety: Effect ignores the whole `~query`, so every entry, a decision included, is fetched cold | 2026-12-03 |
| The headless invocation | Can a headless component defined with `Component.define` and no elements, ending in `parts` and placed by a consumer as `Can(h, { props, view })`, read its own queries and reads inside `parts`? | Yes: `Can` and `Cannot` are built as specified. No: they read through a bound child instead, recorded as a deviation | Yes. A headless component made with `Component.define` from `effect/ui` with no elements, ending in `parts`, holding one `query` entry of a bare query and a `reads` entry of a shared value, and placed by a consumer as `ProbeGate(h, { props: {}, view })`, hands its consumer's `view` a value built from `p.queries` and `p.reads`: under `TestHost`, once settled, the consumer's markup reads the query's answer and the shared value's key (`answer-a:k`). The component needs no `elements` and no `view` of its own, and its parts can read queries and shared values like any reader's `update` does. `Story.parts` builds the parts of a headless component from a model and props alone, but a component whose parts read shared state throws there without a Scene's record, so a test of `Can` or `Cannot` reads their parts through the consumer's mount, or through a Scene that gives the shared value. | `packages/effect-ui/test/v4-ui-smoke.test.ts`: "a headless component's parts read its own query and reads, and the consumer's view renders them", "Story parts build a headless component's parts from a model and props alone", "Story parts of a headless component that reads shared state throw without a Scene's record" | Yes: `Can` and `Cannot` are headless `define` components that read `p.queries` and `p.reads` in `parts`, built as specified; no deviation | 2026-12-03 |
