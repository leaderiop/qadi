# Phase 116: Core - Context

**Gathered:** 2026-12-03
**Status:** Ready for planning

<domain>
## Phase Boundary

`@qadi/core` owns everything an Effect UI binding needs: the decision readers moved out of `@qadi/react` with
a covered re-check that never reads a stale or foreign allow, policy references, subject keys, resource
projection, wire codecs, per-resource batch evaluation and the decisions envelope. Requirements CMOV-01..05
and CWIRE-01..09. `@qadi/http`'s `decisionsRoute` is Phase 117; `@qadi/effect-ui` and its `subjectState`
fixture are Phase 118.

The design is the owner's and is locked (`.planning/milestones/v1.15-CONTEXT.md`, API draft 2 and F1-F24,
plus the owner's decisions of 2026-12-02 in `.planning/REQUIREMENTS.md`). What binds this phase:

- **Moved from `@qadi/react`, names kept:** `DecisionResult<E = EvaluationError>`, `DecisionOutcome<E>`,
  `outcomeOf<E>`, `currentDecision`, `ClientDecision`, `SeededAllow`/`SeededDeny`, `permits`, `isSeeded`.
  React stops exporting them with no deprecated re-export (Breaking). `awaitingSubject`, `subjectPending`
  and `subjectsEqual` stay in react. Core takes its first `effect/reactivity` import (`AsyncResult`).
- **The sink type is renamed `EvaluationOutcome`** (owner, 2026-12-02), so the moved react type keeps its name.
- **Covered re-check, protected twice** (owner, 2026-12-02): react drops a held seed while a subject change
  is pending, and a seed carries its subject key, which `outcomeOf` checks. A waiting seed reads as its
  verdict only when its key equals the current one; a mismatched or keyless waiting seed reads `Pending`; a
  waiting client answer reads `Rechecking`; a failure never reads its `previousSuccess`.
- **Policy catalog (F8):** `definePolicies(record)` → `PolicyCatalog` with typed `ref(name)` = `name#hash`
  and `resolve(ref)`, failing closed on an unknown name or a hash mismatch. The hash is a **sync 32-bit hash
  over the canonical policy text, memoised per policy object: drift detection, not a security boundary**
  (owner, 2026-12-02; a cryptographic hash is out of scope).
- **Subject key (F5):** `SubjectKey` = `id#digest` over sorted roles, sorted permissions and attributes;
  HMAC-keyed with a server secret when one is given; memoised per subject object; `effect/crypto`, no Node
  built-in.
- **Resource projection (F6):** `resourceKeyProjection(policy)` from `LEAF_NEEDS`/`referencesResource` via
  `foldPolicyCases`: `None` | `Paths` (+ `id` for any scoped leaf) | `Whole` (`HasCustom` or unanalysable);
  nested paths whole; `{}` ≠ `undefined`.
- **Batch (F9):** `decideEach(policy, resources)` → per-resource `Result<Decision, EvaluationError>`, never
  failing the whole call; not `filter`.
- **Wire codecs (F20, F22):** `ResourceWire` (bounded JSON), `AuthSubjectWire` (sets as sorted arrays),
  `ClientDecisionWire` (union of `DecisionWireAllow/Deny` with disclosure + seed wire structs, `Schema.decodeTo`
  the classes, built from existing fields, no `Redacted` inside, an `UNTRUSTED_DECODE_BUDGET` row). `…Wire`
  names, no tag, `make…` fixtures.
- **Envelope (CWIRE-07):** core `DecisionsWire` holds the batch request and reply, a closed refusal union,
  `DECISIONS_ROUTE_PATH` and `answerDecisions(catalog)(body)`, which never fails and replies with the
  evaluated subject key and per-row ids. `DecisionUnavailable` (`"Evaluation" | "UnknownPolicy"`) is the 13th
  `Schema.TaggedError`, in `Errors.ts` (F23).
- **Testing:** `@qadi/testing` exports `makeSeededAllow` and `makeSeededDeny`.

**Required plan order (roadmap):** the sink rename first, because every later change names the moved type;
then the moves (the seed records, then the decision readers with the covered re-check); then the rest (wire
codecs, policy catalog, subject key, projection, `decideEach`, the decisions envelope, the testing
fixtures). The catalog, subject key, projection and `decideEach` plans do not depend on each other; the
envelope needs all four. Budget and table edits go into the first plan that needs them, not the last,
because a missing row fails `pnpm check:pr` at once.

