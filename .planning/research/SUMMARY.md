# Project Research Summary

**Project:** Qadi, milestone v1.15 Effect UI Binding (`@qadi/effect-ui`)
**Domain:** Effect-native authorization library gaining a second UI binding (Effect UI, `effect/ui` in `effect@4.2.0`), plus core and HTTP additions and an example app
**Researched:** 2026-12-02
**Confidence:** HIGH (every repo fact and every `effect/ui` behaviour was read from source with file:line). MEDIUM for five runtime-ordering behaviours that no source read can settle; they are named as prototypes below.

Detail lives in `STACK.md`, `FEATURES.md`, `ARCHITECTURE.md` and `PITFALLS.md` in `.planning/research/`. The settled design is `.planning/milestones/v1.15-CONTEXT.md`. The research validates it and does not reopen it. Phases: **115** Effect 4.2, **116** Core, **117** HTTP, **118** Binding (`@qadi/effect-ui`), **119** Example app.

## Executive Summary

The settled design holds. No fact in the context file is wrong. Four need a nuance that changes how they are built: page state still holds `restore: false` results, headless children read queries through `parts`, `given` throws at render time on a missing shared key, and `HtmlServerHttp` is reachable only through the `./*` export wildcard. Effect UI is an Elm-architecture host with no guard concept, so Qadi's binding is a `Query.Service` (a decision), a shared atom (the subject), pure readers over `AsyncResult` (all through core's `outcomeOf`) and headless `Can`/`Cannot`. Core ships the wire codecs, projection and batching, so the browser never evaluates policies by default.

The recommended approach is the design as written, built bottom-up. Lift Effect to 4.2.0 (a lockfile move, no code change). Land the core moves and additions. Add `decisionsRoute`. Then build the binding spec-first, with five prototypes before the structures they affect, and finish with the example app. The research found no blocker but several things the design does not say. Most of it is implementation shape: `SetSubject` must be a `Command.Service`, `ResourceWire` must keep a missing field distinct from `null`, `invalidates` replaces `reactivityKeys` as the primary path, and core needs one more module (`DecisionsWire`) so `@qadi/http` stays an adapter.

The top risks are all variations of one failure: a stale or foreign allow becoming visible. There are four ways in:
- a seed from another subject promoted by the covered re-check (P1a);
- a failed re-check carrying `previousSuccess` (P1c);
- a late-mounted gate trusting a seed inside the fetch-free window (P7);
- a page or cache outliving a sign-out (P2e/P4).

The mitigations are structural: one constructor for decision entries, one reader (`outcomeOf`), subject-key checks on both the seed and the reply, per-request registries, and `Cache-Control: private, no-store`. Six decisions need the owner (below).

## Open decisions for the owner

Resolve 1-4 before Phase 116 planning, 5 before Phase 118, and 6 before Phase 117.

### 1. The `DecisionOutcome` name collision with core's sink type
- **Finding:** `packages/core/src/DecisionRecord.ts:59` already exports `DecisionOutcome = Decided | Failed`, the sink record's outcome, wire-coded in `SinkCodec.ts`. The `DecisionOutcome<E>` moving from react is an unrelated five-case enum with a value half. Two exports of one name from one barrel do not compile.
- **Options:**
  - (a) Rename the sink type to `EvaluationOutcome`.
  - (b) Rename the moved type, for example `GateOutcome`, and break the names the design already uses.
- **Recommendation: (a).** About 25 files (core src/bench/tests, devtools model and tests, one BDD step file), no behaviour change, one type-checked commit. Do it as Phase 116 plan 1 so every later move lands on a clean namespace. Rename the module-private `outcomeOf` in `SinkCodec.ts:186` in the same pass. Record it in the ADR that amends 017/093.

### 2. Covered re-check (F1) versus react's `awaitingSubject` (ADR-QD-218), and whether `outcomeOf` checks the subject key itself
- **Finding:** the covered re-check reads a waiting server seed as its own verdict. React has no `dropPrevious`. Its `awaitingSubject` (`DecisionOutcome.ts:155-156`) marks a settled result `waiting` while the registry still holds the previous subject. If that held value is the previous subject's `Success(SeededAllow)`, the new rule reads `Allowed` for one render. That is the ADR-QD-217/218 over-permission. Effect UI is safe only because `dropPrevious: true` is an optional flag. `decisions()` (a `queryMany`) cannot set the flag and is safe only because the subject is in every row's args.
- **Tests that go red by design (need owner approval to amend):**
  - `packages/react/test/DecisionOutcome.test.ts:267`;
  - `DecisionOutcome.test.ts:364-368`;
  - the table rows at `DecisionOutcome.test.ts:186-193`;
  - likely `HydrationConformance.test.ts`, `Hydration.lifetime.test.ts` and `QadiProvider.pending.test.tsx`.
