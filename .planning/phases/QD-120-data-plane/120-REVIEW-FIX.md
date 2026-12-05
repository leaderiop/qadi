---
phase: QD-120-data-plane
fixed_at: 2026-12-05T05:30:00Z
review_path: .planning/phases/QD-120-data-plane/120-REVIEW.md
iteration: 1
findings_in_scope: 8
fixed: 8
skipped: 0
blocked: 0
status: all_fixed
---

# Phase QD-120: Code Review Fix Report

**Fixed at:** 2026-12-05
**Source review:** .planning/phases/QD-120-data-plane/120-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: WR-01, WR-02, WR-03, WR-04, IN-01, IN-03, IN-04, IN-06 (8)
- Fixed: 8 (WR-03's backoff half after the owner's approval, see below)
- Blocked: none
- Left as instructed: IN-02, IN-05 (see "Not attempted")

Final verification (after both follow-ups) ran in the main checkout (`workflow.use_worktrees` is false), so the numbers are reproducible from it:
`pnpm test:tstyche` 106 files, `pnpm test:bdd` 38 files / 606 tests,
`pnpm typecheck`, `pnpm lint` (house-style clean), `pnpm spec:api`, `pnpm spec:package` and `spec-revise --check` all green (vitest 378 files / 9437 tests). `.planning/config.json` was not touched.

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

## WR-03: `sourceFromStream` treated any 2xx as a stream (fixed, in two commits)

**Files:** `packages/devtools/src/model/StreamSource.ts`, `Source.ts`, tests, `spec/behaviors/27-devtools-timeline.md`
**Commits:** 1799b1bc (content type), the backoff commit after 636ea844 (reset on a frame)
**Content type:** a 2xx whose `content-type` is not `text/event-stream` (parameters and case ignored, a missing header
included) is `SourceState.Refused({ status })`. Chosen over a new state because the four-state union is closed and this is
an answer asking again will not change, which is what `Refused` and INV-QD-471 mean; it never reaches `Connected` and
makes no further request. Tests: 200 `text/html`, 200 with no content-type, and a parameterised media type being a stream.
Fixtures: the scripted clients in `StreamSource.test.ts` and `countingClient` in `sseText.ts` now send
`content-type: text/event-stream`; no assertion changed.
**Backoff (approved by the owner, recorded in 120-CONTEXT.md):** the wait resets when a frame arrives, not on `Connected`.
The one approved test change: "a connection that reaches Connected resets the wait to the first step" is retitled "a
connection that delivers a frame resets the wait to the first step" and its third scripted reply now carries a `synced`
frame; its timing assertions are unchanged. New test: "a 2xx stream that closes before any frame keeps backing off" (the
next wait is the third step, 2000 ms). BEH-QD-916 is amended with a superseded `>` blockquote under CCR-QD-533, and the
Document Control revisions of the five touched spec documents are bumped with `scripts/spec-revise.mjs`.

## Gate 14 follow-up (after the WR-04 commit)

`pnpm spec:package` failed because the packed consumer in `scripts/check-package-install.mjs` passed a
`DeclaredPoliciesShape` to `declaredPolicies`, which now asks each catalog for `refsOf`. The shape is the service the
emitter asks (`refOf`), not a catalog, so the type stayed and the consumer was corrected: it passes a catalog-shaped
`{ refsOf: () => [] }` and reads the provided service as a `DeclaredPoliciesShape`. The consumer's stream fixture also
needed `content-type: text/event-stream` after WR-03. `pnpm spec:package` is green, which also exercises the IN-06 change
(`removeComments` and the string blanking) end to end. Commit 636ea844.

## Not attempted

### IN-02: reauth loop rechecks once immediately
Left as instructed: the immediate first recheck is what plan 10's reauth tests observe; changing it changes their
expectations.

### IN-05: a seq gap from an unencodable record counts as a server-queue drop
Left as instructed: an accepted counting limit.

## Existing test expectations

Exactly one existing test was changed, with the owner's approval (WR-03's backoff test, above). Beyond it no assertion changed. Two test-support edits were needed and are listed above: the `refsOf` member on the
hand-built catalog in `DecisionLayer.test.ts` (WR-04) and the `content-type` header on the stream-source fixtures (WR-03).
A mistaken global search-and-replace briefly altered one `erased` pin in `Redaction.test.ts`; it was restored before any
commit.

---

_Fixed: 2026-12-05_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
