# Phase 116: Core - Research

**Researched:** 2026-12-03
**Domain:** `@qadi/core` moves (decision readers, seed records), covered re-check, policy catalog, subject key, resource projection, wire codecs, `decideEach`, decisions envelope; house-style budgets and spec gates
**Confidence:** HIGH for plan 3 and the budget/gate mechanics (each claim read in source or measured by running the suite against a temporary patch, since reverted); MEDIUM for plans 4-9 detail (precedents read, not yet written code)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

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
  sync path for no gain; `canonicalKey` is already the text the decision cache keys on). If plan 5 finds a
  `Policy` value `canonicalKey` refuses, stop and surface it: a sync `ref` cannot hold, and a throw is not
  allowed.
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

### Deferred Ideas (OUT OF SCOPE)

- `decisionsRoute`, the body byte cap, `no-store`/`Vary: Cookie` → Phase 117.
- `subjectState` fixture, `decisionLayer`'s `disclose?`, the policy-reference keying ADR, ADR-QD-001/099
  amendments, AGENTS.md §16 count and the Effect UI section → Phase 118.
- A cryptographic policy hash → out of scope (owner, 2026-12-02).
- A trace-disclosing option on the decisions endpoint → not planned.
</user_constraints>

## Summary

The phase is mostly mechanical except plan 3, and plan 3 is smaller than the context feared. I applied the context's rule to react's `DecisionOutcome.ts` as a temporary patch (waiting seed with no key reads `Pending`; `awaitingSubject` maps a held, settled `Success(seed)` to `AsyncResult.initial(true)`), ran the whole vitest suite (337 files, 8,699 tests), the BDD suite (570 tests) and the newsroom example's vitest (43 tests), then reverted the patch with `git checkout` (working tree clean afterwards). **Exactly one assertion goes red: `packages/react/test/DecisionOutcome.test.ts:364-368`.** The rows at `:186-193`, the property at `:267`, and the held-seed rows of `HydrationConformance`, `Hydration.lifetime` and `QadiProvider.pending` all stay green, so the owner's approved list over-covers. Nothing outside the owner-approved set went red (devtools gate counts, BDD steps, example vitest: all green; the newsroom Playwright e2e was not run, see Open Questions).

The raw-read budget works out to **core `DecisionOutcome.ts`: 2** (`outcomeOf`'s `AsyncResult.isInitial(` and `.waiting`), **react `SubjectPending.ts`: 1** (`awaitingSubject`'s `AsyncResult.waiting(`), **`SeededQuestion.ts`: 2** unchanged, if `outcomeOf` dispatches its waiting branch through `Match.tagsExhaustive` on `_tag` and `awaitingSubject` finds a held seed through `currentDecision` + `isSeeded` instead of a raw read. I measured that shape: it keeps the file's count at the current 3 (2 + 1), and `check-house-style` stayed green. The doc-fence trigger widened to `@qadi/(react|core|effect-ui)` trips **0** of the 217 existing compiled fences (126 in spec/READMEs/AGENTS/CONTRIBUTING, 91 in the website).

Two findings need the planner's or owner's attention before they bite: **`canonicalKey` refuses some `Policy` values** (a function or class instance in a literal or in `HasCustom.params`, a cycle), which triggers the context's own "stop and surface it" clause for plan 5; and **the existing JSON walk (`wireHazard`/`toJson`) accepts a valid `Date` and keeps `-0`**, so `ResourceWire` cannot simply reuse it. Both are detailed below with a recommended resolution.

**Primary recommendation:** Execute the ten plans in the context's order. In plan 3 write `outcomeOf` with a `Match` on `_tag` in its waiting branch and `awaitingSubject` through `currentDecision`/`isSeeded` (no new raw reads, `.waiting`-guarded already-waiting results stay the same object), amend only `DecisionOutcome.test.ts:364-368`, and re-measure the budget with `node scripts/check-house-style.mjs` on the written code.

## Corrections and findings that contradict or extend 116-CONTEXT.md