- **Options:**
  - A. Rely on the `dropPrevious` entry flag; react's `awaitingSubject` drops the seed, mapping a `Success(seed)` to waiting-initial, which reads `Pending`.
  - B. The seed carries its subject key and `outcomeOf` reads a waiting seed as its verdict only when the key equals the current one. A mismatch reads `Pending`.
  - C. A plus B.
- **Recommendation: C.** One string comparison removes dependence on a flag the caller can omit (P1a, P1b, P7). It also makes the stale-key self-interrupt loop unreadable as `Allowed`. The seed needs the key as a field on the seed wire, decided in Phase 116 plan 3 together with the `ClientDecisionWire` allow-list. The amended property tests need one `AskUserQuestion` approval before editing. `awaitingSubject` and `subjectPending` stay in react.

### 3. The policy content hash
- **Finding (the research files conflict):**
  - ARCHITECTURE.md F-E: a sync 32-bit `Hash.string` over `canonicalKey` text, memoised in a `const WeakMap`.
  - PITFALLS.md P2f/P5c: SHA-256 from `effect/crypto`, truncated to at least 128 bits, over canonical encoded JSON.
- **Options:**
  - A. Sync 32-bit hash. `definePolicies` and `ref(name)` stay sync, as settled. The hash only detects client/server catalog drift and authenticates nothing: the server always resolves a ref to its own policy, and a mismatch fails closed.
  - B. A crypto digest via `effect/crypto`. This is collision-resistant, but `definePolicies` or its hashing becomes an `Effect` needing `Digest`. That contradicts the settled sync API, and `effect/crypto` is `@stability unstable`.
- **Recommendation: A.** Hash the canonical policy text, not object identity. Memoise per policy object. State in the spec that the hash is a drift detector and not a security boundary. `resolve` recomputes and compares, and fails closed on an unknown name or a mismatch. Take B only if the hash should carry a security claim. `subjectKeyOf` is separate: it is an Effect in both files (HMAC via `effect/crypto`, computed once where the identity enters and stored in `QadiSubject` state).

### 4. Where `subjectsEqual` lives
- **Finding (the research files conflict):** ARCHITECTURE.md keeps it in react (`SubjectAtom.ts:97`), used only by `subjectPending` and `awaitingSubject`, which stay. PITFALLS.md P12.13 warns the moved `outcomeOf` would otherwise import react or create a cycle.
- **Options:**
  - (a) Leave it in react.
  - (b) Move it to core beside `AuthSubject`.
  - (c) Re-derive an equality in core.
- **Recommendation: (a).** Once the seed carries a key (decision 2), `outcomeOf` compares `SubjectKey` strings and never needs it. Run `pnpm circular` first in Phase 116 plan 3. Choose (b) only if decision 2 lands as A and something in core still needs subject equality.

### 5. The import form for `effect/ui`
- **Finding:** AGENTS.md §1 says namespace imports. The `no-barrel-effect-import` rule matches only the exact string `"effect"`, so `from "effect/ui"` passes. The 4.2.0 guide's 64 imports are all named barrel imports. Deep paths such as `effect/ui/Query` resolve only through the `./*` wildcard and are undocumented.
- **Options:**
  - (a) The named barrel import.
  - (b) A namespace import per §1.
- **Recommendation: (a).** It matches the guide and the context file. Encode it in the spec and the import-list rule together. The rule should allow ordinary `effect/<Module>` imports, `effect/ui` and `effect/ui/testing`. It should forbid `effect/ui/html*`, `effect/ui/kit*`, `effect/ui/internal*` and any `effect/ui/<Module>` deep path. The rule engine matches `files` by exact path (`check-house-style.mjs:1631`), so it needs a prefix form and a planted self-test. Add a one-line exception note to AGENTS.md §1.

### 6. `decisionsRoute` registration
- **Finding:** `decisionsRoute(catalog)` is presentation-only with no edge policy, the same mode as `portRoutesUnguarded`. `unguardedRoutes` requires a `reason` and logs a once-only "serving unguarded" warning, which the settled signature lacks.
- **Options:**
  - (a) `HttpRouter.add` directly, wrapped in `enforceSubject`.
  - (b) Go through `unguardedRoutes` and add a `reason`.
- **Recommendation: (a).** State in the behaviour doc and AGENTS.md that the route is presentation-only by design, so nobody gates a mutation on its answer. Set `Cache-Control: private, no-store` and `Vary: Cookie` on every response, errors included. Register nothing in `PermissionRegistry`.

## Design corrections absorbed without a decision

These are facts that force an implementation shape the owner already implied.

