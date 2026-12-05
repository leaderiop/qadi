---
phase: QD-120-data-plane
fixed_at: 2026-12-05T05:30:00Z
review_path: .planning/phases/QD-120-data-plane/120-REVIEW.md
iteration: 1
findings_in_scope: 8
fixed: 7
skipped: 0
blocked: 1
status: partial
---

# Phase QD-120: Code Review Fix Report

**Fixed at:** 2026-12-05
**Source review:** .planning/phases/QD-120-data-plane/120-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: WR-01, WR-02, WR-03, WR-04, IN-01, IN-03, IN-04, IN-06 (8)
- Fixed: 7 (WR-03 in part, see below)
- Blocked: 1 half of WR-03 (the backoff reset) — an existing test pins the old behaviour
- Left as instructed: IN-02, IN-05 (see "Not attempted")

Verification ran in the main checkout (`workflow.use_worktrees` is false), so the numbers are reproducible from it:
`pnpm vitest run` 378 files / 9436 tests, `pnpm test:tstyche` 106 files, `pnpm test:bdd` 38 files / 606 tests,
`pnpm typecheck`, `pnpm lint` (house-style clean) and `pnpm spec:api` all green. `.planning/config.json` was not touched.

## Fixed Issues

### WR-02: Re-projecting a projected record inflated `erased.resourceFields`

**Files:** `packages/core/src/Redaction.ts`, tests in `Redaction.test.ts`, `Delivery.test.ts`, `DecisionLog.test.ts`
**Commits:** 4d777b4f, c87a0a40 (test layer cleanup)
**Fix:** `cutResource` decides "reduced" with `Equal.equals` (structural) instead of `Object.is`, so a key kept in part
(`meta.owner`, `*`) is not recounted on a second pass.
**Tests:** nested `["meta.owner","title"]` once = twice, `["*"]` once = twice, a wider allowlist over a projected
resource adds nothing (pure); the same nested allowlist through `DecisionLog.ingest` and through `decisionSinkAll`
(composite and member with the same paths). Verified red against the old reference check (6 failures), green after.
Not added: the generated property test the review suggested; the three explicit shapes cover the reported cases.

### WR-04: `declaredPolicies` picked a name for a policy with several

**Files:** `packages/core/src/PolicyCatalog.ts`, `PolicyCatalog.test.ts`, `PolicyCatalog.tst.ts`,
`packages/effect-ui/test/DecisionLayer.test.ts`, `spec/behaviors/24-decision-sink.md`, `spec/overview.md`
**Commit:** 223a07c5
**Fix:** `PolicyCatalog` gains `refsOf(policy)` (every ref its names give a policy); `refOf` is its one-ref case.
`declaredPolicies` takes `Pick<PolicyCatalog, "refsOf">` and unions every ref across catalogs, so a catalog holding two
names vetoes instead of abstaining. No existing test pinned the old behaviour. Spec BEH-QD-904 states the veto.
**Tests:** one catalog with `a`,`b` plus another with `c` gives none, in both orders; `refsOf` lists refs in
declaration order; a type pin for `refsOf`.
**Test-support change (no expectation changed):** `DecisionLayer.test.ts` hand-builds a catalog typed
`Pick<PolicyCatalog, "resolve"|"ref"|"refOf">`; it gained `"refsOf"` in the type and `refsOf: catalog.refsOf` in the value,
because `decisionLayer` takes a full `PolicyCatalog`.

### IN-01: Obligation record `spanId` docs

**Files:** `packages/core/src/SinkRecordFields.ts`, `packages/core/src/Handover.ts`
**Commit:** e4a4605c
**Fix:** field comments and the call-site comment say the ids are the `qadi.discharge` span the gate ran in, and that
the join to a decision is `evaluationId`.

### IN-04: A hand-built `Redaction` bypassed the checks and the copy

**Files:** `packages/core/src/Redaction.ts`, `Redaction.test.ts`, new `Redaction.tst.ts`, `spec/behaviors/24-decision-sink.md`
**Commit:** 7cb01f3d
**Fix:** `Redaction` is `Brand.Branded<…, "Redaction">`, made only by `redaction()` and `NO_REDACTION` through a
module-private `Brand.nominal`. `redactPortRow` wraps `erasesResourceId` in `Result.try` and fails closed (drops the id).
**Tests:** a type pin that a structurally equal hand-built value is not a `Redaction` (with positive twins); a runtime
test that `redactPortRow` with an unreadable redaction drops the id and does not throw.

### IN-06: `check-package-install` counted a comment mention as a used probe

