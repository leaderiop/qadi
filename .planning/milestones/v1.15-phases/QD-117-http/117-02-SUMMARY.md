---
phase: QD-117-http
plan: 02
subsystem: http
tags: [decisions-route, enforce-subject, cache-headers, max-body-size, spec-records]
status: complete

requires:
  - phase: QD-117 plan 01
    provides: TooLarge in core's closed DecisionsRefusal union, ADR-QD-229 and CCR-QD-510 reserved and opened
provides:
  - "decisionsRoute(catalog, options?), DecisionsRouteOptions and DECISIONS_MAX_BODY_BYTES (262_144) from @qadi/http"
  - "BEH-QD-888: the decisions route answers only the session's own decisions, and enforces nothing"
  - "an @qadi/http minor changeset, the README section, ADR-QD-229 revision 1.1"
affects: [QD-117 plan 03 (reads BEH-QD-888), QD-118 (client reader)]

requirements-completed: [DROUTE-01, DROUTE-02]
requirements: [DROUTE-01, DROUTE-02, DROUTE-04]

actuals:
  tokens: 55000
  tasks: 3
  commits: 3
plan_head_before: 5a766a96c49bee88757c30693f603a6a171917a5
plan_head_after: 7886682808d7e989ce6066838fd39216bc8f23b8

tech-stack:
  added: []
  patterns: ["HttpRouter.add of an Effect.fn handler with the pipeable tail provideService(MaxBodySize) -> catchDefect -> setHeaders", "hoisted Match.type tagsExhaustive over the reply union with a closed REFUSAL_STATUS table"]

key-files:
  created:
    - packages/http/src/DecisionsRoute.ts
    - packages/http/test/DecisionsRoute.test.ts
    - packages/http/test/DecisionsRoute.tst.ts
    - .changeset/http-decisions-route.md
  modified:
    - packages/http/src/index.ts
    - packages/http/src/AuthorizeRequest.ts
    - packages/http/README.md
    - spec/overview.md
    - spec/behaviors/23-http.md
    - spec/traceability.md
    - spec/README.md
    - spec/decisions/229-the-decisions-route-answers-only-the-sessions-own-decisions.md

key-decisions:
  - "The defect arm is Effect.catchDefect, not a catch-all of the cause: the handler's error channel is never there, so a defect is the only failure left; one Error line through thrownMessage keeps it from being silent"
  - "maxBodyBytes becomes a ByteSize once, when decisionsRoute is called, so a bad value throws at wiring time"
  - "The 'at once' and 'exact cap' cases are pinned in the route test; the request-enforcement caller table is not extended (open item below)"

duration: 15 min
completed: 2026-12-03
---

# Phase QD-117 Plan 02: The decisions route Summary

`decisionsRoute(catalog, options?)` serves `POST /__decide` through core's `answerDecisions` for the session's own subject (extracted by `enforceSubject`, never read from the body), registered directly with `HttpRouter.add` so nothing is listed in `/__permissions` and nothing is logged, with `Cache-Control: private, no-store` and `Vary: Cookie` set once around the whole handler (so 200, 4xx, 502 and 500 all carry them) and the body read under `MaxBodySize` (default `DECISIONS_MAX_BODY_BYTES` = 262 144).

## Reserved ids (plan 03 reads these)

- BEH: **BEH-QD-888** (`spec/behaviors/23-http.md`, now Rev 1.22), reserved with `node scripts/next-id.mjs BEH` (888) and written in this plan.
- ADR-QD-229 (Rev 1.1, "the route landed"), CCR-QD-510 (extended) from plan 01.
- Revisions after this plan: `spec/overview.md` 1.174, `spec/traceability.md` 1.411, `spec/README.md` 1.515, `spec/behaviors/23-http.md` 1.22, ADR-QD-229 1.1.

## Commits

| Task | Commit | Message |
| ---- | ------ | ------- |
| 1 (tracer) | e1e28ef2 | feat(117-02): decisionsRoute answers a batch of decisions for the session's own subject |
| 2 | 4b2880f9 | test(117-02): the decisions route answers the session's subject only, with both headers on every status |
| 3 | 78866828 | docs(117-02): specify and record the decisions route |

## What was done