| Correction | What forces it | Resulting shape | Phase |
|---|---|---|---|
| `SetSubject` is a `Command.Service` (D1) | `Command.make` bodies may require only framework services. `AtomRegistry` is not one (`UnsupportedServices`, `Command.ts:1219-1221`). | `Command.Service` whose `toLayer` captures `AtomRegistry` at layer build, writing a private writable atom. Share a read-only projection. Use `Atom.keepAlive` or the subject resets when the last reader unmounts. Add a tstyche pin that `QadiSubject.set` does not exist (P18). | 118 |
| `ResourceWire` keeps missing distinct from `null` (D5) | A nested type admitting both `undefined` and `null` encodes both as `null`, so two resources share one Query key (`Query.ts:411-418`). A policy leaf can answer differently for each. | JSON-bounded record that omits `undefined`, never `NullOr` plus optional. `-0` maps to `0`. Non-finite numbers and non-JSON leaves give a typed `Result`, never a throw inside `args`. Property test that `undefined` and `null` resources never share a key. | 116 |
| `invalidates` over `reactivityKeys` (D2) | The guide says to pick one per query. No `effect/ui` host provides `Reactivity`, so a query declaring `reactivityKeys` reports `ReactivityMissing` once and registers nothing. | `invalidates` is the primary path on every mutation `Command.Service`. `reactivityKeys` is opt-in and exclusive per query. `Query.invalidatesEntry` is pure, so "every mutation covers `QadiDecision`" is cheap to assert. | 118 |
| Startup invalidation timing, and prototypes (c), (d), (e) (D3, P7, P3e, P2c) | A hydrated entry sits in a fetch-free window. A by-query `invalidate` does not reach undecoded raw entries (only a tag does). `closeWindow` does not refetch stale hydrated entries, so a gate first watched inside the window shows its seed as settled. | Fire the invalidation after the tree has adopted (a root `init` Command). Re-check on first watch, or hydrate decision entries as static. Prototype (c): late-mounted gate inside the window. (d): a `Redacted` in a component Model. (e): strictness of Effect's own hydrate decode. The third, fourth and fifth prototypes join (a) and (b), all in Phase 118. | 118 |
| Explicit 5 ms batch window and per-row completion (P6) | `makeGrouped` defaults to `Effect.yieldNow`, not a window. A batch completes every entry with the same failing exit. An uncompleted entry becomes a defect that fails the instance. | `setDelay("5 millis")` and `batchN(100)` in the one place that builds the resolver. String group key `subjectKey\|policyRef`. One resolver per layer. Every entry completed with `Exit.succeed` or a typed `DecisionUnavailable`. Rows matched by explicit id and decoded one by one. Tests use `TestClock.adjust`. | 118 (reply shape in 117) |
| `Redacted` args drop the server-rendered seeds (P3b) | Any `Schema.Redacted` in args, success or error drops the whole query from dehydration with no diagnostic. | Args carry only the `SubjectKey`. The subject for `localEvaluation` comes from `reads` or a service. SSR tests assert entry counts, not "the page rendered". A shared problem collector fails on `EncodeFailed`, `HydrationDecodeFailed` and `HydrationMalformed`. | 118, 119 |
| New core `DecisionsWire` envelope (F-D) | The design lists three codecs but not the batch request/reply, the refusal union or the route path. Without them `@qadi/http` stops being an adapter (ADR-QD-036, the `PortRoutes.ts` precedent). | A fourth core module: request, reply, closed refusal union, `DECISIONS_ROUTE_PATH`, plus `answerDecisions(catalog)(body)` that never fails. `decisionsRoute` and `remoteEvaluation` are the two adapters, and effect-ui does not depend on `@qadi/http`. Replies carry the evaluated subject key (P2g). | 116, 117 |
| `VERDICTS`/`entryAgrees` move (F-C) | `HydrationEngine.ts:343-386,479,497` holds the verdict-to-seed table and the INV-QD-170 agreement rule. Without extraction, effect-ui writes a second copy. | Extract to core `SeededDecision.ts` (or `ClientDecisionWire.ts`). React's engine and effect-ui both call it. `AllowSeedFields`, `DenySeedFields`, `ALLOW_WITHHELD` and `DENY_WITHHELD` become core public names (barrel line, overview row and surface line each). `ClientDecisionWire` is built from an allow-list `pick`. A test fails when a `DecisionWire` field is neither picked nor listed as withheld (P3c). | 116 |
| `.changeset` `fixed` group | `check-publish-status.mjs` `[fixed-group]` requires every public package in `fixed`. A new package starts at `0.12.0`. | Add `@qadi/effect-ui` to `.changeset/config.json` `fixed`. One changeset per touched package (core, react **Breaking.**, http, testing, effect-ui). Add an upgrade-guide section with compiled before/after fences. | 116, 118 |
| `SCHEMA_ERROR_BUDGET` in `Errors.ts` (P12.3) | The budget is `{ "packages/core/src/Errors.ts": 12 }` and `[schema-error-table]` reads classes declared there. A 13th declared in effect-ui is uncounted. | Declare `DecisionUnavailable` (`"Evaluation" \| "UnknownPolicy"`) in core `Errors.ts`. Budget goes 12 to 13. Update the AGENTS.md §4 table row and the "Twelve" prose together. | 116 |
| `peerUi` drift and its canary | `effect: latest` in `catalog:` and `peerUi: ~4.2.0` are independent. When 4.3.0 ships, dev installs move while the peer range stays `~4.2`. Nothing in `pnpm check` compares them, and a second definition of "done" is forbidden (§15). | `packages/effect-ui/test/v4-ui-smoke.test.ts` pins every `effect/ui` behaviour used, plus one line asserting the installed `effect` satisfies `peerUi`. The catalog comment says widening it is part of any `latest` move past 4.2.x. No `catalog:peerUi` dev dependency, which would give two effect copies after 4.3. | 115 (skeleton), 118 |
| The 4.2.0 move is lockfile-only | `catalog:` is `latest` and npm `latest` is already 4.2.0. Writing a literal `4.2.0` would break the no-pin rule (CCR-QD-384). Zero export removals across about 80 imported modules. A scratch copy on 4.2.0 passed 8694 tests, 512 type tests, 570 BDD tests and 126 doc fences. | `pnpm update -r --no-save effect @effect/vitest @effect/platform-node @effect/atom-react`. `--no-save` is mandatory or pnpm rewrites the catalog. Only the `peerUi` catalog is added to `pnpm-workspace.yaml`. The expected diff is `pnpm-lock.yaml` only. Record a CCR row (precedent CCR-QD-383), no changeset. | 115 |

