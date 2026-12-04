# Domain Pitfalls

**Domain:** Binding an Effect v4 authorization library to Effect UI (`effect/ui` 4.2.0, all `@stability unstable`): a decision is a `Query`, seeds ride page state, the browser re-checks through a batched `POST /qadi/decisions`, and the decision readers move from `@qadi/react` to `@qadi/core`.
**Milestone:** v1.15 Effect UI Binding. Design settled in `.planning/milestones/v1.15-CONTEXT.md` (F1-F24); this file does not reopen it. It lists the mistakes that stay easy to make while implementing it.
**Researched:** 2026-12-02
**Overall confidence:** HIGH for every claim about `effect/ui` behaviour (read from the unpacked 4.2.0 source and cited file:line) and for Qadi's own gates (read from this repo). MEDIUM where a pitfall depends on behaviour that no source read can settle; each is marked **PROTOTYPE** and named in "Research Gaps".

**Phase numbering used below** (the context file's five phases):
115 = Effect 4.2 · 116 = Core · 117 = HTTP · 118 = Binding (`@qadi/effect-ui`) · 119 = Example app.

**Citation roots.** `Q:` = `effect@4.2.0` `src/ui/` (`Query.ts` etc. unless a path is given). `E:` = `effect@4.2.0` `src/` outside ui. Repo paths are relative to the repo root. Line numbers are 4.2.0 and move with the pin.

---

## Critical Pitfalls

Mistakes that ship a wrong allow, leak a subject, or force a rewrite.

### P1: The previous allow is visible while a decision re-checks, or after the subject changed

This is the largest pitfall, and it has four independent ways in.

**P1a. `decision()` ships without `dropPrevious: true`, and the covered re-check then promotes the old subject's seed.**
- What goes wrong: when a `query` entry's args change, `effect/ui` keeps the last Success with `waiting: true` unless the entry sets `dropPrevious` (`Q:Component.ts:4211-4217`; implemented at `Q:internal/queries.ts:163-176`, where `if (entry.dropPrevious || result._tag !== "Success") return AsyncResult.initial(true)`, else it returns the kept value `{ waiting: true }`). F1's covered re-check says `outcomeOf` reads a *waiting result whose value is a server seed* as the seed's verdict. Combine them: subject A's `SeededAllow` is kept as `waiting: true` under subject B's args, and `outcomeOf` reads it as `Allowed`. That is the ADR-QD-217 defect (a seed served to the wrong subject) rebuilt one layer up. The context file says "only safe with `dropPrevious`"; nothing stops someone writing their own entry without it.
- Why it happens: `dropPrevious` is an optional entry field. The default is the unsafe direction. `Q:internal/queries.ts:254,291` parses `dropPrevious === true` and does nothing else, so a raw `{ query: QadiDecision, args }` entry typechecks and runs.
- Warning signs: a Play test where the subject changes shows one frame of `Allowed`; any `queries` entry naming `QadiDecision` that was not built by `decision()`/`decisions()`.
- Prevention: (1) `decision()` is the only constructor, and it sets `dropPrevious: true`. (2) Make `outcomeOf`'s covered re-check require the seed's own subject key to equal the current one, carried on the value (a `SeededAllow` already holds `subjectId`; add the key), so it does not rely on the entry flag at all. A seed whose key differs from the asked key reads `Pending`, never `Allowed`. This is belt and braces and costs one comparison. (3) A house-style rule in `packages/effect-ui/src`: the token `QadiDecision` as a `query:` value appears only inside the constructor file.
- Catch: Play/Scene test `subject A seeded Allow -> SetSubject(B)`: record every frame and assert no `Allowed` frame appears after the switch. A property test over `{Initial, Success(seed|client), Failure(+previousSuccess)} x {waiting} x {key equal|differs}` asserts `Allowed` iff the key is equal and (not waiting, or waiting and seeded). A tstyche pin that `decision()`'s entry carries `dropPrevious: true` literally (positive) and a bare `QadiDecision` entry is refused by the house-style rule.
- Phase: 116 (the key check inside `outcomeOf<E>`), 118 (constructor + rule), 119 (e2e frame recorder).

**P1b. `decisions()` (a `queryMany`) cannot take `dropPrevious`, so the "no stale allow" property must come from somewhere else.**
- What goes wrong: `DropPrevious<M>` resolves to `{ "~error": "dropPrevious is for a query entry, not queryMany" }` for a `queryMany` (`Q:Component.ts:2443`), so the safe flag cannot be set. A keyed entry opens per key (`Q:internal/queries.ts:197-215`: `data?.result ?? AsyncResult.initial(true)`), so a changed subject key makes every key new and `Initial`. That is safe *only because the subject key is part of every row's args*. Drop the subject from a row's args (to "save bytes", since it ships twice per entry) and `decisions()` shows the previous subject's results.
- Why it happens: the subject in args looks redundant when it is the same for every row.
- Warning signs: a proposal to move `subject` out of the per-row args into a shared parameter; `decisionAt` returning a value for a row whose args were computed with another subject.
- Prevention: the row args type is `{ subject, policy, resource? }` for both constructors and is built by one function. `decisionAt(results, ref, row)` recomputes args with the *current* `reads.qadiSubject` and looks up by key, so a result stored under another subject's key cannot be found. This is the pending-rule prototype (b) in the context file; make its acceptance criterion "the row lookup key includes the current subject key".
- Catch: Scene test with a `queryMany` holding results for subject A, then `.shared(QadiSubject, B)`: every `decisionAt` returns `Pending`. A tstyche positive pin on the args type and a runtime assertion that the three tags of `decisionAt`'s lookup args are all present.
- Phase: 118 (prototype b first), 119.

**P1c. A failed re-check still carries the old allow.**
- What goes wrong: `AsyncResult.Failure` keeps the last success as `previousSuccess` (`Q:Query.ts:3378-3389` builds it; `Q:Query.ts:5848` reads it). `AsyncResult.value`, `getOrElse` and `getOrThrow` return it, so after a failed re-check any raw read still says "allowed". `@qadi/react`'s `outcomeOf` already refuses to read it (`packages/react/src/DecisionOutcome.ts:40-45`). The move to core is a rewrite risk: the generic `outcomeOf<E>` is the natural place for a "tidy-up" that reads `previousSuccess` to keep UI steady during the 5 s failure retry.
- Prevention: move `outcomeOf`'s tests with it, unchanged. Keep `DECISION_READ_BUDGET` in force on the new file (`scripts/check-house-style.mjs:697-723` keys on the path `packages/react/src/DecisionOutcome.ts`; it must be re-keyed to `packages/core/src/DecisionOutcome.ts` in the same change, with `DECISION_READ_BUDGET_NAMES` and the `awaitingSubject` split noted in the context file). The doc-fence trigger `IMPORTS_QADI_REACT` (`scripts/lib/raw-decision-read.mjs:31`) must widen to `@qadi/(react|core|effect-ui)`, or fences that import the new package can read raw.
- Catch: `DecisionOutcome.test.ts` (moved) plus the budget gate in both directions; a fence in the new docs that reads `.previousSuccess` must fail `pnpm spec:website-examples`.
- Phase: 116.

**P1d. The identity changes in the Model before the subject atom does.**
- What goes wrong: `SetSubject` is a Command, so it runs after `update` returns. Between the click that logs out (or switches user) and the Command writing the atom, the UI still renders the previous subject's `Allowed`. `@qadi/react` solved this with `awaitingSubject` (ADR-QD-218), which stays in react and has no counterpart in the Effect UI binding.
- Warning signs: a Model field such as `loggedIn: boolean` driving the shell while `QadiSubject` drives the gates; two sources of identity.
- Prevention: one source of identity, the atom. A sign-out or switch is a full navigation (the server sets the cookie and sends fresh HTML), or the Model holds no identity at all. If an in-page switch is needed, render the gated region only from `QadiSubject` reads and write the atom in the same `update` through the shared key's own write path, not through a deferred Command. State this in the binding's behaviour doc as the ADR-QD-218 analogue.
- Catch: Play test `click sign-out` with `TestClock` held: assert no `Allowed` frame between the click and the atom write.
- Phase: 118 (decide the mechanism in the spec), 119 (example sign-out).

---

### P2: A seed served to another subject

**P2a. The browser takes the subject key from page state, props or the seed entries.**
- What goes wrong: the key is what binds a seed to a subject. If the browser trusts a key shipped inside the same page state as the seeds, a stale or cached page, or a page rendered for someone else, vouches for itself.
- Prevention: the key comes from the `qadi_subject` cookie only (F2), read once at startup through an injected reader (see P12 item 6: no `document.cookie` at module scope). `readPageState` compares every decision entry's key to the cookie key.
- Catch: SSR test with a page rendered for user A and a cookie for user B: no seed is adopted, the count is reported, and the first frame is `Pending`, not `Allowed`.
- Phase: 118, 119.

**P2b. Entries disagree and `readPageState` drops only the odd ones.**
- What goes wrong: "every decision entry must name the same subject key" is a whole-payload rule. A filter that drops the mismatching entries and keeps the rest lets a payload with two subjects partly through; `Q:Query.ts:6931` shows `HydrationMalformed` ignores the whole cache only for a malformed shape, not for a semantic mismatch.
- Prevention: on any disagreement, or any disagreement with the cookie, refuse **all** qadi entries (and by default the whole `~query` for qadi queries), return a fresh-client-render state, and report with a count. Test the boundary: one entry out of 200.
- Catch: property test over payloads of N entries with one differing key: the result is the refusal for every N.
- Phase: 118.

**P2c. `readPageState` validates, then the app hands the original text to `HtmlHydrate.hydrate`.**
- What goes wrong: Effect's own hydrate decodes the state again with its own codecs (`Q:Query.ts:6931`, `Q:Query.ts:1933` `HydrationDecodeFailed`: "the entry is cold"). If the app passes the raw state it never went through `untrustedDecoder`, so the depth guard and the strict excess-property check (ADR-QD-143, AGENTS.md §7a) are skipped, and a payload nested tens of thousands of levels deep reaches Effect's recursive descent (`RangeError`, the INV-QD-305 defect).
- Why it happens: `effect-ui` may import only `effect/ui` (not `/html`), so it cannot call `HtmlHydrate.hydrate` itself. The example/app owns that call, so the contract is documentation, not types.
- Prevention: `readPageState(text)` returns the *only value* the app may pass to `hydrate`, as a branded type; the whole page state (not just qadi entries) goes through `untrustedDecoder` with `unknownKeys: "ignore"` and the named `unwalked` keys where needed. Add an UNTRUSTED_DECODE_BUDGET row only if the file really holds a decode token (AGENTS.md §7a); `readPageState` should hold none and call the core decoder.
- Catch: a deep-payload test (50 000 levels) through `readPageState` asserts a typed refusal, never a `RangeError`; an SSR round trip where the embedded `<script>` is the real `serializeState` output (`E:ui/html/HtmlServer.ts:243`).
- Phase: 116 (the wire codecs), 118, 119.

**P2d. History restore replays a previous subject's decisions.**
- What goes wrong: results go into history snapshots unless `restore: false` (`Q:Component.ts:4222-4228`). `restore: false` is what F13 sets on `decision()`/`decisions()`. Two traps: (1) a hand-written entry or a wrapper component that forgets it; (2) `Query.seed` ("History restore: fills a cold entry from a snapshot's Success, stored stale", `Q:Query.ts:3217-3219`) applying to *any other* query the app writes whose success contains a decision or a visibility projection.
- Prevention: same constructor rule as P1a (`restore: false` set once). Document that app queries that carry projected/visible data are not covered by this binding's guarantee and need their own `restore: false`.
- Catch: Play test: render as A, navigate, switch to B, `Back`: assert the entry reads `Pending`/re-fetches under B's key and that `history.state` for the decision entry is absent (inspect the snapshot).
- Phase: 118, 119.

**P2e. The page itself is cached.**
- What goes wrong: the HTML embeds seeds. A browser history entry, a proxy or a CDN serving it after a sign-out shows the old user's allow with no JS involved.
- Warning signs: `HtmlServerHttp.layerHttp` is convenient and carries no `Cache-Control` (a read of `E:ui/html/HtmlServerHttp.ts` finds none), so the default path is cacheable. `HtmlServer.renderToHtml`'s `static: true` is for CDN HTML (`E:ui/html/HtmlServer.ts:150-155`), the opposite of what a seeded page needs.
- Prevention: the example's own handler (F: "per-request services need an own handler around `renderToHtml`") sets `Cache-Control: private, no-store` and `Vary: Cookie`, and asserts `static` is false. Ship the header as a function the app calls, not prose, and have `readPageState` refuse a payload marked `~static` (`E:ui/html/HtmlServer.ts:109`).
- Catch: SSR e2e asserts the response headers on every seeded route; a unit test that a `~static` payload is refused.
- Phase: 118 (`readPageState` rule), 119 (headers).

**P2f. Subject key is a 32-bit hash.**
- What goes wrong: `effect/Hash.string` is a 32-bit value (`E:Hash.ts:449-454`, `optimize` at `E:Hash.ts:344`). Using it for the `digest` of `id#digest` or for a policy `contentHash` makes collisions feasible, and a collision means a seed or a policy reference is accepted for the wrong subject or policy.
- Prevention: `effect/crypto` ships SHA-256 (`Digest.sha256`, `E:crypto/Digest.ts:85`) and HMAC (`Mac.hmacSha256`, `E:crypto/Mac.ts`). It is Effect-native, runtime-neutral (WebCrypto reference at `E:crypto/WebCrypto.ts:28-37`), and present in the installed 4.1.2 too. Use it, and truncate to no fewer than 128 bits. Note it is effectful: `subjectKeyOf` and `definePolicies` hashing are `Effect`s, which matters for P17 (no synchronous args function may compute a key).
- Catch: a test that asserts the digest length and that two crafted subjects with equal `Hash.hash` have different keys; a house-style rule banning `effect/Hash` in `packages/*/src` for key derivation, if a real hit appears.
- Phase: 116.

**P2g. Cookie and registry disagree across tabs.**
- What goes wrong: tab 2 signs out and changes the cookie; tab 1's registry still holds the old key. Tab 1 keeps asking for subject A, and the server (see P8a) answers for the session's *current* subject, B or anonymous, while tab 1 labels it with A's key and caches it under A's args. A's cache entry now holds another subject's answer.
- Prevention: the server reply carries the key it evaluated for; the client discards (typed failure `UnknownPolicy`-style, or a distinct tag) any reply whose key differs from the args' key. That makes the response self-describing and removes dependence on cookie timing. Optionally re-read the cookie on the visibility edge.
- Catch: Play test with a two-subject server double: request under A's key answered by B's session fails typed, nothing is stored under A.
- Phase: 116 (wire has the key), 117 (route fills it), 118.

---

### P3: The subject or the trace leaks into page state, MessageLog or history

**P3a. A raw `AuthSubject` appears anywhere.**
- What goes wrong: `MessageLog.structural` walks plain objects and any `toJSON` value in full (`Q:MessageLog.ts:2186-2209`; Sets and Maps become `{ "~unserialisable": ... }`, a plain object does not). `UiAtom.share`'s `set` args are *always* structural, whatever the schema (`Q:UiAtom.ts:214-218`), and the share's `schema` encodes the value only in a reader's `Update` (`Q:UiAtom.ts:106-110`). So a subject carried in a message, a Model, a prop or a `set` arg unwrapped is logged in full, and may be in page state and history.
- `Schema.Redacted` is the only mechanism: `structural` replaces it with `{ "~redacted": true }` (`Q:MessageLog.ts:2180`) and the schema walk redacts per node (`Q:internal/schemaRedact.ts:25-60`). Dehydration omits every entry whose args/success/error schema holds a `Redacted`, with **no** diagnostic (`Q:Query.ts:3185-3188`; contrast `EncodeFailed` at `Q:Query.ts:1906`).
- Prevention: the subject is a `Redacted<AuthSubject>` from its first appearance (the decode of the cookie/identity) to the atom. A type-level rule: in `packages/effect-ui/src`, `AuthSubject` appears only as the argument of `Redacted.Redacted<...>`. Add an import/identifier rule beside the import-list rule. Never put a subject-derived non-Redacted value (roles array, attributes) in a message.
- Catch: a "canary" test: set a subject whose attributes and permissions contain a sentinel string, run a full Story/Play (render, `SetSubject`, evaluate, hydrate), then assert the sentinel is absent from (1) `serializeState` output, (2) the MessageLog entries, (3) `history.state` snapshots, (4) every `AsyncResult` snapshot in the logs.
- Phase: 118, 119.

**P3b. The `Redacted` silently drops the whole decision query from SSR.**
- What goes wrong: put a `Redacted<AuthSubject>` into `QadiDecision`'s args (the tempting way to feed `localEvaluation`, which "requires the whole subject"). Dehydration then omits every entry, with no `EncodeFailed` and no log (`Q:Query.ts:17-20`, `3185-3188`). The page still renders, the client fetches every decision after hydration, the first paint shows `Pending` everywhere, and nothing reports it. It is a silent loss of the whole seeding feature.
- Prevention: args carry only the key; the subject for `localEvaluation` comes from a service/`reads`, never from args. `QadiDecision`'s schemas hold no `Redacted` (F20 says "no `Redacted` inside" for the wire; extend it to the query's args and error). A unit assertion over the schemas: `holdsRedacted(args.ast) === false` equivalent through the public API (`Schema` walk in a test, since `holdsRedacted` is internal).
- Catch: SSR test asserts the dehydrated state contains N decision entries for N seeded decisions (not "the page rendered"). `effect/ui/html/testing`'s `Ssr` helper (`E:ui/html/testing/Ssr.ts`) reports fetched-in-window entries; use it as the SSR conformance harness.
- Phase: 118, 119.

