---
phase: QD-117-http
plan: 03
subsystem: http
tags: [decisions-route, byte-cap, hostile-input, spec-records]
status: complete

requires:
  - phase: QD-117 plan 02
    provides: decisionsRoute, DECISIONS_MAX_BODY_BYTES, BEH-QD-888
provides:
  - "the decisions route's caps pinned end to end: a 10 000-level resource, 101 rows and an oversize body each a typed refusal"
  - "the byte cap's edges, its order against core's refusals, UTF-8 counting and a bad maxBodyBytes pinned"
affects: [QD-118 (client reader)]

requirements-completed: [DROUTE-03, DROUTE-04]
requirements: [DROUTE-03, DROUTE-04]

actuals:
  tokens: 14000
  tasks: 3
  commits: 3
plan_head_before: 57c0815cb88ea5f0c3bcde005ed0550338182b50
plan_head_after: 76255f955ed96cc4e777cff1f8d387bb07d58fbb

tech-stack:
  added: []
  patterns: ["a deep body built by string repetition, never by stringifying a deep object"]

key-files:
  created: []
  modified:
    - packages/http/test/DecisionsRoute.test.ts
    - spec/behaviors/23-http.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "No source change: every case passed against the route 117-02 built, so the route's cap reading (bytes, before parsing, set at wiring) is proven rather than altered"

duration: 12 min
completed: 2026-12-03
---

# Phase QD-117 Plan 03: The route's caps, end to end Summary

Through the real route at its default cap, a resource nested 10 000 levels is a 400 `TooDeep`, 101 rows a 413 `TooManyRows` and a body past 262 144 bytes a 413 `TooLarge`, each with both cache headers, no port read and no `Error` line; the cap's exact edge (262 144 read, 262 145 refused, counted in UTF-8 bytes), its order against core's refusals, the empty cases, a bad `maxBodyBytes` and two sizes sent at once are pinned too, and BEH-QD-888, the traceability row and the CCR record them.

## Commits

| Task | Commit | Message |
| ---- | ------ | ------- |
| 1 (tracer) | 5a99b422 | test(117-03): the decisions route refuses hostile sizes with a typed reason |
| 2 | bec8f68b | test(117-03): pin the decisions route's byte cap and its edges |
| 3 | 76255f95 | docs(117-03): record the decisions route's caps |

## What was done

- Task 1: a "hostile sizes at its default cap" describe over `decisionsRoute(catalog)` with a `collectingLogger`. `deepText` and `rowText`/`bodyText` build the request as text, so no deep object is ever stringified. The 10 000-level body is asserted under the cap first, so the depth guard (not the cap) answers.
- Task 2: a "byte cap and its edges" describe, nine tests: the constant is `262_144`; exactly 262 144 bytes read, 262 145 refused (sizes asserted before sending); 100 rows in request order, 101 refused; 101 rows under a 512-byte cap are `TooLarge` (the byte cap runs before the parse); 101 rows with one resource 300 deep are `TooDeep` (the depth guard runs before the row count, as core pins); an empty batch is 200 with no rows and an empty body is `Malformed`; a body whose `length` fits the cap but whose UTF-8 does not is `TooLarge` (the `e` twin is 200); a fractional and a negative `maxBodyBytes` throw at wiring; the 262 145 and 262 144 byte bodies sent in one `Promise.all` are 413 and 200.
- Task 3: BEH-QD-888's "Pinned by" names both describes, the traceability `DecisionsRoute.test.ts` row and the CCR-QD-510 row carry the caps (revisions: 23-http 1.23, traceability 1.412, README 1.516).

## Source fix

None. Every case answered as stated against `DecisionsRoute.ts` as 117-02 left it.

## Verification

`reports/117-03-package-gates.log` (spec-revise check, strict traceability, `pnpm spec:api`, `pnpm spec:package`), tail:

```
api-surface: 992 export(s) documented across 9 package(s)
declaration escape check: 261 packed .d.ts file(s), none names a path outside its package, into src/ or to an undeclared entry point
package-install: 9 package(s) pack, resolve and authorize (570 runtime export(s))
exit=0
```

`reports/117-03-check-pr.log` (`pnpm check:pr`), tail:

```
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

`pnpm vitest run --project http packages/http/test/DecisionsRoute.test.ts`: 28 tests passed (the 16 existing plus 12 new, no existing expectation touched). Acceptance greps: `deepText(10_000)` 1, `TooManyRows` present, `262_144|DECISIONS_MAX_BODY_BYTES` 10, `assert.throws` 2 -> 4, `é` 1; trailer check printed `1` for each commit.

## Deviations from Plan

**1. [Rule 1 - Bug] The first task's helper typed its reason as `string`**
- **Found during:** Task 2 (`pnpm typecheck`)
- **Issue:** `expectRefused`'s `reason: string` does not satisfy `decodeDecisionsAnswer`'s closed refusal union in `assert.deepStrictEqual`, so the Task 1 commit did not typecheck (vitest does not typecheck, so its own run was green).
- **Fix:** typed it `DecisionsRefusal` (closed union); landed in the Task 2 commit, bec8f68b.
- **Files modified:** `packages/http/test/DecisionsRoute.test.ts`

**2. Acceptance count not larger.** `grep -c "TooLarge" spec/traceability.md` printed `12` before and after: it counts lines, and the lines that gain `TooLarge` text already contained it. The row text itself did grow.

**Total deviations:** 1 auto-fixed, 1 acceptance-count note. **Impact:** none on the route or any existing expectation.

## Auth gates

None.

## Known Stubs

None.

## Self-Check: PASSED

Commits 5a99b422, bec8f68b and 76255f95 are ancestors of HEAD; `packages/http/test/DecisionsRoute.test.ts` and `reports/117-03-*.log` exist.