Smaller shapes to carry through:
- `SubjectState` in `@qadi/testing` returns the structural object, with a tstyche equality pin in effect-ui (F-F).
- `Hydration.tst.ts` splits and its negative-pin budget row moves to core (F-G).
- The example gate becomes one `pnpm --filter A --filter B check` command so the DoD table is not renumbered.
- `Cookies.cookies[name]` is gone in 4.2.0; use `Cookies.get` or `Cookies.getValue`.
- Never run the effect-ui suite with `NODE_ENV=production`, because `#ui/dev` flips off.

## Key Findings

### Recommended Stack
No new dependency anywhere. `effect/ui` ships inside `effect@4.2.0`; `@effect/ui` does not exist on npm. `effect/ui` and `effect/ui/testing` are DOM-free. `@qadi/effect-ui` extends `tsconfig.base.json` like core, with no DOM lib, no JSX and not `react-base`. The named catalog `peerUi: ~4.2.0` works on pnpm 10.17.1 and expands verbatim at pack time. Gate 14's `UNRESOLVED` prefix match already catches an unexpanded `catalog:peerUi`.

**Core technologies:**
- `effect` 4.2.0 (dev, `catalog:` = `latest`): the only version with `effect/ui`.
- `effect` `~4.2.0` (peer of `@qadi/effect-ui` only, `catalog:peerUi`): tilde because every `effect/ui` export is unstable.
- `effect` `^4.0.0` (peer of the nine existing packages, `catalog:peer`): unchanged.
- `@effect/vitest`, `@effect/atom-react`, `@effect/platform-node` 4.2.0: require `effect ^4.2.0`, so all four move together.
- `effect/crypto` (`Mac.hmacSha256`, `Digest.sha256`, `WebCrypto`): runtime-neutral HMAC for `SubjectKey`, with no `node:crypto`. It is unstable, so pin it in `v4-api-smoke`.
- Leave `@effect/tsgo`, `vitest` and `fast-check` alone.

### Expected Features
**Must have (table stakes):**
- Subject as shared state (`QadiSubject`, `SetSubject`, `subjectInitialValue`, `qadiReads`).
- Keyed, cached decision query (`QadiDecision`, `decision`, `decisions`).
- `gate`, `decisionAt`, `isAllowed`, `visibleOf` and `isVisible`, all through `outcomeOf`.
- Headless `Can`/`Cannot`.
- `RecheckDecisions` and `invalidates`.
- `readPageState`.
- `@qadi/testing` fixtures (`makeSeededAllow`, `makeSeededDeny`, `subjectState`).
- Fail-closed everywhere, and server render with the trace withheld.

**Should have (differentiators):**
- Policy references (114 B and about 0.6 µs per key, against 737 B and 56 µs for a tree).
- Remote evaluation by default (no 39 KB gzip evaluator in the browser).
- `decisions()` over `queryMany` with `decideEach` and 5 ms/100-row batching.
- Resource projection in keys.
- Subject key `id#digest` (HMAC when keyed).
- Redacted subject in logs.
- Covered re-check, so there is no hydration flash.
- `obligated` arm.

**Defer:**
- `reactivityKeys` opt-in path.
- `localEvaluation` hardening.
- Devtools for Effect UI (next milestone).
- Never build: route guards in the binding, `persist`, structural policies in args, `reactivityKeys` as the main path, hooks-style `useCan`, `/html` or `/kit` imports in the package.

