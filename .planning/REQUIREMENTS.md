# Requirements: Qadi v1.15 Effect UI Binding

**Defined:** 2026-12-02
**Core Value:** An authorization decision is never wrong and never silent.

**Source:** the settled design `.planning/milestones/v1.15-CONTEXT.md` (API draft 2 and the F1–F24 resolutions, all the owner's) and the milestone research `.planning/research/SUMMARY.md` (with STACK, FEATURES, ARCHITECTURE and PITFALLS). Branch `effect-ui`, off `main` at `9c85c380`, strictly serial (115 → 119).

**Owner decisions, 2026-12-02 (after research):**
- The sink type `DecisionOutcome` is renamed `EvaluationOutcome`; the moved react API keeps its names.
- Covered re-check is protected twice: react drops a held seed while a subject change is pending, and a seed carries its subject key, which `outcomeOf` checks. Amending the react tests that pin the old rule is approved.
- The policy reference hash is a sync 32-bit hash over the canonical policy text: drift detection, not a security boundary.
- `@qadi/effect-ui` imports `effect/ui` as a named barrel import, with a one-line AGENTS.md §1 exception.
- Taken as recommended: `subjectsEqual` stays in react; `decisionsRoute` registers directly (not through `unguardedRoutes`).

## v1.15 Requirements

### Effect 4.2 (Phase 115)

- [x] **EF42-01**: The workspace develops against `effect@4.2.0` with `@effect/vitest`, `@effect/atom-react` and `@effect/platform-node` moved with it, through a `--no-save` update. `pnpm-workspace.yaml` gains only a named `peerUi: ~4.2.0` catalog with a drift comment; no catalog pin replaces `latest`, and no package manifest changes.
- [x] **EF42-02**: `v4-api-smoke` pins the 4.2 APIs this milestone depends on: `effect/crypto` (`Mac`, `Digest`, `WebCrypto`), `AsyncResult.success(_, { waiting })`, `Hash.string` and the 4.2 `Cookies` shape.
- [x] **EF42-03**: A full `pnpm check` (mutation, gates 11–14, website build and examples included) exits 0 on 4.2.0 before any later phase lands. AGENTS.md's version mentions are current, and the bump is recorded as a CCR row with no changeset.

### Core: moved decision readers (Phase 116)

- [x] **CMOV-01**: Core's sink type `DecisionOutcome` (and `SinkCodec`'s private `outcomeOf`) is renamed `EvaluationOutcome` in one mechanical commit with no behaviour change.
- [x] **CMOV-02**: `DecisionResult<E>`, `DecisionOutcome<E>`, `outcomeOf<E>`, `currentDecision`, `ClientDecision`, `SeededAllow`/`SeededDeny`, `permits` and `isSeeded` are exported from `@qadi/core` and no longer from `@qadi/react`, with no deprecated re-export. The verdict-to-seed table and the seed-agreement rule exist once, in core, and react's hydration engine calls them. Barrels, `spec/overview.md`, the `surface.test.ts` lists, Stryker mutate lists and type-pin budget rows move in the same change. `awaitingSubject`, `subjectPending` and `subjectsEqual` stay in react.
- [x] **CMOV-03**: `outcomeOf` reads a waiting server seed as the seed's verdict only when the seed's subject key equals the current subject key; a mismatched or keyless waiting seed reads `Pending`, a waiting client answer reads `Rechecking`, and a failure never reads its `previousSuccess`. A property test over {Initial, Success(seed or client), Failure with previousSuccess} × waiting × key equal or different pins it.
- [x] **CMOV-04**: In `@qadi/react`, a held seed is dropped while a subject change is pending, so a previous subject's seed never reads `Allowed`. The react tests that pinned the old rule are amended (owner-approved 2026-12-02) and the change is recorded in the ADR amending ADR-QD-017, 093, 217 and 218.
- [x] **CMOV-05**: `DECISION_READ_BUDGET` is re-keyed and split for the moved file and counts the new reads in both directions; the doc-fence raw-read trigger covers `@qadi/(react|core|effect-ui)`, and no existing fence trips it.

