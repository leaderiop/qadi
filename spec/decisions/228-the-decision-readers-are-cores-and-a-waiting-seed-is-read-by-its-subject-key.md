# ADR-QD-228 — The decision readers are core's, and a waiting seed is read by its subject key

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-228                                                       |
> | Revision       | 1.6                                                                |
> | Effective Date | 2026-12-03                                                         |
> | Status         | Accepted — amends ADR-QD-017, ADR-QD-028, ADR-QD-039, ADR-QD-093, ADR-QD-217 and ADR-QD-218 |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.6 (2026-12-03): amended by ADR-QD-229: TooLarge, a transport's sixth refusal reason, and the warning names the refusal's tag<br>1.5 (2026-12-03): the decisions envelope is core's: DecisionsWire.ts, answerDecisions, DecisionUnavailable (BEH-QD-886)<br>1.4 (2026-12-03): the seed's wire form is ClientDecisionWire; ResourceWire and AuthSubjectWire carry a resource and a subject (BEH-QD-880, BEH-QD-881)<br>1.3 (2026-12-03): the covered re-check landed: SubjectKey.ts, the seed's optional key, outcomeOf's current key, react's held-seed drop (BEH-QD-879, INV-QD-463)<br>1.2 (2026-12-03): the decision readers moved to core's DecisionOutcome.ts, react's pending helpers to SubjectPending.ts, DECISION_READ_BUDGET re-keyed and the fence trigger widened<br>1.1 (2026-12-03): the seed records and the verdict table moved (BEH-QD-878)<br>1.0 (2026-12-03): accepted (CCR-QD-509)                            |

---

## Context

The Effect UI binding needs the decision readers and the seed records without depending on `@qadi/react`. Today they live there:
`DecisionResult`, `DecisionOutcome`, `outcomeOf` and `currentDecision` in `packages/react/src/DecisionOutcome.ts`, the seed records
and the verdict-to-seed table in `SeededDecision.ts`. A second UI binding that imported them from `@qadi/react` would pull React
into a package that has none.

Three decisions of the owner, taken on 2026-12-02, shape this record:

1. The decision reader keeps its name, `DecisionOutcome`, when it moves. `@qadi/core` already exports a type of that name, the
   sink's `Decided | Failed`, and two exports of one name cannot share a barrel, so the sink's type gives up the name first.
2. The readers and the seed records move to `@qadi/core` with no deprecated re-export from `@qadi/react`. Nothing is released and
   the library is not in production, so a clean move beats a compatibility shim.
3. The re-check is protected twice: by the reader, which stops reading a waiting seed as a verdict for a subject it was not made
   for, and by the React side, which stops holding a seed while a subject change is pending.

## Decision

**1. The sink's outcome type is `EvaluationOutcome`.** It is `Decided | Failed`, declared in `DecisionRecord.ts`, exactly as before.
`SinkCodec.ts`'s module-private projection of it is `outcomeWireOf`, so `@qadi/core` never holds two things called `outcomeOf` once
the reader moves in. This is a rename of the type's name and of one private constant: the wire, its `_tag`s and every byte a
`SinkRecord` encodes are unchanged.

**2. The readers and the seed records are core's.** `DecisionResult<E>`, `DecisionOutcome<E>`, `outcomeOf<E>`, `currentDecision`,
`ClientDecision`, `SeededAllow` and `SeededDeny`, `SeededDecision`, `AllowDisclosure` and `DenyDisclosure`, `permits` and
`isSeeded` live in `@qadi/core`, in `SeededDecision.ts` and `DecisionOutcome.ts`, with the verdict-to-seed table and the
seed-agreement rule stated once there. The seed records, their six field structs, `SeedEntry` and the table sit in `packages/core/src/SeededDecision.ts` behind three
functions, `seedEntryOf`, `seededDecisionOf` and `seedEntryAgrees`, and the table is not exported (BEH-QD-878). `@qadi/react` exports none of them. `awaitingSubject`, `subjectPending` and `subjectsEqual`
stay in `@qadi/react`, because they read the React provider's subject record.

The readers landed as `packages/core/src/DecisionOutcome.ts`, moved from react with no change to what they read; the type and
`outcomeOf` are generic in the error with `EvaluationError` as the default. React's `subjectPending` and `awaitingSubject` moved
unchanged into `packages/react/src/SubjectPending.ts`. `DECISION_READ_BUDGET` is re-keyed to core's `DecisionOutcome.ts` (the
read, 2), react's `SeededQuestion.ts` (2) and react's `SubjectPending.ts` (the write, 1), and the doc-fence trigger now matches a
fence importing `@qadi/react`, `@qadi/core` or `@qadi/effect-ui`.