### Architecture Approach
Core is the hub. It owns codecs and answering logic, and adapters only carry bytes (the `PortRemote`/`PortRoutes` precedent).
- Two new core leaves: `SeededDecision.ts` and `DecisionOutcome.ts`. The second is core's first `effect/reactivity` import, which no rule forbids.
- New core modules: `PolicyCatalog`, `SubjectKey`, `ResourceProjection` (plus `resourcePathsOf` in `Matcher.ts`, since matcher resource paths are unreachable today), the wire codecs, `DecisionsWire`.
- `decideEach` goes beside `decide`/`check` in `Qadi.ts`. It is a reporting function, not `filter`.
- `@qadi/http` gets `decisionsRoute` beside `PortRoutes.ts`.
- `@qadi/effect-ui` depends on core only. The example app is the sole consumer of `effect/ui/html`.

**Major components:**
1. Core seeds and `outcomeOf<E>`: the one read of a decision result.
2. Core catalog, subject key, projection, codecs, `decideEach`, `DecisionsWire`.
3. `@qadi/http` `decisionsRoute`.
4. `@qadi/effect-ui`: subject, decision query and layer, asking, reading, `Can`/`Cannot`, recheck, page state.
5. `@qadi/react`: keeps `subjectPending` and `awaitingSubject`, and imports the moved names from core.
6. `@qadi/testing`: fixtures.

### Critical Pitfalls
1. **A previous or foreign allow is visible (P1, P7).** Use one constructor for entries (`dropPrevious: true`, `restore: false`). Have `outcomeOf` check the seed's subject key. Derive the args key inside `decision()` from `reads.qadiSubject` only. Make the self-interrupt path emit a signal and never read `Allowed`. Record every frame across a subject switch.
2. **A seed served to another subject, or a cached page (P2, P4).** The key comes from the `qadi_subject` cookie only. `readPageState` refuses the whole payload on any disagreement. The reply carries the evaluated key and the client discards a mismatch. Use a per-request `AtomRegistry`, `private, no-store` and `Vary: Cookie`, and refuse `~static` payloads.
3. **Subject or trace leaks (P3).** Use `Redacted<AuthSubject>` from first appearance and an allow-list `ClientDecisionWire`. Run a canary-sentinel test over page state, MessageLog, history and every `AsyncResult` snapshot.
4. **Key mismatch and batching (P5, P6).** Use one canonicalising `ResourceWire`. The args constructor takes the projection result, not the resource. Build the resolver once, with explicit delay, cap and per-row completion.
5. **The decisions endpoint trusts the browser (P8).** The subject comes only from the session. A mismatched body key is refused with no evaluation. A presentation allow is not authorization. No retry storm on `UnknownPolicy`.
6. **Blast radius of the move (P11, P12).** Delete the export from react first and let `pnpm typecheck` drive the sweep. Leave no deprecated re-export. Add the moved file to core's Stryker set in the same commit. Front-load budget and table edits into the first plan of Phases 116 and 118.

## Implications for Roadmap

Five phases, forced by dependency: effect-ui needs `effect/ui`, the binding needs every core export, the route needs the core envelope, and the example needs all three.

### Phase 115: Effect 4.2
**Rationale:** nothing else can start before it.
**Must include:**
- The `--no-save` update command, the `catalogs.peerUi` entry with its drift comment, and no `package.json` edit.
- A CCR row for the bump and no changeset.
- `v4-api-smoke` pins for `effect/crypto` (`Mac`/`Digest`/`WebCrypto`), `AsyncResult.success(_, { waiting })`, `Hash.string` and the `Cookies` 4.2.0 shape.
- Run what the scratch probe could not: `oxlint`, house-style, `madge`, coverage thresholds, Stryker, `spec:verify:strict`, gates 11-14, website build, `next build`, Playwright and `pnpm bench`. Full `pnpm check` is green before anything else lands.

**Prototypes:** none.
**Proves it:** `pnpm check` green, a lockfile-only diff, and the smoke pins.
**Avoids:** P10.

### Phase 116: Core
**Rationale:** the moves precede the new exports. The rename goes first because every later commit names the moved type. Plans 5-8 are independent.
**Must include, in order:**
1. Rename the sink `DecisionOutcome` to `EvaluationOutcome` (decision 1) as its own commit. Front-load the budget and table edits here.
2. Move `SeededDecision.ts` with its tests. Extract `VERDICTS` and `entryAgrees`. Split `Hydration.tst.ts` and move its pin-budget row and AGENTS.md §6 row. Update barrels, `spec/overview.md` rows (7 values and 5 types leave react), both `surface.test.ts` files and the `stryker.react.mjs` mutate list. All in one commit.
3. Move `DecisionOutcome.ts` (`outcomeOf<E>`, `currentDecision`, `DecisionResult<E>`) with the covered re-check per decisions 2 and 4.
   - Re-key and split `DECISION_READ_BUDGET` and its names, counting the new reads.
   - Widen the doc-fence trigger to `@qadi/(react|core|effect-ui)`. Simulated over existing fences: 0 hits.
   - Amend the red react tests only after owner approval.
   - Amend ADRs 017, 028, 039, 093, 143, 217 and 218.
   - Add core Stryker coverage for the moved file.
