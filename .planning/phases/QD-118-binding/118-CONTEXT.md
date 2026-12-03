# Phase 118: Binding - Context

**Gathered:** 2026-12-03
**Status:** Ready for planning
**Mode:** smart discuss, every grey area decided autonomously (`/gsd-autonomous`; owner's standing rule: decide, prefer the complete option, record it)

<domain>
## Phase Boundary

A new public package, `@qadi/effect-ui`, binds Qadi to Effect UI (`effect/ui`, shipped in `effect@4.2.0`): the
subject as a shared, read-only state (`QadiSubject`, written only by `SetSubject`); a decision as an Effect UI
`Query` (`QadiDecision`) served by one layer (`decisionLayer`) that evaluates remotely through `@qadi/http`'s
`decisionsRoute` by default; the only two entry constructors (`decision`, `decisions`); pure readers that all go
through core's `outcomeOf` (`gate`, `isAllowed`, `decisionAt`, `visibleOf`, `isVisible`); headless `Can`/`Cannot`;
`RecheckDecisions`; and `readPageState`, the only parse of server page state. `@qadi/testing` gains `subjectState`.
Requirements EUI-01..EUI-13.

The phase's order is required by the roadmap: the spec first; then the scaffold and the import rule (gates 13
and 14 and the import rule green from the scaffold's first commit); then the five prototypes, which are the
phase's research and run before any code that depends on them; then the code in this order: subject, decision
query and layer, `decision`/`decisions`, readers, `Can`/`Cannot`, `RecheckDecisions`, `readPageState`; then the
docs.

The design is the owner's and is locked (`.planning/milestones/v1.15-CONTEXT.md`, approved 2026-12-02, API
draft 2 and findings F1-F24), as amended by `.planning/REQUIREMENTS.md` (EUI-01..13: `invalidates`, not
`reactivityKeys`, is the primary invalidation path; `reactivityKeys` is EUI-F1) and by Phases 116 and 117 (the
route path is `DECISIONS_ROUTE_PATH = "/__decide"`, not the context file's `/qadi/decisions`; a waiting seed reads
as its verdict only for its own `SubjectKey`, ADR-QD-228). Decisions below marked "(locked, milestone context)"
restate that design; nothing it settles is reopened, and the one place this context adds a parameter to a
locked signature is called out (D-36).

Not in this phase: the example app, its own server handler around `renderToHtml`, the `qadi_subject` cookie
handling in a browser and a server, `effect/ui/html` of any kind, and the `pnpm example` change (Phase 119).
`reactivityKeys` (EUI-F1) and `localEvaluation` hardening (EUI-F2) are deferred.

</domain>

<decisions>
## Implementation Decisions

### Spec first (EUI-01)
- **D-01 — The spec lands before any package code, in the phase's first plan.** `spec/behaviors/35-effect-ui.md`
  (new) with its `spec/behaviors/index.yaml` entry; BEH, INV, ADR and CCR ids reserved once with
  `node scripts/next-id.mjs` at the phase's start and used in order; no placeholder id anywhere
  (`[no-numbering-placeholder]`); documents revised through `scripts/spec-revise.mjs --date 2026-12-03`. The behaviour
  doc states every export's contract, the fail-closed rules, the prototype questions (D-10..D-16) with an empty outcome
  table that each prototype plan fills, and that a decisions allow is presentation, never enforcement.
- **D-02 — Two ADRs, both new (locked, milestone context):** (1) the binding ADR (package shape, import rule,
  query-not-guard model, one layer with a required role, remote evaluation by default, the readers' single read,
  `readPageState`); (2) the policy-reference keying ADR, which reverses the structural-policy keying decision for
  the Effect UI binding (refs `name#hash` in query args instead of policy trees; measured 114 B / ~0.6 µs against
  737 B / ~56 µs per key) and states why `@qadi/react` keeps structural keys. ADR-QD-001 and ADR-QD-099 get their
  dated amendment notes here (deferred from Phase 116): a new package, a new root-only entry point.