| # | Finding | Evidence | Effect on plans |
|---|---------|----------|-----------------|
| F1 | `canonicalKey(policy)` is **not total over `Policy`**. It refuses a function in a literal (`Unkeyable{kind:"function"}`), a class instance or function or cycle in `HasCustom.params`. It accepts `Date`, `NaN`, `bigint` literals and `Map` params. The context's stop condition ("If plan 5 finds a `Policy` value `canonicalKey` refuses, stop and surface it") is triggered. | Probe run in a temp test (deleted): `literal function REFUSED {"path":["matcher","ref","value"],"kind":"function"}`; `custom params class REFUSED ... "kind":"instance","brand":"A"`; `custom params cycle REFUSED ... "_tag":"Circular"`. `Policy.ts:493` `params: Schema.optional(Schema.Unknown)` and `Operand`/`LiteralRef.value` are open. | Plan 5 needs one owner-visible decision (below, "Catalog on an unkeyable policy"). Recommended: `definePolicies` stays total; an unkeyable entry gets no wire ref (its `ref` is typed away or marked) and `resolve` fails closed. |
| F2 | The context's "owner-approved" react test list over-covers. Only `DecisionOutcome.test.ts:364-368` changes. | Patched run: `1 failed | 962 passed` in react, `1 failed | 8698 passed` repo-wide, same single test. | Plan 3 amends one assertion, plus relocates/re-states the others. Nothing needs a second owner question unless the variant in F8 is chosen. |
| F3 | React's barrel also exports `AllowDisclosure`, `DenyDisclosure` (schema + type) and the type `SeededDecision`. CMOV-02 and the context's "moved, names kept" list omit them, but they belong to the same module and `ClientDecision`/`SeededAllow` reference them. | `packages/react/src/index.ts:59-64`: `export { SeededAllow, SeededDeny, isSeeded, permits } from "./SeededDecision.ts"; export type { AllowDisclosure, ClientDecision, DenyDisclosure, SeededDecision } from ...`. `.planning/research/SUMMARY.md` counts "7 values and 5 types leave react". | Plan 2/3: seven values (`DecisionOutcome`, `currentDecision`, `outcomeOf`, `SeededAllow`, `SeededDeny`, `isSeeded`, `permits`) and five types (`DecisionResult`, `AllowDisclosure`, `DenyDisclosure`, `ClientDecision`, `SeededDecision`) leave react's barrel, overview rows and `surface.test.ts`. |
| F4 | `wireHazard`/`toJson` accept a valid `Date` (as its ISO string), keep `-0`, and accept a class instance whose `toString` brand is `"Object"`. CWIRE-04 requires a `Date`, a non-plain object and `-0` handled differently, and `encode(r) === encode(JSON round trip of r)`. | `JsonHazard.ts:53-55` `if (value instanceof Date) { return Number.isNaN(value.getTime()) ? EncodeRefusal.NonFinite(...) : undefined; }`; `:48` `Number.isFinite(value) ? undefined : EncodeRefusal.NonFinite`; `:77-79` `if (!isPlainObject(value)) { const brand = brandOf(value); if (brand !== "Object") return EncodeRefusal.Opaque(...)`. `OpaqueKind` has no `Date`/instance member (`JsonRefusal.ts:34-45`). | Plan 4: `ResourceWire` needs its own closed refusal (reuse `EncodeRefusal` for the shared hazards, add `Date` and `Instance` arms) and a normalising rebuild; do not widen `OpaqueKind` (a public closed union). |
| F5 | `subjectKeyOf`'s keyed overload has a typed `CryptoError` in its error channel (`Mac.sign`, `Mac.key`); the unkeyed one has none (`Digest.digest` returns `Effect<Uint8Array>`; without `crypto.subtle` SHA digests die). | `Mac.ts:161` `readonly sign: (key: Key, data: Uint8Array) => Effect.Effect<Uint8Array, CryptoError.CryptoError>`; `Digest.ts:139` `readonly digest: (algorithm: Algorithm, data: Uint8Array) => Effect.Effect<Uint8Array>`; `Digest.ts` layer doc "Without `crypto.subtle`, the layer still builds ... SHA digests die." | Plan 6: errors are `KeyRefusal` (unkeyed) and `KeyRefusal \| CryptoError` (keyed); no `orDie` either way. |
| F6 | The decision-read scan strips comments before counting, contrary to ADR-QD-218's prose ("comments included"). | `check-house-style.mjs:1396-1403` `strip` removes `//...`, `/*...*/` and strings; `:1471-1473` skips block-comment lines and lines starting with `*`. | Doc comments in the moved core file may mention `.waiting` freely; only code lines count. Measure on code anyway. |
| F7 | `AllowSeedFields`/`DenySeedFields` should **not** gain `subjectKey`. Adding it there would put an optional key into react's payload entry schema (the entry is built from those structs), which the context says must not change. Put `subjectKey` on the seed class type beside `subjectId` and on `ClientDecisionWire`'s seed arm only. | `SeededDecision.ts:89-92` `AllowSeedFields = Schema.Struct({ ...Struct.omit(DecisionWireAllow.fields, ["_tag", ...ALLOW_WITHHELD]), disclosure: AllowDisclosure })`; classes are `Data.TaggedClass("SeededAllow")<typeof AllowSeedFields.Type & { readonly subjectId: SubjectId }>`. `exactOptionalPropertyTypes` is on (`tsconfig.base.json:27`), so write `readonly subjectKey?: SubjectKey`. | Plans 2/3/4. Consistent with the context's "optional key on the class and the wire". |
| F8 | A variant of `awaitingSubject` that also maps an already-waiting seed to `initial(true)` would turn `DecisionOutcome.test.ts:373-382` ("returns a result that is already waiting as the same object") red. That test is **not** owner-approved. | Test at `:373-382` filters `result.waiting` and expects `awaitingSubject(result, true)` `toBe(result)`. | Use the `currentDecision` guard shape (a waiting seed reads `undefined` there, so it falls through to `AsyncResult.waiting(result)`, which keeps the same object). In react a waiting keyless seed still reads `Pending`, so nothing is lost. |
| F9 | Reserved spec ids: while checking how `next-id.mjs` works I ran it once per kind and it **reserved** ADR-QD-228, BEH-QD-878, INV-QD-463 and CCR-QD-509 (it writes before it prints). Unused ids are tolerated gaps. | Script header: "The number is written to the reservation file before it is printed". | The planner can use these four rather than reserving more; no action otherwise. |

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| CMOV-01 | Sink `DecisionOutcome` and `SinkCodec`'s private `outcomeOf` renamed `EvaluationOutcome`, one mechanical commit | R5: 22 code files, 60 lines, listed; collision order |
| CMOV-02 | Readers, seed records, `permits`, `isSeeded` exported from core, not react; verdict table and agreement rule once in core | R1, R5, F3, F7; react importer list; barrel/overview/surface/Stryker/pin-budget moves |
| CMOV-03 | `outcomeOf` covers a waiting seed by key; property test | R1 rule table + skeleton; property-test shape |
| CMOV-04 | React drops a held seed while a subject change is pending; amendments recorded | R1: the one red assertion; `awaitingSubject` shape; ADR amendment list |
| CMOV-05 | `DECISION_READ_BUDGET` re-keyed and split; fence trigger widened | R2: counts 2/1/2, rewrite rows, simulation of 217 fences = 0 hits |
| CWIRE-01 | `definePolicies`/`PolicyCatalog`, sync hash, fail closed | R3: `Hash.string` semantics, F1 (unkeyable policies), hex rendering |
| CWIRE-02 | `subjectKeyOf`, HMAC when keyed, no Node built-in | R6: exact `effect/crypto` and `Base64Url` APIs with line numbers |
| CWIRE-03 | `resourceKeyProjection`, property test | LEAF_NEEDS columns, `foldPolicyCases`, `referencesRef` fold to copy for `resourcePathsOf` |
| CWIRE-04 | `ResourceWire` canonical bounded JSON | F4: reuse limits, own refusal enum, `-0`/`Date`/instance rules |
| CWIRE-05 | `AuthSubjectWire`, `ClientDecisionWire`, field-classification test | R4: no `Schema.decodeTo` needed for the subject wire; budget row-by-row |
| CWIRE-06 | `decideEach`, span key | R4 span-key budget; `decideSubjects` precedent quoted |
| CWIRE-07 | `DecisionsWire`, `answerDecisions`, 13th `Schema.TaggedError` | R4 `SCHEMA_ERROR_BUDGET` row-by-row; envelope precedent |
| CWIRE-08 | `makeSeededAllow`/`makeSeededDeny` in `@qadi/testing` | Barrel/overview/surface edits (testing) |
| CWIRE-09 | Changesets, upgrade guide, overview, behaviours, ADRs | R7: guide location, fence compile, changeset format, ids |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Reading a decision result (`outcomeOf`, `currentDecision`) | `@qadi/core` (library, UI-framework-free) | `@qadi/react` / `@qadi/effect-ui` call it | One read for every binding; ADR-QD-093 "read once" moves with the code |
| Marking a pending subject change (`awaitingSubject`, `subjectPending`) | `@qadi/react` | — | Depends on react's registry and provider timing (ADR-QD-218); stays |
| Seed records, verdict table, seed agreement rule | `@qadi/core` | react engine calls it | ADR-QD-157 "stated once"; effect-ui must not write a second copy |
| Policy catalog, subject key, projection, wire codecs, envelope, `answerDecisions` | `@qadi/core` | `@qadi/http` (Phase 117) only carries bytes | `PortRemote`/`PortRoutes` precedent: core owns codec and answer (ADR-QD-036) |
| Per-resource batch evaluation | `@qadi/core` `Qadi.ts` | — | Beside `decide`/`check`; reporting not enforcing |
| Session subject, HTTP transport, body byte cap | `@qadi/http` (Phase 117) | — | Out of this phase |
| Test fixtures | `@qadi/testing` | — | Defaults for core classes |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| effect | 4.2.0 (installed) | Everything: `Data`, `Schema`, `Match`, `Hash`, `crypto/Digest`, `crypto/Mac`, `encoding/Base64Url`, `reactivity/AsyncResult` | Project is Effect-native; `node_modules/effect` is the API source of truth [VERIFIED: `node -e "require('./node_modules/effect/package.json').version"` printed `4.2.0`] |
| fast-check | catalog (already a core devDependency) | Property tests (CMOV-03, CWIRE-02/03/04/05) | `packages/core/package.json:46` lists it; 38 core test files already use it [VERIFIED: `grep -rln fast-check packages/core/test | wc -l` = 38] |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| vitest / @effect/vitest | 5.1.0 / catalog | Test runner | All new tests; `it.effect` for Effect-valued ones |
| tstyche | repo-pinned | Type pins | Moved `Hydration.tst.ts` half, `DecisionOutcome.tst.ts` |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `Hash.string` (sync 32-bit) | `Digest.sha256` | Locked out by the owner (sync `ref` cannot be an Effect; cryptographic hash is out of scope) |
| `Schema.decodeTo` for `AuthSubjectWire` | Plain `Schema.Struct` of arrays + two pure functions | Recommended: no counted token, no budget row |

**Installation:** none. No new package is added by this phase.

**Version verification:** `effect` 4.2.0 read from the installed `package.json`. `fast-check` resolves to 4.10.2 in the pnpm store (path seen in a vitest stack trace: `.pnpm/fast-check@4.10.2`).

## Package Legitimacy Audit

No external package is added or upgraded by this phase (every import is an `effect/*` subpath of the installed 4.2.0 or an existing devDependency), so the Package Legitimacy Gate has nothing to run.

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| (none added) | — | — | — | — | — | — |

**Packages removed due to [SLOP] verdict:** none. **Packages flagged [SUS]:** none.

## Architecture Patterns

### System Architecture Diagram

```
 server request (cookie/session) ───────────────► @qadi/http decisionsRoute  [Phase 117, carries bytes only]
                                                       │ body text/JSON
                                                       ▼
        answerDecisions(catalog)(body)   [core DecisionsWire.ts, never fails]
          │ 1 decode body ── untrustedDecoder(DecisionsRequest, unknownKeys "refuse")
          │     └─ refusal ─► closed refusal union  (NotJson/TooDeep/Malformed/TooManyRows/DuplicateId)
          │ 2 session subject key  vs  request.subject  ─ mismatch ─► refusal (SubjectMismatch), NO evaluation
          │ 3 per row: catalog.resolve(PolicyRefWire)  ── unknown / hash drift ─► DecisionUnavailable("UnknownPolicy")
          │ 4 decideEach(policy, resources)  [Qadi.ts, bounded resourceConcurrency, Effect.result per row]
          │       └─ evaluation failure ─► DecisionUnavailable("Evaluation")   (reason only, no EvaluationError)
          ▼
     reply { subject: <evaluated SubjectKey>, rows: [{ id, decision | unavailable }] }  (keyless seed-shaped decisions)

 client ── subjectKeyOf(subject[, Mac.Key]) ─► SubjectKey "id#base64url(sha256 | hmac)"  (memo per subject object)
        ── catalog.ref(name) ─► "name#hhhhhhhh"   (Hash.string over canonicalKey(policy), memo per policy object)
        ── resourceKeyProjection(policy) ─► None | Paths(+id) | Whole ; ResourceWire encode (canonical bounded JSON)

 readers (core):  DecisionResult<E> ─► outcomeOf(result, current?) ─► Pending | Rechecking | Allowed | Denied | Failed
 react:           awaitingSubject(result, pending) marks result ─► outcomeOf  (held seed while pending ⇒ Initial(waiting) ⇒ Pending)
```