4. `ClientDecisionWire` (allow-list `pick`, field-classification test, `UNTRUSTED_DECODE_BUDGET` row and names, AGENTS.md §7a row), `AuthSubjectWire` and `ResourceWire` (D5). Add round-trip property tests.
5. `PolicyCatalog` per decision 3, with own-key lookup via `Object.hasOwn`.
6. `SubjectKey` via `requestKey`/`canonicalKey` plus `effect/crypto` HMAC, keyed when a secret is configured, compared with `Mac.timingSafeEqual`.
7. `resourcePathsOf` in `Matcher.ts`, then `ResourceProjection`. `HasCustom` is an explicit `Whole` arm. `{}` is not `undefined`.
8. `decideEach` and `decideEachSpan` in `Qadi.ts`.
   - Declare the new `qadi.resource_count` key once.
   - Update the `SPAN_KEY_LITERAL_BUDGET` row (96 plus n) and its AGENTS.md §6 row together.
   - Bound concurrency, use `Effect.result` per row, and never `orDie`.
9. `DecisionsWire` and `answerDecisions`. `DecisionUnavailable` in `Errors.ts` with `SCHEMA_ERROR_BUDGET` 12 to 13 and AGENTS.md §4. This depends on 4-8.
10. `@qadi/testing`: `makeSeededAllow` and `makeSeededDeny`. `subjectState` follows in Phase 118.

**Avoids:** P1a, P1c, P2f, P3c, P5a-d, P6d, P9, P11, P12.3/4/8/13.
**Proof:**
- Property tests:
  - `outcomeOf` over `{Initial, Success(seed|client), Failure+previousSuccess} x {waiting} x {key equal|differs}`.
  - Subject key (order-independent, changes on any attribute, differs keyed versus unkeyed).
  - Projection never under-reads.
  - `args(r) === args(JSON.parse(JSON.stringify(r)))`.
  - `undefined` versus `null` resources never share a key.
  - Ref stability, with a tampered hash failing closed.
  - Codec round trip for every verdict shape.
- Gates: `DECISION_READ_BUDGET` in both directions, the `UNTRUSTED_DECODE_BUDGET`, `SCHEMA_ERROR_BUDGET`, `SPAN_KEY_LITERAL_BUDGET` and `NOT_CALLABLE_PIN_BUDGET` rows, gates 13 and 14, `pnpm circular`, `surface:self-test`, `spec:examples`, `spec:website-examples`, `pnpm test:bdd`, and `pnpm example`.

**Research flag:** needs `/gsd-plan-phase --research-phase` for plan 3 only (covered re-check against ADR-QD-218, and the raw-read count). The other plans follow precedents.

### Phase 117: HTTP
**Rationale:** needs 116.9, and is a small adapter by design.
**Must include:**
- `DecisionsRoute.ts` beside `PortRoutes.ts`, per decision 6.
- A session-only subject. A body key that differs from the session's is refused with no evaluation.
- A row cap, a body cap and `ResourceWire` bounds through `untrustedDecoder`.
- Replies carrying the evaluated key and per-row ids.
- `no-store` and `Vary: Cookie` on 200, 4xx and 5xx.
- The path imported from core, a barrel line and overview rows.
- A behaviour-doc note that a decisions allow is presentation, not enforcement.

**Proof:**
- A route test through `HttpRouter.toWebHandler` for headers on all statuses.
- A body key of user B under session A is refused, with the evaluator spy uncalled.
- 101 rows, an oversize body and a 10 000-deep resource give typed refusals, never `RangeError` or 500.
- `answerDecisions` is unit-tested without HTTP.

**Avoids:** P4c, P6c/e, P8a, P2g.
**Research flag:** standard patterns, skip research-phase.

### Phase 118: Binding (`@qadi/effect-ui`)
**Rationale:** spec first. Scaffold with a first real export so gates 13/14 and the barrel rule are green from the first commit. Run prototypes before any structure that depends on them.
**Must include, in order:**
1. Spec and ADRs.
   - `spec/behaviors/35-effect-ui.md` plus `index.yaml`.
   - The binding ADR and the policy-reference keying ADR, which reverses the structural-policy decision.
   - INV-QD-006, 011, 022, 028, 045 and 305 evidence rows, traceability, and `@REQ-QD-NNN` features with ids from `scripts/next-id.mjs`.
   - AGENTS.md edits (§4, §7a, §13, §16 and an Effect UI section).
