# Phase 117: HTTP - Context

**Gathered:** 2026-12-03
**Status:** Ready for planning
**Mode:** smart discuss, every grey area decided autonomously (`/gsd-autonomous`; owner's standing rule: decide, prefer the complete option, record it)

<domain>
## Phase Boundary

`@qadi/http` gains `decisionsRoute(catalog, options?)`: a `POST` route at core's `DECISIONS_ROUTE_PATH`
(`"/__decide"`, fixed in Phase 116) that reads the body under a byte cap, hands it to core's
`answerDecisions` with the session's subject as `CurrentSubject`, and answers the closed `DecisionsAnswer`
as JSON with `Cache-Control: private, no-store` and `Vary: Cookie` on every response. It is a presentation
endpoint: it reports decisions about the requester's own subject and enforces nothing. Requirements
DROUTE-01..04.

Not in this phase: the browser side (`remoteEvaluation`, the `RequestResolver`, reading a reply) is Phase 118;
the example app's server render and cookie are Phase 119.

</domain>

<decisions>
## Implementation Decisions

### Route shape and guarding
- **D-01 — Adapter only (ADR-QD-036, the `PortRoutes.ts` precedent).** Decoding, the row cap, duplicate ids, the
  subject-key comparison and evaluation are `answerDecisions`'s (`@qadi/core`); the route reads bytes,
  provides the subject, sets status and headers, and nothing else. Rejected: comparing keys or counting rows
  in http (a second home for a core rule).
- **D-02 — The subject is the session's**, extracted through `AuthorizeRequest.ts`'s `enforceSubject` (subject-only
  mode, so an extraction failure is logged once and answered as on every guarded path) and provided as
  `CurrentSubject`. Nothing in the body is read as a subject. Rejected: hand-rolled extraction (the ARCH-46
  defect `portRoutesUnguarded` once had).
- **D-03 — Registered directly, nothing in `PermissionRegistry`, no guard policy, no unguarded warning.** The route
  answers only the requester's own decisions over policies the host put in its catalog, so there is no
  permission to list and no store data to disclose (unlike the port routes, which return attribute values).
  Mounted with `HttpRouter.add`, not `unguardedRoutes` (whose warning means "anyone can read this", which is
  untrue here) and not `addGuardedRoute` (it would register a permission). Rejected: a required `reason`
  argument (DROUTE-01 names the signature `decisionsRoute(catalog)`); a guarded form (a policy guarding the
  question "what may I see" adds nothing the catalog's policies do not already decide).
- **D-04 — Signature:** `decisionsRoute(catalog, options?)` returning a `Layer`, with `options` `{ key?: Mac.Key;
  resourceConcurrency?: number; maxBodyBytes?: number; path?: \`/${string}\` }`. `key` and
  `resourceConcurrency` pass straight to `answerDecisions`, keeping its two overloads (unkeyed needs
  `Digest.Digest`, keyed needs `Mac.Mac`), so the route's requirement type follows the key exactly as
  core's does. `path` defaults to `DECISIONS_ROUTE_PATH`, mirroring `PortRoutesOptions.prefix`.

### Status, body and headers
- **D-05 — The body is always a `DecisionsAnswer`** (encoded JSON), so a client reads one schema whatever the status;
  the status is for the layers between, as `PortRouteAddress.ts` states for the port replies.
- **D-06 — Status table, closed over the refusal union** (a new reason is a compile error in http, the
  `REFUSAL_STATUS` pattern): `Answered` 200; `Refused` by reason — `Malformed` 400, `TooDeep` 400,
  `DuplicateId` 400, `TooManyRows` 413, `TooLarge` 413, `SubjectMismatch` 403.
- **D-07 — Every response carries `Cache-Control: private, no-store` and `Vary: Cookie`**, applied once around the
  whole handler so 200, 4xx (including an extraction failure's 401/403 from `answerWithResponse`) and 5xx all
  get them. A defect or an unexpected failure inside the handler is caught once and answered 500 with the same
  headers and an empty body. Rejected: setting headers per branch (the branch someone forgets is the one that
  gets cached).
  *Correction at planning (checked against `QadiHttpError.ts`): an extraction failure is answered 502 with a tag-only
  body, not 401/403; the headers rule is unchanged.*

### Body byte cap (DROUTE-03)
- **D-08 — http owns the byte cap** (Phase 116 CONTEXT: "the body byte cap is `@qadi/http`'s"). Read through
  `HttpIncomingMessage.MaxBodySize`, scoped to this route, so `effect`'s own reader refuses an oversize body
  before parsing it. Default `DECISIONS_MAX_BODY_BYTES = 262_144` (256 KiB: 100 rows of projected resources
  fit with room; `effect`'s 10 MiB default is far above any honest request). Exported from `@qadi/http`;
  overridable through `maxBodyBytes`.
- **D-09 — An oversize body is a typed refusal, `TooLarge`**, added to core's closed `DecisionsRefusal` union (a
  transport-side reason that `answerDecisions` itself never produces; its doc says so). Rejected: an
  http-only response shape (a client would need a second schema for one status); a plain 413 with no body
  (DROUTE-03 asks for a typed refusal).
- **D-10 — A body that is not JSON is `Malformed`**, through `answerDecisions` (`untrustedDecoder` reads the text),
  never a `RangeError` or 500. A 10 000-level-deep resource is refused `TooDeep` by the decoder's depth guard
  before `Schema` descends.
- **D-11 — Owner-approved pin edit (2026-12-03, AskUserQuestion, "Approve"):** the type pin
  `packages/core/test/DecisionsWire.tst.ts:41` goes red by design when `TooLarge` joins the union; it gains
  `"TooLarge"` in the same commit that adds it to `DecisionsRefusal`, and the runtime reason list in
  `packages/core/test/DecisionsWire.test.ts` (`decodeDecisionsAnswer` › "reads back each refusal reason") gains it
  too. No other existing test expectation is approved for change in this phase.

### Review carry-overs from Phase 116 (in scope, small, in core)
- **D-12 — IN-04:** `answerDecisions`'s one warning for an unkeyable session subject names the refusal's `_tag`
  (e.g. `TooLarge`, `InvalidKey`) and nothing else, so a deployment misconfigured with a non-SHA-256 key is
  diagnosable from the log; still no subject, key or cause.
- **D-13 — IN-01:** the `DecisionOutcome.ts` header's rule count is corrected.
- IN-02 (resource depth counted from the resource) and IN-03 (the reply reader accepts a row `subjectKey`) are
  the client's concern and go to Phase 118, where the reader lives.

### Docs, surface and release material (DROUTE-04)
- A new behaviour section in `spec/behaviors/23-http.md` (BEH ids from `scripts/next-id.mjs`) stating the
  route, its headers, its status table, the byte cap, and that **a decisions allow is presentation, not
  enforcement** — enforcement stays `addGuardedRoute`/`guardApi` on server-held resources.
- An ADR for the route's guarding choice (registered directly, no warning) and the `TooLarge` refusal; a CCR
  row; `spec/overview.md` rows for `decisionsRoute`, `DecisionsRouteOptions`, `DECISIONS_MAX_BODY_BYTES`, and
  the amended `DecisionsRefusal`; the barrel line (`@qadi/http` is a pure `export *` barrel); traceability.
- Changesets: `@qadi/http` minor (new route); `@qadi/core` — extend the existing unreleased
  `core-decisions-wire.md` with `TooLarge` and the warning text. Gates 13 (`check-api-surface.mjs`) and 14
  (`check-package-install.mjs`) pass.

### Claude's Discretion
- Test layout (one `DecisionsRoute.test.ts` through `HttpRouter.toWebHandler`, the existing http test pattern)
  and whether a `.tst.ts` pins the keyed/unkeyed requirement types (if a negative pin is added, its budget
  row and positive twin come with it).
- The exact wording of the behaviour section and ADR.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `packages/core/src/DecisionsWire.ts`: `answerDecisions` (two overloads), `DecisionsAnswer`,
  `DecisionsRefusal`, `DECISIONS_ROUTE_PATH`, `DECISIONS_MAX_ROWS`.
- `packages/http/src/PortRoutes.ts`: `REFUSAL_STATUS` table, `respond`, `questionOf` (reading JSON), the
  `no-store` header, and `portRoutesUnguarded`'s use of `enforceSubject(answerWithResponse, …)`.
- `packages/http/src/AuthorizeRequest.ts`: `enforceSubject`, `answerWithResponse`.
- `effect/http/HttpIncomingMessage`'s `MaxBodySize` reference.

### Established Patterns
- http is an adapter: core owns the codec and the answer (ADR-QD-036, ADR-QD-107).
- Closed status tables over a refusal union; `Match.tagsExhaustive` for the reply union.
- Route tests go through `HttpRouter.toWebHandler` (`decisionStream.test.ts`, `DevtoolsRoutes.test.ts`).

### Integration Points
- `packages/http/src/index.ts` (pure barrel), `spec/overview.md`, `spec/behaviors/23-http.md`,
  `spec/traceability.md`, `.changeset/`.

</code_context>

<specifics>
## Specific Ideas

- DROUTE-01's proof: a counting resolver (or evaluator spy) shows no port read on a mismatched subject key.
- DROUTE-02's proof: one route test per status class (200, 4xx, 5xx) asserting both headers.
- DROUTE-03's proof: 101 rows → `TooManyRows`, a body over the cap → `TooLarge`, a 10 000-level-deep resource
  → `TooDeep`; none is a 500 or a `RangeError`.

</specifics>

<deferred>
## Deferred Ideas

- IN-02 and IN-03 from the Phase 116 review → Phase 118 (the client reader).
- A guarded variant of the route → not planned; reopen only if a host needs to restrict who may ask at all.

</deferred>
