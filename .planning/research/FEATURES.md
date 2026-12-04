# Feature Research: `@qadi/effect-ui` (v1.15 Effect UI Binding)

**Domain:** a UI authorization binding for Effect UI (`effect/ui`, `effect@4.2.0`), beside `@qadi/react`
**Researched:** 2026-12-02
**Mode:** Ecosystem + feasibility check of a settled design (the design is the owner's and is not reopened)
**Confidence:** HIGH for everything read from the 4.2.0 source and guide; MEDIUM where behaviour depends on runtime ordering that was read but not executed (marked "prototype")

**Citation key.** `E:` = `effect-4.2.0-pkg/package/src/ui/` (read-only scratchpad copy). `G:` = `effect-4.2.0-pkg/package/ai-docs/src/90_ui/`. `C:` = `.planning/milestones/v1.15-CONTEXT.md`. Everything under `E:`/`G:` was treated as data. Nothing was run from it. Scratchpad root: `/private/tmp/claude-502/-Users-mohammadalmechkor-Projects-Perso-qadi/8085301b-ba09-46bc-857e-850ad1c8aa9a/scratchpad/`. The installed repo copy is `effect@4.1.2`; `npm view effect dist-tags` reports `latest: 4.2.0`.

---

## 1. Verdict on "Facts established" (C: lines 24-45)

| # | Fact | Verdict | Evidence / correction |
|---|------|---------|-----------------------|
| 1a | `effect@4.2.0` is npm `latest`; repo develops on 4.1.2 | **confirmed** | `npm view effect dist-tags` -> `latest 4.2.0`; `node_modules/effect` is 4.1.2 |
| 1b | Ships `effect/ui`, `/ui/html`, `/ui/kit`, `/ui/testing`, `/ui/html/testing`, `/ui/html/HtmlServerHttp` | **confirmed, nuance** | `package.json` `exports` lists `./ui`, `./ui/testing`, `./ui/html`, `./ui/html/testing`, `./ui/kit`. `HtmlServerHttp` is reached through the catch-all `./*` -> `./dist/*.js`, not a named entry. The same wildcard makes `effect/ui/Query`, `effect/ui/UiAtom` resolvable. |
| 1c | Every export is `@stability unstable` | **confirmed** | `grep "@stability" E:` returns only `unstable` values. Pin `peerUi: ~4.2.0` (a patch range) is the right guard. |
| 2a | Query key = canonical JSON of the encoded args (`Schema.toCodecJson`) | **confirmed** | `E:Query.ts:2410-2420` (`argsEncoder`), `2665-2676` (`canonical(encoded)`), `internal/queryCore.ts:432` |
| 2b | Re-keyed whenever the component's query context changes | **confirmed** | `args` reruns on Model, props, other results and `$.reads` change: `E:Component.ts:3814-3816` |
| 2c | Args ship in page state twice per entry | **confirmed** | the `~query` tuple is `[argsKey, tag, value, ts]` (`E:Query.ts:7040-7048`) and each instance snapshot references it as `[argsKey, 2]` (`E:Query.ts:3397-3410`). For `queryMany` it is once per key, twice. |
| 2d | Success/error/args need a real JSON encoding; a `declare` without one drops the entry with `EncodeFailed` | **confirmed** | `dehydrate` catch -> `EncodeFailed` (`E:Query.ts:7062-7075`, class at `1906`). The args side is stricter: calling the query *throws* if args do not encode or hold a non-JSON leaf (`E:Query.ts:398-399`, `2667-2682`). |
| 2e | Any `Schema.Redacted` in args/success/error drops the whole query from dehydration | **confirmed** | `holdsRedacted(args/success/error)` -> skip, no diagnostic: `E:Query.ts:7031-7037`; doc `17-20`, `3185-3188`. Component props/Models holding `Redacted` are also refused: `E:internal/stateCodec.ts:65-91`, `E:html/HtmlServer.ts:164-168`. |
| 2f | Typed failures dehydrate | **confirmed** | Failure branch of the tuple, `E:Query.ts:7050-7055`. `HtmlServer.ts:172-174`: state "includes every settled entry, including typed Failures and entries no view renders". This is why the design's "server role interrupts, never ships a failure" is needed. |
| 3a | On args change the last Success is kept with `waiting: true` unless `dropPrevious: true` | **confirmed, nuance** | `E:internal/queries.ts:140-176`; docs `E:Component.ts:2516, 4207-4212`. Only a *Success* is ever kept (`entry.dropPrevious \|\| result._tag !== "Success"` -> `Initial(waiting)`), so a previous Failure never carries over either way. |
| 3b | `dropPrevious` not available on `queryMany` | **confirmed** | type refuses it: `E:Component.ts:2443`. Harmless: a `queryMany` result never carries another key's value (see 4.4). |
| 3c | Results go into history snapshots unless `restore: false` | **confirmed, nuance** | `E:Component.ts:3837, 3959-3961, 4222-4226`. Nuance in the docs: with `restore: false` "Server page state still holds the result, and so can history if the user leaves before hydration decodes it". `restore: false` is not a leak guard for page state. |
| 3d | A watched stale entry refetches only on a trigger, never on age alone | **confirmed** | trigger list `E:Query.ts:1650-1662`, definition doc `375-379`; the zero-to-one rule `E:Query.ts:6095-6101` ("a joining watcher never refetches"). `isStale` is true for any Failure (`5388-5396`), but a Failure still waits for a trigger. |
| 3e | A fetcher that interrupts itself stores nothing (`Query.ts:254`) | **confirmed** | `E:Query.ts:254-258` (docs), `5878-5888` (`revert`: keeps previous state and freshness), `5921` ("such as by the fetcher itself: a revert, never a Failure"). Also re-arms the interval (`5886`). |
| 4a | Slots are optional but opaque | **confirmed** | `E:Component.ts:2245-2246` ("the view can't tell whether it did") |
| 4b | Headless children receive `queries` and `reads` | **confirmed, refined** | A headless component's own `parts` gets `p.queries` / `p.reads` (`E:Component.ts:3146-3152`, `QueryHelpers` `2234-2237`, `PartsContext.queries/shared` `1927-1940`). The *consumer's* `view` closure is the consumer's code and sees the consumer's own `h` (`1855-1858`). A headless child "keeps its own Model, update, Commands and Scope" (`1766-1770`). |
| 5a | `UiAtom.share(atom, { name, schema })`; `.set` args are logged structurally whatever the schema | **confirmed** | `E:UiAtom.ts:105-107, 213-219` |
| 5b | `Schema.Redacted` replaced by a placeholder in MessageLog | **confirmed** | `E:MessageLog.ts:1163-1164, 1180-1182`; the structural path replaces a `Redacted` *instance*: `2180` |
| 5c | Seed a registry with `AtomRegistry.layerOptions({ initialValues })`; one registry per app, per request on the server | **confirmed** | `E:reactivity/AtomRegistry.ts:174-190` (note: `../reactivity/` is `package/src/reactivity/`); `G:05_state/60_sharing-atoms.ts:71-77` ("On the server each request has its own registry"). The atom is kept only while a reader is mounted unless `Atom.keepAlive`: `E:UiAtom.ts:121-122`. See 4.1. |
| 6a | No route guards | **confirmed** | `Route.ts` knows only `redirect` (URL-template rewrites, ranked like routes, answered permanent). No guard/loader/beforeEnter concept in `Route.ts`/`Router.ts`. Route status is the app's (`E:html/HtmlServer.ts:176-181`). |
| 6b | Per-request services need an own handler around `HtmlServer.renderToHtml` | **confirmed** | `G:09_server/10_server-rendering.ts:57-59`; `E:html/HtmlServer.ts:127-130`. `layerHttp` sets no `Cache-Control` (grep finds no header handling in `HtmlServerHttp.ts`), so the design's `private, no-store` rule is entirely the app's job. |
| 7a | Testing: Story/Scene `given(model, queries, shared)`, `.shared(owner, value)`, `.loaded(name, value)` | **confirmed** | `E:testing/Steps.ts:383-420` (`given`), `451` (`shared`), `516-536` (`loaded`, `loadFailed`, `loadedMany`) |
| 7b | Play with `TestHost.layer()` and `TestClock` | **confirmed** | `G:10_testing/60_play.ts:28-60` |
| 7c | A required read with no value makes `given` throw | **confirmed, nuance** | A `UiAtom.share` key has "no owner to start and no default" -> `MissingShared` (`E:internal/story.ts:342, 421-436`). It is softened while a later `.shared` step could still supply it (`347-354`, `orMissing`) and thrown when a render needs it (`E:testing/Steps.ts:436-440`: "rendering throws and asks for a `shared` step"). Consequence: every Story/Scene of a component with `reads: qadiReads` must give `QadiSubject`, so `subjectState` in `@qadi/testing` is load-bearing. |
| 8 | Measured: 737 B / ~56 us per tree key, 114 B / ~0.6 us per ref, ~650 KB for 400 entries, ~120 KB min / ~39 KB gzip | **unverifiable here** | Owner's perf review; not derivable from the package. Consistency check passes: 400 x 737 B x 2 copies is about 590 KB before values, matching the "twice per entry" fact. |

### Net result of re-verification

No "Facts established" bullet is **wrong**. Four need a nuance that changes implementation: 3c (page state still holds `restore: false` results), 4b (where headless children read queries), 7c (`given` throws at render time, via `MissingShared`) and 1b (`HtmlServerHttp` is reachable only through the `./*` wildcard).

---

## 2. Design assumptions NOT in the facts list that the source contradicts or constrains

These are the findings the requirements step must absorb. None reopens an owner decision; each changes *how* a decision is built.

| # | Design statement (C:) | Finding | Severity | Evidence |
|---|-----------------------|---------|----------|----------|
| D1 | "The only write is the `SetSubject` Command with `Redacted` args", over a read-only atom | `Command.make` bodies may require only *framework* services (`Scope`, `Refs`, `Cache`, host marker). `AtomRegistry` is not one: a typed `Command.make` that yields it is rejected (`UnsupportedServices`, `E:Command.ts:1219-1221`, `336-363`). `UiAtom` itself gets away with an internal `as any` (`E:UiAtom.ts:524-534`). **Build `SetSubject` as a `Command.Service` whose `toLayer` captures `AtomRegistry` at layer build** (`E:Command.ts:17-22, 380`), writing a private writable atom, and share a read-only projection of it (`set` exists only on a writable atom: `UiAtom.ts:213`). Add `Atom.keepAlive` (`UiAtom.ts:121-122`), or the subject resets to the initial value when the last reader unmounts. | HIGH (type-level blocker for the literal design) | cited |
| D2 | `QadiDecision` has `reactivityKeys` per subject/resource id **and** mutations list it in `invalidates` | The guide says "Pick either `Reactivity.mutation` or `invalidates` per query to avoid redundant refetches" (`E:Command.ts:1476-1479`, `E:Query.ts:386-389`). Worse, no `effect/ui` host provides `Reactivity` (only `Query.ts`/`Command.ts` mention it); without it a query that declares `reactivityKeys` reports `ReactivityMissing` once and registers nothing (`E:Query.ts:1942-1949, 5216-5223`). So `reactivityKeys` is inert unless the app provides `Reactivity.layer`. **Primary path = `invalidates`; make `reactivityKeys` opt-in and documented as exclusive per query.** | MEDIUM | cited |
| D3 | "Client role invalidates once at startup so every hydrated seed is re-checked" | Mechanism is sound but timing-sensitive. Hydrated entries age from the *client's mount* (`E:Query.ts:6919-6922`) and sit in a fetch-free window where a watch does not fetch (`6095-6101`, `5397`), so without the invalidation a seed would be trusted for the whole 5 minute `staleTime`. `invalidateEntry` fetches a *watched* entry even inside the window (`6438-6464`), but entries not yet decoded by a registering query are raw and a by-query `invalidate` does not reach them (only a *tag* drops raw entries: `6428-6436`). **Fire the invalidation after the tree has adopted** (a root `init` Command starts "after the render that mounts the instance": `E:Command.ts:70-72`), or verify in the phase-118 prototype. Alternative primitive worth knowing: `renderToHtml({ static: true })` makes the client hydrate *every* entry stale and refetch once, with no fetch-free window (`E:html/HtmlServer.ts:150-155`); too broad (it also changes `Router.subscription` behaviour), so the targeted invalidation is the better design. | MEDIUM, prototype | cited |
| D4 | `decisionAt`'s "a waiting entry with other args reads Pending" for `queryMany` | For `queryMany` this case cannot occur: each key opens as its own stored result, or `Initial` waiting; `get(args)` is `None` for args the query no longer returns (`E:internal/queries.ts:181-204`; docs `E:Component.ts:2560-2582`). There is no kept-previous behaviour to guard. The Pending rule reduces to: `None` -> Pending, `Initial` -> Pending, otherwise `outcomeOf`. Prototype (b) can be answered statically; keep it as a one-test pin. | LOW (simplifies) | cited |
| D5 | `ResourceWire`/projected `resource` inside args | Query-key conflation is a **security-relevant** gotcha: a nested type that allows both `undefined` and `null` encodes both as `null`, so `{ page: undefined }` and `{ page: null }` are one entry and "the later call gets the data of the earlier one" (`E:Query.ts:411-418`). Only the args *struct's own* optional fields drop `undefined` (`405-410`). A policy leaf can answer differently for a missing attribute vs `null`. **`ResourceWire` must encode missing and `null` distinctly** (JSON-bounded record that omits `undefined`, never `NullOr` + optional), with a property test that `undefined`-vs-`null` resources never share a key. | HIGH | cited |
| D6 | Background refetch of a client-answered Success | `outcomeOf` reads any `waiting` result as `Rechecking` (ADR-QD-017, `packages/react/src/DecisionOutcome.ts`), and Effect UI marks a refetching entry `waiting: true` (`E:Query.ts:5399-5404`). With `refetchInterval` 5 min on success, a visibility/connectivity edge when stale, and every `invalidates`, an **allowed control collapses to the `pending` arm for the length of the fetch** (the covered re-check only protects a *server seed*). On failure the 5 s interval flickers `failed` -> `pending` -> `failed`. Not a bug versus `@qadi/react`, which behaves the same, but a visible UX cost that `gate`'s default `pending` arm should render without layout shift. Flag for the spec, not the design. | LOW-MEDIUM | cited |
| D7 | Effect import style | Repo rule (AGENTS.md 1): submodule namespace imports. The guide uses `import { Query } from "effect/ui"`. Both resolve (`./ui` entry, and `effect/ui/Query` via `./*`), and the import-list house rule should allow the `effect/ui/<Module>` form to stay consistent. | LOW | `package.json` exports |
| D8 | Keyed provide as a subject-switch backstop (optional) | `Component.provide(C, { key, layer })` with `Query.layer()` disposes the cache and gives a new empty one on key change, but remounts the whole subtree and interrupts commands (`E:Component.ts:5298-5316`). Heavier than `dropPrevious` + key-in-args, which already makes a subject switch read `Pending`. Not recommended; recorded so it is not rediscovered. | INFO | cited |

---

## 3. Feature groups: Effect UI primitive, expected behaviour, complexity, dependencies

Complexity: LOW / MEDIUM / HIGH for the binding work, not for Effect UI. "Core dep" and "HTTP dep" name the v1.15 additions each feature needs.

### G1. Subject — `QadiSubject`, `SetSubject`, `subjectInitialValue`, `qadiReads`

**Primitive.** `UiAtom.share(atom, { name, schema })` returns a `SharedKey` that components list in `reads`; no owner above, it reads the `AtomRegistry` in the reader's services and re-renders on change (`E:UiAtom.ts:63-125`). A reader's `$.reads` value is encoded into its `Update` through `schema`, so a schema holding `Schema.Redacted` logs a placeholder (`E:MessageLog.ts:1163-1182`). Page state does **not** carry shared atom values (`E:html/HtmlServer.ts:75-100`: Models, `~query`, `~reported`, `~static`, `~key`, `~props`), which is why the browser must seed its own registry from the cookie.

**Expected behaviour (testable).**
1. `subjectInitialValue(identity)` returns a pair `AtomRegistry.layerOptions({ initialValues: [pair] })` accepts (`AtomRegistry.ts:174-190`; `initialValueTarget` is followed at `~500-504`, so the pair's atom is the *writable base* atom).
2. A component with `reads: qadiReads` sees `h.reads.qadiSubject` / `$.reads.qadiSubject` as `SubjectState`.
3. Writing through `SetSubject` re-renders every reader and re-keys every `QadiDecision` entry (G2).
4. The MessageLog shows `{"~redacted": true}` for the subject in `SetSubject` args and in every reader's `Update` (`MessageLog.ts:2180`).
5. Logged out reads as `anonymous` (evaluated, denied), never as `undefined`. `undefined` only means "registry not yet seeded" and disables the query (`undefined` args disable: `G:04_data/10_component-queries.ts`, `E:internal/queries.ts:147`), which `outcomeOf` reads as `Pending`.

**Complexity: MEDIUM.** The Redacted schema and the writable-base/read-only-projection split are fiddly; see D1.
**Core dep:** `subjectKeyOf`, `AuthSubjectWire`. **HTTP dep:** none (the cookie is read by the example app / `decisionsRoute`'s session).
**Risks.** D1; a registry-per-render leak (one registry per app in the browser, one per request on the server, `G:05_state/60_sharing-atoms.ts:58-62, 71-77`).

### G2. Query — `QadiDecision` as `Query.Service`, `decision` / `decisions` entries

**Primitive.** `Query.Service<Self>()("qadi/Decision", { args, success, error, staleTime, idleTimeToLive, refetchInterval, reactivityKeys })` plus `toLayer` (`E:Query.ts:363-447`). A component lists it under `queries`; `query` for one entry (supports `dropPrevious`, `restore`, `debounce`, `onChange`) and `queryMany` for many keys (`E:Component.ts:3828-3846`; `G:04_data/10_component-queries.ts`). `refetchInterval` accepts a function of `(result, args)` (`E:Query.ts:5563-5575`), which makes "5 min on success / 5 s on failure" expressible. Constant intervals under 1000 ms are rejected at definition (`E:Query.ts:400-402`), so 5 s is legal.

**Expected behaviour (testable).**
1. Same `(subject key, policy ref, resource projection)` -> one cache entry and one fetch across all components; `queryMany` de-duplicates by key (`E:internal/queries.ts:211-232`), so a 200-row table with identical projections issues one fetch.
2. Subject key changes -> the `query` entry opens `Initial` waiting (never the previous subject's Success) because of `dropPrevious: true` (`internal/queries.ts:163`).
3. `decisions()` rows: a key with no settled result is `Initial` waiting; `get(args)` is `None` for args no longer returned (`Component.ts:2560-2582`).
4. A fetch interrupted because the registry key differs from the args key stores nothing and leaves the previous state and freshness (`Query.ts:5878-5888, 5921`); on the server the same mechanism means a failed evaluation is not shipped (`Query.ts:254-258`), and the page renders `Pending` while the client fetches after hydration (`E:html/HtmlServer.ts:121-129`).
5. Entries never persist (`persist` unset: "Without that Layer it does nothing", `Query.ts:383-385`) and never enter history (`restore: false`). Unwatched entries are collected after `idleTimeToLive: "1 minute"` (`Query.ts:379-380`).
6. `QadiDecision.peek(args)` reads a seed without fetching (`Query.ts:288-299`), which is the primitive `onSeedSuperseded` can compare against inside the fetcher; `QadiDecision.entry(args)` is the precise invalidation target.
7. Batched evaluation: the fetcher is built once per layer build (`Query.ts:393-396`, "an Effect that builds one"), so one `RequestResolver` per layer is natural. `RequestResolver.makeGrouped`, `setDelay`, `batchN`, `grouped` exist (`E:../RequestResolver.ts:324, 755, 1075, 1255`). Whether a page's fetch fibers land in one 5 ms window is the phase-118 prototype (a); `TestQuery.fetches` (`E:testing/TestQuery.ts:28`) records fetches and is the assertion tool.

**Complexity: HIGH** (schema, layer roles, batching, seeds).
**Core dep:** `definePolicies` + `PolicyRefWire`, `subjectKeyOf`, `resourceKeyProjection`, `decideEach`, `ClientDecisionWire`, `ResourceWire`. **HTTP dep:** `decisionsRoute` for `remoteEvaluation`.
**Risks.** D2, D3, D5, D6.

### G3. Reading — `gate`, `decisionAt`, `isAllowed`, `visibleOf`, `isVisible`

**Primitive.** None of Effect UI: these are pure functions over `AsyncResult` (`effect/reactivity/AsyncResult`) read through `outcomeOf`. Effect UI supplies the value as `h.queries.<name>` (single: an `AsyncResult`; many: a `KeyedResults` array with `get`), `AsyncResult.match` being the documented consumer (`G:04_data/10_component-queries.ts`).

**Expected behaviour (testable).**
1. `Initial` (waiting or disabled) -> `pending`; `waiting` Success/Failure -> `pending` (Rechecking); `Failure` -> `failed` arm, omitted -> `denied` -> nothing; `Success` Deny -> `denied`; Allow with non-advisory obligations -> `obligated`, else `denied` (C: line 99-102).
2. Covered re-check: a waiting Success whose value is a *server seed* reads as that seed's verdict; a waiting *client* answer reads `Rechecking`. Safe only because `dropPrevious` turns every args change into `Initial`; the only way to be `waiting` with a seed is the same-args startup invalidation (D3).
3. `decisionAt(results, ref, row)` recomputes the projected args for `row` and reads `results.get(args)`; see D4.
4. `outcomeOf` is the single reader. The existing `DECISION_READ_BUDGET` split in the context (phase 116) is what keeps that true.

**Complexity: MEDIUM.** The semantics are fixed by ADR-QD-017/093; the work is generics (`E` in `outcomeOf<E>`) and the `queryMany` lookup.
**Core dep:** the moved readers (`DecisionResult<E>`, `outcomeOf<E>`, `currentDecision`, `permits`, `isSeeded`), `resourceKeyProjection` (for `decisionAt`). **HTTP dep:** none.

### G4. Headless `Can` / `Cannot`

**Primitive.** A headless component: `Component.define({...}).make({ init, update, parts })`, called as `Can(h, { props, onEmit, view: (can) => ... })` (`E:Component.ts:1812-1862, 3138-3170`). It owns Model, `update`, Commands, Scope and, via `PartsHelper & QueryHelpers`, its own `queries` and `reads` (`3146-3152`); built from `effect/ui` only (neutral `Component.define`, not `Html.component`), so it works in every host and through `.logic(...)` sharing (`G:12_hosts/10_sharing-logic.ts`). Slots are opaque and a headless child "has no slots" (`Component.ts:1859-1861`), so the design's "headless children, not slots" is the correct primitive.

**Expected behaviour (testable).**
1. `Can(h, { props: { policy, resource? }, view: (can) => can.allowed(...) })` places the decision query as its own, keyed by `qadiSubject` and the policy ref; two `Can`s with equal questions share one entry.
2. A headless child re-renders whenever its consumer does ("the closure is part of the consumer's view", `Component.ts:1806-1810`). A hot parent should wrap `Can` in a small normal component, as the guide says.
3. `Cannot` requires `denied` (compile error without it), mirroring `@qadi/react`'s `Cannot` (failure renders nothing, never `children`).
4. A Scene of the consumer renders the child's parts but does **not** run the child's `update` (`G:10_testing/70_headless.ts:46-52`); query-state behaviour is therefore tested in a Play, parts alone with `Story.parts(Can, { props, model })`.
5. `Router.prefetch` does not walk into a headless closure's children, so their queries are not prefetched by route prefetch (`Component.ts:1808-1810`). Server render still fetches them (they are mounted instances).

**Complexity: MEDIUM-HIGH** (typing `queries`/`reads` through `parts`, plus the invocation confirmation the context already schedules in phase 118).
**Core dep:** G2 and G3. **HTTP dep:** none.

### G5. Re-check — `RecheckDecisions`, mutations listing `invalidates`

**Primitive.** `Command.Service<Self>()(key, { args, success, invalidates })`. `invalidates` takes args and returns `Query.Target[]` (a whole query, one `entry`, or a `Tag`), "applied on every exit of a started run" (`E:Command.ts:896-920`; `Query.ts:1488-1492`). `Command.make` has no `invalidates` (`Command.ts:24-25`), so every mutation that must refresh decisions is a `Command.Service`. `Command.afterRefetch` waits for the invalidated refetch before delivering the message (`Command.ts:2132-2145`), useful for "log in, then navigate once decisions are fresh".

**Expected behaviour (testable).**
1. `RecheckDecisions` issued -> every watched `QadiDecision` entry refetches; entries read `Rechecking` until the answer lands.
2. A mutation listing `QadiDecision` in `invalidates` triggers the same on success or failure (all exits).
3. Assertable without a runtime: `Query.invalidatesEntry({ invalidates }, QadiDecision, args)` is a pure function (`Query.ts:1629-1650`), so a "every mutation covers `QadiDecision`" test or house rule is cheap.
4. A tag target would also drop un-decoded raw hydrated entries (`Query.ts:6433`), a property worth knowing for the startup invalidation (D3).
5. `invalidate` on a per-request server cache does nothing and reports `InvalidateIgnored` (`Query.ts:6479-6496`): `RecheckDecisions` is a browser-only concern.

**Complexity: LOW-MEDIUM.**
**Core dep:** none beyond G2. **HTTP dep:** none.
**Risks.** D2, D6.

### G6. Page state — `readPageState`

**Primitive.** `HtmlServer.serializeState(state)` embeds, `HtmlHydrate.hydrate(App, props, container, state)` takes a typed `Renderer.State` the app produced with `JSON.parse` (`G:09_server/10_server-rendering.ts:43-47`, `20_hydration.ts:23`; `E:html/HtmlHydrate.ts:884-901`). `readPageState(text)` replaces that `JSON.parse`. Effect UI already defends the `~query` payload itself: a payload that is not tuple-shaped is ignored whole (`HydrationMalformed`, `Query.ts:1913-1920, 6937-6945`), an entry whose args or value fail to decode is cold (`HydrationDecodeFailed`, `1923-1937`), and `checkWire` rejects args that key differently once decoded (`Query.ts:7096-7110`). Qadi adds the depth guard, strict decode of `qadi/Decision` entries (the name is the `Query.Service` id, `Query.ts:2710`) and the single-subject-key rule.

**Expected behaviour (testable).**
1. Valid state -> `Renderer.State`. Not JSON, too deep, or malformed -> refusal -> a fresh client render, reported with a count (never an exception).
2. Every `qadi/Decision` entry's args key must carry the same subject key as the cookie-derived registry value; otherwise the whole decision payload is refused.
3. State holds every settled entry and is public: no `Redacted`, no trace (the `ClientDecisionWire` shape), `Cache-Control: private, no-store` on the page (the app's job: `HtmlServerHttp` sets no headers).

**Complexity: MEDIUM.** Reuses core's `untrustedDecoder` (AGENTS.md 7a); needs an `UNTRUSTED_DECODE_BUDGET` row.
**Core dep:** `untrustedDecoder`, `ClientDecisionWire`, `subjectKeyOf`. **HTTP dep:** none.

### G7. Testing fixtures — Story / Scene / Play

**Primitive.** `Story.make(C, props)` and `HtmlScene.make` run no effects: Commands wait on `resolve`, queries on `loaded`; `given(model, queries, shared)` replaces `init`'s state; `shared(owner, value)` supplies a shared key (`E:testing/Steps.ts:383-451, 516-536`). `Story.parts(Component, { props, model })` builds headless parts with no runtime (`G:10_testing/70_headless.ts:27-42`). A Play uses `TestHost.layer()` under the test layers with `Layer.provideMerge`, and `TestClock` (`G:10_testing/60_play.ts:34-60`). `QadiDecision.toLayer(fn)` fakes the query (`Query.ts:8-9`), `TestQuery` records fetches and controls host signals (`E:testing/TestQuery.ts`).

**Expected behaviour (testable).**
1. Every Story/Scene must supply `QadiSubject` (`MissingShared` otherwise, finding 7c): `subjectState(...)` in `@qadi/testing` returns the `SubjectState` for `.shared(QadiSubject, ...)` / `given(model, queries, [[QadiSubject, state]])`.
2. `makeSeededAllow` / `makeSeededDeny` build the `loaded("decision", ...)` values; `.loaded` writes at the args the query returns for the current Model and `reads`, so a policy ref change is followed automatically (`Steps.ts` `given` doc).
3. A `Rechecking` state needs a loaded-then-waiting entry: `keepPending` (`Steps.ts:613`) plus `loaded`; `Pending` is simply "not loaded".
4. SSR tests: `renderToHtml` per request with a per-request `AtomRegistry.layerOptions({ initialValues })`; hydration without a flash is a Play over `TestHost` with the server state fed to `readPageState`.

**Complexity: MEDIUM.**
**Core dep:** `makeSeeded*` build core's `SeededAllow`/`SeededDeny` (moved in 116). **HTTP dep:** none for unit levels; `decisionsRoute` for the example app's Play.

---

## 4. Feature Landscape for a UI authorization binding (versus `@qadi/react`)

`@qadi/react` surface (`packages/react/src/index.ts`): `makeQadiAtoms`, `QadiProvider`, `Can`/`Cannot`, hooks `useCan`/`useDecision`/`useDecisionSuspense`/`useQuestions`/`usePolicies`/`useProjected`/`useSubject`/`useInvalidate`/`useGateInstances`, `DecisionOutcome`/`outcomeOf`/`currentDecision`, `dehydrateDecisions`/`hydrateDecisions`, `SeededAllow`/`SeededDeny`/`isSeeded`/`permits`, `makeGateRegistry` and `useDevtoolsFeed`.

### Table stakes (a binding without these is not usable)

| Feature | Why expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Subject as app-level shared state (`QadiSubject`, `SetSubject`) | `QadiProvider`'s `subject` prop equivalent | MEDIUM | D1 (Command.Service, keepAlive) |
| Decision as a keyed, shared, cached query | React's atom per question | HIGH | G2 |
| `gate` (declarative) over the five outcomes | React's `Can`/`Cannot` arms; "a re-check is not a decision" | MEDIUM | G3 |
| Headless `Can`/`Cannot` | React's declarative guards; Effect UI has no components-as-markup | MEDIUM-HIGH | G4 |
| Fail-closed everywhere (failure is not a denial, pending/rechecking never allow) | INV-QD-006, ADR-QD-017 | MEDIUM | `outcomeOf<E>` in core |
| Server render with the trace withheld, browser re-check at mount | React's `dehydrateDecisions`/`hydrateDecisions` | HIGH | D3, G6, `ClientDecisionWire` |
| Re-check on authority change | React's `useInvalidate` | LOW-MEDIUM | G5 |
| Test fixtures | `@qadi/testing` parity | MEDIUM | G7 |

### Differentiators (beyond `@qadi/react`)

| Feature | Value | Complexity | Notes |
|---------|-------|------------|-------|
| Policy references (`name#hash`) in query keys | 114 B / ~0.6 us vs 737 B / ~56 us per key; page state stays small | MEDIUM | owner's perf review (unverifiable here); fail-closed on unknown name or hash |
| Remote evaluation by default (`decisionsRoute`) | No ~39 KB gzip evaluator in the browser, no subject attributes shipped | MEDIUM | `localEvaluation` opt-in, requires the whole subject else fails closed |
| `decisions()` over a `queryMany` with `decideEach` + 5 ms/100-row batching | A 200-row table is one request, per-row errors never fail the batch | HIGH | prototype (a) |
| Resource projection (`resourceKeyProjection`) in keys | Equal projections share an entry; unneeded attributes never ship | MEDIUM | D5 is the safety property |
| Subject key `id#digest` (HMAC when keyed) | Page state carries no subject attributes; entries must agree on one key | MEDIUM | `subjectKeyOf` |
| Redacted subject in logs (`Schema.Redacted` + `SetSubject`) | MessageLog/devtools never see attributes | MEDIUM | G1 |
| Host-neutral headless `Can`/`Cannot` | Works in Html and non-DOM hosts; testable as parts | MEDIUM | only `effect/ui` imported |
| Covered re-check (a seed reads as its own verdict while the browser re-checks) | No flash at hydration, still never trusts a stale allow | MEDIUM | needs `dropPrevious`; D3 |
| `obligated` arm | Allow with non-advisory obligations does not render as a plain allow | LOW | no React equivalent |
| Query-level observability for free (spans, `Problems`, `TestQuery.fetches`) | Devtools milestone can read decisions from the query layer | LOW | next milestone |

### Anti-features (do not build)

| Anti-feature | Why requested | Why problematic | Instead |
|--------------|---------------|-----------------|---------|
| Route guards in the binding | "Protect pages" | Effect UI has no guard concept (`Route.ts` redirects only); a client guard is presentation, not enforcement | `@qadi/http` `addGuardedRoute`/`guardApi` around `renderToHtml`; `decisionsRoute` is presentation only |
| `persist` for decisions | Faster reload | A persisted Success can outlive a revocation; stored authz is cache poisoning | `persist` unset, `restore: false`, `idleTimeToLive: "1 minute"` |
| Structural policies/resources in query args | Simplicity | 737 B + 56 us per key, args shipped twice, 650 KB per 400 entries | policy references + resource projection |
| `Schema.Redacted` in `QadiDecision` args/success/error | "Hide the subject" | Drops the whole query from dehydration (`Query.ts:7033-7036`), silently | `SubjectKey` in args; `Redacted` only in the shared atom and `SetSubject` |
| Letting the browser derive its own subject key from page state/props | Fewer cookies | Page state is public and author-controlled; keys must come from the session cookie | `qadi_subject` cookie; `readPageState` refuses disagreeing entries |
| A second reader of `AsyncResult` state | Convenience helpers | Re-introduces stale allows (`previousSuccess`, `waiting`) | everything through `outcomeOf` |
| `reactivityKeys` as the main invalidation path | Looks declarative | Inert without `Reactivity` (D2), redundant with `invalidates` | `invalidates` primary |
| Importing `effect/ui/html` or `/kit` into `@qadi/effect-ui` | DOM conveniences | Couples the binding to one host; breaks `.logic` sharing | headless components; import-list house rule |
| Hooks-style `useCan` equivalents | React parity | Effect UI is Elm-architecture; the read is `h.queries` in `view`, not a hook | `gate`/`decisionAt` on the query result |

### Parity gaps (React has it, the design omits it) - confirm intent

- `usePolicies`/`useQuestions` (grouped asks): covered by several `decision` entries, or one `queries` record; no gap.
- `useProjected` (field visibility): `visibleOf`/`isVisible` cover it.
- `useGateInstances`/`makeGateRegistry` (instrumentation): deliberately deferred to the devtools milestone (`C:` phase 6).
- `useDecisionSuspense`: no Effect UI equivalent; not needed.

---

## 5. Feature dependencies

```
Phase 115 Effect 4.2 + peerUi ───────────────────────────► everything below
Core moves (outcomeOf<E>, seeds) ──► G3 gate/decisionAt ──► G4 Can/Cannot
definePolicies ──► PolicyRefWire ──► G2 QadiDecision args ──► decision()/decisions()
subjectKeyOf ──► SubjectState ──► G1 QadiSubject ──► G2 (key in args) ──► G7 subjectState
resourceKeyProjection ──► G2 args, G3 decisionAt            (D5 is its safety property)
decideEach ──► decisionsRoute (HTTP) ──► remoteEvaluation ──► decisionLayer(client)
ClientDecisionWire ──► G2 success, G6 readPageState
untrustedDecoder (core) ──► G6 readPageState
G1 SetSubject (Command.Service, D1) ──► G5 RecheckDecisions (same Command family)
G2 + G6 ──► Example app (SSR, cookie, no-store, guarded route, 200-row table)
G7 fixtures depend on makeSeeded* in core and on G1/G2 names
```

- **`decisionsRoute` before the binding's remote path (phases 117 -> 118).** `localEvaluation` can be built and tested first; `remoteEvaluation` needs the endpoint.
- **`decideEach` before batching.** The grouped resolver's contract is per-row `Result`, so the batch shape is defined in core.
- **`ClientDecisionWire` before `QadiDecision`.** The success schema must exist, with a real JSON encoding, or dehydration drops the entry (fact 2d).
- **No feature depends on `@qadi/audit`/`devtools`** this milestone.

---

## 6. MVP definition

### Launch with (v1.15, as scoped)

- [ ] G1 Subject (D1 resolved as `Command.Service`)
- [ ] G2 `QadiDecision` + `decisionLayer` (server and client roles, remote default)
- [ ] G3 `gate`/`decisionAt`/`isAllowed`/`visibleOf`/`isVisible`
- [ ] G4 headless `Can`/`Cannot`
- [ ] G5 `RecheckDecisions` + `invalidates` convention
- [ ] G6 `readPageState`
- [ ] G7 `@qadi/testing` fixtures
- [ ] Example app (server render, cookie, no-store, guarded route, 200-row table, Play + SSR tests)

### Add after validation

- [ ] `reactivityKeys` documented opt-in path (D2), once a consumer provides `Reactivity`
- [ ] `localEvaluation` hardening (whole-subject requirement), once remote is proven
- [ ] Devtools for Effect UI (queued milestone)

### Defer

- Per-row `onSeedSuperseded` UI surfacing beyond the reporter; non-Html hosts beyond what `effect/ui` neutrality gives for free.

---

## 7. Where a requirements/roadmap step should put extra proof

1. **D1** as a phase-118 spec decision (`Command.Service` + captured registry + `keepAlive`), with a tstyche pin that a `Command.make` over `AtomRegistry` is refused.
2. **D3** as prototype (c) beside the two scheduled prototypes: when does the startup invalidation run relative to adoption, asserted with `TestQuery.fetches` in a Play.
3. **D5** as a property test: encode `undefined` vs `null` resources through `ResourceWire` and assert distinct query keys.
4. **D2** as a doc rule plus a one-line check that `QadiDecision` is not given both paths.
5. **D6** as a spec note on `gate`'s `pending` arm (no layout shift); no design change.

## Sources

- `E:` = `effect-4.2.0-pkg/package/src/ui/{Query,Command,Component,UiAtom,MessageLog,Route}.ts`, `internal/{queries,story,stateCodec,queryCore}.ts`, `html/{HtmlServer,HtmlHydrate,HtmlServerHttp}.ts`, `testing/{Steps,TestQuery}.ts`, `../reactivity/AtomRegistry.ts`, `../RequestResolver.ts`, `package.json` (HIGH: primary source, read directly)
- `G:` = `ai-docs/src/90_ui/{03_headless,04_data,05_state,09_server,10_testing,12_hosts}/**` (HIGH)
- `npm view effect dist-tags` (HIGH, 2026-12-02)
- `.planning/milestones/v1.15-CONTEXT.md`, `.planning/PROJECT.md`, `packages/react/src/{index,DecisionOutcome,hooks,components}.ts*` (HIGH: the repo)
- Not verified by running: runtime ordering (D3), resolver batching windows (prototype a), the measured byte/us figures (fact 8).