2. Scaffold.
   - `package.json` at `0.12.0` with `catalog:peerUi`.
   - Both tsconfig graphs plus `paths`, the vitest config and coverage entry, and the named barrel in `NAMED_BARRELS`.
   - `PACKAGE_PATHS`, `surface.test.ts`, the `.changeset` `fixed` entry and `stryker.effect-ui.mjs` with its mutation chain, DoD row and workflow artifact path.
   - The import-list rule with prefix support and a planted self-test, added now and not at the end. It also forbids `effect/ui*` in core, http, react and testing, and forbids `runSync` in effect-ui src (P17).
3. **Prototypes before building `decision()`/`decisions()`:**
   - (a) Do a page's fetches land in one `RequestResolver` window? Assert with `TestQuery.fetches`.
   - (b) `decisionAt`'s Pending rule for `queryMany`. Static reading says it reduces to `None`/`Initial` giving Pending, else `outcomeOf`. Keep it as a one-test pin, with the lookup key including the current subject key.
   - (c) A late-mounted gate inside the fetch-free window, and when the startup invalidation runs relative to adoption.
   - (d) What a `Redacted` in a component Model does to SSR adoption.
   - (e) Strictness of Effect's own hydrate decode on non-qadi entries.
   - Also confirm the headless invocation against the guide's `03_headless`.
4. `QadiSubject` and `subjectState` (D1).
5. `QadiDecision` and `decisionLayer` (server role with `localEvaluation` first, then `remoteEvaluation` and the batcher, the self-interrupt signal, and no retry storm on `UnknownPolicy`).
6. `decision`/`decisions` as the only constructors. Then the readers, headless `Can`/`Cannot`, `RecheckDecisions` and the `invalidates` convention. Then `readPageState` (branded return, whole-payload refusal, refuses `~static`, calls `untrustedDecoder`, holds no counted token).
7. Docs: website page and sidebar, README row, upgrade guide.

**Avoids:** P1a-d, P2a-d, P3a/b/e, P4b/d, P5d, P6a-c, P7, P8c, P9, P10, P12, P13, P16-P23.
**Proof:**
- tstyche pins, each with a positive twin and a `NOT_CALLABLE_PIN_BUDGET` row:
  - `decision()` refuses a missing `reads.qadiSubject`.
  - `Cannot` requires `denied`.
  - `gate` requires `allowed`.
  - The projected-resource parameter refuses the full resource.
  - `QadiSubject.set` does not exist.
  - A `Command.make` over `AtomRegistry` is refused.
  - `QadiDecision` is not given both `invalidates` and `reactivityKeys`.
- Story/Scene/Play through the real `decisionLayer` with scripted evaluators (`scriptedPort`/`PortReply`):
  - No `Allowed` frame after `SetSubject(B)`.
  - The `queryMany` subject switch reads `Pending` for every row.
  - A stale-key entry reads `Pending` and fires the reporter without a fetch loop.
  - A `gate` table over all outcomes and arm presence, including obligated-without-arm.
  - A 200-row table issues two requests.
  - Resolver tests for a missing, extra, reversed, malformed and failing row, a 500 and an interrupt. Only the affected entries fail, and none become defects.
  - A catalog swap gives one `UnknownPolicy` and no storm.
  - A failing server over a `TestClock` hour counts requests.
  - Sign-out holds no `Allowed` frame.
- Canary: a sentinel is absent from `serializeState`, MessageLog, `history.state` and every `AsyncResult` snapshot.
- Other checks: `v4-ui-smoke.test.ts` including the `peerUi` line, a 50 000-level deep `readPageState` payload giving a typed refusal, a one-in-200 entry disagreement refused wholesale, the import-list rule's planted self-test, `DECISION_READ_BUDGET` (a raw read in effect-ui fails), gates 13 and 14 with a consumer slice, and Stryker at 80% on `Reading.ts`, `PageState.ts` and `DecisionBatcher.ts`.

**Research flag:** needs `/gsd-plan-phase --research-phase`. The prototypes are the research, so run them first.

### Phase 119: Example app
**Rationale:** after 118. It is the sole consumer of `effect/ui/html`, `/html/testing` and `HtmlServerHttp`.
**Must include:**
- Server render through an own per-request handler around `renderToHtml`. That handler uses a per-request `AtomRegistry.layerOptions({ initialValues })`, `subjectKeyOf`, and the `qadi_subject` cookie (`Secure`, `SameSite=Lax`, a path, cleared on sign-out). It sets `Cache-Control: private, no-store`, `Vary: Cookie` and `static: false`.
- `decisionsRoute`, and a route guarded by `addGuardedRoute`/`guardApi`.
- `readPageState`, then hydrate without flash.
- A hidden denied action, a 200-row table and a Vite client bundle.
- Play and SSR tests.
- A navigation-based or atom-first sign-out (P1d).
- The newsroom example moved to core imports.
- `pnpm example` changed to the two-filter command, with DoD row 15 edited last. No `hasCustom` outside the budgeted step file.