**Research:** needed for plan 3 only: the `outcomeOf` move with the covered re-check, read against
ADR-QD-217 and ADR-QD-218, and the count of raw reads for `DECISION_READ_BUDGET` (counted on the written
code, not guessed). The other plans follow existing precedents.

**Breaking:** yes. React's changeset is a Breaking minor with an upgrade-guide section. The react tests that
pinned the old held-seed rule are amended; the owner approved that on 2026-12-02.

</domain>

<decisions>
## Implementation Decisions

### Plan boundaries and records
- Ten plans, in the required order:
  1. Rename the sink `DecisionOutcome` (`DecisionRecord.ts:59`) to `EvaluationOutcome`, and `SinkCodec.ts:186`'s
     module-private `outcomeOf`, in one mechanical, type-checked commit with no behaviour change (CMOV-01):
     core src, bench and tests, devtools model and tests, `features/.../devtools-simulator` steps, and any
     `spec/` or website fence naming the sink type.
  2. Move the seed records (`SeededDecision.ts`), extract the verdict-to-seed table and the seed-agreement
     rule into core, split `Hydration.tst.ts` (CMOV-02, first half).
  3. Move the decision readers (`DecisionOutcome.ts`) with the covered re-check; react's held-seed drop;
     `DECISION_READ_BUDGET` split; doc-fence trigger widened (CMOV-02 second half, CMOV-03, CMOV-04, CMOV-05).
     The only plan that needs `--research-phase`.
  4. Wire codecs: `ResourceWire`, `AuthSubjectWire`, `ClientDecisionWire` (CWIRE-04, CWIRE-05).
  5. Policy catalog (CWIRE-01). 6. `subjectKeyOf` (CWIRE-02). 7. Resource projection (CWIRE-03).
  8. `decideEach` (CWIRE-06). Plans 5-8 are independent of each other.
  9. `DecisionsWire` and `answerDecisions`, `DecisionUnavailable` (CWIRE-07); needs 4-8.
  10. `@qadi/testing` `makeSeededAllow`/`makeSeededDeny` (CWIRE-08).
- Each budget, table and AGENTS.md row lands in the plan that first trips it: `NOT_CALLABLE_PIN_BUDGET` row
  move in plan 2; `DECISION_READ_BUDGET` and the fence trigger in plan 3; `UNTRUSTED_DECODE_BUDGET` rows in
  plan 4 (and plan 9 if its file has a counted token); `SPAN_KEY_LITERAL_BUDGET` in plan 8;
  `SCHEMA_ERROR_BUDGET` 12 → 13 in plan 9. Each plan runs `pnpm check:pr` green before it closes.
- CWIRE-09 is spread, not a final plan: every plan that changes a public surface adds its own changeset file,
  its `spec/overview.md` rows, its barrel lines, its `surface.test.ts` lines (values only) and its spec
  updates in the same change.
- Ids come from `node scripts/next-id.mjs ADR|BEH|INV|CCR`; documents are revised with
  `scripts/spec-revise.mjs` (always pass `--date`). No placeholder id anywhere (`[no-numbering-placeholder]`).
- No release, no publish, no version-packages PR.

### The moves (CMOV-01, CMOV-02)
- Core homes: `packages/core/src/SeededDecision.ts` (the react file, plus the extracted verdict table and
  agreement rule) and `packages/core/src/DecisionOutcome.ts` (`DecisionResult<E>`, `DecisionOutcome<E>` as a
  `Data.TaggedEnum.WithGenerics<1>`, `outcomeOf<E>`, `currentDecision`). Both stay near-leaves (ADR-QD-037):
  `DecisionOutcome.ts` imports `SeededDecision.ts`, `type EvaluationError` and the `SubjectKey` type, nothing
  else of core. Run `pnpm circular` before and after.
- React's `SeededDecision.ts` is deleted. Every react src importer (`components.tsx`, `hooks.ts`, `useGate.ts`,
  `QadiAtoms.ts`, `DeveloperSignals.ts`, `HydrationEngine.ts`, `HydrationEvent.ts`, `SeededQuestion.ts`)
  imports the moved names from `@qadi/core` by named root import (AGENTS.md §1, §9).