- **D-03 — Invariant evidence rows** for INV-QD-006, 011, 022, 028, 045 and 305, each pointing at the effect-ui test
  that holds it; new INV ids only for rules no existing invariant states (the reader's subject-key rule is
  INV-QD-463's, Phase 116, and gets an evidence row, not a new id). `spec/traceability.md` rows EUI-01..13 →
  BEH → test; `features/` gains `.feature` files tagged `@REQ-QD-NNN` for the subject switch, the gate table,
  the page-state refusal and the canary, with step definitions under `features/step-definitions/`.
- **D-04 — AGENTS.md gains an "Effect UI" section** (a new §, after §13) holding the binding's rules: imports
  (D-07), the only constructors (D-30), the readers' single read (D-36), `restore: false`, no `persist`, no
  `reactivityKeys`, the server role never ships a failure, no `Redacted` in a Model or query schema (D-17 outcome),
  never run the suite under `NODE_ENV=production` (`#ui/dev` flips off). §1 gains a one-line named-import exception
  for `effect/ui` and `effect/ui/testing`; §9's named-barrel list names `@qadi/effect-ui`; §16's `workspace:^`
  count goes from eight to nine. Rejected: folding the rules into §13 (React-specific and already long).
- **D-05 — Amendments to existing behaviour docs** in the same plan: `09-react.md` (a sibling binding exists;
  nothing in react changes), `19-hydration.md` (Effect UI page state and `readPageState` beside react's payload),
  `07-enforcement.md` (a decisions allow is presentation), the HTTP doc (the binding is `decisionsRoute`'s first
  client), and `spec/overview.md` rows for every new name (gate 13). Rejected: deferring the overview rows to the
  docs plan (gate 13 fails at the first export).

### Scaffold and import rule (EUI-02, EUI-03)
- **D-06 — The scaffold commit exports one real name** (`QadiSubject`'s `SubjectState` type and schema), so the
  named barrel, gate 13 (`scripts/check-api-surface.mjs`) and gate 14 (`scripts/check-package-install.mjs`) have
  something to check from the first commit. `packages/effect-ui/package.json`: `"version": "0.12.0"`,
  `"peerDependencies": { "effect": "catalog:peerUi" }`, `"dependencies": { "@qadi/core": "workspace:^" }`, dev
  `effect` from `catalog:` (never `catalog:peerUi` as a dev dependency: two copies of effect after 4.3), `exports`
  `{ ".": … }` only, no `./*`. Both project graphs (`tsconfig.json` and `tsconfig.build.json`, §16) and the
  `paths` entry; extends `tsconfig.base.json` like core, no DOM lib, no JSX. The root vitest config gains the
  package's project and a 90% coverage threshold. `.changeset/config.json`'s `fixed` group gains `@qadi/effect-ui`
  (`check-publish-status.mjs` `[fixed-group]`). `scripts/lib/extract-code-fences.mjs` `PACKAGE_PATHS` gains it so
  spec fences can import it. `stryker.effect-ui.mjs` joins the `mutation` chain in `package.json` (80% on
  `Reading.ts`, `PageState.ts`, `DecisionBatcher.ts`), with the DoD table prose that names the mutation configs.
  (locked, milestone context: peer `catalog:peerUi`, root-only named barrel)
- **D-07 — The import rule** is a new `scripts/check-house-style.mjs` rule (`effect-ui-imports`), with a planted
  self-test run every time like `named-barrel`'s. In `packages/effect-ui/src` it allows any `effect/<path>` that does
  not start with `effect/ui`, plus exactly `effect/ui` and `effect/ui/testing`; it refuses `effect/ui/html*`,
  `effect/ui/kit*`, `effect/ui/internal*` and any other `effect/ui/<Module>` deep path (resolvable only through the
  `./*` wildcard). In `packages/{core,http,react,testing}/src` it refuses every `effect/ui*` specifier. It reads
  specifiers from the syntax tree (static `import`, `export … from`, `import type`, and dynamic `import()`, where a
  non-literal specifier in effect-ui src fails), so a line break or a type-only import is no way round it. The
  rule engine's exact-path `files` matching gains a prefix form for this rule. The same rule refuses `runSync` in
  effect-ui src (P17). `effect/ui` is imported by name (`import { Query, Command, Component, UiAtom } from
  "effect/ui"`), the form the 4.2.0 guide uses everywhere; every other `effect/*` import stays a §1 namespace
  import. Rejected: namespace imports of `effect/ui` (contradicts every guide example and the locked context);
  deep `effect/ui/Query` paths (undocumented, wildcard-only).
- **D-08 — Test scope of the import rule.** Tests may import `effect/ui`, `effect/ui/testing` and `effect/*`; they
  do not import `effect/ui/html*` either, so the package's tests stay DOM-free (the canary renders with
  `Renderer.prerender` under `TestHost`, D-48). Rejected: allowing `effect/ui/html/testing` in tests (needs a DOM
  lib and blurs the package's boundary; the server-render tests through `renderToHtml` are Phase 119's).
- **D-09 — File layout (one module per concern):** `Subject.ts` (`SubjectState`, `QadiSubject`, `SetSubject`,
  `subjectInitialValue`, `qadiReads`), `DecisionQuery.ts` (`QadiDecision`), `DecisionBatcher.ts` (the grouped
  resolver), `Evaluation.ts` (`remoteEvaluation`, `localEvaluation`), `DecisionLayer.ts` (`decisionLayer`),
  `Asking.ts` (`decision`, `decisions`, `ProjectedResource`, `projectFor`), `Reading.ts` (`gate`, `isAllowed`,
  `decisionAt`, `visibleOf`, `isVisible`), `Gates.ts` (`Can`, `Cannot`), `Recheck.ts` (`RecheckDecisions`),
  `PageState.ts` (`readPageState`), `BindingMetrics.ts` (D-27). Barrel `src/index.ts` is a named barrel (§9) added to
  `NAMED_BARRELS`; `test/surface.test.ts` lists every value name.

### The five prototypes (EUI-04)
- **D-10 — Where they live: committed tests in the package, written before the code they decide.** One plan runs all
  five under `packages/effect-ui/test/prototypes/` against a bare `Query.Service`, a bare grouped resolver and
  `effect/ui/testing` (no binding code exists yet). Each outcome is written into `35-effect-ui.md`'s "Prototype
  outcomes" table (question, observed behaviour, evidence file and test name, the branch taken, date) in the same
  plan. A prototype whose outcome is a fact about Effect (c, d, e, and the headless invocation) becomes a pin in
  `packages/effect-ui/test/v4-ui-smoke.test.ts`, the drift canary for the unstable API. A prototype whose outcome
  is a binding rule (a, b) is rewritten in the plan that builds that code as a test through the real
  `decisionLayer`, and the prototype file is then deleted. Rejected: scratchpad spikes (they cannot run the
  package's real vitest/TestHost setup, and their evidence would not be reviewable); keeping prototype files
  after their pins exist (two tests for one fact).
- **D-11 — (a) One resolver window per page.** Question: when a page mounts N `queryMany` keys (and single entries)
  in one render pass, do all their fetchers' `Effect.request`s reach one `RequestResolver.makeGrouped` window built
  with `setDelay("5 millis")` and `batchN(100)`? Asserted with `TestQuery.fetches` and a request counter under
  `TestClock.adjust`. Branches: **yes** → `decisions()` relies on `Effect.request` batching, and the pin becomes
  "a 200-row table issues two requests" through the real layer (EUI-06). **No, because fetches start in separate
  ticks inside 5 ms** → widen nothing silently: record the measured spread, and if a window of at most 10 ms holds
  them, take it and amend the spec's number; **no, because the cache serialises fetches** → stop and ask the owner
  (one grouped resolver is locked; a page-level batch query would reopen the design). Pinned (roadmap).
- **D-12 — (b) `decisionAt`'s Pending rule for `queryMany`.** Question: after a subject switch, what do
  `KeyedResults.get(args)` and each `KeyedEntry.result` show for the new keys and for the old ones? Static reading
  (`Component.ts:2560-2582`): new keys open `Initial` waiting, `get` is `None` for args no longer returned. The
  prototype also confirms `restore: false` is accepted on a `queryMany` entry (`dropPrevious` is a type error there,
  `Component.ts:2443`). Branch **as read** → `decisionAt` (D-39) reads `None` and `Initial` as `Pending` and anything
  else through `outcomeOf`. Branch **an old key's result survives under a new key** → `decisionAt` additionally
  reads any entry whose args' subject differs from the current key as `Pending`. Branch **`restore: false` refused on
  `queryMany`** → `decisions()` keeps `queryMany` and the canary (D-48) proves no history snapshot holds a decision
  some other way, recorded as a spec deviation. Pinned (roadmap): "a `queryMany` subject switch reads `Pending` on
  every row".
- **D-13 — (c) The late-mounted gate against the startup re-check.** Question: on a hydrated client, (i) what
  public edge marks adoption (adopted instances do not run `init`; the window closes in `hydrateRun.ts`'s
  `checkAdopted`), (ii) does `QadiDecision.invalidate()` (by query, which registers the query and decodes its raw
  entries; never by `Tag`, which drops raw entries, `Query.ts:6427`) issued after adoption flag every hydrated
  decision entry so that one first watched later refetches, and (iii) while that refetch runs, does the entry read
  `Success(seed)` with `waiting: true` (so the keyed covered re-check shows the seed's verdict, no flash). The rule
  is fixed whatever the outcome: **every hydrated seed is re-checked on its first watch, and no frame reads a stale
  allow**. Mechanism by branch: **(i) has a public edge and (ii) holds** → the client role invalidates once on that
  edge; **(ii) fails for late watchers** → the client role also invalidates an entry on its first watch through a
  cache fetch/watch listener the layer installs; **(iii) shows `Initial` instead of a waiting seed** → accepted
  (the frame reads `Pending`, which is safe), recorded, and EXAPP-02's "first frame matches the seed" is checked
  against it in Phase 119. **No public adoption edge** → stop and ask the owner (the locked design needs one).
  Pinned in `v4-ui-smoke` (the Effect facts) and in the EUI-10 test (the rule).
- **D-14 — (d) A `Redacted` in a Model against server-render adoption.** `Renderer.ts:380-383` says an instance whose
  Model or query schemas hold `Schema.Redacted` is deferred (built fresh on the client, a server warning). The
  prototype answers the question the source does not: is a component that only *reads* a shared value whose
  share `schema` holds `Schema.Redacted` (as `QadiSubject`'s does) deferred too? Branch **readers are not
  deferred** → `QadiSubject` keeps the locked schema (redacted subject). Branch **readers are deferred** → every
  gate would lose its server render, so the shared value read by components becomes `{ key }` only (no subject),
  and the whole subject moves to a non-shared service read by `localEvaluation` alone; recorded as a deviation
  from the locked `SubjectState` shape in the spec and the report. Either way the binding puts no `Redacted` in
  any Model or query schema (AGENTS.md Effect UI section).
- **D-15 — (e) Effect's own hydrate-decode strictness.** Question: when `~query` holds an entry for some other query
  that does not decode (excess key, wrong type), or an instance path whose state does not decode, does the client
  skip it (`HydrationDecodeFailed` problem, path not adopted) or throw? Branch **skips** → `readPageState` validates
  the structural envelope and the qadi entries only (D-46). Branch **throws or defects** → `readPageState` also
  refuses a payload whose non-qadi `~query` tuples are not the `Dehydrated` tuple shape, so the client renders fresh
  instead of failing.
- **D-16 — The headless invocation is confirmed against the guide's `03_headless`:** a headless component defined
  with `Component.define` from `effect/ui` (no `elements`, so no `/html`) that ends in `parts`, placed by a consumer
  as `Can(h, { props, view: (can) => … })`, whose `parts` can read its own `p.queries` and `p.reads`. Pinned in
  `v4-ui-smoke`. If `parts` cannot read queries, `Can`/`Cannot` read through a bound child instead and the spec
  records it.

### Subject (EUI-05)
- **D-17 — `SubjectState` (locked, milestone context):** `{ key: SubjectKey; subject: Option<Redacted<AuthSubject>> }
  | undefined`, its schema `Schema.UndefinedOr(Schema.Struct({ key: SubjectKey, subject:
  Schema.Option(Schema.Redacted(AuthSubjectWire)) }))` built from core's `SubjectKey` and `AuthSubjectWire`.
  `undefined` is "not yet known" (every decision is disabled and reads `Pending`); logged out is core's `anonymous`
  subject with its own key, evaluated and denied. Subject to D-14's branch.
- **D-18 — `QadiSubject` is `UiAtom.share` over a read-only atom.** A module-private writable atom (`Atom.make<SubjectState>
  (undefined).pipe(Atom.keepAlive)`, a module-scope `const`, so not counted by `MODULE_STATE_BUDGET`) and a read-only
  projection of it are made once; `QadiSubject = UiAtom.share(readOnly, { name: "qadi/Subject", schema })`, so
  its type is `Shared<…>`, which has no `.set` (and no `qadi/Subject.set` Command exists). `Atom.keepAlive` because a
  share resets when its last reader unmounts. Rejected: sharing the writable atom (`share` would mint a public
  `.set` Command whose args are logged structurally, `UiAtom.ts:107-112`).
- **D-19 — `SetSubject` is a `Command.Service`** (`"qadi/SetSubject"`, args the `SubjectState` struct with the subject
  `Schema.Redacted`), whose `toLayer` captures `AtomRegistry` at layer build and writes the private atom. Rejected:
  `Command.make` (refused at the type level for a non-framework service, `Command.ts:1219-1221`). The key in
  `SetSubject`'s args is supplied by the caller (server: `subjectKeyOf`; browser: the `qadi_subject` cookie, read by
  the app, Phase 119); the binding never computes a key in the browser and never reads a key from page state or
  props (locked). `SetSubject.layer` is part of what `decisionLayer` provides (D-24).
- **D-20 — `subjectInitialValue(state)`** returns the `[atom, state]` pair for `AtomRegistry.layerOptions({
  initialValues })`, the app's one registry (per request on the server). **`qadiReads`** is `{ qadiSubject:
  QadiSubject }`, spread into a component's `reads`. Both locked; names fixed.
- **D-21 — Type pins (EUI-05):** `QadiSubject.set` does not exist (negative pin with a positive twin on a `share`d
  writable atom); `SetSubject.make` refuses an unredacted subject. Each negative pin gets its
  `NOT_CALLABLE_PIN_BUDGET` row and AGENTS.md §6 table row in this plan.

### Decision query and layer (EUI-06)
- **D-22 — `QadiDecision` (locked, milestone context, as amended):** `Query.Service<QadiDecision>()("qadi/Decision",
  { args: { subject: SubjectKey, policy: PolicyRefWire, resource: Schema.optionalKey(ResourceWire) }, success:
  ClientDecisionWire, error: DecisionUnavailable, staleTime: "5 minutes", idleTimeToLive: "1 minute",
  refetchInterval })`. No `persist`, no `reactivityKeys` (EUI-F1; the guide says pick one per query, and no
  `effect/ui` host provides `Reactivity`, so a declared key reports `ReactivityMissing`), no `tags`. No `Redacted`
  anywhere in args, success or error, so every entry dehydrates (`Query.ts:16-18`).
- **D-23 — `refetchInterval` is the function form:** `Success` → `"5 minutes"`; `Failure` of `DecisionUnavailable`
  `"Evaluation"` → `"5 seconds"`; `"UnknownPolicy"` → `undefined` (no poll: catalog drift heals only on a reload, so a
  poll is the retry storm EUI-06 forbids). The fetcher never retries (the cache never does either). Rejected: a
  constant interval (polls an unknown policy every 5 s forever).
- **D-24 — `decisionLayer(catalog, { role, evaluate, disclose? })`, `role: "server" | "client"` required (locked).** It
  provides `QadiDecision`'s fetcher, `SetSubject`'s layer and the client role's re-check (D-13's mechanism).
  `evaluate` is a value built by `remoteEvaluation({ url })` or `localEvaluation(services)`; there is no default
  value, but `remoteEvaluation` is the documented browser choice (locked: remote by default). `disclose` (default
  off) takes effect only in the server role and is documented as development-only: a disclosed trace goes into
  page state, which the canary (D-48) forbids in the default configuration.
- **D-25 — One fetcher, three guards, in order:** (1) the args' `subject` differs from the registry's current key →
  `Effect.interrupt` (a revert, stores nothing, `Query.ts:254`) and the mismatch is reported (D-27), never a
  `SubjectChanged` failure; (2) `catalog.resolve(ref)` is none → `DecisionUnavailable("UnknownPolicy")` without
  evaluating or sending; (3) evaluation. The server role turns every failure, typed or not, into an interrupt, so it
  never stores, dehydrates or ships a failure (locked); the client role stores the typed failure.
- **D-26 — `remoteEvaluation({ url })`** sends rows as `Effect.request`s to one grouped resolver per layer build
  (`RequestResolver.makeGrouped` keyed by the string `` `${subjectKey}|${policyRef}` ``, `setDelay("5 millis")`,
  `batchN(100)` = `DECISIONS_MAX_ROWS`, all in `DecisionBatcher.ts`, the only place that builds it). One batch is
  one `POST` of a `DecisionsRequest` through `effect/http/HttpClient` (`HttpClient.HttpClient` required; the app
  provides `FetchHttpClient.layer`); `url` defaults to nothing (required) and the docs show
  `DECISIONS_ROUTE_PATH`. The reply is read only through `decodeDecisionsAnswer`, whatever the status (Phase 117
  D-05). Every entry is completed on its own: a row matched by id → its decision or its `DecisionUnavailable`; a
  missing row, an undecodable reply, a non-`Answered` body, a transport failure or a 5xx → that entry's
  `DecisionUnavailable("Evaluation")`; an extra or duplicate row is ignored; a reply whose `subject` differs from the
  batch's key → every entry of the batch interrupts and is reported (D-25 (1)); `Refused` with `SubjectMismatch` →
  the same. No entry is ever left uncompleted (an uncompleted entry is a defect). Rejected: a resolver per call
  (never batches, P6a); positional matching (P6c).
- **D-27 — Reporting.** Seed re-checks and superseded seeds count on core's existing `hydrationRechecksTotal` and
  `hydrationMismatchesTotal` (read through their exports, ADR-QD-123); `decisionLayer`'s client role takes an
  optional `onSeedSuperseded(report)` reporter fired when a re-check's verdict differs from the seed's. Two new
  metrics, declared once in `BindingMetrics.ts` and given rows in `spec/behaviors/25-inspection.md`'s metric table:
  a counter of fetcher subject-key mismatches and a frequency of page-state refusals by reason (D-46). The
  comparison uses `currentDecision` on the peeked seed and on the new answer, so the binding holds **no raw
  decision read** and needs no `DECISION_READ_BUDGET` row.
- **D-28 — `localEvaluation(services)`** (opt-in, locked) evaluates with core's `decide` over the resolved policy and
  the services layer, with the whole subject from `QadiSubject` state; a state with no subject (`Option.none`) fails
  closed as `DecisionUnavailable("Evaluation")` without evaluating. Rows are not batched (no network). Its browser
  hardening (evaluator size, secure-context crypto) is EUI-F2.
- **D-29 — Review carry-overs from Phase 116, decided here because the client reader lives here.**
  **IN-02:** `encodeResourceWire`'s depth bound becomes the resource's own room inside the request envelope,
  `MAX_DECODE_DEPTH` minus the envelope depth at which a resource sits (`rows[]`, the row, `resource`: 3), stated once
  as a core constant beside `DECISIONS_MAX_ROWS` and reported as the refusal's `maxDepth`; so a resource that encodes
  on the client is never refused `TooDeep` by `answerDecisions`, which would refuse the whole batch. Rejected:
  documenting headroom only (one deep row would fail 99 others). `AuthSubjectWire` is unchanged: it crosses no
  envelope in this milestone. **IN-03:** `DecisionsAnswer`'s row schema decodes through a keyless arm (the
  `ClientDecisionWire` arms without `subjectKey`), so a reply row carrying a key is `Malformed` and the "remote
  answers are not covering seeds" rule (Phase 116) holds on the reading side too. Rejected: stripping the key in
  the binding (the contract would hold in one reader only). Both are core changes with a core changeset entry
  (extend the unreleased `.changeset/core-decisions-wire.md`); IN-02 changes an existing assertion (Owner approvals).

### `decision` / `decisions` (EUI-07)
- **D-30 — The only two entry constructors (locked):** `decision<Props, Model>(ref, { resource? })` returns a
  `query` entry `{ query: QadiDecision, args, restore: false, dropPrevious: true }`; `decisions<Props, Model>(ref, {
  resources })` returns a `queryMany` entry `{ queryMany: QadiDecision, args, restore: false }` (no `dropPrevious`,
  a type error there). `args` is built inside the constructor from `$.reads.qadiSubject` and nothing else; a
  `undefined` subject state disables the entry. The `$` parameter is typed so a component whose `reads` lacks
  `qadiSubject` does not compile.
- **D-31 — The resource is a `ProjectedResource`, never a full resource.** `projectFor(catalog, name, resource)`
  returns `Result<ProjectedResource, ResourceWireRefusal>`: core's `projectResource(resourceKeyProjection(policy),
  resource)` then `encodeResourceWire`, branded. `decision`'s `resource` and `decisions`' `resources` take
  `($) => ProjectedResource | undefined` and `($) => ReadonlyArray<ProjectedResource>`. So a `Date`, `bigint` or
  `NaN` is a typed refusal the caller handles before `args` (never a throw inside `args`, which fails the instance,
  P5b), and the full resource never reaches a key or page state (P5d). Rejected: projecting inside `args` (args see
  only `$`, not the catalog, and the ref alone cannot name the policy); accepting `Resource` (puts unprojected data
  in keys and page state).
- **D-53 — A projection is tied to the policy it was made for (decided autonomously, closing the gap D-31 leaves).**
  `projectFor(catalog, ref, resource)` takes the policy ref, not a name, and returns a `ProjectedResource` branded by that
  ref's policy name; `decision(ref, { resource })` and `decisions(ref, { resources })` accept only a projection branded
  for the same ref, so projecting for one policy and asking about another is a compile error (a type pin with its
  positive twin). Rejected: an unbranded projection (a caller can mix policies and the server evaluates a resource
  missing the keys the asked policy reads, which fails closed but silently mis-answers the UI).
- **D-32 — Type pins (EUI-07), each negative pin with its positive twin and budget row:** `decision` refuses a
  component without `reads.qadiSubject`; the resource parameter refuses a full `Resource`; `decisions` has no
  `dropPrevious`; args carry only `subject`, `policy` and `resource` (an exact-keys pin), nothing redacted.
- **D-33 — No other path builds a `QadiDecision` entry inside the package**; a test enumerates the package's
  exports and finds none that returns a `QadiDecision` entry but these two. A hand-written entry in an app is not
  covered by the binding's guarantees, and the docs say so.

### Readers (EUI-08)
- **D-34 — Five readers, all pure, all through `outcomeOf`/`currentDecision` (locked):** `gate`, `isAllowed`,
  `decisionAt`, `visibleOf`, `isVisible`. No reader touches `AsyncResult` fields; `DECISION_READ_BUDGET` stays as it
  is (core 2, `SeededQuestion.ts` 2, `SubjectPending.ts` 1) and refuses a raw read in `packages/effect-ui/src` by
  scope; its planted self-test gains an effect-ui plant to prove it.
- **D-35 — `gate(result, arms, subject)`** with `arms = { allowed, denied?, obligated?, pending?, failed? }`, each arm a
  function of its outcome's payload returning the caller's view value `V`; an omitted arm renders `undefined`.
  Table (locked): `Pending` and `Rechecking` → `pending`; `Failed` → `failed`, else `denied`, else nothing; `Denied`
  → `denied`; `Allowed` with any non-advisory obligation → `obligated`, else `denied` (an obligated allow is never
  shown as a plain allow); `Allowed` otherwise → `allowed`. `allowed` is required (type pin).
- **D-36 — Why a trailing `subject` parameter on every reader** (`gate(result, arms, subject)`, `isAllowed(result,
  subject)`, `visibleOf(result, subject)`, `isVisible(result, field, subject)`, `decisionAt(results, ref, row,
  subject)`, all taking the `SubjectState` from `reads`). Phase 116 made `outcomeOf(result, current?)` read a
  waiting seed as its verdict only when the seed's key equals `current`, and absent `current` as `Pending`
  (ADR-QD-228). A reader without the key would read every hydrated seed as `Pending` during the startup re-check,
  a visible flash, and would rest the stale-allow protection on the `dropPrevious` flag alone (P1a). Rejected:
  keyless readers (the flash); reading the key off the seed itself (tautological, removes the check).
  This adds a parameter to the locked reader signatures; it follows from the locked covered re-check and is
  flagged in the report.
- **D-37 — `isAllowed`** is `gate` with `allowed → true`, everything else `false` (an obligated allow is `false`).
  **`visibleOf`** returns the allowed decision's `visibleFields` or `undefined` for every other outcome;
  **`isVisible(result, field, subject)`** is `false` outside `Allowed`.
- **D-38 — `decisionAt(results, ref, row, subject)`** recomputes the row's args (`{ subject: subject.key, policy:
  ref, resource: row }`) and reads `results.get(args)`: `None`, `Initial`, or (D-12 branch) an entry under another
  key → `Pending`; otherwise `outcomeOf(entry.result, subject.key)`. An `undefined` subject state → `Pending`.
- **D-39 — Proofs (EUI-08):** a `gate` table test over every outcome × every arm present/absent, including obligated
  with and without the `obligated` arm and failed with and without `failed`/`denied`; a Play test recording every
  frame across `SetSubject(B)` with no `Allowed` frame for A's decision; the `queryMany` switch reading `Pending` on
  every row (D-12's pin); `DECISION_READ_BUDGET`'s plant.

### `Can` / `Cannot` (EUI-09)
- **D-40 — Headless components defined with `Component.define` (no `elements`), each owning one `decision()` query**,
  reading `qadiReads`, with props `{ policy: PolicyRefWire; resource?: ProjectedResource }` and no Model state of
  their own beyond what `define` requires (no `Redacted`, D-14). Their `parts` hand the consumer's `view` closure
  `{ result, subject, render }`, where `render` is `gate` bound to the result and subject. (locked: headless, own
  their query, the parent's view receives the result)
- **D-41 — `Cannot` is the inverse gate:** its `render` arms require `denied` and take optional `pending`/`failed`;
  an allow (obligated or not) renders nothing. A type pin shows `Cannot`'s `render` requires `denied`, and one that
  `Can`'s requires `allowed`, each with its positive twin and budget row.
- **D-42 — Proofs:** Scene tests through `Story.parts`/`Scene.make` with `.shared(QadiSubject, …)` and `.loaded(…)`
  for each outcome; a test that a `Can` needs no slot (slots are opaque and are not used).

### `RecheckDecisions` (EUI-10)
- **D-43 — `RecheckDecisions` is a `Command.Service`** (`"qadi/RecheckDecisions"`, no args) whose run does nothing but
  whose `invalidates` is `[QadiDecision]`, so issuing it re-checks every watched decision and flags the rest. The
  documented primary path is every mutation `Command.Service` listing `QadiDecision` in its own `invalidates`
  (locked, as amended by EUI-10); the docs show `Query.invalidatesEntry` as the cheap test that a mutation covers it.
- **D-44 — The client role's startup re-check** is D-13's mechanism; the test (EUI-10) mounts a gate after adoption,
  inside and after the fetch-free window, and asserts one re-check fetch per hydrated seed, a late gate included,
  and that `onSeedSuperseded` fires exactly when the verdict changed (and `hydrationMismatchesTotal` moves with it).

### `readPageState` (EUI-11)
- **D-45 — `readPageState(text)` is the only parse of page state (locked)**, through core's `untrustedDecoder`
  (`JSON.parse`, the depth guard, a strict decode), so `PageState.ts` holds no `UNTRUSTED_DECODE_BUDGET` token. It is
  an `Effect` that never fails and answers `PageStateReading = Adopt({ state }) | Fresh({ refusal, entries })`, where
  `state` is the decoded `Renderer.State` (branded `PageState`) and `entries` the number of decision entries
  discarded; a `Fresh` reading increments the refusal metric (D-27) by reason, so no caller can forget to report.
  Rejected: a bare `Result` with a separate report call (two steps, one forgettable).
- **D-46 — What it checks.** The whole text is depth-guarded (a 50 000-level payload is `TooDeep`, never a
  `RangeError`); `~static: true` is refused (`Static`, locked: a static payload hydrates with no window and unknown
  age); every `~query["qadi/Decision"]` tuple is decoded strictly: its `argsKey` text through `untrustedDecoder` as
  `QadiDecision`'s args, a tag-0 value through `decodeClientDecision`, the seed's `subjectKey` equal to the args'
  `subject`, all entries naming one subject key; a tag-1 (failure) decision entry is refused (the server role never
  ships one). Any disagreement refuses the **whole** payload (`ForeignSubject`, `Malformed`, `Failure`). Non-qadi
  content is checked per D-15's branch. Closed refusal union: `NotJson | TooDeep | Malformed | Static |
  ForeignSubject | Failure`, a `Data.TaggedEnum`. Rejected: dropping only the bad entry (a payload that mixes
  subjects has no safe reading, the INV-QD-170 rule react already applies); comparing with the cookie key here (a
  page for A under B's cookie already adopts nothing, because B's components ask with B's key; Phase 119 proves it).
- **D-47 — A refusal leads to a fresh client render:** the app passes no state to hydration on `Fresh`; the docs
  and the spec show the one-line branch. The binding does not call the hydrator (it lives in `effect/ui/html`).

### Docs, testing and release (EUI-12, EUI-13)
- **D-48 — The canary (EUI-12)** puts a sentinel string in a subject attribute and in a disclosed-trace leaf, renders
  a page with `Renderer.prerender` under `TestHost`, then runs a client mount through Play, and asserts the sentinel
  is absent from `JSON.stringify` of the page state, every `MessageLog` entry (`SetSubject`'s args are redacted),
  `history.state`/the Router's saved snapshots (`restore: false`), and every `AsyncResult` snapshot the cache emits.
  Default configuration (`disclose` off). A second case with `disclose` on asserts the trace *is* in page state, so
  the option's effect is pinned, not silent.
- **D-49 — `@qadi/testing` exports `subjectState({ key?, subject? })`** returning the structural `SubjectState`
  value (core types only; `@qadi/testing` gains no `@qadi/effect-ui` dependency and no `effect/ui` import, D-07);
  `packages/effect-ui/test/` pins `ReturnType<typeof subjectState>` equal to `SubjectState` with a positive
  tstyche equality pin (no negative pin, no budget row). Defaults mirror `makeSeededAllow`'s (fixed `nobody` subject,
  its key from a fixed digest string valid for `SubjectKey`'s pattern).
- **D-50 — `packages/effect-ui/test/v4-ui-smoke.test.ts`** pins every `effect/ui` behaviour the binding relies on
  (the prototype facts, D-10; `Query.Service` options used; `dropPrevious` refused on `queryMany`; Redacted
  dehydration omission; `UiAtom.share` of a read-only atom has no `set`) and one line asserting the installed
  `effect` version satisfies `pnpm-workspace.yaml`'s `peerUi` range, so a `latest` move past 4.2.x fails here
  until the range is widened (locked drift canary). Type-level facts go to `v4-ui-smoke.tst.ts`.
- **D-51 — Docs:** a website page (`apps/website/src/content/docs/docs/…/effect-ui.md`) and sidebar entry with
  compiled `typescript` fences (`check-website-doc-examples.mjs`), a README packages-table row, and an upgrade-guide
  section (`reference/upgrading.md`, topical heading) for the new package and the core IN-02/IN-03 changes. Fences
  that read a decision go through the readers; the raw-read fence trigger already covers `@qadi/effect-ui`
  (Phase 116).
- **D-52 — Changesets, no release:** `@qadi/effect-ui` (new package), `@qadi/testing` (`subjectState`), `@qadi/core`
  (extend the unreleased `core-decisions-wire.md` with IN-02 and IN-03). No version bump by hand, no publish, no
  version-packages PR. Gates 13 and 14 green at every plan; gate 14's consumer imports and calls one effect-ui name.

### Claude's Discretion
- The exact plan split inside the required order (one plan per code area is the default; the prototypes are one
  plan), as long as each budget, table and AGENTS.md row lands in the plan that first trips it and each plan ends
  with `pnpm check:pr` green; a full `pnpm check` (with mutation) runs before the phase closes.
- Internal names below the public surface, the wording of the behaviour doc and ADRs, and whether a fixture helper
  for a scripted remote endpoint lives in the test folder or in `@qadi/testing` (test folder unless a second
  package needs it).
- How `v4-ui-smoke` reads the installed version and the `peerUi` range (a small semver-tilde check in the test is
  fine; no new dependency).

### Owner approvals needed
Each item below changes an expectation or a pinned list that existed before this phase. **All nine approved by the owner
(AskUserQuestion, 2026-12-03: item 1 "Approve"; items 2–9 "Approve all" as new rows for a new package, no existing row
or assertion changed).** The owner also approved D-36's trailing `subject` parameter on every reader, a deliberate change
to the locked signatures (2026-12-03, "Add subject arg").
1. `packages/core/test/ResourceWire.test.ts:129-137` (IN-02, D-29): "nested exactly `MAX_DECODE_DEPTH` deep encodes" and
   "one level deeper is `TooDeep`" move to the new envelope-aware bound (`MAX_DECODE_DEPTH - 3`), including the
   asserted `maxDepth` and path length.
2. `scripts/check-house-style.mjs` `NAMED_BARRELS` gains `packages/effect-ui/src/index.ts` (D-09), and its planted
   self-test runs over it.
3. `scripts/check-house-style.mjs` `NOT_CALLABLE_PIN_BUDGET` and the AGENTS.md §6 table gain one row per new effect-ui
   type-test file with negative pins (D-21, D-32, D-41; counts measured on the written files).
4. `scripts/check-house-style.mjs` `DECISION_READ_BUDGET`'s planted self-test gains an effect-ui plant (D-34); the
   budget itself is unchanged.
5. `.changeset/config.json` `fixed` group and `scripts/check-publish-status.mjs` `[fixed-group]` gain `@qadi/effect-ui`
   (D-06).
6. `scripts/check-package-install.mjs`'s package list and consumer fixture, `scripts/check-api-surface.mjs`'s package
   list, and `scripts/lib/extract-code-fences.mjs` `PACKAGE_PATHS` gain the package (D-06, D-52).
7. `package.json`'s `mutation` script gains `stryker run stryker.effect-ui.mjs`, with the DoD table prose in
   `spec/process/definitions-of-done.md` that names the mutation configs (D-06).
8. `spec/behaviors/25-inspection.md`'s metric table gains two rows (`[metric-table]`, D-27).
9. AGENTS.md §1 (the named-import exception), §9 (named-barrel list) and §16 (`workspace:^` count eight → nine)
   (D-04).
IN-03 (D-29) is expected to change no existing assertion; if any goes red, stop and ask then.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `packages/core/src/DecisionsWire.ts`: `DecisionsRequest`, `DecisionsAnswer`, `decodeDecisionsAnswer`,
  `DECISIONS_ROUTE_PATH` (`"/__decide"`), `DECISIONS_MAX_ROWS` (100); the reader IN-03 touches is the answer's row
  schema (`:119-128`).
- `packages/core/src/DecisionOutcome.ts`: `outcomeOf(result, current?)`, `currentDecision(result, current?)`,
  `DecisionOutcome` (`Pending | Rechecking | Allowed | Denied | Failed`), `DecisionResult<E>`.
- `packages/core/src/PolicyCatalog.ts` (`definePolicies`, `PolicyCatalog.ref`/`resolve`, `PolicyRefWire`),
  `SubjectKey.ts` (`SubjectKey`, `subjectKeyOf`), `ResourceProjection.ts` (`resourceKeyProjection`,
  `projectResource`), `ResourceWire.ts` (`encodeResourceWire`, `ResourceWireRefusal`; the depth check at `:167`),
  `ClientDecisionWire.ts` (`decodeClientDecision`, `encodeClientDecision`, the keyed arms at `:66-104`),
  `AuthSubjectWire.ts`, `SeededDecision.ts` (`permits`, `isSeeded`), `AuthSubject.ts` (`anonymous`, `:124`),
  `Errors.ts` (`DecisionUnavailable`), `UntrustedDecode.ts` (`untrustedDecoder`, `MAX_DECODE_DEPTH`),
  `HydrationMetrics.ts` (`hydrationRechecksTotal`, `hydrationMismatchesTotal`), `Obligation.ts` (binding vs advisory).
- `packages/http/src/DecisionsRoute.ts`: the server end this binding calls (body is always a `DecisionsAnswer`).
- `packages/http/src/RemotePorts.ts`: the precedent for a client over `effect/http/HttpClient`.
- `packages/testing/src/SeededFixtures.ts`: `makeSeededAllow`/`makeSeededDeny`, the home and default style for
  `subjectState`.
- Installed `effect@4.2.0`: `effect/ui` `Query.ts` (`Service` `:472`, `RefetchInterval` `:120`, `invalidatesEntry`
  `:1629`, hydration window `:3195-3216`, `:6926-6990`), `Component.ts` (entry options `:3830-3842`, `KeyedResults`
  `:2580`, `define` `:4420`, headless docs `:1745-1810`), `Command.ts` (`Service` `:1529`, `UnsupportedServices`
  `:1219`), `UiAtom.ts` (`share` `:130`), `Renderer.ts` (`State` `:395`, deferral rule `:380`, `prerender` `:1046`);
  `effect/ui/testing` (`TestQuery.fetches`, `Story`, `Scene`, `Play`, `TestHost.layer`); `effect/RequestResolver`
  (`makeGrouped`, `setDelay`, `batchN`); guide `node_modules/effect/ai-docs/src/90_ui/03_headless/`.

### Established Patterns
- Core owns codecs and answers; bindings and http only carry bytes (ADR-QD-036, the `PortRemote`/`PortRoutes` precedent).
- `@qadi/react` as the sibling binding: `packages/react/src/QadiAtoms.ts`, `SubjectAtom.ts`, `HydrationEngine.ts`
  (one planner per side, `HYDRATION_SEAM_BUDGET`), `SeededQuestion.ts` (seed precedence and the mismatch report),
  `HydrationEvent.ts` (reporter shape `onSeedSuperseded` mirrors).
- Closed unions with `Match.tagsExhaustive` hoisted to module scope; `Data.TaggedEnum` refusals; module-scope `const`
  memo/atom objects; per-plan changesets; overview rows and `surface.test.ts` lines with every value name.
- Budgets checked in both directions with a planted self-test (`scripts/check-house-style.mjs`; `NAMED_BARRELS`
  `:2792`, `DECISION_READ_BUDGET` `:697`).

### Integration Points
- New: `packages/effect-ui/**`, `stryker.effect-ui.mjs`, `spec/behaviors/35-effect-ui.md`, two ADRs under
  `spec/decisions/`, website page.
- Edited: `tsconfig.json`, `tsconfig.build.json`, `vitest.config.ts`, `package.json` (`mutation`),
  `.changeset/config.json`, `scripts/check-house-style.mjs`, `scripts/check-package-install.mjs`,
  `scripts/check-api-surface.mjs`, `scripts/check-publish-status.mjs`, `scripts/lib/extract-code-fences.mjs`,
  `spec/behaviors/index.yaml`, `spec/overview.md`, `spec/traceability.md`, `spec/invariants.md`,
  `spec/behaviors/25-inspection.md`, AGENTS.md, `packages/core/src/{ResourceWire,DecisionsWire}.ts` (IN-02/03),
  `packages/testing/src/{SeededFixtures,index}.ts`, `apps/website/src/content/docs/docs/reference/upgrading.md`, README.

</code_context>

<specifics>
## Specific Ideas

- EUI-01: the spec, both ADRs and the AGENTS.md section are committed before the scaffold commit (commit order is
  the evidence).
- EUI-02: `pnpm spec:api` and `pnpm spec:package` green on the scaffold commit with one exported name.
- EUI-03: the import rule's planted self-test refuses `effect/ui/html`, `effect/ui/html/testing`, `effect/ui/kit`,
  `effect/ui/internal/x`, `effect/ui/Query`, a dynamic non-literal import in effect-ui src, and `effect/ui` in each of
  core, http, react and testing src; it accepts `effect/ui`, `effect/ui/testing`, `effect/Effect`,
  `effect/http/HttpClient`.
- EUI-04: five rows in `35-effect-ui.md`'s outcome table; (a) pinned with `TestQuery.fetches`, (b) pinned as the
  `queryMany` switch test.
- EUI-05: type pin that `QadiSubject.set` does not exist; MessageLog shows `SetSubject`'s subject as the redaction
  placeholder.
- EUI-06: through the real `decisionLayer` with a scripted endpoint: 200 rows → exactly two POSTs; one malformed,
  missing or failing row fails only its own entry and no entry is a defect; a reply under another key interrupts
  every entry of that batch, reports once per entry and causes no fetch loop (fetch count flat over a `TestClock`
  hour); a catalog swap gives one `UnknownPolicy` per entry and no further request over a `TestClock` hour; a
  failing server under the server role leaves no failure in the dehydrated cache.
- EUI-07: type pins for the missing `reads.qadiSubject`, the full-resource parameter, and the exact args keys.
- EUI-08: the `gate` table (every outcome × arm presence, obligated included); no `Allowed` frame after
  `SetSubject(B)`; every `queryMany` row `Pending` after the switch; the `DECISION_READ_BUDGET` plant.
- EUI-09: type pin that `Cannot`'s `render` requires `denied`.
- EUI-10: a gate mounted after adoption is re-checked; `onSeedSuperseded` fires only on a changed verdict;
  `RecheckDecisions` invalidates `QadiDecision` (`Query.invalidatesEntry`).
- EUI-11: a 50 000-level payload → `Fresh(TooDeep)`, no `RangeError`; one of 200 entries naming another key →
  `Fresh(ForeignSubject)` with `entries: 200`; `~static: true` → `Fresh(Static)`; each refusal moves the refusal
  metric by one for its reason.
- EUI-12: the canary (D-48) with a sentinel in a subject attribute and a trace leaf.
- EUI-13: `subjectState`'s type equality pin; `v4-ui-smoke` with the `peerUi` line; website page, README row, upgrade
  guide, changesets.

</specifics>

<deferred>
## Deferred Ideas

- EUI-F1: `reactivityKeys` as an opt-in alternative to `invalidates`.
- EUI-F2: `localEvaluation` hardening (browser evaluator size, secure-context crypto).
- Phase 119: the example app, its per-request handler around `renderToHtml`, the `qadi_subject` cookie (set,
  read, cleared), `Cache-Control`/`Vary` on seeded pages, the Vite client bundle, SSR adoption tests (no client fetch
  inside the window, a page for A under B's cookie adopts nothing), the forged-projection 403, the denied-article
  canary through `serializeState`, sign-out and back-after-switch Play/SSR tests, and `pnpm example`.
- `AuthSubjectWire`'s depth offset (the other half of IN-02): no envelope carries a subject in this milestone.
- Phase 117's open owner item (`RequestEnforcement.test.ts`'s caller table and `decisionsRoute`) stays with its own
  approval, not this phase.
- Devtools for Effect UI: the next milestone (`.planning/MILESTONE-CONTEXT.devtools.md`).
- Never built: route guards in the binding, `persist`, policy trees in args, `useCan`-style hooks, `/html` or `/kit`
  imports in the package.

</deferred>

### Owner decision during execution (2026-12-03, AskUserQuestion, "Root component (Recommended)")
- **D-13a — The adoption edge is a root component.** No public adoption edge is reachable from `decisionLayer` (a layer's
  build has no `Query.Cache` and runs before adoption; the only edges are an adopted instance's `init` Command and a
  mount Subscription, both component-issued — 118-15 checkpoint). The binding exports one headless component (working
  name `RecheckOnAdoption`) that the app places once under its root: on adoption, and only on a hydrated page, its
  `init` Command invalidates `QadiDecision` by query once. A fresh (non-hydrated) page issues no startup re-check fetch;
  one fetch per hydrated seed. `RecheckDecisions` stays the on-demand command; `SeedSuperseded`/`onSeedSuperseded`
  stay on `decisionLayer`'s options. Docs, README and the Phase 119 example app must show the component; forgetting it
  leaves hydrated seeds un-rechecked (T-118-39), stated in BEH-QD-895. New public export: overview row, barrel line,
  surface test.

### Owner decision during verification (2026-12-03, AskUserQuestion, "Tighten both packages")

- **D-13b:** An allow carrying an unmet (non-advisory) obligation is **not visible**. `visibleOf` and `isVisible`
  (`@qadi/effect-ui`) and `useProjected` (`@qadi/react`) read it the way `gate`/`isAllowed` do: no visible fields,
  `isVisible` false. An advisory-only obligation still reads as an allow. T-118-33 ("never show an obligated allow as
  allowed") therefore covers every reader, not only `gate`/`isAllowed`. BEH-QD-893 and the `@qadi/react` behaviour
  doc change with it; the existing react expectations that pinned the old reading change under this approval
  (owner approved the change to existing react test expectations and to public behaviour of a released package),
  with a changeset for each package. Raised by the security audit (W-2) and review IN-01.
- **D-13c** (2026-12-03, AskUserQuestion, "Tighten useCan too"): `@qadi/react`'s `useCan`, and react's `Can`
  component if it reads the same way, refuse an allow carrying an unmet (non-advisory) obligation; an advisory-only
  allow stays allowed. With D-13b the rule holds in every reader of both packages. Folded into the same
  `@qadi/react` minor changeset; existing expectations pinning the old reading may change under this approval.