### Core: keys, wire and batch (Phase 116)

- [x] **CWIRE-01**: `definePolicies(record)` returns a `PolicyCatalog` whose typed `ref(name)` encodes `name#hash` (a sync hash of the canonical policy text, memoised per policy object) and whose `resolve(ref)` fails closed on an unknown name or a hash mismatch. A tampered-hash test fails closed, and the spec states the hash detects drift and is not a security boundary.
- [x] **CWIRE-02**: `subjectKeyOf` returns `id#digest` over sorted roles, sorted permissions and attributes, HMAC-keyed through `effect/crypto` when a secret is given, with no Node built-in. Property tests show it is order-independent, changes when any attribute changes, and differs between keyed and unkeyed.
- [x] **CWIRE-03**: `resourceKeyProjection(policy)` returns `None`, `Paths` (plus `id` for any scoped leaf) or `Whole` (`HasCustom` or unanalysable), with nested paths taken whole and `{}` distinct from `undefined`. A property test shows evaluating the projected resource gives the same decision as the full resource.
- [x] **CWIRE-04**: `ResourceWire` is canonical, bounded JSON that keeps a missing field distinct from `null`, maps `-0` to `0`, and refuses non-finite or non-JSON values with a typed result rather than a throw. Property tests show an `undefined` and a `null` resource never share an encoded key, and that a resource and its JSON round trip encode identically.
- [x] **CWIRE-05**: `AuthSubjectWire` encodes sets as sorted arrays. `ClientDecisionWire` is built from an allow-list of decision-wire fields plus the seed's subject key, and a field-classification test fails when a decision-wire field is neither carried nor listed as withheld. Every verdict shape round-trips; decoding goes through `untrustedDecoder`, with its `UNTRUSTED_DECODE_BUDGET` and AGENTS.md §7a rows.
- [x] **CWIRE-06**: `decideEach(policy, resources)` returns a per-resource `Result<Decision, EvaluationError>` with bounded concurrency and never fails the whole call; its span key is declared once in `EvaluationSpan.ts`, with the span-key budget row updated.
- [x] **CWIRE-07**: Core's `DecisionsWire` holds the batch request and reply, a closed refusal union, `DECISIONS_ROUTE_PATH` and `answerDecisions(catalog)(body)`, which never fails and replies with the evaluated subject key and per-row ids. `DecisionUnavailable` (`Evaluation` or `UnknownPolicy`) is declared in `Errors.ts` as the 13th `Schema.TaggedError`, with `SCHEMA_ERROR_BUDGET` and the AGENTS.md §4 table updated together.
- [x] **CWIRE-08**: `@qadi/testing` exports `makeSeededAllow` and `makeSeededDeny`.
- [x] **CWIRE-09**: Changesets cover core, react (Breaking) and testing; the upgrade guide shows the moved imports in compiled before/after fences; overview rows, behaviour docs, invariants and ADRs are updated in the same changes.

### HTTP: the decisions endpoint (Phase 117)

- [x] **DROUTE-01**: `decisionsRoute(catalog)` serves `POST` at core's `DECISIONS_ROUTE_PATH` through `answerDecisions`, registered directly and registering nothing in `PermissionRegistry`. It evaluates with the session's subject only; a request whose subject key differs from the session's is refused with no evaluation.
- [x] **DROUTE-02**: Every response, success or error, carries `Cache-Control: private, no-store` and `Vary: Cookie`.
- [x] **DROUTE-03**: A request over the row cap (101 rows), an oversize body and a 10 000-level-deep resource each get a typed refusal, never a `RangeError` or a 500.
- [x] **DROUTE-04**: The behaviour doc states that a decisions allow is presentation, not enforcement (enforcement stays `addGuardedRoute`/`guardApi`); the barrel line, overview rows and changeset land with it.

### Binding: `@qadi/effect-ui` (Phase 118)