- Move by deletion first: drop the names from `packages/react/src/index.ts`, run `pnpm typecheck`, fix every
  error; then a repo-wide grep for each moved name `from "@qadi/react"` returns nothing (examples,
  `features/`, website docs, `spec/`, READMEs).
- React's engine calls core's verdict table for the entry, the seed and the claim, and core's agreement rule
  (INV-QD-170); `HydrationEngine.ts` keeps no Allow/Deny branch of its own (ADR-QD-157 stays "stated once").
- Tests move with the code they pin (`DecisionOutcome.test.ts`, `DecisionOutcome.tst.ts`, the moved half of
  `Hydration.tst.ts` → `packages/core/test/SeededDecision.tst.ts`), so core's 95% coverage and core's mutation
  run cover the moved logic. Relocating a test is not an expectation change; editing what it asserts is.
- Every new core public name gets its barrel line in module-path order (`named-barrel`), an `overview.md`
  row, and (values) a `packages/core/test/surface.test.ts` line; the react rows and react surface lines leave
  in the same commit. Gate 13 and 14 green at each plan.

### The covered re-check (CMOV-03, CMOV-04, CMOV-05)
- The seed carries its key: `SeededAllow`/`SeededDeny` gain an optional `subjectKey: SubjectKey` beside
  `subjectId`. "Keyless" in CMOV-03 is a seed without one, which is what react's hydration produces (react's
  payload format does not change in this phase).
- `outcomeOf` reads in this order: `Initial` (waiting or not) → `Pending`; waiting `Success` whose value is a
  seed → the seed's verdict only when the seed's key and the current key are both present and equal, else
  `Pending`; waiting `Success` of an evaluated `Allow`/`Deny` → `Rechecking`; waiting `Failure` → `Rechecking`;
  settled `Failure` → `Failed` with its cause, never its `previousSuccess`; settled `Success` → its verdict.
  `currentDecision` stays its pure projection and takes the same current key.
- React's `awaitingSubject` (stays in react) maps a held `Success(seed)` to `AsyncResult.initial(true)`
  (reads `Pending`) while a subject change is pending, and keeps today's waiting mark for every other settled
  result (CMOV-04). ADR-QD-217's per-registry standing rule is untouched.
- The property test of CMOV-03 lives in core over {Initial, Success(seed keyed/keyless or client), Failure
  with `previousSuccess`} × waiting × key equal/different/absent, with `fast-check`.
- `DECISION_READ_BUDGET` is re-keyed to `packages/core/src/DecisionOutcome.ts` (name `outcomeOf`) and react's
  remaining file (name `awaitingSubject`), each with its counted reads; `SeededQuestion.ts: 2` is unchanged.
  The counts are measured on the written code (plan-3 research).
- The doc-fence trigger in `scripts/lib/raw-decision-read.mjs` (`IMPORTS_QADI_REACT`) widens to
  `@qadi/(react|core|effect-ui)`, with its header comment, report text and the two gate scripts' prose
  reworded; the research simulation found 0 existing fences tripped, which the plan re-runs.
- ADR: one new ADR (id from `next-id.mjs`) recording the move, the sink rename and the covered re-check,
  amending ADR-QD-017, 028, 039, 093, 217 and 218 through dated notes (CMOV-04 names 017, 093, 217, 218).
- Test amendments: the owner's 2026-12-02 approval covers the tests that pinned the old held-seed / waiting
  rule: `packages/react/test/DecisionOutcome.test.ts:186-193`, `:267`, `:364-368`, and the held-seed rows of
  `HydrationConformance.test.ts`, `Hydration.lifetime.test.ts` and `QadiProvider.pending.test.tsx`. **Any other
  expectation that goes red (the newsroom e2e, devtools gate-state counts, a BDD step, a snapshot) is not
  covered: stop and ask the owner once before editing it.**

### Keys, codecs, batch and envelope (CWIRE-01..08)
- **Policy catalog** (`PolicyCatalog.ts`): hash `PortKey.ts`'s `canonicalKey(policy)` text with
  `effect/Hash`'s `Hash.string`, rendered as 8 lowercase hex digits; memo in a module-scope `const WeakMap`
  (not counted by `MODULE_STATE_BUDGET`). `ref` is typed by the record's keys; `resolve` parses at the last
  `#`, looks the name up with `Object.hasOwn`, recomputes the hash and fails closed (`UnknownPolicy`) on any
  miss. The spec states the hash detects drift and is not a security boundary. Plain value and functions, no
  `Context.Service`.