### Recommended Project Structure
```
packages/core/src/
├── SubjectKey.ts          # plan 3: brand + schema + type; plan 6: subjectKeyOf (Digest/Mac/Base64Url)
├── SeededDecision.ts      # plan 2: classes, disclosure structs, *_WITHHELD, field structs, permits/isSeeded, verdict table functions
├── DecisionOutcome.ts     # plan 3: DecisionResult<E>, DecisionOutcome<E>, outcomeOf, currentDecision (near-leaf)
├── ResourceWire.ts / AuthSubjectWire.ts / ClientDecisionWire.ts   # plan 4
├── PolicyCatalog.ts       # plan 5
├── ResourceProjection.ts  # plan 7 (+ resourcePathsOf in Matcher.ts)
└── DecisionsWire.ts       # plan 9
packages/react/src/SubjectPending.ts   # renamed from DecisionOutcome.ts: subjectPending + awaitingSubject only
```

### Pattern 1: `outcomeOf` with the covered re-check (plan 3)
**What:** the one read of a decision result. The new rule, with the old one for contrast.

Old rule (`packages/react/src/DecisionOutcome.ts:128-129`, verbatim):
```ts
export const outcomeOf = (result: DecisionResult): DecisionOutcome =>
  AsyncResult.isInitial(result) ? PENDING : result.waiting ? RECHECKING : settled(result);
```
Any waiting result reads `Rechecking`, seed or not. `awaitingSubject` (`:155-156`) is `pending ? AsyncResult.waiting(result) : result`, so a held seed during a pending subject change reads `Rechecking`. ADR-QD-217 (a seed is read only by its own subject: `SeedStanding.ts` spends it per registry, compared by id) and ADR-QD-218 (a pending change reads as a re-check; its (g) says "A seeded outcome is marked like any other result, so no seed shows for the previous subject during the window") are untouched in their standing rules.

New rule (context, table form):

| Result | Reads |
|--------|-------|
| `Initial` (waiting or not) | `Pending` |
| waiting `Success(seed)`, seed key present, `current` present, equal | the seed's verdict (`Allowed`/`Denied`) |
| waiting `Success(seed)`, key absent, `current` absent, or different | `Pending` |
| waiting `Success(Allow\|Deny)` (evaluated) | `Rechecking` |
| waiting `Failure` | `Rechecking` |
| settled `Failure` | `Failed({ cause })`, never `previousSuccess` |
| settled `Success` | its verdict (a settled seed reads as its verdict, as BEH-QD-149 has it) |

**Skeleton (measured shape, 2 counted reads):**
```ts
// Source: packages/react/src/DecisionOutcome.ts:92-129 reshaped; patched and run 2026-12-03, then reverted
const recheck = <E>(current: SubjectKey | undefined): ((result: DecisionResult<E>) => DecisionOutcome<E>) =>
  Match.type<DecisionResult<E>>().pipe(
    Match.tagsExhaustive({
      Initial: () => PENDING,
      Failure: () => RECHECKING,
      Success: ({ value }) => (isSeeded(value) && coveredBy(value, current) ? verdict(value) : isSeeded(value) ? PENDING : RECHECKING),
    }),
  );
export const outcomeOf = <E = EvaluationError>(result: DecisionResult<E>, current?: SubjectKey): DecisionOutcome<E> =>
  AsyncResult.isInitial(result) ? PENDING : result.waiting ? recheck<E>(current)(result) : settled(result);
```
`coveredBy(seed, current)` is `seed.subjectKey !== undefined && current !== undefined && seed.subjectKey === current`. Per ADR-QD-218's rule, `PENDING`/`RECHECKING` are shared singletons typed `DecisionOutcome<never>`, assignable to `DecisionOutcome<E>` because `Cause<E>` is covariant [ASSUMED: confirm in the typecheck; `Data.TaggedEnum.WithGenerics<1>` is declared at `node_modules/effect/src/Data.ts:223`].

`awaitingSubject` in react's `SubjectPending.ts` (measured shape, 1 counted read):
```ts
const heldSeed = (result: DecisionResult): boolean => {
  const decision = currentDecision(result);       // settled, non-waiting only
  return decision !== undefined && isSeeded(decision);
};
export const awaitingSubject = (result: DecisionResult, pending: boolean): DecisionResult =>
  pending ? (heldSeed(result) ? AsyncResult.initial(true) : AsyncResult.waiting(result)) : result;
```
Because `currentDecision` returns `undefined` for a waiting seed, an already-waiting seed falls through to `AsyncResult.waiting(result)` (same object), keeping the unapproved test at `:373-382` green (F8). In react `outcomeOf` is called with no current key, so any waiting seed reads `Pending`.

**`outcomeOf`'s second parameter:** an optional `current?: SubjectKey` is compatible with every caller: the only react src call is `useGate.ts:236` `outcomeOf(result)`; no point-free use (`.map(outcomeOf)`) exists (a brand mismatch would be a compile error anyway). `currentDecision(result, current?)` passes it through.