**3. A seed carries an optional subject key, and the reader checks it.** (Landed: `packages/core/src/SubjectKey.ts`, the seed's optional `subjectKey` on the class only, `outcomeOf` and `currentDecision` with an optional current key, and `awaitingSubject` in `packages/react/src/SubjectPending.ts` turning a held seed into a first ask while a subject change is pending; INV-QD-463, BEH-QD-879.) `outcomeOf(result, current?)` reads a waiting seed as its
verdict only when the seed's key and the current key are both present and equal, and otherwise as `Pending`. A waiting evaluated
answer reads `Rechecking`. A failure never reads its `previousSuccess`.

**4. React drops a held seed while a subject change is pending.** `awaitingSubject` maps a settled seed to an initial, waiting
result, so no surface renders a seed's verdict for a subject the registry has already left.

**5. The decisions envelope is core's.** (Landed: `packages/core/src/DecisionsWire.ts`, BEH-QD-886.) A client asks for decisions by sending the
subject key it believes it is and rows of its own unique `id`, a `PolicyRefWire` and an optional `ResourceWire`, at most `DECISIONS_MAX_ROWS` (100)
of them; `answerDecisions(catalog, options?)(body)` answers for `CurrentSubject` and never fails. It decodes `body` only through `untrustedDecoder`
and, before any evaluation, refuses a body that does not decode (`Malformed`, or `TooDeep`), one over the cap (`TooManyRows`), a repeated id
(`DuplicateId`) and a subject key that is not `===` the session's (`SubjectMismatch`): a closed set of five reasons. The reply carries the
session key once and one row per request row, in request order, as a keyless `ClientDecisionWire` with its trace always withheld, or as a
`DecisionUnavailable` (`Evaluation` or `UnknownPolicy`) that carries only its reason, a `Schema.TaggedError` and the thirteenth. Rows that
resolve to one ref are evaluated through one `decideEach`, bounded by `options.resourceConcurrency`. Choices made with it: the options are
`{ resourceConcurrency? }` with a keyed form adding a `Mac.Key`, mirroring `subjectKeyOf`; a session subject that cannot be keyed reads as
`SubjectMismatch`, with one warning naming neither subject nor cause, so the refusal set stays the five; `NotJson` is not a reason, because the
body is already parsed; `DECISIONS_ROUTE_PATH` is `"/__decide"`, beside `PORT_ROUTE_PREFIX`; and `decodeDecisionsAnswer` is core's so a client
decodes through the same seam. A decisions allow is presentation; enforcement stays `guard` and `enforce`, which re-evaluate on the server.

The moves land after the rename, in order, and each later revision of this record names what landed.

## Consequences

- Breaking for `@qadi/core`, whose public type `DecisionOutcome` is renamed `EvaluationOutcome` and whose barrel then gains the
  reader under the old name, and for `@qadi/react`, whose moved names are no longer exported, with no re-export.
- `DECISION_READ_BUDGET` in `scripts/check-house-style.mjs` is re-keyed to the files the reader and the seed precedence live in.
- The react test that pinned the old held-seed reading is amended, with the owner's approval of 2026-12-02. No other existing
  expectation changes.
- ADR-QD-044 and ADR-QD-135, which name the sink type `DecisionOutcome`, keep their text and gain a dated note.
- A consumer of the sink type changes one import: `DecisionOutcome` becomes `EvaluationOutcome`. The upgrade guide carries the
  one-line migration.
- The seed's wire form is `ClientDecisionWire` in `@qadi/core` ([BEH-QD-880](../behaviors/19-hydration.md#beh-qd-880-a-seed-crosses-the-wire-by-allow-list-and-is-decoded-only-through-the-untrusted-decoder)):
  its fields are `DecisionWire`'s by allow-list, its subject key is an optional key of the seed arm, and it is decoded only through
  `untrustedDecoder`. `ResourceWire` and `AuthSubjectWire` carry a resource and a subject the same way
  ([BEH-QD-881](../behaviors/19-hydration.md#beh-qd-881-a-resource-and-a-subject-have-one-canonical-bounded-wire-form)).
- The decisions envelope is `DecisionsWire.ts` ([BEH-QD-886](../behaviors/19-hydration.md#beh-qd-886-a-decisions-request-is-answered-for-the-sessions-own-subject-or-refused-before-any-evaluation)):
  `@qadi/http`'s decisions route and effect-ui's remote evaluation are two adapters at one seam, as the port routes are
  ([ADR-QD-036](036-qadi-http-package-shape.md)), core owning the codec and the answer and http the bytes.
  `DecisionUnavailable` is the thirteenth `Schema.TaggedError` (`SCHEMA_ERROR_BUDGET` 13).

## Amendment (2026-12-03, ADR-QD-229, CCR-QD-510)

The refusal set of item 5 is six, not five: `TooLarge` is a sixth reason, a transport's, answered for a body over its byte cap before the body is parsed, and `answerDecisions` never produces it. The one warning for a session subject that cannot be keyed now names the refusal's tag (a `KeyRefusal`'s `_tag`, or a `CryptoError`'s reason tag such as `InvalidKey`), and still no subject, key, path, message or cause. The route that answers a decisions request is [ADR-QD-229](229-the-decisions-route-answers-only-the-sessions-own-decisions.md)'s.