- [x] **EUI-01**: The spec comes first: `spec/behaviors/35-effect-ui.md` and its index entry, the binding ADR and the policy-reference keying ADR, invariant evidence rows, traceability, `@REQ-QD-NNN` features, and an AGENTS.md Effect UI section with the §1 named-import exception.
- [x] **EUI-02**: The `@qadi/effect-ui` package exists at `0.12.0` with peer `catalog:peerUi`, both tsconfig graphs, a root-only named barrel, coverage at 90%, a Stryker config, the changeset `fixed` entry, and gates 13 and 14 green from its first commit.
- [x] **EUI-03**: A house-style rule with a planted self-test allows `@qadi/effect-ui` source to import only `effect/<Module>`, `effect/ui` and `effect/ui/testing`, refuses `effect/ui/html*`, `effect/ui/kit*`, internal and deep `effect/ui/<Module>` paths, and refuses any `effect/ui` import in core, http, react and testing.
- [x] **EUI-04**: Before `decision`/`decisions` are built, five prototypes are run and their outcomes recorded in the spec: one resolver window per page, `decisionAt`'s Pending rule for `queryMany`, a late-mounted gate and the startup re-check's timing against adoption, a `Redacted` in a model against server-render adoption, and Effect's hydrate-decode strictness. The headless invocation is confirmed against the guide.
- [x] **EUI-05**: `QadiSubject` is a shared, kept-alive, read-only subject state whose only write is the `SetSubject` command service with redacted args; `subjectInitialValue` and `qadiReads` seed and read it, logged out is core's anonymous subject, and a type pin shows `QadiSubject.set` does not exist.
- [x] **EUI-06**: `QadiDecision` and `decisionLayer(catalog, { role, evaluate, disclose? })` with a required role: remote evaluation by default through one grouped request resolver (5 ms window, 100 per batch, string key, every row completed on its own, so a bad row fails only its entry and never becomes a defect); local evaluation opt-in, failing closed without the whole subject; the server role never ships a failure; a subject-key mismatch interrupts and reports without a fetch loop; an unknown policy causes no retry storm.
- [x] **EUI-07**: `decision` and `decisions` are the only entry constructors: `restore: false`, `dropPrevious: true` where available, args typed to require `reads.qadiSubject` and carrying only the subject key (nothing redacted), pinned by type tests.
- [x] **EUI-08**: `gate`, `isAllowed`, `decisionAt`, `visibleOf` and `isVisible` all read through `outcomeOf`. A `gate` table covers every outcome and arm (obligated included); no frame reads `Allowed` after `SetSubject(B)`; a `queryMany` subject switch reads `Pending` on every row; `DECISION_READ_BUDGET` refuses a raw read in the package.
- [x] **EUI-09**: Headless `Can` and `Cannot` own their query and hand the result to the parent's view; a type pin shows `Cannot` requires `denied`.
- [x] **EUI-10**: `RecheckDecisions` re-checks on demand, and mutations list `QadiDecision` in `invalidates` as the primary path. On the client every hydrated seed is re-checked after adoption, a gate mounted later included, and `onSeedSuperseded` reports a changed answer.
- [x] **EUI-11**: `readPageState(text)` is the only parse of page state, through `untrustedDecoder`: a 50 000-level payload gets a typed refusal, one decision entry naming another subject key refuses the whole payload, static payloads are refused, and a refusal leads to a fresh client render reported with a count.
- [x] **EUI-12**: A canary test shows a sentinel subject attribute and a decision trace are absent from serialized page state, the message log, history and every result snapshot.
- [x] **EUI-13**: `@qadi/testing` exports `subjectState`, pinned equal to the binding's type; `v4-ui-smoke.test.ts` pins the `effect/ui` behaviour used and that the installed `effect` satisfies `peerUi`; the website page, README row, upgrade guide and changesets land.

### Example app (Phase 119)