- **Subject key** (`SubjectKey.ts`): text from `canonicalKey` over `{ id, roles, permissions, attributes }`
  (its `Set` handling gives sorted roles and permissions); unkeyed digest `Digest.sha256`, keyed `Mac.hmacSha256`
  through `effect/crypto`; never `node:crypto`, never the global `crypto.subtle`. An unkeyable attribute is a
  typed failure (the existing `KeyRefusal`), never a key. Memo per subject object in a `const WeakMap` of the
  resulting string.
- **Projection** (`ResourceProjection.ts`): a closed `Data.TaggedEnum` `None | Paths | Whole`, folded with
  `foldPolicyCases`; `HasCustom` is an explicit `Whole` arm; matcher resource paths come from a new
  package-private `resourcePathsOf` in `Matcher.ts`, folded through `foldMatcher` beside `referencesResource`.
- **`ResourceWire`**: canonical bounded JSON; an `undefined` property is omitted (missing stays distinct from
  `null`); `-0` → `0`; non-finite numbers and non-JSON values (`Date`, `bigint`, `Map`, functions, class
  instances, cycles) give a typed refusal in a `Result`, never a throw. Depth bound is `MAX_DECODE_DEPTH`.
- **`ClientDecisionWire`**: built from an allow-list of `DecisionWireAllow/Deny` fields (the existing
  `ALLOW_WITHHELD`/`DENY_WITHHELD` and seed field structs) plus the seed's optional subject key; decoded only
  through `untrustedDecoder`; a field-classification test enumerates `DecisionWireAllow.fields` and
  `DecisionWireDeny.fields` and fails on a field neither carried nor withheld; the agreement rule runs on decode.
- **`decideEach`** in `Qadi.ts` beside `decide`/`check`, `Effect.fn` with a `decideEachSpan` in
  `EvaluationSpan.ts` declaring `qadi.resource_count` once; `Effect.result` per row, input order, same length,
  error type `never`, no `orDie`. Its doc comment says why it is not `filter` (reports, does not enforce).
- **`DecisionUnavailable`** in `Errors.ts` as a `Schema.TaggedError` with `reason: "Evaluation" | "UnknownPolicy"`;
  not a member of `EvaluationError`/`QadiError`, so `ERROR_CODES` needs no row. `SCHEMA_ERROR_BUDGET` 12 → 13,
  the AGENTS.md §4 table row and the "Twelve" prose change together (`[schema-error-table]`).
- **`answerDecisions(catalog)(body)`** decodes the body only through `untrustedDecoder`, never fails, and
  replies with the evaluated (session) subject key and one row per request row, matched by the row's id.

### Claude's Discretion (decided autonomously, 2026-12-03)
- **`SubjectKey` lands before `subjectKeyOf`.** The branded `SubjectKey` schema and type (`SubjectKey.ts`) land in
  plan 3, because the seed's key field and `outcomeOf`'s current key need them; `subjectKeyOf` (the digest)
  lands in plan 6. Rejected: moving plan 6 ahead of plan 3 (breaks the required order); typing the key as a
  plain `string` until plan 6 (a later retype is churn and loses the brand's check at the seam).
- **`outcomeOf`'s current key is an optional second parameter**, `outcomeOf(result, current?: SubjectKey)`;
  absent means no waiting seed is covered (reads `Pending`), so every react caller stays fail-closed without
  passing anything. Plan-3 research confirms the shape against ADR-QD-217/218. Rejected: a required parameter
  (react has no subject key and would pass a sentinel); reading the key from a service (makes a pure reader an
  Effect); an options object (one field).
- **The seed's key is optional on the class and the wire.** Rejected: a required key (react's hydration would
  have to compute an HMAC/digest Effect and change its payload format, a react wire break this phase does not
  need); `Option<SubjectKey>` (the codebase's seed fields use optional keys, as `visibleFields` does).
- **React's shrunken file is renamed `packages/react/src/SubjectPending.ts`** (holding `subjectPending` and
  `awaitingSubject`), and the `DECISION_READ_BUDGET` row, `stryker.react.mjs`'s mutate entry and the DoD
  table prose follow the new path. Rejected: keeping `DecisionOutcome.ts` in react (a file named for a type
  it no longer holds).