**Proof:**
- A concurrent-request SSR test (two subjects, each page holds only its own decisions).
- A page for A with a cookie for B adopts no seed and the first frame is `Pending`.
- SSR counts dehydrated decision entries, shows zero client fetches for a seeded decision inside the window and a fetch for a late-mounted gate.
- Headers asserted on every seeded route.
- A canary in a denied article body is absent from `serializeState` (P14).
- Back-after-switch re-fetches under B.
- A forged projection is allowed by `/qadi/decisions` and still gets 403 from the guarded route (P8b).
- `pnpm example` runs inside `pnpm check`.

**Avoids:** P2d/e, P4a, P8b, P14.
**Research flag:** standard patterns after 118, skip research-phase.

### Phase Ordering Rationale
- Effect 4.2 is first because the package, gate 14's sandbox and the `effect/crypto` pins all need it.
- Core precedes HTTP, which precedes the binding. The covered re-check, the wire and `decideEach` are the contracts the binding builds on.
- The sink rename leads Phase 116. Budget and table edits go in the first plan of Phases 116 and 118, not the last, because a missing row fails `pnpm check:pr` at once.
- The prototypes open Phase 118 because (a), (c) and (e) decide the batcher, the invalidation and `readPageState`'s shape.
- Run `pnpm check:pr` early in Phases 116 and 118. Run a full `pnpm check` (including mutation) before the PR, because mutation runs only on release PRs and a moved file silently leaves react's mutation set.

### Research Flags
- Needs deeper research: Phase 118 (five prototypes plus the headless invocation) and Phase 116 plan 3 only.
- Skip research-phase: Phases 115, 117 and 119.

## Confidence Assessment

| Area | Confidence | Notes |
|---|---|---|
| Stack | HIGH | Reproduced for the 4.2.0 move, export map, catalog expansion and tsconfig facts. MEDIUM only for what was not run: mutation, coverage, lint, gate 14, `next build`, Playwright. |
| Features | HIGH | Read from the 4.2.0 source and guide. The measured byte and microsecond figures are the owner's and unverifiable here. |
| Architecture | HIGH for repo facts, MEDIUM for `effect/ui` API names beyond spot-checks | The two conflicts between the files (hash, `subjectsEqual`) are posed as owner decisions above. |
| Pitfalls | HIGH for source-backed claims, MEDIUM for the five prototype items | Prototypes (a)-(e) need running code. |

**Overall confidence:** HIGH

### Gaps to Address
- The exact raw-read count `n` in the new core `outcomeOf`: count it from the written code.
- Whether `AuthSubjectWire` can avoid `Schema.decodeTo`, which sets the number of `UNTRUSTED_DECODE_BUDGET` rows.
- Prototypes (a)-(e): run them in Phase 118.
- The unrun gates: run them in Phase 115.
- `effect/crypto` is unstable. Browsers expose `crypto.subtle` only in secure contexts, which matters only for `localEvaluation` over plain HTTP outside localhost.
- The `peerUi` drift check: a smoke-test line is recommended over a catalog comment alone.
- Mutation for the binding assumes a `stryker.effect-ui.mjs`. Skip only if the owner declines.
- The upgrade-guide version heading is the owner's call.
- The 737 B / 56 µs and 39 KB gzip figures are the owner's measurements.

## Sources

### Primary (HIGH confidence)
- The unpacked `effect@4.2.0` package: `package.json` exports and imports, `src/ui/**`, `src/RequestResolver.ts`, `src/Hash.ts`, `src/crypto/*`, `src/reactivity/*`, and `ai-docs/src/90_ui/**`. Treated as data.
- `npm view` for the `effect` packages and `@effect/*` siblings on 2026-12-02, plus the GitHub release notes for 4.2.0 and 4.1.3 to 4.1.7.
- The repo: AGENTS.md, `scripts/check-house-style.mjs` and `scripts/lib/*`, the gate scripts, `packages/{react,core,http,testing}/src/**`, workspace and tsconfig files, `spec/overview.md`.
- `.planning/milestones/v1.15-CONTEXT.md`.
- Scratch-copy probes on 4.2.0: the full suite, the DOM/`lib` matrix, `pnpm pack` catalog expansion and the vitest `TestHost.layer()` load.

### Secondary (MEDIUM confidence)
- `effect/ui` API names in ARCHITECTURE.md were spot-checked, not exercised.
- The owner-private design artifacts (draft 2 and the F1-F24 report) were not read by the researchers.

### Tertiary (LOW confidence)
- Nothing relies on a single unverified source. Runtime-ordering claims (D3, P6b, P7) are labelled prototypes.

---
*Research completed: 2026-12-02*
*Ready for roadmap: yes, after owner decisions 1-4 (before Phase 116 planning), 5 (before Phase 118) and 6 (before Phase 117)*