- Task 1 (tracer): test first (RED: no module), then `DecisionsRoute.ts`: two exported overloads mirroring `answerDecisions` (unkeyed needs `Digest`, keyed `Mac`, both `StandingEvaluationServices | SubjectExtractor`), one generic private `mount`, a `ByteSize` built once at the call, `request.json` with a single-tag `Effect.catchTag("HttpServerError", ...)` (a `BodyTooLarge` reason answers the `TooLarge` reply and nothing is decoded; any other read failure reaches `answerDecisions` as `undefined`, which refuses `Malformed`). The barrel line, `enforceSubject`'s doc (now names `decisionsRoute` as a second caller) and the overview row landed with it. Tracer re-verified end to end before expanding.
- Task 2: 16 route tests plus two positive requirement pins. The route source needed no change after the tests were written: another subject's key is a 403 with 0 port reads (alice's own request as control reads 1); the `/__permissions` body is identical with and without the route and no `Warn` line appears; 200, 400 (non-JSON), 400 (empty), 403, 413, 502 (tag-only body, one log line, 0 port reads) and 500 (empty body, one log line) each carry both headers exactly; alice, bob and an over-cap request in one `Promise.all` get 200, 200, 413 by their own subject and cap; the same request twice; keyed form (alice's keyed key 200, her unkeyed key 403); a chosen path (`/api/decide` 200, `/__decide` 404); a body of exactly the cap is read and one byte more is 413; a bad `maxBodyBytes` throws at wiring.
- Task 3: BEH-QD-888 (route, both headers, status table, byte cap, and the verbatim sentence "A decisions allow is presentation, not enforcement ..."), traceability rows (BEH row, the 23 — HTTP row, two test rows), ADR-QD-229 landing note and revision, CCR-QD-510 row extended, README section "Answering decisions for a browser", `.changeset/http-decisions-route.md` (`"@qadi/http": minor`).

## Verification

- `pnpm vitest run --project http`: 17 files, 331 tests passed (the 16 in `DecisionsRoute.test.ts` included). `pnpm typecheck` clean; `pnpm test:tstyche`: 99 files, 1151 assertions passed (both passes). `node scripts/check-house-style.mjs`: 707 files clean, `pnpm circular` clean, `oxlint` clean.
- `node scripts/spec-revise.mjs --check`, `bash spec/scripts/verify-traceability.sh --strict` (PASS 21, FAIL 0), `pnpm spec:api` (992 exports) and `pnpm spec:examples` (126 blocks) clean.
- `pnpm check:pr` (log `reports/117-02-check-pr.log`), exit status captured as `exit=0`; last lines:

```
> node scripts/surface-diff.mjs --self-test

surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

- Acceptance criteria for all three tasks re-run: barrel line count 1; `DecisionsRoute.ts` token count 7; overview `decisionsRoute` 2 and `DECISIONS_MAX_BODY_BYTES` 2; `AuthorizeRequest.ts` 1; test greps (`SubjectMismatch` 4, `500|502` 6, `Promise.all` 2); `Request.Only` 2, negative pins 0; BEH text 1, traceability 3, changeset 1, README 3; trailer check printed `1` after each commit.

## Open item for the owner

`packages/http/test/RequestEnforcement.test.ts`'s caller table (its header says a seventh caller belongs there) was not extended with `decisionsRoute`: that would change its pinned list of not-applicable cells, an existing expectation the owner has not approved changing. The route's own test pins the extraction-failure status (502), its tag-only body and its one log line instead. A follow-up is the owner's call.

## Deviations from Plan

**1. [Rule 1 - Bug in the plan's test expectation] The "twice" test compares bodies with the evaluation id removed**
- **Found during:** Task 2
- **Issue:** The plan says the same request sent twice gets "the same body text". Each evaluation carries its own `evaluationId` (a fresh UUID in an `Allow`), so two answers to one request differ by exactly that field; the first run failed on it.
- **Fix:** The test strips `"evaluationId":"..."` before comparing; status and both header values are compared exactly. No route change: a stable id across evaluations would be wrong.
- **Files modified:** `packages/http/test/DecisionsRoute.test.ts`
- **Commit:** 4b2880f9

**Total deviations:** 1 auto-fixed (a test expectation in a new test, not an existing one). **Impact:** none on the route or on any existing expectation.

Two additions beyond the plan's list, both inside the plan's behaviours: a test that a body of exactly the cap is read and one byte more is refused (BEH-QD-888 states it), and a test that a bad `maxBodyBytes` throws at wiring (the doc says so). The test's local `Mounted` type names the router and the requirements the stack provides, because `ReturnType<typeof decisionsRoute>` picks the keyed overload.

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. T-117-04 (spoofing): the mismatch test shows 403 with 0 port reads and an own-request control. T-117-05 (shared cache): both headers on every status of the table, set once after the defect catch. T-117-06: the 500 body is empty and the 502 body is the tag only. T-117-07: the BEH and the README state it, verbatim in the BEH.

## Self-Check: PASSED

Created files (`DecisionsRoute.ts`, the two test files, the changeset, the check log) and all three commits verified present (`git merge-base --is-ancestor`); every task's acceptance criteria re-run and passing; trailer check printed `1` after each commit.