- [x] **EXAPP-01**: An Effect UI example app renders on the server through its own per-request handler around `renderToHtml`, with a per-request registry, the `qadi_subject` cookie (`Secure`, `SameSite=Lax`, cleared on sign-out), and `private, no-store` plus `Vary: Cookie` on seeded pages. A concurrent test shows two subjects' pages each hold only their own decisions.
- [x] **EXAPP-02**: Hydration shows no flash: a seeded decision causes no client fetch inside the window and its first frame matches the seed; a page for A loaded with B's cookie adopts no seed and starts `Pending`; a gate mounted later fetches.
- [x] **EXAPP-03**: The app has a hidden denied action, a 200-row table served in two requests, and a route guarded by `@qadi/http`, where a forged projection allowed by the decisions endpoint still gets 403. A canary in a denied body never reaches page state.
- [x] **EXAPP-04**: Play and server-render tests cover sign-out (no `Allowed` frame) and back-after-switch (re-fetched as B); the newsroom example uses the core imports; `pnpm example` runs both examples inside `pnpm check`.

## Future Requirements

- **EUI-F1**: `reactivityKeys` as an opt-in alternative to `invalidates`, for apps that supply `Reactivity`.
- **EUI-F2**: Hardening of `localEvaluation` (browser evaluator size, secure-context crypto).
- **DEVT**: Devtools for every host, Effect UI included (next milestone, `.planning/MILESTONE-CONTEXT.devtools.md`).

## Out of Scope

| Feature | Reason |
|---------|--------|
| Route guards in `@qadi/effect-ui` | Effect UI has no guard concept; enforcement stays in `@qadi/http` |
| Query `persist` for decisions | A persisted allow outlives sign-out (F13) |
| Structural policies in query args | 737 B and 56 µs per key; replaced by policy references (F8) |
| `effect/ui/html` or `/kit` in the binding | Host-specific; only the example app uses them |
| Hooks-style `useCan` API | Not how Effect UI composes; headless `Can`/`Cannot` instead |
| A cryptographic policy hash | Owner chose a sync drift-detection hash (2026-12-02) |
| Deprecated re-exports from `@qadi/react` | Breaking changes are fine; a clean move wins |
| Any release or publish | Only on the owner's explicit request |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| EF42-01 | Phase 115 | Complete |
| EF42-02 | Phase 115 | Complete |
| EF42-03 | Phase 115 | Complete |
| CMOV-01 | Phase 116 | Complete |
| CMOV-02 | Phase 116 | Complete |
| CMOV-03 | Phase 116 | Complete |
| CMOV-04 | Phase 116 | Complete |
| CMOV-05 | Phase 116 | Complete |
| CWIRE-01 | Phase 116 | Complete |
| CWIRE-02 | Phase 116 | Complete |
| CWIRE-03 | Phase 116 | Complete |
| CWIRE-04 | Phase 116 | Complete |
| CWIRE-05 | Phase 116 | Complete |
| CWIRE-06 | Phase 116 | Complete |
| CWIRE-07 | Phase 116 | Complete |
| CWIRE-08 | Phase 116 | Complete |
| CWIRE-09 | Phase 116 | Complete |
| DROUTE-01 | Phase 117 | Complete |
| DROUTE-02 | Phase 117 | Complete |
| DROUTE-03 | Phase 117 | Complete |
| DROUTE-04 | Phase 117 | Complete |
| EUI-01 | Phase 118 | Complete |
| EUI-02 | Phase 118 | Complete |
| EUI-03 | Phase 118 | Complete |
| EUI-04 | Phase 118 | Complete |
| EUI-05 | Phase 118 | Complete |
| EUI-06 | Phase 118 | Complete |
| EUI-07 | Phase 118 | Complete |
| EUI-08 | Phase 118 | Complete |
| EUI-09 | Phase 118 | Complete |
| EUI-10 | Phase 118 | Complete |
| EUI-11 | Phase 118 | Complete |
| EUI-12 | Phase 118 | Complete |
| EUI-13 | Phase 118 | Complete |
| EXAPP-01 | Phase 119 | Complete |
| EXAPP-02 | Phase 119 | Complete |
| EXAPP-03 | Phase 119 | Complete |
| EXAPP-04 | Phase 119 | Complete |

**Coverage:**
- v1.15 requirements: 38 total
- Mapped to phases: 38
- Unmapped: 0

---
*Requirements defined: 2026-12-02*
*Last updated: 2026-12-02 after roadmap*