**P3c. The trace, reason or a new wire field reaches the client.**
- What goes wrong: `@qadi/react`'s seed fields are `Struct.omit(DecisionWireAllow.fields, ["_tag", ...ALLOW_WITHHELD])` (`packages/react/src/SeededDecision.ts:90-101`): a **deny-list** (`subjectId`, `trace`, and for deny `obligations`, `reason`). F20 builds `ClientDecisionWire` "from existing fields". Any field later added to `DecisionWire`'s `common` (`packages/core/src/DecisionWire.ts:27-33`: `evaluationId`, `subjectId`, `durationMillis`, `trace`) automatically ships to every browser in page state and the decisions response. That is how a trace-style leak recurs.
- Prevention: build `ClientDecisionWire` from an **allow-list** (`Struct.pick`), and add a test that enumerates `DecisionWire`'s field names and fails when one is neither picked nor listed as withheld with a reason. Keep the `disclosure` default `Withheld` (BEH-QD-147). Keep `evaluationId`/`durationMillis` shipping deliberately or drop them; either way decide, do not inherit.
- Catch: the field-classification test above, plus a golden of the wire bytes.
- Phase: 116.

**P3d. The subject id is in the key, and so in every log line and args copy.**
- What goes wrong: `SubjectKey = id#digest` puts the id into args (shipped twice per entry in page state, `v1.15-CONTEXT.md` Facts), into the Query log key (`Q:Query.ts:2655-2686`: the log key is the args key unless a `Redacted` is present, so it is the full key), and so into devtools and any MessageLog sink. This is intentional for the page's owner, but an *unkeyed* digest over roles/permissions/attributes also lets anyone holding a log guess a role set.
- Prevention: HMAC by default when a secret is configured; make the unkeyed mode a conscious opt-in; never log the key in a place shared across users. Verify HMAC tags with `Mac.timingSafeEqual` (`E:crypto/Mac.ts`), never `===`.
- Catch: a unit test that the keyed digest changes with the secret and that comparison uses the constant-time function (grep gate for `=== ` against a tag is unreliable, so a code-review checklist item plus the test).
- Phase: 116.

