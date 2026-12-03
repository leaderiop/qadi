---
phase: QD-117-http
fixed_at: 2026-12-03T00:00:00Z
review_path: /Users/mohammadalmechkor/Projects/Perso/qadi/.planning/phases/QD-117-http/117-REVIEW.md
iteration: 1
findings_in_scope: 3
fixed: 3
skipped: 0
status: all_fixed
---

# Phase QD-117: Code Review Fix Report

**Fixed at:** 2026-12-03
**Source review:** /Users/mohammadalmechkor/Projects/Perso/qadi/.planning/phases/QD-117-http/117-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 3
- Fixed: 3
- Skipped: 0

Info findings (IN-01 to IN-03) were out of scope and remain in REVIEW.md. IN-03 (the `=` slip and the long title in `DecisionsWire.test.ts`) was incidentally corrected while rewriting WR-02's assertions.

Verification ran in the main checkout (`workflow.use_worktrees` is false). Per fix: `pnpm typecheck`, the focused vitest file, `node scripts/check-house-style.mjs`, `pnpm spec:verify:strict`, `node scripts/spec-revise.mjs --check`, and `node scripts/check-api-surface.mjs` for the overview change. No pre-existing test expectation changed.

## Fixed Issues

### WR-01: the 500 path logs the defect's own message verbatim

**Files modified:** `packages/http/src/DecisionsRoute.ts`, `packages/http/test/DecisionsRoute.test.ts`, `spec/behaviors/23-http.md`, `spec/decisions/229-the-decisions-route-answers-only-the-sessions-own-decisions.md`, `.changeset/http-decisions-route.md`
**Commit:** 08a413a6
**Applied fix:** `catchDefect` now logs the fixed line `qadi/http: the decisions route failed` with no cause, no annotation and no `thrownMessage` (import dropped). The 500 test keeps its prefix assertion and gains one that the line does not contain the defect's text ("boom"). BEH-QD-888 (rev 1.24) and ADR-QD-229 item 5 (rev 1.2) say the line is fixed and that a defect's text appears on neither a body nor a log; the http changeset and the module's doc comment follow.

### WR-02: the unkeyed-subject warning puts its detail in the message, not in an annotation

**Files modified:** `packages/core/src/DecisionsWire.ts`, `packages/core/test/DecisionsWire.test.ts`, `spec/behaviors/19-hydration.md`, `spec/decisions/229-the-decisions-route-answers-only-the-sessions-own-decisions.md`, `.changeset/core-decisions-wire.md`
**Commit:** 91cb0cf7
**Applied fix:** The warning is now `Effect.logWarning("qadi: a decisions request's session subject has no key")` piped through `Effect.annotateLogs({ "qadi.key_refusal": <tag> })`. The review suggested `qadi.refusal`, but the gate rule `[no-refusal-annotation-outside-core]` reserves that key (and `qadi.path`) for the sink codec's refusals, and `qadi.reason` is a declared span key (`[span-key-source]`). `qadi.key_refusal` is neither declared nor reserved, and names what the tag is (a `KeyRefusal` or `CryptoError` reason tag). The two tests this phase added (`DecisionsWire.test.ts`) now assert the message and the annotation; the long title is wrapped and the `=` spacing fixed. BEH-QD-886 (rev 1.56), ADR-QD-229 item 10 (rev 1.3) and the core changeset describe the annotation. The ADR-QD-228 text only says "one warning naming neither subject nor cause", which still holds, so it was not revised.

### WR-03: BEH-QD-888 and the overview say the route logs nothing, but it can log a warning and always logs on 502 and 500

**Files modified:** `packages/http/src/DecisionsRoute.ts`, `packages/http/test/DecisionsRoute.test.ts`, `spec/behaviors/23-http.md`, `spec/overview.md`, `spec/traceability.md`, `.changeset/http-decisions-route.md`
**Commit:** ec9dac19
**Applied fix:** BEH-QD-888's first requirement now reads "MUST NOT log the unguarded-route warning, at construction or on a request" and names the only lines a request logs: core's one unkeyed-subject warning, the request-enforcement module's extraction-failure line and a defect's one error line (23-http rev 1.25). The `decisionsRoute` row in `spec/overview.md` (rev 1.175), the module doc comment, the http changeset and the traceability row (rev 1.413) say the same. New test "logs, for a session subject that cannot be keyed, only core's one warning with the refusal's tag" sends a request for a subject with a function-valued attribute through the route: 403 `SubjectMismatch`, no port read, exactly one log line (Warn, the fixed message, `qadi.key_refusal: Unkeyable`), and no subject id, attribute name or key in the log. It is listed in BEH-QD-888's "Pinned by".

## Notes for the orchestrator

- While verifying WR-03, `DecisionsRoute.test.ts` failed once, in the existing "same request twice" test (`DecisionsRoute.test.ts:388`): the two bodies differed in `durationMillis` (1 versus another value) because the response carries a real duration. It passed in three following runs with the change and three on the pre-change tree, so it is a timing flake that predates these fixes and was not touched.
- `pnpm check` and `pnpm check:pr` were not run, as instructed.

---

_Fixed: 2026-12-03_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