**File:** `scripts/check-package-install.mjs`
**Commit:** 6d45bb9a
**Fix:** the sandbox consumer compiles with `removeComments: true`, and the guard blanks string text before counting
mentions, so neither a comment nor an `expect` title naming a probe counts. Not run end to end (the script packs and
installs into a sandbox); syntax-checked and the blanking regex checked on a sample.

### IN-03: `connect` and `backoffMillis` as `Effect.fn`

**File:** `packages/devtools/src/model/StreamSource.ts`
**Commit:** 1799b1bc (shared with WR-03, same function body)
**Fix:** `connect` is `Effect.fn("qadi.devtools.sourceFromStream.connect")(function* …, Effect.scoped)` and
`backoffMillis` is `Effect.fn("qadi.devtools.sourceFromStream.backoff")`. `UNTRACED_BUDGET` untouched.

### WR-01: Devtools baseline compared a reduced record as if it were the original

**Files:** `packages/devtools/src/model/Replay.ts`, `packages/devtools/src/react/DecisionLog.tsx`,
`packages/devtools/test/helpers.ts`, `Replay.test.ts`, `DecisionLog.test.tsx`, `spec/behaviors/29-devtools-simulator.md`,
`spec/behaviors/24-decision-sink.md`
**Commit:** 2ebd5625
**Fix:** `BaselineCaveat` gains `BaselineErased`; `NotCompared.caveat` is `BaselineWithheld | BaselineErased`.
`baselineDiff` answers `NotCompared` before `compareOutcomes` when `erased` states resource fields, the resource id or
`total`, with a reason naming what was erased (`erasedInputOf`). Text-only and paths-only erasure still compare (the input
is the original). The log row's resource cell shows `(erased)` with the classes in its title. `Simulator.tsx`'s
`BaselineCard` already reads `baseline.caveat.reason` for every non-`Checked` arm, so it needed no edit and stays total over
the widened type.
**Tests:** erased fields and id: `NotCompared`/`BaselineErased` with the exact reason, for agreeing and differing
verdicts, `matchesBaseline` false; text-only still `Checked`; `erasedInputOf` per class; the row mark present and absent.
**Not done:** `replayInput` still seeds the simulator with the projected resource and carries no erased marker. The
baseline now refuses to compare and says why, but the form is not itself badged; that needs plumbing through
`SeededChoice` and the Simulator and is left for a follow-up.

## Partially fixed

### WR-03: `sourceFromStream` treated any 2xx as a stream

**Files:** `packages/devtools/src/model/StreamSource.ts`, `Source.ts`, tests, `spec/behaviors/27-devtools-timeline.md`
**Commit:** 1799b1bc
**Fixed:** a 2xx whose `content-type` is not `text/event-stream` (parameters and case ignored, a missing header included)
is `SourceState.Refused({ status })`. Chosen over a new state because the four-state union is closed (BEH-QD-916) and
this is an answer asking again will not change, which is what `Refused` and INV-QD-471 mean; the source stops, never
reaches `Connected`, and makes no further request. BEH-QD-916 gained that requirement.
**Tests added:** 200 `text/html`, 200 with no content-type: Refused 200, live half ends, one request however far the clock
runs, never `Connected`; `Text/Event-Stream; charset=utf-8` is a stream.
**Fixture change, no assertion changed:** the scripted clients in `StreamSource.test.ts` (including the two inline
responses) and `countingClient` in `sseText.ts` now send `content-type: text/event-stream`, as a real stream server does.
The scripted `Reply` also gained an optional `headers`. Without this every served-200 fixture would now be refused.
**Blocked half:** "reset the backoff only after a frame arrived, not on `Connected`". The existing test
`packages/devtools/test/model/StreamSource.test.ts` > "the wait before a retry is full jitter, capped" > "a connection
that reaches Connected resets the wait to the first step" pins the reset at `Connected` with a 200 that delivers no frame
(and BEH-QD-916 states the same reset). Resetting on a frame, or after a minimum open time under `TestClock`, changes that
runtime expectation, so it needs the owner's approval first. Residual risk: a server that accepts and closes at once
retries at the 0-500 ms step rather than backing off.

## Not attempted

### IN-02: reauth loop rechecks once immediately
Left as instructed: the immediate first recheck is what plan 10's reauth tests observe; changing it changes their
expectations.

### IN-05: a seq gap from an unencodable record counts as a server-queue drop
Left as instructed: an accepted counting limit.

## Existing test expectations

No existing assertion was changed. Two test-support edits were needed and are listed above: the `refsOf` member on the
hand-built catalog in `DecisionLayer.test.ts` (WR-04) and the `content-type` header on the stream-source fixtures (WR-03).
A mistaken global search-and-replace briefly altered one `erased` pin in `Redaction.test.ts`; it was restored before any
commit.

---

_Fixed: 2026-12-05_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