- **The verdict table goes public as functions, not as the table.** Core exports the seed field structs
  (`AllowSeedFields`, `DenySeedFields`, `ALLOW_WITHHELD`, `DENY_WITHHELD`, `AllowDisclosure`, `DenyDisclosure`)
  and three functions over the closed table (entry from a wire decision, seed from an entry, agreement with
  a disclosed trace); the table object stays module-private. Names follow AGENTS.md §8 and are fixed by plan
  2. Rejected: exporting `VERDICTS` (a second reader could index it); keeping the table in react (effect-ui
  would write a second copy, the ADR-QD-157 defect).
- **Remote answers are not covering seeds.** `answerDecisions` rows carry keyless seed-shaped decisions and
  the reply carries the evaluated subject key once, so a waiting remote answer after an invalidation reads
  `Pending`, never the previous allow. Only a server-rendered seed carries its key. Rejected: a key inside
  every reply row (a mutation-driven re-check would show the stale allow, the ADR-QD-017 defect); a third
  decision class (a closed four-tag union is enough). Flagged in the report as a reading of CMOV-03.
- **`answerDecisions` always withholds the trace.** Rejected: a `disclose` option on the endpoint (a trace on a
  presentation endpoint is the P3 leak; `decisionLayer`'s `disclose?` is Phase 118's server render).
- **`DecisionUnavailable` carries only its reason.** Rejected: carrying the `EvaluationError` (ships port
  error details to the browser).
- **Envelope shape.** Request `{ subject: SubjectKey, rows: [{ id, policy: PolicyRefWire, resource?: ResourceWire }] }`
  with client-chosen string ids, unique per request; a row cap `DECISIONS_MAX_ROWS = 100` enforced by the
  request schema; a closed refusal union for an undecodable body (the `untrustedDecoder` refusal), too many
  rows, a duplicate id and a subject-key mismatch, the last refused before any evaluation. The body byte cap
  is `@qadi/http`'s (Phase 117). Rejected: positional rows (P6c); leaving the key comparison to http (http
  would stop being an adapter, ADR-QD-036).