### Pattern 2: closed verdict table in core (plan 2)
**What:** move `HydrationEngine.ts:343-400` `VERDICTS` (`Row<V>`: `entry`, `seed`, `claim`) and `entryAgrees` (`:497`, which calls core's `decisionDisagreement`) to `SeededDecision.ts`, export three functions (entry from a wire decision, seed from an entry, agreement with a disclosed trace), keep the table module-private. The mapped type `{ readonly [V in WireVerdict]: Row<V> }` stays (a verdict without a row is a compile error). `HydrationEngine.ts` keeps no Allow/Deny branch. [VERIFIED: read `HydrationEngine.ts:343-400` this session; quoted above].

### Pattern 3: seed field structs and codec by decodeTo (plan 4)
`ClientDecisionWire` = `Schema.Union` of two seed wire arms (`_tag` tag plus the allow-listed `AllowSeedFields`/`DenySeedFields` plus optional `subjectKey`), each `Schema.decodeTo` the class (one counted token per arm, expected 2; re-measure), decoded only through `untrustedDecoder` with `unknownKeys: "refuse"`. The field-classification test enumerates `DecisionWireAllow.fields` (`DecisionWire.ts:40`) and `DecisionWireDeny.fields` (`:51`) against `ALLOW_WITHHELD`/`DENY_WITHHELD` plus the carried keys and fails on a field in neither.

### Pattern 4: AuthSubjectWire without `Schema.decodeTo` (plan 4)
`AuthSubject` holds `ReadonlySet`s (`AuthSubject.ts:42,44`). `Schema.ReadonlySet(x)` has `Encoded` a `ReadonlySet` (its array is only its `Iso`, `Schema.ts:9483`), so it is not the JSON form. Recommended: `AuthSubjectWire = Schema.Struct({ id, roles: Schema.Array(Schema.String), permissions: Schema.Array(Schema.String), attributes: Schema.Record(Schema.String, Schema.Json) })` plus pure `authSubjectToWire` (sorted arrays, `toSorted()` code-unit order, the order `canonicalKey` uses) and `authSubjectFromWire` (builds the `Set`s with `makeRoleName`), decoded via `untrustedDecoder`. No `Schema.decode*` token, so no `UNTRUSTED_DECODE_BUDGET` row for this file. The token regex is `/\bonExcessProperty\b|\bexceedsJsonDepth\b|\bSchema\.decode\w*|\bJSON\.parse\b/g` (`check-house-style.mjs:760`), which does not match `Schema.Struct`/`Schema.Array`/`Schema.Record`.

### Anti-Patterns to Avoid
- **A raw `AsyncResult` read outside the three budgeted files** (`.waiting`, `.previousSuccess`, `AsyncResult.isSuccess(` ...): fails `[decision-read-budget]`. Read through `outcomeOf`/`currentDecision`.
- **`Schema.decodeTo`, `Schema.decodeUnknown*`, `JSON.parse`, `onExcessProperty`, `exceedsJsonDepth` in any `packages/*/src` file outside the budget table:** fails `[untrusted-decode]`.
- **Adding `subjectKey` to `AllowSeedFields`/`DenySeedFields`** (F7).
- **Exporting the verdict table** (a second reader could index it). Export three functions.
- **`orDie`/`Effect.orDie` in `answerDecisions`/`decideEach`** (AGENTS.md §4): use `Effect.result` per row.
- **`export *` in core's barrel** (named barrel): add `export { … } from` and `export type { … } from` groups in module-path order, names in code-unit order.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Untrusted JSON decode | `JSON.parse` + guards | `untrustedDecoder` (`UntrustedDecode.ts`) | Depth guard + strict options fixed together (INV-QD-305) |
| Canonical text for hashing/keys | custom stringify | `canonicalKey`/`walkKey` (`PortKey.ts:504`) | Agrees with `Equal.equals`, stack-safe, `Set` sorted, `-0` handled |
| SHA-256 / HMAC | `node:crypto`, `crypto.subtle` direct | `effect/crypto` `Digest`/`Mac` | Runtime-neutral, house rule `no-node-builtin-import` |
| base64url | `btoa` + replace | `effect/encoding/Base64Url` `encode` (unpadded) | `Base64Url.ts:44` |
| 32-bit sync hash | own djb2 | `Hash.string` | Pinned by `v4-api-smoke.test.ts:393-401` |
| Tagged unions + dispatch | `switch (_tag)` | `Data.TaggedEnum`, `Match.tagsExhaustive` | §5a; a new tag is a compile error |
| Per-row failure isolation | `Effect.forEach` that fails | `Effect.result` per row (the `decideSubject` pattern, `SubjectSet.ts:118-129`) | One flaky resolver must not discard the batch |
| Throwing spans | raw `Effect.annotateCurrentSpan` | `declareSpan` + `annotateAsked` (`EvaluationSpan.ts`) | `[span-key-source]` |

**Key insight:** every piece of this phase has an in-repo precedent whose budget row, barrel line and spec row already show the exact edit; copying the nearest precedent is cheaper and safer than designing.

## Runtime State Inventory

> Plan 1 is a rename and plans 2-3 are moves, so the five categories are answered.

| Category | Items Found | Action Required |
|----------|-------------|------------------|
| Stored data | None. The sink type `DecisionOutcome` is a TypeScript type only; its wire `_tag`s (`Decided`/`Failed`) and `SinkRecord` bytes do not change (the rename is the type name and the private `outcomeOf` const) [VERIFIED: `DecisionRecord.ts:59` `export type DecisionOutcome = Decided \| Failed;`]. React's hydration payload format does not change (F7). | None |
| Live service config | None; no external service names these types. | None |
| OS-registered state | None. | None |
| Secrets/env vars | None. A server secret for the keyed subject key is introduced in Phase 118's layer, not here. | None |
| Build artifacts | `packages/*/lib` outputs, `coverage/`, `reports/`, `.doc-examples/` and `.website-doc-examples/` scratch hold old names and are regenerated; `node_modules/.pnpm` workspace links are unaffected. Stale `lib/` can confuse `tsc -b` after a file move: run `pnpm typecheck` (builds referenced projects) not an old `lib`. | Re-run `pnpm typecheck` after each move |

## Common Pitfalls

### Pitfall 1: the two `DecisionOutcome` names meet in core
**What goes wrong:** core's barrel already exports `type DecisionOutcome` (sink, `index.ts:115`); plan 3 exports a value+type `DecisionOutcome` (reader). Duplicate export / wrong type silently imported.
**Why:** same name, different concept.
**How to avoid:** plan 1 (rename sink to `EvaluationOutcome`, and the private `outcomeOf` const in `SinkCodec.ts:186`, used at `:231`, to e.g. `outcomeWireOf`) lands before plan 3; `grep -rnw DecisionOutcome` in `packages/core packages/devtools features` must return nothing after plan 1.
**Warning signs:** a devtools model file importing `DecisionOutcome` from `@qadi/core` after plan 3.

### Pitfall 2: the owner-approved list invites over-editing tests
**What goes wrong:** amending tests that did not go red hides real regressions.
**How to avoid:** amend only `DecisionOutcome.test.ts:364-368` (expected tag: `Pending` for `Initial` **or a settled non-waiting seed**, else `Rechecking`). Re-state `:267` in core as the keyed property (a new test, not an edit of an old one).

### Pitfall 3: `check:pr` fails at once on a missing row
**What goes wrong:** a budget/table row missing in the plan that first trips it.
**How to avoid:** each plan runs `node scripts/check-house-style.mjs` and `pnpm spec:api` before closing (R4 lists every row).

### Pitfall 4: `NOT_CALLABLE_PIN_BUDGET` row moves with the pin
`packages/react/test/Hydration.tst.ts` holds the only negative pin, `expect(isAllowed).type.not.toBeCallableWith(anyDecision)` at `:51` with its positive twin at `:52`. It is about `ClientDecision`, so it moves to `packages/core/test/SeededDecision.tst.ts` (both lines together, `[not-callable-control]` needs the twin in the same file). Budget: delete the react row (`check-house-style.mjs:1024`), add `"packages/core/test/SeededDecision.tst.ts": { callable: 1, constructable: 0 }`; AGENTS.md §6 table: delete `packages/react/test/Hydration.tst.ts | 1 | 0`, add the core row in path order (after `Qadi.tst.ts`, before `UntrustedDecode.tst.ts`). [VERIFIED: `Hydration.tst.ts:44-56` grep and budget row line read.]

### Pitfall 5: `DecisionOutcome["_tag"]` on a generic type
After the move `DecisionOutcome<E>` is `WithGenerics<1>`, so `DecisionOutcome["_tag"]` in `DecisionOutcome.tst.ts:36-41` and in GateWriter's doc becomes `DecisionOutcome<EvaluationError>["_tag"]`. The GateRenderState half of that test stays in react (it imports `GateRenderState` from `../src/GateWriter.ts`), so the file splits; this is a type-pin relocation, not a behavioural expectation, but name it in the plan so the owner sees it.

### Pitfall 6: `Schema.TaggedError` shape vs house rule text
`DecisionUnavailable` is declared like `Errors.ts:61` `export class MissingResource extends Schema.TaggedError<MissingResource>()("MissingResource", { ... })` with `reason: Schema.Literals([...])` [ASSUMED: confirm the literal-union combinator name in 4.2.0 when writing]. It is not a member of `EvaluationError`/`QadiError`, so `ERROR_CODES` needs no row.

### Pitfall 7: Stryker silently loses or gains files
`stryker.react.mjs:72` mutates `packages/react/src/DecisionOutcome.ts`; after the rename the entry must name `SubjectPending.ts` (its covering tests `SubjectPending.test.ts` or the kept half of `DecisionOutcome.test.ts`). Core's run mutates `packages/core/src/**/*.ts` minus `index.ts` (`stryker.config.mjs:81-84`), so the moved logic is covered by core's 80% break threshold only if core tests kill its mutants. Mutation is not in `check:pr`, only in `pnpm check`: run `stryker run` before the final PR (milestone SUMMARY lines 321). Prose to update: `stryker.react.mjs` header, `stryker.config.mjs:17`, `spec/process/definitions-of-done.md:46,242`, ADR-QD-025 note.

## Code Examples

### Budget after the move (plan 3)
```js
// scripts/check-house-style.mjs:697-722 reshaped (counts to be re-measured on the written code)
const DECISION_READ_BUDGET = {
  // `outcomeOf`'s `AsyncResult.isInitial(` and `result.waiting`: the read itself.
  "packages/core/src/DecisionOutcome.ts": 2,
  // `awaitingSubject`'s one call that marks a result as a re-check.
  "packages/react/src/SubjectPending.ts": 1,
  "packages/react/src/SeededQuestion.ts": 2,   // unchanged
};
const DECISION_READ_BUDGET_NAMES = {
  "packages/core/src/DecisionOutcome.ts": ["outcomeOf"],
  "packages/react/src/SubjectPending.ts": ["awaitingSubject"],
  "packages/react/src/SeededQuestion.ts": ["makeSeededQuestion"],
};
```
The names guard requires `\b(?:const|function)\s+name\b` in the file (`check-house-style.mjs:2000`), so both must stay `const` declarations.

### Doc-fence trigger (plan 3)
```js
// scripts/lib/raw-decision-read.mjs:31 widened; simulated 2026-12-03 over 217 compiled fences: 0 hits
const IMPORTS_QADI_BINDING = /\bfrom\s+["']@qadi\/(?:react|core|effect-ui)["']/;
```
Reword: the file header (`:1-26`, "rather than through `@qadi/react`'s `outcomeOf`"), the report text (`:101-105`, "fences that import @qadi/react"), `check-doc-examples.mjs:41-44`, `check-website-doc-examples.mjs:19-21`, AGENTS.md §13 (`:897-906`, "outside its two budgeted files").

### `decideEach` (plan 8), precedent `SubjectSet.ts:176-200`
```ts
export const decideEach = Effect.fn(decideEachSpan.name)(function* (
  policy: Policy,
  resources: ReadonlyArray<Resource | undefined>,
  options?: DecideEachOptions,            // extends EvaluateOptions + resourceConcurrency?: number (default 1)
) {
  yield* annotateAsked(decideEachSpan.question, { resourceCount: resources.length, ...batchAskedOf(policy, options) });
  return yield* Effect.forEach(
    resources,
    (resource) => Effect.result(evaluate(policy, { ...options, ...(resource === undefined ? {} : { resource }) })),
    { concurrency: options?.resourceConcurrency ?? 1 },
  );
});
```
Error type `never` (per-row `Result`), input order and length preserved. Declare `decideEachSpan` in `EvaluationSpan.ts` next to `decideSubjectsSpan` (`:211-217`), with `{ resourceCount: Schema.optionalKey(Schema.Number), ...batchAskedFields }`, `{ resourceCount: "qadi.resource_count", ...batchAskedKeys }`. The doc comment says why it is not `filter` (reports, does not enforce). [ASSUMED: `options` spread into `evaluate` must not forward `resourceConcurrency`; strip it.]

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Any waiting result reads `Rechecking` (ADR-QD-017/093/218) | A waiting server seed reads by key, else `Pending`; held seed dropped while a subject change is pending | This phase (CMOV-03/04, owner 2026-12-02) | `outcomeOf` gains `current?`; react's `Rechecking` for a held seed becomes `Pending` |
| Verdict table in react's engine | Table in core `SeededDecision.ts` | This phase | effect-ui does not write a second copy |
| `Hash.string` unpinned | Pinned by `v4-api-smoke` (Phase 115) | Phase 115 | Safe to rely on the code-unit values |

**Deprecated/outdated:** none introduced; no deprecated re-export is left in react (owner, Breaking).

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `PENDING`/`RECHECKING` typed `DecisionOutcome<never>` assign to `DecisionOutcome<E>` under `Data.TaggedEnum.WithGenerics<1>` | Pattern 1 | If not, add a tiny generic helper; typecheck finds it |
| A2 | `Schema.Literals` (or `Schema.Literal` union) is the 4.2.0 spelling for `reason: "Evaluation" \| "UnknownPolicy"` | Pitfall 6 | Compile error only |
| A3 | `ClientDecisionWire.ts` will hold exactly 2 counted `Schema.decodeTo` tokens (one per seed arm) | R4 | Row count differs; re-measure with `check-house-style` on written code |
| A4 | A `decideEach` golden in `EvaluationSpan.contract.test.ts` adds 2-3 `qadi.*` literals (`qadi.resource_count`, `qadi.policy_tag`, optionally `qadi.action`), so its budget goes 96 → 98 or 99 | R4 | Count off by one; the gate prints the real number |
| A5 | The newsroom Playwright e2e is unaffected (its only `Pending`/`Rechecking` assertions read server-rendered HTML with no pending subject, `ssr.spec.ts:41-59`); not run here | Summary | Run `pnpm example` in plan 3; if it fails, stop and ask the owner once |
| A6 | Mutation score of moved core code reaches the 80% break threshold with the planned tests | Pitfall 7 | `pnpm mutation` fails only on a full `pnpm check`; add killing tests |
| A7 | Policies with unkeyable values are not meant to cross a wire (they have no JSON form) | F1 | If a consumer needs such a catalog entry, owner decision needed |

## Open Questions

1. **Catalog on an unkeyable policy (F1).**
   - What we know: `canonicalKey` refuses a function/instance/cycle; such a policy has no JSON form, so it can never be a *wire* policy; `ref` is sync and must not throw (context).
   - What's unclear: what `ref(name)` returns for an unkeyable entry.
   - Recommendation (surface to the owner once, in plan 5, as a `checkpoint:decision`): `definePolicies` stays total and computes each entry's hash lazily; `ref` for a name whose policy is unkeyable is excluded at the type level where possible or returns a ref that `resolve` always refuses (fail closed, `UnknownPolicy`); a test pins both. Do not hash the refusal text (two different unkeyable policies would then share a hash).
2. **Does the Playwright e2e stay green?** (A5) Run `pnpm example` at the close of plan 3.
3. **`ResourceWire` refusal shape (F4).** Recommendation: own closed `Data.TaggedEnum` (`NotJson`-style arms reusing `EncodeRefusal` plus `Date` and `Instance`), not a widened `OpaqueKind`.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| node | all | ✓ | v26.13.0 | — |
| pnpm | all scripts | ✓ | 10.17.1 | — |
| effect | all | ✓ | 4.2.0 | — |
| `crypto.subtle` (WebCrypto) | `Digest`/`Mac` in tests | ✓ (smoke test `v4-api-smoke.test.ts:346-380` passes on `layerWebCrypto`) | node's global | — |
| Playwright chromium | `pnpm example` e2e | ✓ (`~/Library/Caches/ms-playwright` holds `chromium_headless_shell-1243/1248/1254`) | — | e2e is part of `pnpm check:pr` |

**Missing dependencies with no fallback:** none. **With fallback:** none.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest 5.1.0 (`@effect/vitest`), fast-check, tstyche, BDD under `features/` |
| Config file | `vitest.config.ts` (projects `packages/*`), `packages/core/vitest.config.ts` (`include: ["test/**/*.test.ts"]`), `tsconfig.tstyche.json` |
| Quick run command | `pnpm vitest run --project core --project react < /dev/null` (about 10 s) plus `node scripts/check-house-style.mjs` |
| Full suite command | `pnpm check:pr` (typecheck, lint+house-style, circular, tstyche, coverage, BDD, spec gates, example, website); `pnpm check` adds mutation |

Coverage thresholds: `packages/core/src/**` 95%, others 90% (`vitest.config.ts`); a shortfall fails.

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| CMOV-01 | Sink type is `EvaluationOutcome`, no behaviour change | typecheck + existing core/devtools/BDD tests | `pnpm typecheck && pnpm vitest run --project core --project devtools` and `grep -rnw DecisionOutcome packages/core packages/devtools features` empty | ✅ existing |
| CMOV-02 | Moved names import from core; react exports none; table/agreement once in core | tstyche + surface + typecheck | `pnpm test:tstyche`, `pnpm vitest run --project core --project react packages/*/test/surface.test.ts`, `pnpm spec:api`, `pnpm spec:package` | ❌ Wave 0: `packages/core/test/SeededDecision.test.ts`, `SeededDecision.tst.ts` |
| CMOV-03 | Covered re-check property over {Initial, Success(seed keyed/keyless/client), Failure+previousSuccess} × waiting × key equal/different/absent | property (fast-check) | `pnpm vitest run --project core packages/core/test/DecisionOutcome.test.ts` | ❌ Wave 0: `packages/core/test/DecisionOutcome.test.ts` |
| CMOV-04 | Held seed dropped while pending; a previous subject's seed never reads `Allowed` | react unit (no DOM) + existing W12 | `pnpm vitest run --project react packages/react/test/SubjectPending.test.ts packages/react/test/QadiProvider.pending.test.tsx` | ❌ Wave 0 for the new `awaitingSubject` seed case; W12 ✅ (`QadiProvider.pending.test.tsx:335`) |
| CMOV-05 | Budget both directions; fence trigger over every fence | house-style + doc gates | `node scripts/check-house-style.mjs`, `pnpm spec:examples`, `pnpm spec:website-examples` | ✅ gates exist; budget rows edited |
| CWIRE-01 | Tampered hash, unknown name, unknown ref fail closed; same policy two ways = one ref | unit + property | `pnpm vitest run --project core packages/core/test/PolicyCatalog.test.ts` | ❌ Wave 0 |
| CWIRE-02 | Key order-independent, attribute-sensitive, keyed ≠ unkeyed, no Node built-in | property + house-style (`no-node-builtin-import`) | `pnpm vitest run --project core packages/core/test/SubjectKey.test.ts`; `node scripts/check-house-style.mjs` | ❌ Wave 0 |
| CWIRE-03 | Projected resource gives the same decision; `{}` ≠ `undefined` | property over generated policies/resources | `pnpm vitest run --project core packages/core/test/ResourceProjection.test.ts` | ❌ Wave 0 |
| CWIRE-04 | `undefined`/`null` never share a key; encode = encode(JSON round trip); Date/bigint/NaN/Map/instance give typed refusal; `-0` → `0` | property + unit | `pnpm vitest run --project core packages/core/test/ResourceWire.test.ts` | ❌ Wave 0 |
| CWIRE-05 | Every verdict round-trips through `untrustedDecoder`; field-classification test; sets as sorted arrays | property + unit | `pnpm vitest run --project core packages/core/test/ClientDecisionWire.test.ts packages/core/test/AuthSubjectWire.test.ts` | ❌ Wave 0 |
| CWIRE-06 | One failing row leaves the others' results; order and length kept | unit (`it.effect`) + span golden | `pnpm vitest run --project core packages/core/test/DecideEach.test.ts packages/core/test/EvaluationSpan.contract.test.ts` | ❌ Wave 0 (+ edit contract test) |
| CWIRE-07 | `answerDecisions` never fails: malformed body, 101 rows, duplicate id, key mismatch (no evaluation), unknown policy | unit with a counting resolver | `pnpm vitest run --project core packages/core/test/DecisionsWire.test.ts` | ❌ Wave 0 |
| CWIRE-08 | `makeSeededAllow`/`makeSeededDeny` | unit + surface | `pnpm vitest run --project testing` | ❌ Wave 0 |
| CWIRE-09 | Changesets, upgrade guide fences compile, overview rows, spec traceability | gates | `pnpm spec:examples && pnpm spec:website-examples && pnpm spec:api && pnpm spec:verify:strict && pnpm spec:publish` | ✅ gates exist |

### Sampling Rate
- **Per task commit:** `pnpm vitest run --project core --project react < /dev/null` and `node scripts/check-house-style.mjs`
- **Per wave merge:** `pnpm typecheck && pnpm circular && pnpm test:tstyche && pnpm spec:api && pnpm spec:package && pnpm surface:self-test`
- **Phase gate:** `pnpm check:pr` exit 0 per plan; one full `pnpm check` (mutation) before the PR

### Wave 0 Gaps
- [ ] `packages/core/test/SeededDecision.test.ts` and `SeededDecision.tst.ts` (the moved `Hydration.tst.ts` half, pin row moves)
- [ ] `packages/core/test/DecisionOutcome.test.ts` (relocated pure half + the keyed property) and `DecisionOutcome.tst.ts`
- [ ] `packages/react/test/SubjectPending.test.ts` (the `awaitingSubject`/`subjectPending` halves, with the amended `:364-368`)
- [ ] test files for each of `PolicyCatalog`, `SubjectKey`, `ResourceProjection`, `ResourceWire`, `AuthSubjectWire`, `ClientDecisionWire`, `DecisionsWire`, `DecideEach`
- Framework install: none.

## Security Domain

### Applicable ASVS Categories (level 1, `security_enforcement` enabled)

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no (session lives in Phase 117/118) | — |
| V3 Session Management | partly | The envelope carries the evaluated subject key; the body key is compared to the session key before any evaluation |
| V4 Access Control | yes | Fail-closed readers: unknown/mismatched/keyless seed reads `Pending`; unknown policy `UnknownPolicy`; no `orDie` |
| V5 Input Validation | yes | `untrustedDecoder` only; row cap 100; unique row ids; depth bound `MAX_DECODE_DEPTH` |
| V6 Cryptography | yes | `effect/crypto` `Digest.sha256` / `Mac.hmacSha256`; never `node:crypto` or hand-rolled; the policy hash is explicitly *not* cryptographic |

### Known Threat Patterns

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Stale or foreign allow shown during a re-check or subject switch | Elevation of privilege | Covered re-check by key; `awaitingSubject` drops the held seed (CMOV-03/04) |
| Trace/subject/attribute leak in a wire body | Information disclosure | Allow-list `ClientDecisionWire`, field-classification test; trace always withheld in `answerDecisions`; no `Redacted` inside |
| Body claims another subject's key | Spoofing | Refuse before evaluation on key mismatch |
| Oversized/deep/duplicate-row request | Denial of service | Row cap, depth guard, unique ids; byte cap is http's (Phase 117) |
| Tampered policy ref | Tampering | Hash recompute on `resolve`, fail closed; documented as drift detection, not security |
| Unkeyed subject digest lets a client guess attributes | Information disclosure | HMAC when a secret is given (owner decision); unkeyed is a cache key only |
| Port error details shipped to the browser | Information disclosure | `DecisionUnavailable` carries only its reason |

## Research Findings by Question

### R1. Plan 3: the `outcomeOf` move (answered above; test lists)

**Tests whose expectations change**

*Owner-approved (2026-12-02):*
- `packages/react/test/DecisionOutcome.test.ts:364-368` (`awaitingSubject` "reads Pending for a first ask and Rechecking for anything else while pending"). New expectation: `Pending` for `Initial` and for a settled non-waiting seed (`Success` whose value `isSeeded`), `Rechecking` otherwise. This is the only assertion that went red.
- `:267-272` ("never reads a waiting result as an answer"): green unchanged when `outcomeOf` is called without a key. It is re-stated in core as the keyed CMOV-03 property (a new test; the old one stays for the keyless case or is subsumed). Not red.
- `:186-193` (the real-atom rows): unchanged, because no row involves a seed (verified: green under the patch). They move with the rest of the file's `outcomeOf` half to `@qadi/core`'s import; relocation only.
- `HydrationConformance.test.ts`, `Hydration.lifetime.test.ts`, `QadiProvider.pending.test.tsx`: green unchanged (verified). `QadiProvider.pending.test.tsx:335` (W12, "a seed hydrated for the previous subject is not shown to the next one", asserts `not.toContain("allowed")`) is the existing CMOV-04 proof; add a unit assertion at the `outcomeOf(awaitingSubject(seed, true))` level.

*Needs owner approval (none required by the recommended design):*
- `packages/react/test/DecisionOutcome.test.ts:373-382` ("returns a result that is already waiting as the same object") would go red only under variant F8 (mapping a waiting seed too). Avoid the variant; if the plan chooses it, stop and ask once.
- `packages/react/test/DecisionOutcome.tst.ts:36-41` (`DecisionOutcome["_tag"]`) and `:43-50` (`DecisionResult` type, `ReturnType<typeof outcomeOf>`) change only because the types become generic and move; type-pin relocation, not behaviour. List it in the plan; do not treat it as silent.
- Devtools gate-state counts, BDD steps, snapshots, newsroom vitest: green under the patch, nothing to approve. Newsroom Playwright not run (A5).

### R2. `DECISION_READ_BUDGET`
- Today: `packages/react/src/DecisionOutcome.ts: 3` (lines 129 `AsyncResult.isInitial(`, 129 `.waiting`, 156 `.waiting`), `packages/react/src/SeededQuestion.ts: 2` (240 `AsyncResult.isInitial(`, 259 `AsyncResult.isSuccess(`); no other `packages/*/src` file has a hit [VERIFIED: ran `RAW_DECISION_READ` over every `packages/*/src` file: only these two files, 5 hits].
- How it counts: every match of `RAW_DECISION_READ` (`raw-decision-read.mjs:27-28`: `/\.waiting\b|\.previousSuccess\b|\bAsyncResult\.(?:isSuccess|isFailure|isInitial|isNotInitial|isWaiting|value|getOrElse|getOrThrow|match|matchWithError|matchWithWaiting|toExit)\(/g`) on a `strip`ped, non-comment line of a non-test file under `packages/` (`check-house-style.mjs:1555-1562`), compared per file against the table in both directions (`:1974-1996`), plus a names guard (`:1998-2008`).
- After (measured shape): core `DecisionOutcome.ts` 2, react `SubjectPending.ts` 1, `SeededQuestion.ts` 2 unchanged. `AsyncResult.waiting(` counts (the `.waiting` branch of the regex), which is why `awaitingSubject` is 1.
- Simulation of the widened trigger (`/\bfrom\s+["']@qadi\/(?:react|core|effect-ui)["']/`) with the same fence extractor and file sets as the two gates: spec + AGENTS.md + CONTRIBUTING.md + README + package READMEs = 285 files / 126 compiled fences (116 import core, 19 import react): original hits 0, widened hits 0; website docs = 40 files / 91 fences (70 core, 11 react): original 0, widened 0. [VERIFIED: ran the simulation 2026-12-03]. Plan 3 re-runs it.
- Edits: budget + names table; `raw-decision-read.mjs` header/regex/report; the two gate scripts' prose; AGENTS.md §13 (`:897-906`); ADR-QD-093/218 dated notes; `check-house-style.mjs:653` comment.

### R3. Policy hash
- `Hash.string` (`node_modules/effect/src/Hash.ts:449-455`): `let h = 5381, i = str.length; while (i) { h = (h * 33) ^ str.charCodeAt(--i) }; return optimize(h)`; `optimize` (`:344`) is `(n & 0xbfffffff) | ((n >>> 1) & 0x40000000)`. It walks UTF-16 code units from the **end**, returns a **signed** int32 (measured: `Hash.string("a".repeat(200000))` is `-1046640379`), about 31 bits of entropy. Render with `(h >>> 0).toString(16).padStart(8, "0")`. Pinned values: `Hash.string("abc") = 193415941`, `"" = 5381`, `"é" = 177484` (`v4-api-smoke.test.ts:393-401`).
- Text: `canonicalKey(policy)`; built policy and one decoded from JSON give identical text (measured: `same: true`; constructors write no `undefined` keys), `anyOf([x])` and `allOf([x])` differ. Memoise in a module-scope `const WeakMap<Policy, string>` (like `Policy.ts`'s `depthMemo`; not counted by `MODULE_STATE_BUDGET`, which counts rebindable `let`/`var`).
- F1 for unkeyable policies (Open Question 1). A 50,000-deep `Not` chain keys fine (1,250,095 chars): `canonicalKey` is iterative and unbudgeted; catalogs are developer-authored so no bound is needed on `resolve`, which hashes only the catalog's own memoised text.
- Version skew: a change to `Policy` shape or `canonicalKey` format between client and server builds changes the hash and fails closed (`UnknownPolicy`); document it as drift detection.

### R4. Budgets, row by row

`SCHEMA_ERROR_BUDGET` (`check-house-style.mjs:643-645`: `"packages/core/src/Errors.ts": 12`): → 13. Edits together (`[schema-error-table]`, `:1883-1893` checks the table's class names against declared classes): (1) the budget; (2) AGENTS.md §4: "Twelve measured, budgeted exceptions" → thirteen, add a table row `| DecisionUnavailable | @qadi/http response body (ADR-QD-NEXT-from-next-id) |` (a `DecisionsWire` reply row crosses the decisions endpoint); (3) §4's prose naming `AccessDeniedPublic` as "the twelfth"; (4) `Errors.ts` header; (5) `check-house-style.mjs:625-640` comment.

`UNTRUSTED_DECODE_BUDGET` (`:738-749`, names `:757-763`, AGENTS.md §7a table): rows only for files holding a counted token. `ClientDecisionWire.ts` (expected 2, `Schema.decodeTo` per seed arm; names `["ClientDecisionWire"]`); `AuthSubjectWire.ts`, `ResourceWire.ts`, `DecisionsWire.ts`, `PolicyCatalog.ts`, `SubjectKey.ts`: **no row** if they use `untrustedDecoder` and no `Schema.decode*`/`JSON.parse`. Per row: budget entry, `_NAMES` entry, AGENTS.md §7a row with the reason (`[untrusted-decode-table]`).

`SPAN_KEY_LITERAL_BUDGET` (`:3233-3250`): the span key is declared once in `EvaluationSpan.ts` (`decideEachSpan`, key `qadi.resource_count`). `[span-key-source]` refuses the key spelled anywhere else in `packages/*/src`. The tracer-facing golden `EvaluationSpan.contract.test.ts` (now 96) writes each key literally (`:454,495` pin `"qadi.subject_count": 2`): a `decideEach` golden adds `"qadi.resource_count"` and `"qadi.policy_tag"` literals (+2, +3 with an action) → 98 or 99; also edit AGENTS.md §6's span-key table row (`[span-key-literal-table]`). Span *names* (`qadi.decideEach`) have an uppercase letter so the literal shape `qadi\.[a-z][a-z0-9_]*` does not count them. Also document the span in `spec/behaviors/30-port-calls.md:250-281` and ADR-QD-188's table.

`MODULE_STATE_BUDGET`: no row (only `const WeakMap`/`WeakSet`). `NOT_CALLABLE_PIN_BUDGET`: row moves (Pitfall 4). `UNTRACED_BUDGET`, `SWITCH_BUDGET`, `HAS_CUSTOM_BUDGET`: no new entries (use `Match`; `HasCustom` appears only as a tag arm, not a `hasCustom(` call).

### R5. Rename and move counts

**Sink `DecisionOutcome` → `EvaluationOutcome` (plan 1)** [VERIFIED: `grep -rnw DecisionOutcome` over the repo, `.planning/` excluded and classified by reading each hit]:
- core src (4 files, 10 lines): `DecisionRecord.ts` 2 (`:59` definition, `:71`), `index.ts` 1 (`:115`), `SinkCodec.ts` 5 (`:63,186,254,257,264`) + private `outcomeOf` const (`:186`, call `:231`), `SinkEmit.ts` 2.
- core bench 1 file / 3 lines: `bench/SinkRecord.bench.ts`. core tests 2 files / 7 lines: `DecisionSink.test.ts` 3, `SinkRecord.tst.ts` 4. (`v4-api-smoke.test.ts:144` is a **comment about react's** type.)
- devtools src 7 files / 19 lines: `Verdict.ts` 4, `WhatIf.ts` 4, `Replay.ts` 3, `Inspect.ts` 2, `Simulation.ts` 2, `SimulationSession.ts` 2, `react/Simulator.tsx` 2. devtools tests 7 files / 16 lines: `Capture` 4, `Replay` 2, `ReviewSimulationConformance` 2, `Simulation` 2, `SimulationSource` 2, `WhatIf` 2, `react/WhatIfTable.test.tsx` 2.
- features: `devtools-simulator.steps.test.ts` 5 lines. **Total 22 code files, 60 lines.** No example, website or script references the sink type.
- spec (sink meaning): `behaviors/24-decision-sink.md:231,308`, `25-inspection.md:1196`, `28-devtools-screens.md:1324`, `29-devtools-simulator.md:35,505,540`, `devtools-spec/00-overview.md:166`, ADR-QD-044 `:86`, ADR-QD-135 `:105`, `overview.md:352` (row names the type), all in non-compiled ` ```ts ` fences or prose, so no fence compile issue. Spec revision via `scripts/spec-revise.mjs --date`.
- Collision order: plan 1 first; then core exports a reader `DecisionOutcome` in plan 3 with no clash. The module-private `outcomeOf` in `SinkCodec.ts:186` is renamed in plan 1 so core never has two `outcomeOf`.

**React reader `DecisionOutcome` and moved names (plans 2-3).** React src importers of `./SeededDecision.ts`: `components.tsx`, `DecisionOutcome.ts`, `DeveloperSignals.ts`, `HydrationEvent.ts`, `index.ts`, `hooks.ts`, `HydrationEngine.ts`, `SeededQuestion.ts` (8). Of `./DecisionOutcome.ts`: `components.tsx`, `GateWriter.ts`, `index.ts`, `hooks.ts`, `QadiAtoms.ts`, `useGate.ts`, `SubjectAtom.ts` (7, plus itself). React tests importing `../src/SeededDecision.ts`: 13 files (`DecisionOutcome.test/.tst`, `DeveloperSignals`, `Hydration`, `HydrationEvent`, `HydrationPlanHasNoEffect`, `HydrationEngine`, `QadiAtoms`, `HydrationPayload`, `HydrationSeedFields`, `Hydration.tst`, `SeededQuestion`, `SeedRecordAgreement`); `../src/DecisionOutcome.ts`: 9 files. Outside packages: `examples/nextjs-newsroom/src/client/Guards.tsx:13` (`outcomeOf`), `Invalidation.tsx:16` (`currentDecision`), `e2e/ssr.spec.ts`, `test/seed.test.tsx`, `app/edge/invalidate/page.tsx`, `SuspenseDemo.tsx`; website `hooks.md:84,168`, `hydration-reactivity.md:67`, `reference/upgrading.md:724,733`; spec fences importing moved names from `@qadi/react` (compiled): `09-react.md:197`, `appendices/react-integration.md:172,337,410`; `packages/react/README.md:53`. **The existing upgrade-guide fence at `upgrading.md:733` (`import type { SeededAllow } from "@qadi/react"`) is a compiled `typescript` fence and breaks when `SeededAllow` leaves react: edit it to `@qadi/core`** (it is historical text; keep the section, change the import). `permits` appears in many unrelated places (core `Predicate.ts:646` is a local variable): count only imports from `@qadi/react`.
- Overview rows leaving react: `spec/overview.md:578-580` (`outcomeOf`/`currentDecision`, `DecisionOutcome`, `DecisionResult`) and the four seed rows near `:593-605` (`SeededAllow`/`SeededDeny`, `SeededDecision`/`ClientDecision`, `AllowDisclosure`/`DenyDisclosure`, `permits`/`isSeeded`); the `GateRenderState` row's mention of `DecisionOutcome.tst.ts`; they reappear in core's table with `DecisionOutcome.ts`/`SeededDecision.ts` sources.

### R6. `effect/crypto` and `Base64Url` (effect 4.2.0, `node_modules/effect/src`)
- `Digest.sha256: Algorithm = { name: "SHA-256", outputLength: 32, implementation: undefined }` (`crypto/Digest.ts:85`); `class Digest extends Context.Service<Digest, { digest: (algorithm, data: Uint8Array) => Effect<Uint8Array>; digestHex: ... }>()("effect/crypto/Digest")` (`:135-141`); `Digest.layerWebCrypto: Layer<Digest>` (`:159`). Import as `effect/crypto/Digest` (the smoke test does: `v4-api-smoke.test.ts:20`).
- `Mac.hmacSha256: Algorithm = { name: "hmacSha256", hash: Digest.sha256 }` (`crypto/Mac.ts:67`); `Mac.key(algorithm, bytes): Effect<Key<A>, CryptoError>` (`:295`, refuses empty bytes: "An HMAC key cannot be empty"); `class Mac ... sign: (key: Key, data: Uint8Array) => Effect<Uint8Array, CryptoError>` (`:152-161`); `layerWebCrypto: Layer<Mac, never, SecureRandom>` (`:279`). `Mac.Key` is an opaque redacted object (`KeyProto = KeyModel.redactedProto`), so it can key a `WeakMap`. The keyed overload requires `Mac.Mac`; the unkeyed one `Digest.Digest`.
- `Base64Url.encode: (input: Uint8Array | string) => string` is **unpadded** URL-safe (`encoding/Base64Url.ts:44`; 32 bytes → 43 chars); `encodePadded` keeps `=`. Import as `effect/encoding/Base64Url` (package exports `./*: ./dist/*.js`, so the subpath resolves like `effect/crypto/Digest`).
- Text to digest: `new TextEncoder().encode(canonicalText)` (global, runtime-neutral). `canonicalKey` writes a `Set`'s members sorted and an object's keys sorted, so roles/permissions/attribute order cannot matter.
- Gate `no-node-builtin-import` stays green; `effect/crypto` is `@stability unstable` in the source, so pin behaviour with the existing smoke tests.

### R7. Gate set, changesets, upgrade guide
- Gate 13 (`scripts/check-api-surface.mjs`): every export of every public package must appear backticked in the API section of `spec/overview.md` (between `## Public API surface` and `## Worked example`), every backticked Export name must be a real export, packages table, closed `exports` map. New core names need rows in the core sections (`### Evaluation and enforcement`, `### Errors`, `### Services`...); moved react rows leave (R5). Names not meant for the surface go in "Not listed above" with a reason.
- Gate 14 (`scripts/check-package-install.mjs`): packs, installs into a sandbox, compiles a consumer. Its react probes name only `hydrateDecisions`/`dehydrateDecisions` (`:173,186,668-673`), so moved names need no probe edit; what can fail it is a packed `.d.ts` naming a path outside the package or into `src/` (check 3c, TS2883): re-export types a declaration must name from the barrel.
- Surface lists: `packages/core/test/surface.test.ts` gets a value line per new core value (`DecisionOutcome`, `currentDecision`, `outcomeOf`, `SeededAllow`, `SeededDeny`, `isSeeded`, `permits`, plus later `AllowSeedFields`, `DenySeedFields`, `ALLOW_WITHHELD`, `DENY_WITHHELD`, `AllowDisclosure`, `DenyDisclosure`, ... — values only, a type has no line); `packages/react/test/surface.test.ts` loses `"DecisionOutcome"` (`:22`), `"SeededAllow"`/`"SeededDeny"` (`:25-26`), `"currentDecision"` (`:27`), `"isSeeded"` (`:30`), `"outcomeOf"` (`:33`), `"permits"` (`:34`); `packages/testing/test/surface` (check its file) gains the two fixtures. `pnpm surface:self-test` guards the script.
- Barrels are named (`named-barrel`): add groups in module-path order, one value group then one type group per module, no inline `type` in a value group, names in ASCII order.
- Changesets: `.changeset/*.md`, front matter `"@qadi/core": minor` (`fixed` group in `.changeset/config.json` lists all public packages; versions are 0.12.0 today). A Breaking one starts `**Breaking.**` and ends "See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`." (the format of `.changeset/audit-options-refused-when-built.md`). Needed: core (Breaking: renamed type, new exports), react (Breaking: moved names), testing (minor).
- Upgrade guide: `apps/website/src/content/docs/docs/reference/upgrading.md`, topical headings prefixed with the next version (the guide's latest sections are `## 0.13: ...`). Before/after pairs: "Before" in a ` ```ts ` fence (not compiled) and "After" in ` ```typescript `/` ```tsx ` (compiled by `pnpm spec:website-examples`, which also applies the raw-read check). The After fence imports the moved names from `@qadi/core`. Include the `EvaluationOutcome` rename.
- Spec: ids from `node scripts/next-id.mjs` (already reserved by this research: ADR-QD-228, BEH-QD-878, INV-QD-463, CCR-QD-509); `scripts/spec-revise.mjs --date`; INV/BEH rows must appear in `spec/traceability.md` (`pnpm spec:verify:strict`); behaviour homes `19-hydration.md`, `09-react.md`, `07-enforcement.md`.
- Also unchanged by design: the DoD table row text must name the commands `pnpm check` runs (`check-dod-table`); only the prose of row 22 and the Stryker mutate list change.

## Sources

### Primary (HIGH confidence)
- In-repo source read this session: `packages/react/src/{DecisionOutcome,SeededDecision,SeededQuestion,SubjectAtom,HydrationEngine,index}.ts`, `packages/core/src/{PortKey,UntrustedDecode,JsonHazard,JsonRefusal,LeafNeeds,Policy,Matcher,SubjectSet,EvaluationSpan,Errors,Identity,AuthSubject,Resource,DecisionRecord,index}.ts`, `scripts/{check-house-style,check-doc-examples,check-website-doc-examples,next-id}.mjs`, `scripts/lib/raw-decision-read.mjs`, `stryker*.mjs`, `spec/decisions/{217,218}-*.md`.
- `node_modules/effect@4.2.0/src`: `Hash.ts:344,449`, `crypto/Digest.ts:85,135,139,159`, `crypto/Mac.ts:67,101,152,161,211,279,295`, `encoding/Base64Url.ts:44`, `Schema.ts:5729,9483,9491`, `reactivity/AsyncResult.ts:235,271,395`.
- Measured runs: react vitest (963 tests), repo vitest (8,699), BDD (570), newsroom vitest (43), `pnpm circular` (clean, 247 files), `check-house-style` (684 files clean); fence simulation; `canonicalKey` and `Hash.string` probes (temporary test files, deleted).

### Secondary (MEDIUM confidence)
- `.planning/research/{SUMMARY,ARCHITECTURE,PITFALLS}.md` (milestone research; consistent with the code where checked).

### Tertiary (LOW confidence)
- none

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH, nothing new, versions read.
- Architecture: HIGH for plan 3 and budgets (measured); MEDIUM for plans 4-9 (precedents read, code not written).
- Pitfalls: HIGH for budgets/rows; MEDIUM for mutation score and type-level generics (A1, A6).

**Research date:** 2026-12-03
**Valid until:** 2026-12-17 (the budgets and line numbers move with every plan; re-measure on written code)