**P3e. A Model holding `Redacted` stops hydrating.**
- What goes wrong: `ai-docs` says to use `Schema.Redacted` in a Model "when a value must never be serialised at all, the server's page state included" (`ai-docs/src/90_ui/05_state/70_history-restore.ts:53`). A component whose Model holds the subject is then rebuilt on the client instead of adopting: flash, lost SSR work. **PROTOTYPE** to confirm what is dropped.
- Prevention: the subject lives in the atom registry only, never in a component Model.
- Phase: 118.

---

### P4: Cache poisoning and a shared registry

**P4a. One `AtomRegistry` for the whole server process.**
- What goes wrong: the ai-docs show the browser pattern `export const registry = AtomRegistry.make()` at module level and `Layer.succeed(AtomRegistry.AtomRegistry, registry)` (`ai-docs/src/90_ui/05_state/60_sharing-atoms.ts`, "create it once at module level"). Copied to the server, every request shares one `QadiSubject` atom: request 2 renders with request 1's subject. The same doc ends with "On the server each request has its own registry".
- Prevention: `subjectInitialValue(identity)` returns an `[atom, state]` pair for `AtomRegistry.layerOptions({ initialValues })`, built **per request**, never stored at module scope. Provide the layer inside the per-request handler. Add `QadiSubject`'s atom *without* `Atom.keepAlive` semantics that outlive a request (the docs: an Atom without `keepAlive` resets when its last reader unmounts, so per-request registries are naturally disposable).
- Catch: SSR concurrency test: two requests rendered in parallel (`Effect.all` with concurrency) for subjects A and B with a `TestClock`-held fetch: each page contains only its own subject's decisions. The example's server code must pass this test.
- Phase: 119 (and 118's docs).

**P4b. Layer-scope or module-scope memo state keyed without the subject.**
- What goes wrong: `renderToHtml` builds its Query cache per request (`E:ui/html/HtmlServer.ts:1-8`), but the *Layers* the app provides are built once. A decision memo, a `Cache`, a `RequestResolver`'s state, or a `WeakMap` in `decisionLayer` that keys on policy only (or on the subject *object* identity across requests) serves subject A's answer to B. AGENTS.md §6 forbids rebindable module state (`MODULE_STATE_BUDGET`, `let`/`var`), but a `const` mutable container is not counted (`Policy.ts`'s depth memo is one).
- Prevention: the only memoised values in the binding are pure functions of immutable inputs (the policy hash per policy object, the subject key per subject object, both `WeakMap` consts). No memo caches a *decision*. Name `decisionLayer`'s server-role cache requirement: none.
- Catch: a property test over interleaved subject/policy/resource calls through one layer instance: the result equals a fresh evaluation each time; a review checklist item "any `const x = new Map/WeakMap/Cache` in effect-ui src is justified".
- Phase: 118.

**P4c. The decisions endpoint is cacheable.**
- What goes wrong: a POST response is not cached by browsers by default, but a CDN rule, a service worker or a `Cache` layer in front may key it on URL and body, and the response differs by session.
- Prevention: `decisionsRoute` sets `Cache-Control: private, no-store` and `Vary: Cookie` on every response including errors.
- Catch: `@qadi/http` route test asserting the headers on 200, 4xx and 5xx.
- Phase: 117.

**P4d. A client cache entry outlives its subject.**
- What goes wrong: entries are keyed by args including the subject key, so a subject change does not reuse them, but an old entry stays for `idleTimeToLive` (1 minute) and `staleTime` 5 minutes: sign out and sign back in as the same subject within the window, and the cached answer is served without a re-check (digest covers roles/permissions/attributes, not custom-port server state such as relationships). `Q:Query.ts:5877-5879`: a revert keeps the previous state "freshness included".
- Prevention: the client role's startup invalidation (F1) and `RecheckDecisions` on a subject write (not only on a key change: write `RecheckDecisions` whenever `SetSubject` runs). Document the 5 minute stale window as the ceiling for dynamic server state. Do not "fix" staleness by shortening `staleTime` below the batch window.
- Catch: Play: sign-out, sign-in as the same subject, assert a fetch occurs.
- Phase: 118.

---

### P5: Key mismatch (canonical JSON, projected resource, `{}` vs `undefined`, hash stability)

**P5a. Server args key and client args key disagree, so the seed is never matched and the page flashes.**
- What goes wrong: the Query key is `canonical(encode(args))` (`Q:Query.ts:2663-2680`); `canonical` sorts keys, **drops `undefined` properties**, keeps `-0` apart from `0`, and throws `NonJsonLeaf` for non-finite numbers and non-plain objects (`Q:internal/queryCore.ts:432-457`). So `{ resource: undefined }` equals "no resource", but `{ resource: {} }` is a *different key*. F6's `{}` ≠ `undefined` rule is right, and it breaks if any layer normalises one into the other. Where it breaks in practice: (1) the server computes the projection from the in-memory resource, the client from the same data after a JSON round trip (`-0` encodes as `0`; `Infinity`/`NaN` throw; `Date`/`bigint` throw); (2) a projection of zero paths for a policy that *does* ask about the resource yields `{}`, while a `None` projection omits it; (3) key order is irrelevant but array order is not (sets as sorted arrays must be sorted on both sides).
- Why a mismatch is hard to see: it is fail-safe (the seed is simply unused), so it shows as "the SSR never helps" and a flash, not an error.
- Prevention: one function, `resourceKeyProjection(policy)` applied to the resource, then `ResourceWire` bounded JSON canonicalisation that maps `-0` to `0`, rejects non-finite numbers with a typed error, and is the *only* producer of both the server's and client's args. Property test: `args(serverResource) === args(JSON.parse(JSON.stringify(serverResource)))` for generated resources, and for `None`/`Paths`/`Whole`.
- Catch: fast-check property over the three projection kinds including `{}`, `-0`, nested objects, key permutations; a golden of the canonical string for the F6 `canPublishArticle` example; the SSR round-trip test (`E:ui/html/testing/Ssr.ts` "client fetched a hydrated entry inside the window" check, `Q:Ssr.ts:682`) asserting zero client fetches for a seeded decision during the window.
- Phase: 116, 119.

**P5b. A non-JSON leaf in the projected resource throws inside `args`, as a defect.**
- What goes wrong: `Q:Query.ts:2663-2680` throws an `Error` ("the encoded args hold a value JSON can't carry") when args don't encode. It is thrown while evaluating a component's `args`, i.e. in view/update context, and fails the instance (`Q:internal/queryRun.ts:460-475` turns a query defect into `failWith(inst, ...)`). A resource row with a `Date` attribute (common) kills the component instead of failing closed.
- Prevention: `ResourceWire` encoding happens in the binding before args reach the Query, returns a typed `Result`, and on failure the row is `Whole`-style unanalysable: no client decision, `failed`-arm rendering (denied → nothing). Never let `canonical` see an unprojected resource.
- Catch: a test with a `Date`, `bigint`, `NaN` and a `Map` in a row: `gate` renders the `failed`/denied arm and the instance does not fail.
- Phase: 116 (codec), 118.

**P5c. The policy-reference hash changes with object identity or with module order.**
- What goes wrong: `PolicyRef = name#contentHash` with "hash computed once per policy object" (context). Two traps: (1) hashing the *encoded* policy where encoding is not canonical (record key order, `Schema.Union` member order, optional-key defaults), so two servers built from the same source disagree, and a deploy-skew client gets `UnknownPolicy` on every request; (2) memoising the hash in a `WeakMap` keyed by object identity and then *mutating or rebuilding* the policy (the hash goes stale or recomputes differently).
- Prevention: hash `canonical(Schema.encode(Policy))` of the **encoded JSON** (not object identity), through SHA-256 (P2f); freeze the catalog at `definePolicies`; `resolve(ref)` recomputes and compares, unknown name or mismatch fails closed. A policy edit is a new hash, by design, and a deploy that changes one is the P8c skew.
- Catch: property test: build the same policy via two different construction orders and via encode/decode round trip: equal refs. A test that a one-character edit to a rule changes the ref. A test that `resolve` with a tampered hash fails closed.
- Phase: 116.

**P5d. Reading the projected resource off the wrong object on the server.**
- What goes wrong: the server renders from the full resource and builds args from the full resource; the browser receives only projected rows. If the server forgets to project before keying, the keys differ (P5a) and, worse, the full resource ends up in args and so in page state, which is a data leak through the key.
- Prevention: the args constructor takes the *projection result* as its only resource input; the type of its parameter is the projected type, not `Resource`. A negative tstyche pin that a full resource object does not satisfy it (with a positive twin, and a `NOT_CALLABLE_PIN_BUDGET` row; see P12 item 7).
- Catch: canary test as P3a with a sentinel in a non-projected attribute.
- Phase: 116, 118.

---

### P6: Batching, the resolver window, and partial failure

**P6a. The batch key is not `Equal`-comparable, so nothing batches, or batches across subjects.**
- What goes wrong: `RequestResolver.makeGrouped` matches pending batches by `Equal` on the key (`E:RequestResolver.ts:324-346`, `E:internal/request.ts:78-92`). A plain object key compares by reference: every request is its own batch (the browser sends 200 POSTs). A key that omits the subject batches rows of two subjects together. `Effect.request` also keys `pendingBatches` on the resolver *instance* (`E:internal/request.ts:~108`), so a resolver built per call never batches.
- Prevention: build the resolver once per layer; the group key is a string `` `${subjectKey}|${policyRef}` `` (or a `Data` class). Assert the number of POSTs in a test.
- Catch: a test with 200 `Effect.request`s across two subjects and two policies asserts exactly four batches; a test with a per-call resolver asserts the rule fails (documents the trap).
- Phase: 118 (prototype a is the proof).

**P6b. The default delay is `Effect.yieldNow`, not a 5 ms window.**
- What goes wrong: `makeGrouped` sets `delay: Effect.yieldNow` (`E:RequestResolver.ts:330`). A page's fetches only land in one batch if they are all issued in the same scheduler tick. Fetches that start later (after a render pass, per `Q:Query.ts:3122-3127` "the runtime holds for each render pass") form a second batch. F9's 5 ms window needs `RequestResolver.setDelay("5 millis")` and `batchN(100)` explicitly. Under `TestClock`, a `setDelay` window never elapses unless the test adjusts the clock: Play tests that "hang" are this, not a bug.
- Prevention: set the delay and the cap in the one place that builds the resolver; the 4.2 prototype (a) decides whether the 5 ms window is enough (the context file already lists it as a prototype). Test code uses `TestClock.adjust`.
- Catch: Play test with a 200-row table: assert one request for 100 rows at most per batch, two requests for 200. A `TestClock`-free test would hang, which is itself the guard.
- Phase: 118.

**P6c. `runAll` fails or leaves an entry uncompleted, and one row poisons the batch.**
- What goes wrong: `makeBatch` completes every entry of a batch with the same failing exit (`E:internal/request.ts:140-147`: `exit._tag === "Success" ? exitDie(new Error("Effect.request: RequestResolver did not complete request")) : exit`). So: (1) a `runAll` that fails (HTTP error, decode failure of *one* row's wire) fails all rows with the same error; (2) a `runAll` that succeeds without completing an entry gives that entry a **defect** (not a typed error), and a defect in a fetch fails the component instance (`Q:internal/queryRun.ts:460-475`, `Q:Query.ts:5854-5860` `markDefect` keeps the previous result and notifies watchers). The component falls back (fail-closed but loud), and the entry keeps the previous result as "invalidated" (P7).
- On the server `decideEach` returns a per-row `Result` "never failing the whole call"; the mistake is the *client resolver* that maps the response: a row missing from the response, an extra row, or a response in a different order than the request.
- Prevention: the response row is matched to its entry by an explicit id (the request index or the args key), never by position alone; **every** entry is completed, with `Exit.succeed(decision)` or `Exit.fail(DecisionUnavailable("Evaluation"))`; an unmatched or malformed row completes only its own entry; a transport failure is mapped to a typed `DecisionUnavailable` for the whole batch (a documented, *typed* poison, not a defect). Decode each row separately so one bad row fails one entry.
- Catch: tests with a response missing row 3, an extra row, rows in reverse order, one row with a malformed wire and one row whose `Result` is a `Failure`, a 500, and an interrupted request. In each: exactly the affected entries are `Failed`/typed, the others are `Allowed`/`Denied`, no defect.
- Phase: 116 (`decideEach`), 117 (route reply shape), 118 (resolver).

**P6d. `decideEach` leaves a thrown exception in the map and kills every row.**
- What goes wrong: a `Result`-per-row API invites `Effect.forEach(rows, evaluate)` which short-circuits on the first failure (like `filter`). The context says "never failing the whole call".
- Prevention: `Effect.forEach(..., { concurrency: bounded })` over `Effect.result(evaluate(row))`, and bound concurrency (an unbounded fan-out over 100 rows against an attribute store is its own outage). Never `Effect.orDie` in this path (AGENTS.md §4).
- Catch: unit test where row 2 fails with a port error: rows 1 and 3 are `Success`; row 2 is `Failure(AttributeResolveError)` and the batch effect succeeded. A test with a throwing custom predicate defect is converted to a failure `Result`, not a defect (match how `evaluate` already treats it).
- Phase: 116.

**P6e. The server trusts the batch size and shape the client sends.**
- What goes wrong: 100 per batch is a client-side `batchN`; a hostile client sends 100 000 rows of deep resources.
- Prevention: `decisionsRoute` enforces its own row cap, body size cap and `ResourceWire` bounds (bounded JSON), through `untrustedDecoder` (depth guard), and refuses oversize with a typed 4xx. It evaluates the *session's* subject (P11).
- Catch: route test with 101 rows, an oversize body, a 10 000-deep resource: typed refusals, never a `RangeError` or a 500.
- Phase: 117.

---

### P7: The fetcher's self-interrupt path (`Query.ts:254`) and stale allows

**What it does (read from source).** A fetcher that interrupts itself is a *revert*: nothing is stored, callers waiting on the fetch are interrupted (not failed), and the entry **keeps its previous state, its freshness included** (`Q:Query.ts:254-256`, `5876-5889`, and the `onFetchExit` comment at `5921`: "Otherwise interrupted, such as by the fetcher itself: a revert, never a Failure"). A defect, by contrast, keeps the previous result, marks it invalidated and notifies watchers (`Q:Query.ts:5854-5860`, `5867-5871`).

**Can it leave a stale allow visible? Yes, in one situation: args that no longer match the registry.**
- What goes wrong: F19's fetcher interrupts when the registry's subject key differs from the args' key. If the component's args still say K1 while the registry says K2 (args built from a captured prop/Model value, or from a `reads` value that lags), the K1 entry reverts every time, `rearmInterval` re-arms it (`Q:Query.ts:5887`), and the old Allow in the entry is shown as fresh-looking `Allowed` indefinitely. Interrupting produces *no signal anywhere*: no failure, no defect, no log entry beyond the fetch event. It is a silent stale allow.
- A second, quieter effect: a Command that awaits `QadiDecision.get(...)` for the same args is *interrupted*, not failed (`Q:Query.ts:254-256`), so its fiber ends silently. A mutation that reads a decision before acting can simply stop.
- Why it happens: "args typed to require `reads.qadiSubject`" prevents *forgetting* the read, but not a captured stale value elsewhere.
- Prevention: (1) the args key is **derived inside `decision()` from `reads.qadiSubject` and nothing else**, so the K1/K2 divergence cannot be written by the caller; (2) the self-interrupt path emits a developer signal (a counter and a reporter, the shape `onSeedSuperseded` uses) so a persistent divergence is visible; threshold it (3 interrupts in a row for one entry) into a `Failed`-reading condition by writing a typed failure result through the cache the *client* controls, or by invalidating the entry; (3) `outcomeOf`'s subject-key check (P1a) makes a K1 allow unreadable under a K2 registry regardless of entry state; (4) never `get()` a decision inside a Command without handling interruption.
- Catch: a Scene test that builds an entry with a stale key by hand: assert the rendered outcome is `Pending` (not `Allowed`), the reporter fired, and no fetch loop runs. A test of the interrupt-in-flight case: the fetcher interrupts, a waiting `get` is interrupted, the entry state is unchanged and the UI reads the pre-change entry only if its key matches.
- Phase: 118 (+ 116 for the check inside `outcomeOf`).

**Seed state across the client startup invalidation (related, same file).**
- What goes wrong: F1 says the client role "invalidates once at startup so every hydrated seed is re-checked". `invalidateEntry` fetches only when the entry has watchers (`Q:Query.ts:6438-6468`: `if (entry.watchers.size > 0) { ... ensureFetch(...) }`; an unwatched entry is just flagged `invalidated`). A *watch* trigger is ignored for a hydrated entry while the fetch-free window is open (`Q:Query.ts:6097-6101`, `inWindow` at `5397`), and `closeWindow` does **not** fetch hydrated stale entries (it only drops raw failures and opens live streams, `Q:Query.ts:6949-6990`). A gate that mounts after the startup invalidation (a dialog, a tab, a lazily rendered route) and is first watched inside the window shows its seed as a plain `Allowed` until the 5 minute interval or the next trigger. The covered re-check does not help: the entry is not `waiting`, so the seed reads as settled.
- Prevention: invalidate every qadi entry **when it is first watched** as well as at startup, or make the seeded entry's age unknown. `HtmlServer`'s `static: true` path hydrates every entry stale ("invalidated at hydration, and refetched once", `E:ui/html/HtmlServer.ts:150-155`) with no window; evaluate whether the client should hydrate as static for decision entries. This is the **PROTOTYPE (c)** to add to phase 118's prototypes next to (a) and (b): mount a gated component after hydration inside the window and count fetches.
- Catch: an `Ssr`-harness test that mounts a late gate and asserts a re-check fetch for it.
- Phase: 118.

---

### P8: The decisions endpoint trusts what the browser sends

**P8a. `args.subject` from the request body is used as the subject.**
- What goes wrong: `decisionsRoute` "evaluates with the session's own subject". The body also carries `subject: SubjectKey` as the cache key. Using the key as input to evaluation, or looking up a subject by it, lets a client ask on behalf of anyone.
- Prevention: the route extracts the subject from the session only (the existing `SubjectExtractionFailed` path in `@qadi/http`), computes the session subject's key, and compares it with the body's. A mismatch is a typed refusal, evaluating nothing (this is also the P2g defence).
- Catch: route test: body key of user B under session A: refused, no evaluation (assert the evaluator spy not called).
- Phase: 117.

**P8b. A presentation allow is treated as authorization.**
- What goes wrong: the endpoint evaluates a **client-supplied projected resource**, so an attacker can fabricate attributes (`ownerId = me`) and get an Allow. That is correct for presentation and catastrophic for enforcement. The design says "Enforcement stays `addGuardedRoute`/`guardApi`".
- Prevention: the behaviour doc and the website guide state it in the first paragraph; the example's mutation routes are guarded by `@qadi/http` and load the real resource. A conformance test in the example: a client with a forged projection obtains `Allowed` from `/qadi/decisions` and **still** receives 403 from the guarded route for the action.
- Catch: that e2e test.
- Phase: 117 (docs), 119 (test).

**P8c. Deploy skew becomes a permanent `UnknownPolicy`.**
- What goes wrong: a client holding old hashes keeps asking a new server for `name#oldHash`; the server fails closed (`UnknownPolicy`), the client retries every 5 s (failure interval) forever.
- Prevention: keep the fail-closed behaviour; report it with a distinct reporter signal and a documented "reload to update" path; consider no retry for `UnknownPolicy` (a typed, non-transient failure) so the 5 s interval applies only to `Evaluation` failures. Do not "fix" it by resolving unknown hashes to the latest policy: that defeats the hash.
- Catch: Play test with a catalog swap: after one `UnknownPolicy`, no fetch storm.
- Phase: 118 (retry policy), 117.

---

### P9: Silent `Redacted` / `EncodeFailed` drops, and decode of a wire that has no JSON encoding

- What goes wrong: "Success/error/args need a real JSON encoding (a `declare` without one makes dehydration drop the entry with `EncodeFailed`)" (`Q:Query.ts:1906`, `3185-3188`). `EncodeFailed` is a *reported diagnostic*; the page is fine, the seed is missing. `Schema.decodeTo` onto the existing classes (`ClientDecisionWire`, F20) is exactly where a `declare` sneaks in (a `Data.TaggedClass` target has no JSON encoder unless the wire side is the encoded side).
- Prevention: `ClientDecisionWire` is a `Schema.Codec` whose *encoded* side is plain JSON structs, tested with `Schema.toCodecJson`. A round-trip test over every verdict shape (Allow with obligations, Allow with `visibleFields`, Deny, each disclosure).
- Catch: round-trip property test; the SSR test of P3b asserting entry counts; a `Problem` collector in tests that fails on any `EncodeFailed`/`HydrationDecodeFailed`/`HydrationMalformed` (`Q:Query.ts:1906-1979`) during an SSR run. Make that collector part of the shared test layer so it cannot be forgotten.
- Phase: 116, 118, 119.

---

## Moderate Pitfalls

### P10: Unstable API churn in `effect/ui` 4.2.x

- What goes wrong: every export is `@stability unstable`, and the doc comments carry the churn history (`@since 4.2.0` on everything). A 4.2.x or 4.3 change to `Query.Service`, `Component`'s `reads`/`queries` entry shape, `UiAtom.share` or the `MessageLog` encodings breaks the binding, and the `peerUi: ~4.2.0` range is the only protection. Note the cost of that range: `@qadi/core` and the rest declare `effect ^4.0.0` (`pnpm-workspace.yaml` peer catalog), so a consumer using `@qadi/effect-ui` is held on 4.2.x for the whole app. Also `effect/crypto` (P2f) is `@stability unstable` too.
- Prevention (containment to one package):
  1. Only `@qadi/effect-ui` imports `effect/ui` (and `effect/ui/testing`); an import-list house-style rule (already in the design) enforces it, **and** it must cover `packages/core`, `packages/http`, `packages/react`, `packages/testing` (none may import `effect/ui*`). `@qadi/core`'s only new import is `effect/reactivity` (a different, non-ui module).
  2. A smoke test, `packages/effect-ui/test/v4-ui-smoke.test.ts`, in the spirit of `packages/core/test/v4-api-smoke.test.ts` and `packages/react/test/v4-reactivity-smoke.test.ts`: it exercises every `effect/ui` API the package uses (the `dropPrevious` entry, `restore: false`, `Query.Service` key shape, `UiAtom.share` + `.set` structural logging, `Redacted` placeholders, dehydrate drop of a `Redacted` entry, history-restore skip), with assertions on the *behaviours this file depends on*. A churned behaviour then fails one named test.
  3. Narrow public surface: re-export nothing from `effect/ui` except where a type must appear in a signature; wrap the few opaque ones (`QadiDecision`) in package-owned names.
  4. The catalog entry `peerUi: ~4.2.0` and the dev catalog both live in `pnpm-workspace.yaml`; `pnpm update` moves the dev catalog to `latest` (the comment at `pnpm-workspace.yaml:7-18`), which can be past `~4.2.0`. Add a check that the installed `effect` satisfies `peerUi`, or the gate 14 sandbox will install a version the peer range rejects.
  5. A scheduled (non-blocking) CI job installs the newest `effect` and runs only the smoke test, to find churn before a dependency bump forces it.
- Catch: the smoke test; the import-list rule; gate 14 (installed peer range).
- Phase: 115 (catalog + smoke harness), 118.

### P11: Moving the decision readers from react to core is a breaking change with a wide blast radius

Moved names: `DecisionResult`, `DecisionOutcome`, `outcomeOf`, `currentDecision`, `ClientDecision`, `SeededAllow`/`SeededDeny`, `permits`, `isSeeded` (context).

- What goes wrong: `@qadi/react` stops exporting them. Consumers found in this repo outside `packages/react`:
  - `examples/nextjs-newsroom` (`src/client/Guards.tsx`, `Invalidation.tsx`, `Divergent.tsx`, `test/seed.test.tsx`, `app/edge/invalidate/page.tsx`, `e2e/ssr.spec.ts`), which `pnpm example` runs inside `pnpm check`;
  - `features/features/hydration-counts/hydration-counts.steps.test.ts` and `gate-instances.steps.test.ts` (BDD, `pnpm test:bdd`);
  - `apps/website/src/content/docs/docs/packages/react/{hooks,hydration}.md`, `concepts/hydration-reactivity.md` and `reference/upgrading.md` (compiled by `pnpm spec:website-examples`);
  - `spec/behaviors/09-react.md`, `19-hydration.md`, `spec/appendices/react-integration.md`, `README.md`, `packages/react/README.md` (type-checked fences, `pnpm spec:examples`);
  - `scripts/check-package-install.mjs` (the packed-consumer probes; the `@qadi/react` export probe at `scripts/check-package-install.mjs:1568-1571` fails if a probed name is absent from the packed react root);
  - `stryker.react.mjs:72` mutates `packages/react/src/DecisionOutcome.ts`.
- The mutation trap: `pnpm mutation` runs only on release PRs (`check:pr` skips it, AGENTS.md §15). A moved file silently leaves react's mutation set and is not in core's set until someone edits `stryker.config.mjs`; nothing fails until the release PR. Add the file to core's mutation config in the same commit and run the mutation run for that file once.
- Prevention: do the move as one atomic change with a complete grep, then a compile-driven sweep: delete the export from `packages/react/src/index.ts` first, run `pnpm typecheck`, fix every error. Keep an explicit checklist: `packages/react/src/index.ts`, `packages/react/test/surface.test.ts` (value list), `packages/core/test/surface.test.ts`, `spec/overview.md` (gate 13 `check-api-surface.mjs` requires every export named), the `NAMED_BARRELS` order rule (`packages/core/src/index.ts` groups must stay module-path ordered, values then types, names sorted), the types test `DecisionOutcome.tst.ts` (moves; its `NOT_CALLABLE_PIN_BUDGET` rows, if any, move by path), `Hydration.tst.ts`. Do not leave a deprecated re-export in react: the owner's rule is the complete design wins and breaking is fine (v1.15 context), and a re-export would keep two import paths for the single read the budget gate protects.
- Changeset and upgrade guide (AGENTS.md §15/§16): `.changeset/config.json` has a **`fixed`** group listing all nine published packages, so versions move together; the new `@qadi/effect-ui` must be added to that list (and to `tsconfig.build.json` *and* `tsconfig.json`, §16), or it versions apart and the `workspace:^` peer expectation breaks. Write one changeset per touched package (`@qadi/core` minor "**Breaking.**"-free additions, `@qadi/react` minor "**Breaking.**" removal, `@qadi/http`, `@qadi/testing`, `@qadi/effect-ui` new) in the existing style (see `.changeset/react-seed-fields-stated-once.md`: a bold **Breaking.** lead, what breaks and the migration, a link to the upgrade guide section). Add the upgrade-guide section to `apps/website/src/content/docs/docs/reference/upgrading.md` with before/after imports as compiled fences. The guide's existing structure uses "0.N" headings; confirm the version heading with the owner (a known open item: "the 0.13 changelog heading is the owner's call").
- Catch: `pnpm typecheck` (every importer), `pnpm test:bdd`, `pnpm example`, `pnpm spec:examples`, `pnpm spec:website-examples`, `pnpm spec:api` (gate 13), `pnpm spec:package` (gate 14, which installs the packed tarballs and type-checks a consumer), `pnpm surface:self-test`. A final repo-wide grep for each moved name with `from "@qadi/react"` returns nothing.
- Phase: 116 (the move), 119 (example), with the docs/changeset obligations in 116 and 118.

### P12: House-rule traps a new package trips (each is a gate failure, not a style note)

1. **Barrel and exports map.** `@qadi/effect-ui` is a named barrel: `export { … } from` groups, one value group then one type group per module, no inline `type`, module-path order, names in ASCII order, nothing else (`named-barrel` rule; add the package to `NAMED_BARRELS` at `scripts/check-house-style.mjs:2786`). `exports` is a closed map with the root only, no `./*` wildcard (AGENTS.md §9, ADR-QD-099). Gate 13 needs every export named in `spec/overview.md` (and a `surface.test.ts` value-list line for a package that has one; make `effect-ui` one).
2. **Gate 14 (`check-package-install.mjs`).** It packs each public package and installs it into an offline sandbox where `effect` and `react` are symlinked (`scripts/check-package-install.mjs:59`). The new package's `peerUi` expands to `~4.2.0` in the tarball; the sandbox's `effect` must satisfy it, which fails if the dev catalog moved past 4.2.x (see P10). A packed declaration may not name a path outside its package or into `src/` (check 3c): `effect/ui` types in public signatures are fine (a package import), a deep `../../` import is not. The consumer fixture must call the new package so the probe is not vacuous.
3. **`SCHEMA_ERROR_BUDGET` is keyed to one file.** The budget is `{ "packages/core/src/Errors.ts": 12 }` (`scripts/check-house-style.mjs:643-645`) and `[schema-error-table]` checks the AGENTS.md §4 table's class names against the classes *declared in that file*. If `DecisionUnavailable` is declared in `packages/effect-ui/src` (as the context file's layout suggests) the "13th" is not counted and the table check can fail or pass vacuously. Declare it in `Errors.ts` (core needs to decode it for `decisionsRoute` and the client codec anyway), then update the count to 13, the §4 table row (and the "Twelve"/"Nine cross..." prose), and `spec/decisions` text in one change. Remember the test that says "does a codec need this error's shape".
4. **`UNTRUSTED_DECODE_BUDGET`** counts `Schema.decode*`, `onExcessProperty`, `JSON.parse` and `exceedsJsonDepth` tokens per file (§7a). `ClientDecisionWire`'s `Schema.decodeTo` is its own row in `packages/core/src/…` per the context; `readPageState` and the cookie reader must hold none, and must call `untrustedDecoder`. A stray `JSON.parse` of the cookie fails the gate.
5. **`no-node-builtin-import` and HMAC.** The rule blocks `node:*` and the bare names `crypto`, `buffer`, `url`, `util`, … as imports in `packages/*/src` (`scripts/check-house-style.mjs:315`). The global `crypto.subtle` is not an import and is not matched, which is a trap in itself: it compiles, passes the gate and silently breaks a runtime with no global WebCrypto, and `crypto.randomUUID` is separately banned (`scripts/check-house-style.mjs:215`). Use `effect/crypto` (`Mac.hmacSha256`, `Digest.sha256`, `WebCrypto.layer`): Effect-native, runtime-neutral and consistent with the "Prefer Effect-native modules" rule. Do not use `Buffer`; use `Uint8Array`/`effect/Encoding`.
6. **No ambient DOM/global state.** `document.cookie` at module scope breaks SSR and runtime neutrality, and a `let` at module scope is counted by `MODULE_STATE_BUDGET` (§6). Read the cookie through an injected service the app provides (browser: a layer reading `document.cookie`; server: the request). No `console.*`, no `process.env`: the HMAC secret is a `Redacted` config value, never an env read in `src`. Memo `WeakMap`s are `const`.
7. **`NOT_CALLABLE_PIN_BUDGET`.** Every negative `toBeCallableWith`/`toBeConstructableWith` pin is counted per file in a table in AGENTS.md §6 and in `scripts/check-house-style.mjs`; it needs a positive twin with the same subject text (`[not-callable-control]`), and a pin on an `Effect`-returning function must go through `Params<…>`/`paramsOf(…)` because tsconfig.tstyche.json compiles with `floatingEffect` off (§6). Likely pins here: `decision()` refuses a missing `reads.qadiSubject`; `Cannot` requires `denied`; `gate` requires `allowed`; the projected-resource parameter refuses the full resource (P5d). Each is a row in the table and the budget, in the same commit as the `.tst.ts`.
8. **`DECISION_READ_BUDGET` and the fence rule** (P1c): re-key, split, widen the trigger.
9. **Doc-comment shape and AGENTS.md amendments.** New services use `Context.Service` with a separate `…Shape`, layers as top-level consts, `Effect.fn`, `Match` not `switch`, no `as`/`any`/`!`; a new `switch` or `Effect.fnUntraced` is a budget edit. `decisionLayer(catalog, { role })` is a plain function returning a layer, which is fine; the "layer beside its service" rule applies.
10. **`HAS_CUSTOM_BUDGET`**: `Whole` projection for `HasCustom` means the example must not use `hasCustom` outside the budgeted step file; any `hasCustom` in `examples/` is a budget edit.
11. **Spec-first, ids, traceability.** `spec/behaviors/35-effect-ui.md` + `index.yaml`, `@REQ-QD-NNN`-tagged features, ids from `scripts/next-id.mjs`; a placeholder id (`ADR-QD-NEXT`) anywhere in source/tests fails `[no-numbering-placeholder]` (§11). ADR numbers must equal file numbers (gate 10). Fences in `spec/behaviors/*.md` are compiled (`typescript`/`tsx` fences must type-check; `ts` fences are listings).
12. **`pnpm example` and the mutation chain.** A new example app must be added to `pnpm example` or it is ungated; a new package needs a `stryker.effect-ui.mjs` and a clause in the `mutation` script (`package.json:30`), checked on release PRs only.
13. **`pnpm circular`.** Core gains its first `effect/reactivity` import and the moved `outcomeOf` module must stay a near leaf (`packages/react/src/DecisionOutcome.ts:46-60` kept its imports to `SeededDecision.ts` and `SubjectAtom.ts` precisely to avoid a cycle, ADR-QD-037). `subjectsEqual` lives in react's `SubjectAtom.ts` and is imported by `outcomeOf`: when `outcomeOf` moves, `subjectsEqual` (or its equality) must move or be re-derived in core, or core would import react. Decide the home before moving.
- Catch for the whole list: `pnpm check` (the one gate). Run `pnpm check:pr` early in phase 116 and 118 since a missing budget row fails immediately, and `pnpm check` for the mutation step before the PR.
- Phase: 115-119, front-loaded: the budget/table edits belong in the first plan of 116 and 118, not the last.

### P13: The refresh loop turns a transient failure into a request storm

- What goes wrong: F10's `refetchInterval` is 5 s on failure and 5 min on success. Every watching browser retries every 5 s through an outage, and entries share batches only by luck of alignment. `previousSuccess` is retained across the failure (P1c), so a UI built on raw reads would show allow-then-denied flicker.
- Prevention: jitter is not provided by `refetchInterval`; add backoff by failure tag (P8c), and make `RecheckDecisions` cheap. Keep all reads through `outcomeOf` so the flicker is `Failed` (denied arm), never a stale allow.
- Catch: a Play test with a failing server over a `TestClock` hour: count requests.
- Phase: 118.

### P14: A hidden-by-denial component still ships its data

- What goes wrong: `renderToHtml` ships every settled entry, "including typed Failures and entries no view renders" (`E:ui/html/HtmlServer.ts:172-175`). A `Can` that hides content when denied does not stop that component's *own data queries* from running and landing in page state. Hiding is presentation; the page state is public.
- Prevention: the example and docs show the server-side projection (the `@qadi/http`/core projection) deciding which rows/fields are fetched, with `Can` for presentation only; a seeded `Deny` must not have been preceded by a fetch of the denied data. Document in the guide: "Read data is public".
- Catch: example SSR test with a canary in a denied article's body: absent from `serializeState`.
- Phase: 119.

### P15: Tests that pass for the wrong reason in Story/Scene/Play

- What goes wrong: `given(model, queries, shared)` with a loaded `QadiDecision` result skips the very path under test; a required read with no value makes `given` throw (context file). A Scene that gives `.loaded("decision", SeededAllow)` proves rendering, not the subject-switch behaviour. Play with `TestHost.layer()` + `TestClock`: batch delays and `refetchInterval` need explicit `adjust`.
- Prevention: each P1/P2/P7 test must drive the real `decisionLayer` with a scripted evaluator (use `@qadi/testing`'s `makeSeededAllow`/`makeSeededDeny`/`subjectState` for the seeds, and `scriptedPort`/`PortReply` for broken ports, never a hand-written failing layer: `PORT_DOUBLE_BUDGET`, AGENTS.md §6). Seed fixtures must build through the codec, not by hand-assembled classes, so the wire is covered.
- Phase: 118, 119.

### P16: The `Can`/`Cannot` headless children and slot opacity

- What goes wrong: slots are optional but opaque: a component cannot tell whether one was passed (context). A `Cannot` without a `denied` slot renders nothing for a denial, which is correct, but a `Can` without `pending`/`failed` handling can render children during `Pending` if the author passes a children-as-allowed shortcut.
- Prevention: `gate` is exhaustive (`allowed` required, others optional with documented defaults: pending covers Rechecking, failed omitted falls to denied then nothing, an Allow with non-advisory obligations renders `obligated` else `denied`). The last rule is the dangerous one: an allow with an unhandled obligation must not render as allowed. Pin with a test per arm, including the obligated-without-arm case. Headless children's invocation shape is to be confirmed against `03_headless` (listed already in phase 118).
- Catch: `gate` table test over `{Pending, Rechecking, Allowed(no obligations), Allowed(advisory), Allowed(non-advisory), Denied, Failed}` x `{arms present|absent}`.
- Phase: 118.

---

## Minor Pitfalls

### P17: Computing a key synchronously inside `args`
`effect/crypto` is effectful and `args` functions are synchronous. The key is computed once where the identity enters (server, from the session; client, read from the cookie) and stored in `QadiSubject`'s state; `args` only reads it. Prevention: no `Effect.runSync` in `args`; a house-style check for `runSync` in `packages/effect-ui/src`.

### P18: `UiAtom.share` is writable by default
The shared subject atom must be read-only (context). A writable atom exposes `.set` with structural-logged args (`Q:UiAtom.ts:214-218`). Pin with a tstyche check that `QadiSubject.set` does not exist (negative pin with a positive twin; budget row, P12.7).

### P19: Object-identity assumptions
`Atom.family`-style structural keys vs `UiAtom` keys: do not assume two equal policies share an entry; the Query key is the canonical JSON of args, so policy refs (strings) are fine, structural policy objects are not (the measured 737 B / 56 µs per key). Never put a policy object in args.

### P20: `restore: false` and `persist`
No `persist` on the query (F13). `QueryPersistence.ts` would write decisions to storage. Pin: `QadiDecision` has no `persist` (smoke test).

### P21: Test-only exports in the production barrel
`makeSeededAllow`, `makeSeededDeny`, `subjectState` belong in `@qadi/testing` only (F22). Keep them out of the effect-ui barrel; gate 13 will demand rows for anything exported.

### P22: Documentation fences that use the old names
`pnpm spec:website-examples` and `pnpm spec:examples` compile fences. A fence importing a moved name from `@qadi/react` fails after P11; a fence in the new guide that reads a raw `AsyncResult` for a decision must carry the `// qadi:raw-decision-read — <reason>` opt-out or fail.

### P23: Cookie handling details
The cookie is read by JS, so not `HttpOnly`; it carries only `id#digest` (or the HMAC'd key). Set `Secure`, `SameSite=Lax`, a path, and clear it on sign-out. Do not put anything in it that is useful on its own: the key authorises nothing, which is what makes it safe to read from script.

---

## Phase-Specific Warnings

| Phase | Topic | Likely Pitfall | Mitigation |
|-------|-------|----------------|------------|
| 115 Effect 4.2 | Dev catalog to 4.2.0, `peerUi` | P10: catalog `latest` outruns `~4.2.0`; gate 14's sandbox `effect` | Pin via the lockfile; check installed `effect` satisfies `peerUi`; add smoke harness skeleton |
| 115 | `v4-api-smoke` | Moving 4.1.2 to 4.2.0 changes `effect/reactivity`/`Match` behaviour core depends on | Run `pnpm check` green before any feature work, per the plan |
| 116 Core | `outcomeOf<E>` move + covered re-check | P1a, P1c: seed of another subject read as allowed; `previousSuccess` read | Subject key inside the covered re-check; move tests untouched; re-key `DECISION_READ_BUDGET` and widen fence trigger |
| 116 | `subjectsEqual` and cycles | P12.13: core importing react, or a cycle via `DecisionOutcome` | Decide the equality's home before the move; `pnpm circular` first |
| 116 | `definePolicies`, `subjectKeyOf` | P2f, P5c: 32-bit hash, unstable hash | `effect/crypto` SHA-256/HMAC; encode canonical JSON; property tests |
| 116 | `resourceKeyProjection`, `ResourceWire` | P5a, P5b, P5d: `{}` vs `undefined`, `-0`, non-JSON leaf | One canonicalising function; round-trip property test; typed `Result` |
| 116 | `decideEach` | P6d: forEach short-circuits; unbounded concurrency | `Effect.result` per row, bounded concurrency, no `orDie` |
| 116 | `ClientDecisionWire` | P3c, P9: deny-list leaks new fields; `EncodeFailed` | Allow-list `pick`, field-classification test, JSON round trip, `UNTRUSTED_DECODE_BUDGET` row |
| 116 | `DecisionUnavailable` | P12.3: 13th Schema error outside `Errors.ts` | Declare in `Errors.ts`; update budget, §4 table and prose together |
| 117 HTTP | `decisionsRoute` | P8a, P6e, P4c: body subject trusted; unbounded batch; cacheable | Session-only subject, key compare, caps via `untrustedDecoder`, `no-store` + `Vary: Cookie` |
| 117 | Reply shape | P6c, P2g: positional rows, missing key | Rows carry id and the evaluated key; per-row `Result` mapped to typed failures |
| 118 Binding | Prototypes (a), (b), plus (c) | P6a/b, P1b, P7: window, `decisionAt`, late-mounted gate in the fetch-free window | Add prototype (c) and gate its outcome before building `decision()`/`decisions()` |
| 118 | `decision()`/`decisions()`/`gate` | P1a, P1d, P16 | Single constructor with `dropPrevious`/`restore: false`; key-checked `outcomeOf`; exhaustive `gate` table test |
| 118 | `decisionLayer`, resolver | P6a-c, P7: batch key, delay, completion, self-interrupt signal | String group key, `setDelay`/`batchN`, per-row completion, reporter on repeated interrupts |
| 118 | `readPageState` | P2b, P2c: partial drop; raw state reaches `hydrate` | Whole-payload refusal, branded return, `untrustedDecoder` over the whole state, deep payload test |
| 118 | New-package plumbing | P12 (all): barrel, gates 13/14, tsconfigs, changeset `fixed`, stryker | Budget/table edits in the first plan, not the last |
| 119 Example | Server handler | P4a, P2e: shared registry, cacheable HTML | Per-request registry and handler, `no-store`, `static: false`, concurrent-request SSR test |
| 119 | Mutation guarded route | P8b: presentation allow trusted | e2e: forged projection allowed by `/qadi/decisions`, 403 by the guarded route |
| 119 | Sign-out/switch | P1d, P2d, P2g | Navigation-based switch or atom-first write; Back-after-switch Play test |
| 119 | Newsroom example port | P11: moved names | Compile-driven sweep; `pnpm example` in `pnpm check` |

## Research Gaps (prototype before building)

- **(a) RequestResolver window**: do a page's fetches land in one window? (context prototype a; P6b).
- **(b) `decisionAt` Pending rule for `queryMany`**: lookup keyed by the current subject (context prototype b; P1b).
- **(c) New: late-mounted gate inside the fetch-free window.** Does a gate first watched after startup invalidation, while the window is open, get re-checked? Source says it does not (`Q:Query.ts:6097-6101`, `6949-6990`); confirm with the `Ssr` harness before choosing between "invalidate on first watch" and "hydrate as static".
- **(d) What a `Redacted` in a component Model does to SSR adoption** (P3e): source docs imply the Model is not serialised at all; confirm.
- **(e) Strictness of `effect/ui`'s own hydrate decode** (excess properties, depth) on non-qadi entries (P2c): determines whether `readPageState` must re-serialise the whole state.

## Sources

- `effect@4.2.0` `src/ui/Query.ts` (lines cited inline), `src/ui/Component.ts` (`:2443`, `:4211-4228`), `src/ui/internal/queries.ts` (`:141-180`, `:197-215`, `:254-291`), `src/ui/internal/queryRun.ts` (`:460-475`), `src/ui/UiAtom.ts` (`:106-110`, `:205-222`), `src/ui/MessageLog.ts` (`:1505-1545`, `:2162-2209`), `src/ui/internal/schemaRedact.ts`, `src/ui/internal/queryCore.ts` (`:432-457`), `src/ui/html/HtmlServer.ts` (`:1-30`, `:120-180`, `:243`), `src/RequestResolver.ts` (`:40-100`, `:324-346`), `src/internal/request.ts` (`:78-92`, `:140-147`, `:193`), `src/crypto/{Digest,Mac,WebCrypto}.ts`, `src/Hash.ts` (`:344`, `:449-454`), `ai-docs/src/90_ui/{05_state,09_server}`. Confidence HIGH (primary source, read this session).
- Repo: `AGENTS.md` §4-§9, §13, §15, §16; `scripts/check-house-style.mjs` (`:215`, `:315`, `:643`, `:697-723`, `:2786`); `scripts/lib/raw-decision-read.mjs`; `scripts/check-package-install.mjs`; `packages/react/src/{DecisionOutcome,SeededDecision}.ts`; `packages/core/src/DecisionWire.ts`; `spec/decisions/{217,218}`; `.changeset/config.json`; `pnpm-workspace.yaml`; `stryker.react.mjs`. Confidence HIGH.
- `.planning/milestones/v1.15-CONTEXT.md` for the settled design. The owner-private design artifacts it links were not read; they are the source of F1-F24 detail beyond the context file.
