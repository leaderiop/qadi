# ADR-QD-229 — The decisions route answers only the session's own decisions, and an oversize body is TooLarge

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-229                                                       |
> | Revision       | 1.5                                                                |
> | Effective Date | 2026-12-03                                                         |
> | Status         | Accepted — amends ADR-QD-228                                       |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.5 (2026-12-04): the content-type refusal (item 12); Vary: Cookie by design (item 6) (code review IN-02, CCR-QD-515)<br>1.4 (2026-12-04): item 5: the defect's line names the thrown value (qadi.thrown); Context and item 9: an empty body arrives as null (code review IN-01, IN-03, CCR-QD-515)<br>1.3 (2026-12-03): item 10: the refusal tag is the qadi.key_refusal log annotation (code review WR-02, CCR-QD-510)<br>1.2 (2026-12-03): item 5: a defect's one error log line is fixed and carries no part of the defect (code review WR-01, CCR-QD-510)<br>1.1 (2026-12-03): the route landed (BEH-QD-888, CCR-QD-510)<br>1.0 (2026-12-03): accepted (CCR-QD-510)                            |

---

## Context

A browser that shows what a policy allows asks the server for a batch of decisions. Answering is core's: `answerDecisions` decodes the
request, refuses one for any subject but the session's and evaluates the rest ([BEH-QD-886](../behaviors/19-hydration.md#beh-qd-886-a-decisions-request-is-answered-for-the-sessions-own-subject-or-refused-before-any-evaluation),
[ADR-QD-228](228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md)). The bytes are the transport's: a
route reads a body under a cap, hands the parsed value to core with the session's subject and writes the answer. `@qadi/http` carries
the port routes the same way ([ADR-QD-036](036-qadi-http-package-shape.md), [ADR-QD-107](107-a-port-is-answered-remotely-through-its-description.md)).

Three facts about the machinery the route sits on were checked before this record, and two of them differ from what had been assumed:

- `answerDecisions` decodes a value already parsed, and BEH-QD-886 says `NotJson` is not a reason. So a non-JSON body is not read as text by
  core: the transport parses it with `effect`'s `request.json`, as the port routes read a question. An empty body parses to `null` and a
  body that is not JSON fails the parse and reaches `answerDecisions` as `undefined`; it refuses both `Malformed`. The outcome is the one wanted: never a `RangeError` and never a 500;
  a deeply nested body is `TooDeep` by the decoder's depth guard.
- A subject-extraction failure is answered by the request-enforcement module as 502 with a tag-only body (`QadiHttpError.ts`), not 401 or 403.
- `effect`'s `HttpIncomingMessage.MaxBodySize` defaults to no limit, so a route that wants a cap must provide one.

## Decision