- **`decideEach` concurrency.** `decideEach(policy, resources, options?)` where `options` extends
  `EvaluateOptions` with `resourceConcurrency?: number`, default 1 (sequential, BEH-QD-108's reason: no
  unbounded fan-out onto the caller's resolvers); `EvaluateOptions.concurrency` keeps governing each row's
  children. Rejected: hard-wired sequential (port requests of a 100-row batch could never batch); unbounded or
  `"inherit"` (CWIRE-06 says bounded).
- **Subject key format.** `${id}#${digest}` with the 32-byte digest in unpadded base64url
  (`effect/encoding/Base64Url`, 43 characters, cookie-safe); parsed at the last `#`. Rejected: hex (64
  characters per key, in every query key and page-state entry); truncation (a shorter digest needs an argument
  this design does not need).
- **`subjectKeyOf` signature.** Two overloads: `subjectKeyOf(subject)` requiring `Digest.Digest`, and
  `subjectKeyOf(subject, key: Mac.Key)` requiring `Mac.Mac`; the caller builds the `Mac.Key` once from the
  secret with `Mac.key(Mac.hmacSha256, bytes)` (opaque, so the secret never reaches a log). Memo keyed per
  `Mac.Key` then per subject. Rejected: one signature requiring both services (an unkeyed caller must provide
  `Mac`); a raw secret per call (re-imports the key every call); a `Context.Service` (a key function needs no
  service of its own; the layer that holds the secret is Phase 118's).
- **Key comparison is `===`.** Rejected: `Mac.timingSafeEqual` (both keys are already the requester's own; it
  protects nothing here).
- **Policy hash text is `canonicalKey(policy)`.** Rejected: the encoded JSON (needs a Schema encode on the
  sync path for no gain; `canonicalKey` is already the text the decision cache keys on). Research (R3) found
  `canonicalKey` is not total over `Policy`: it refuses a function literal and a `HasCustom.params` holding a
  class instance, a function or a cycle. Resolved in the research reconciliations below.
- **File layout: one module per export family** (`PolicyCatalog.ts`, `SubjectKey.ts`, `ResourceProjection.ts`,
  `ResourceWire.ts`, `AuthSubjectWire.ts`, `ClientDecisionWire.ts`, `DecisionsWire.ts`), each with its own
  `UNTRUSTED_DECODE_BUDGET` row, `_NAMES` entry and AGENTS.md §7a row when it holds a counted token.
  Rejected: one combined wire file to save rows (hides four boundaries behind one row).
- **Spec homes.** Seeds, readers, covered re-check, codecs, catalog, subject key, projection and envelope get
  BEH entries in `19-hydration.md` (amended, with `09-react.md` for the react side); `decideEach` in
  `07-enforcement.md`. Phase 116 amends ADR-QD-002/157 (note), 017, 028, 039, 060/072 (the 13th error), 093,
  143, 217, 218; 001 and 099 move to Phase 118 with the new package, and so does the policy-reference keying
  ADR (EUI-01). Rejected: a new core behaviour doc (35 is reserved for effect-ui; the brief lists no new core doc).
- **Core's changeset is marked Breaking too**, because the public type `DecisionOutcome` from core is renamed
  `EvaluationOutcome` (plan 1); the upgrade-guide section covers it beside react's moved imports, under a
  topical heading as the guide's existing sections are. Rejected: an unmarked core changeset (a renamed public
  type breaks a consumer).
- **Testing fixtures.** `makeSeededAllow`/`makeSeededDeny` take partial seed fields with defaults (`Withheld`
  disclosure, no key unless given) and return the core classes. Rejected: re-exporting the constructors
  (fixtures exist to supply defaults).

### Research reconciliations (decided autonomously, 2026-12-03, after 116-RESEARCH.md)
- **An unkeyable policy fails closed at `resolve`, never at `definePolicies`.** `definePolicies` stays total
  and sync, as the brief's signature (`definePolicies(record)` → `PolicyCatalog`) states; an entry whose
  `canonicalKey` is refused gets a ref that `resolve` always refuses with `UnknownPolicy`, and a BEH entry and
  test pin it. Rejected: a throw (forbidden), `definePolicies` returning a `Result` or an `Effect` (changes the
  locked signature), a second hash text only for the refused cases (two definitions of a policy's identity).
- **`ResourceWire` gets its own strict pass with a closed refusal union** (`Date`, class instance, function,
  symbol, bigint, non-finite number, cycle, too deep), and normalises `-0` to `0`, as CWIRE-04 requires.
  Rejected: reusing `wireHazard`/`toJson` (accepts a valid `Date` as ISO text, keeps `-0`, accepts an
  instance branded `"Object"`), widening `OpaqueKind` (changes an existing public refusal union for a
  different boundary).
- **`AllowDisclosure`, `DenyDisclosure` and the type `SeededDecision` leave `@qadi/react` with the seed records**
  (7 values and 5 types in all, not only CMOV-02's list): they are the seed records' own field types, and a
  half-moved family would make react re-export core. Rejected: leaving them in react.
- **`subjectKey` lives on the seed class type and on `ClientDecisionWire`'s seed arm only**, not in
  `AllowSeedFields`/`DenySeedFields`, so react's hydration payload format is unchanged.
- **`subjectKeyOf`'s keyed path carries the typed `CryptoError`** `Mac` gives; the unkeyed SHA-256 path has no
  typed error (a missing `crypto.subtle` is a defect of the host, as `Digest` treats it).
- **`awaitingSubject` reads through `currentDecision` and `isSeeded`**, not a raw `AsyncResult` read, and leaves
  an already-waiting result as the same object, so `DecisionOutcome.test.ts:373-382` stays green unedited. The
  one assertion that changes is `DecisionOutcome.test.ts:364-368` (owner-approved 2026-12-02). Any other
  expectation that goes red stops the plan for the owner.
- **Plan count after the checker (decided autonomously, 2026-12-03).** The plan list above is the discuss-time
  shape. The checker's scope warning split its plan 3 along behaviour: 116-03 moves the readers with no
  behaviour change (with the `DECISION_READ_BUDGET` re-key and the fence-trigger widening), and 116-04 adds the
  covered re-check and react's held-seed drop. Its plans 4-10 are 116-05..116-11, eleven plans in all, in the
  same required order. Rejected: splitting the budget re-key from the move (`pnpm check:pr` would go red in
  between).
- **Owner decision, 2026-12-03 (AskUserQuestion, answer "Approve (Recommended)").** The two `keyof AllowInput` /
  `keyof DenyInput` type pins in core's `SeededDecision.tst.ts` gain `"subjectKey"`, plus one new pin that it
  is optional and typed `SubjectKey | undefined`. Nothing else in that test changes (plan 116-04).
- **Reserved ids.** The research reserved ADR-QD-228, BEH-QD-878, INV-QD-463 and CCR-QD-509 through
  `scripts/next-id.mjs`; plans use them first.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `packages/react/src/DecisionOutcome.ts` (176 lines): `outcomeOf`, `currentDecision`, `awaitingSubject`,
  `subjectPending`; imports `subjectsEqual` from `SubjectAtom.ts` (stays in react).
- `packages/react/src/SeededDecision.ts` (168 lines): seed classes, disclosure structs, `ALLOW_WITHHELD`,
  `DENY_WITHHELD`, `AllowSeedFields`, `DenySeedFields`, `permits`, `isSeeded`, all built from core's
  `DecisionWireAllow/Deny`.
- `packages/react/src/HydrationEngine.ts:343-400` the closed `VERDICTS` table (`entry`/`seed`/`claim`),
  `:479` `rebuild`, `:497` `entryAgrees` (uses core's `decisionDisagreement`).
- `packages/core/src/PortKey.ts:504` `canonicalKey`, `:531` `requestKey`, `KeyRefusal` (public).
- `packages/core/src/SubjectSet.ts:141-190` `decideSubjects` (the reporting precedent `decideEach` transposes);
  `EvaluationSpan.ts:211` `decideSubjectsSpan` (`qadi.subject_count`).
- `packages/core/src/UntrustedDecode.ts` `untrustedDecoder`, `MAX_DECODE_DEPTH`.
- `packages/core/src/PortRemote.ts`/`PortWire.ts` and `packages/http/src/PortRoutes.ts`: the "core owns the
  codec and the answer, http only carries bytes" precedent for `DecisionsWire`/`answerDecisions`.
- Installed `effect@4.2.0`: `effect/reactivity/AsyncResult` (`initial(waiting)`, `success(_, { waiting })`,
  `waiting`), `effect/Hash` (`Hash.string`), `effect/crypto` (`Digest.sha256`, `Digest.layerWebCrypto`,
  `Mac.hmacSha256`, `Mac.key`, `Mac.layerWebCrypto`), `effect/encoding/Base64Url`, `Schema.Json`,
  `Schema.ReadonlySet`, `Schema.decodeTo`. Phase 115's `v4-api-smoke` pins the crypto, `AsyncResult` and
  `Hash.string` APIs.

### Established Patterns
- Closed tables with mapped types (`FieldLattice.ts`, `HYDRATION_DROP_TABLE`, `VERDICTS`); `Match.tagsExhaustive`
  hoisted to module scope; `Object.hasOwn` for own-key lookups.
- `SinkRecordFields.ts`/`SeededDecision.ts`: fields stated once as a `Schema.Struct`, class typed by its `Type`.
- Module-scope `const WeakMap` memo (`Policy.ts`'s `depthMemo`), not counted by `MODULE_STATE_BUDGET`.
- Small changesets per change (`.changeset/*.md`); a Breaking one leads with **Breaking.** and links the
  upgrade guide (`apps/website/src/content/docs/docs/reference/upgrading.md`, topical headings).

### Integration Points
- `scripts/check-house-style.mjs`: `SCHEMA_ERROR_BUDGET` (`:643`, `Errors.ts: 12`), `DECISION_READ_BUDGET`
  (`:697`) and `_NAMES` (`:718`), `UNTRUSTED_DECODE_BUDGET` (`:738`) and `_NAMES` (`:757`),
  `NOT_CALLABLE_PIN_BUDGET` row `packages/react/test/Hydration.tst.ts` (`:1024`), `SPAN_KEY_LITERAL_BUDGET`
  (`:3233`, `EvaluationSpan.contract.test.ts: 96`). Each has its AGENTS.md table (§4, §6, §7a, §13).
- `scripts/lib/raw-decision-read.mjs:31` `IMPORTS_QADI_REACT`; `check-doc-examples.mjs`,
  `check-website-doc-examples.mjs`.
- `stryker.react.mjs:72` mutates `packages/react/src/DecisionOutcome.ts`; core's run mutates
  `packages/core/src/**`; `spec/process/definitions-of-done.md` names the react file list in prose.
- Barrels: `packages/core/src/index.ts` (named barrel; `:115` exports the sink type), `packages/react/src/index.ts`;
  `packages/{core,react}/test/surface.test.ts`; `spec/overview.md` (gate 13); gate 14's consumer fixture
  (`scripts/check-package-install.mjs`; its react probes name only `hydrateDecisions`).
- Outside packages: `examples/nextjs-newsroom` (`Guards.tsx`, `Invalidation.tsx`, `SuspenseDemo.tsx`,
  `test/seed.test.tsx`, `app/edge/invalidate/page.tsx`), website docs (`hooks.md`, `hydration.md`,
  `concepts/hydration-reactivity.md`, `reference/upgrading.md`), `spec/behaviors/09-react.md`, `19-hydration.md`,
  `spec/appendices/react-integration.md`, `packages/react/README.md`.

</code_context>

<specifics>
## Specific Ideas

- Proof per requirement (each fails if its finding returns): the CMOV-03 property test; a react test that a
  previous subject's held seed never reads `Allowed` (CMOV-04); `DECISION_READ_BUDGET` both directions and the
  widened fence trigger over every existing fence (CMOV-05); tampered hash, unknown name and unknown reference
  fail closed, and the same policy built two ways gives one ref (CWIRE-01); subject key order-independent,
  changes on any attribute, keyed ≠ unkeyed, no Node built-in (CWIRE-02); projected and full resource give
  equal decisions over generated policies and resources, `{}` vs `undefined` kept apart (CWIRE-03);
  `undefined`/`null` resources never share an encoded key, `encode(r) === encode(JSON round trip of r)`, a
  `Date`/`bigint`/`NaN`/`Map` gives a typed refusal (CWIRE-04); every verdict shape round-trips through
  `untrustedDecoder` and the field-classification test (CWIRE-05); one failing row leaves the others' results
  (CWIRE-06); `answerDecisions` over a malformed body, 101 rows, a duplicate id, a key mismatch (no evaluation)
  and an unknown policy never fails (CWIRE-07).
- Gates to run per plan: `pnpm typecheck`, `pnpm circular`, `pnpm spec:api` (13), `pnpm spec:package` (14),
  `pnpm surface:self-test`, `pnpm spec:examples`, `pnpm spec:website-examples`, `pnpm test:bdd`,
  `pnpm example`, then `pnpm check:pr`.

</specifics>

<deferred>
## Deferred Ideas

- `decisionsRoute`, the body byte cap, `no-store`/`Vary: Cookie` → Phase 117.
- `subjectState` fixture, `decisionLayer`'s `disclose?`, the policy-reference keying ADR, ADR-QD-001/099
  amendments, AGENTS.md §16 count and the Effect UI section → Phase 118.
- A cryptographic policy hash → out of scope (owner, 2026-12-02).
- A trace-disclosing option on the decisions endpoint → not planned.

</deferred>

### Owner decisions, 2026-12-03, during plan 116-04 (AskUserQuestion)

- **`DecisionOutcome.tst.ts:51` pin (answer "Approve (Recommended)"):** the pin of `outcomeOf<Error>` gains the new
  parameter: `(result: DecisionResult<Error>, current?: SubjectKey) => DecisionOutcome<Error>`, plus the `SubjectKey`
  type import. Nothing else in that file changes.
- **The waiting-seed amendment's reading (answer "Yes, wider reading (Recommended)"):** in react's
  `SubjectPending.test.ts`, any held seed, settled or already waiting
  (`AsyncResult.isSuccess(result) && isSeeded(result.value)`), reads `Pending` while a subject change is pending;
  anything else that is not `Initial` reads `Rechecking`. This is the 2026-12-02 approval, read as the locked rule that a
  keyless waiting seed is covered by nothing.