**1. The route is an adapter and nothing more.** `decisionsRoute(catalog, options?)` in `@qadi/http` serves `POST` at
`DECISIONS_ROUTE_PATH`. Decoding, the row cap, duplicate ids, the key comparison and evaluation stay in `answerDecisions`.
(Landed: `packages/http/src/DecisionsRoute.ts`, [BEH-QD-888](../behaviors/23-http.md#beh-qd-888-the-decisions-route-answers-only-the-sessions-own-decisions-and-enforces-nothing).)

**2. The subject is the session's.** The route extracts it with the request-enforcement module's subject-only mode (`enforceSubject`,
[ADR-QD-108](108-a-request-is-enforced-once-through-one-module.md)) and provides it as `CurrentSubject`. Nothing in the body is read as a subject.

**3. It is registered directly with `HttpRouter.add`.** Nothing is listed in `PermissionRegistry`, no guard policy applies and no
unguarded-route warning is logged: the route answers only the requester's own decisions over policies the host put in its catalog and
discloses no store data, unlike the port routes, which return attribute values.

**4. The options are `key`, `resourceConcurrency`, `maxBodyBytes` and `path`.** There are two overloads that follow `answerDecisions`'
(unkeyed needs `Digest.Digest`, keyed needs `Mac.Mac`), and `path` defaults to `DECISIONS_ROUTE_PATH`.

**5. An answer or a refusal is always a `DecisionsAnswer` body.** The status comes from a table closed over `DecisionsRefusal`:
`Answered` 200; `Malformed`, `TooDeep` and `DuplicateId` 400; `TooManyRows` and `TooLarge` 413; `SubjectMismatch` 403. A new reason is a
compile error in the table. A subject-extraction failure keeps the request-enforcement module's 502 and tag-only body. A defect is a 500
with an empty body and one fixed error log line, annotated `qadi.thrown` with the thrown value's name read through core's `thrownName` and
never its message or cause: a defect's text can hold a subject id, a key or store detail (code review findings WR-01 and IN-03).

**6. `Cache-Control: private, no-store` and `Vary: Cookie` are set once, around the whole handler,** so every response carries them,
whatever its status. `private, no-store` is the cache control whichever header the host's `SubjectExtractor` reads, so no cache stores an
answer; `Vary: Cookie` names the browser session the route is built for, by design (code review finding IN-02).

**7. The byte cap is the route's.** `effect`'s `MaxBodySize` is provided to this route's handler, defaulting to
`DECISIONS_MAX_BODY_BYTES` (262 144 bytes) and overridable through `maxBodyBytes`, so `effect`'s reader refuses an oversize body before it
parses it.

**8. An oversize body is answered `TooLarge`,** a sixth reason in core's closed `DecisionsRefusal` union. Only a transport produces it;
`answerDecisions` never does, because it takes a value already parsed and measures nothing.

**9. The transport parses with `effect`'s `request.json`.** An empty body reaches `answerDecisions` as `null` and a body that is not JSON
as `undefined`; both are refused `Malformed` (code review finding IN-01).

**10. A session subject that cannot be keyed is still `SubjectMismatch`,** and its one warning names the refusal's tag and nothing else:
a `KeyRefusal`'s `_tag`, or a `CryptoError`'s reason tag such as `InvalidKey`, so a deployment keyed with a key that is not
HMAC-SHA-256 is diagnosable from its log. The tag is the `qadi.key_refusal` log annotation, queryable like the other `qadi.*` ones, and not a
second message part (code review finding WR-02). It never carries the subject, a key, a path, a message or the cause (code review finding IN-04).

**11. A decisions allow is presentation, not enforcement.** Enforcement stays `addGuardedRoute` and `guardApi`, which re-evaluate on
server-held resources on every request.

**12. A body not declared `application/json` is `Malformed`, before it is read.** The media type, the text before any `;`, trimmed and in
any letter case, must be `application/json`; a request with another type or none is answered 400 `Refused: Malformed` with both cache
headers, its body unread and no port read. A cross-site "simple" request (a `text/plain` form post, a `no-cors` `fetch`) carries the
session cookie with no preflight; JSON is the type that forces one, which the route never grants, so a browser cannot make the route
evaluate or read a port for a visitor from another origin. It is `Malformed` and not a seventh reason, so the closed `DecisionsRefusal`
union stays six and a client reads one schema (code review finding IN-02). `@qadi/effect-ui`'s batcher sends `application/json`.

### Alternatives rejected

- Comparing keys or counting rows in http: a second home for a core rule.
- Hand-rolled subject extraction: the defect ADR-QD-108 removed from the port routes.
- A required `reason` argument: the route is named `decisionsRoute(catalog)`, and it has nothing to say a reason could record.
- A guarded variant: a policy guarding the question "what may I see" adds nothing the catalog's policies do not already decide.
- Mounting through the declared-unguarded constructor: its warning says anyone can read the route, which is untrue here.
- Mounting through the guarded-route constructor: it registers a permission the route does not have.
- An http-only body for an oversize request: a client would need a second schema for one status.
- A bodyless 413: not a typed refusal.
- Setting the headers per branch: the branch someone forgets is the one that gets cached.
- Documenting the gap and leaving the parse open: the review's other option; it keeps cross-site evaluation possible.
- A seventh refusal reason for a wrong content type: it would widen the closed union for a case a client treats as a malformed request.
- `answerDecisions` reading text itself: it would break BEH-QD-886's parsed-value contract and every caller, for no change in outcome.

## Consequences

- A client reads one schema whatever the status, and the status is for the layers between.
- The decisions answer is never stored by a shared cache.
- `DecisionsRefusal` is six reasons, pinned by `packages/core/test/DecisionsWire.tst.ts` and the reason list in
  `packages/core/test/DecisionsWire.test.ts`.
- The route's own landing, the status table and the byte cap, is recorded in BEH-QD-888 and in the revision of 2026-12-03.

---

_Related: [ADR-QD-228](228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md) · [ADR-QD-036](036-qadi-http-package-shape.md) · [ADR-QD-107](107-a-port-is-answered-remotely-through-its-description.md) · [ADR-QD-108](108-a-request-is-enforced-once-through-one-module.md) · INV-QD-243 · INV-QD-006_
