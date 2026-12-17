---
phase: QD-120-data-plane
reviewed: 2026-12-05T04:09:23Z
depth: standard
files_reviewed: 96
files_reviewed_list:
  - examples/nextjs-newsroom/src/client/Dock.tsx
  - examples/nextjs-newsroom/src/client/DockMount.tsx
  - packages/audit/src/AuditArchive.ts
  - packages/audit/src/AuditEntry.ts
  - packages/core/src/DecisionLog.ts
  - packages/core/src/DecisionRecord.ts
  - packages/core/src/DecisionSink.ts
  - packages/core/src/DecisionSinkForwarding.ts
  - packages/core/src/DecisionStream.ts
  - packages/core/src/EvaluationSpan.ts
  - packages/core/src/Handover.ts
  - packages/core/src/Lifecycle.ts
  - packages/core/src/PolicyCatalog.ts
  - packages/core/src/Redaction.ts
  - packages/core/src/SinkCodec.ts
  - packages/core/src/SinkEmit.ts
  - packages/core/src/SinkRecordFields.ts
  - packages/core/src/SinkWire.ts
  - packages/core/src/index.ts
  - packages/devtools/src/index.ts
  - packages/devtools/src/model/Diagnostics.ts
  - packages/devtools/src/model/DiagnosticsWire.ts
  - packages/devtools/src/model/Inspect.ts
  - packages/devtools/src/model/PortCalls.ts
  - packages/devtools/src/model/Replay.ts
  - packages/devtools/src/model/Source.ts
  - packages/devtools/src/model/StreamSource.ts
  - packages/devtools/src/model/Verdict.ts
  - packages/devtools/src/react/DecisionLog.tsx
  - packages/devtools/src/react/Inspector.tsx
  - packages/devtools/src/react/Simulator.tsx
  - packages/http/src/DecisionStreamRoute.ts
  - packages/http/src/DecisionsRoute.ts
  - packages/http/src/DevtoolsCors.ts
  - packages/http/src/DevtoolsRouteAddress.ts
  - packages/http/src/DevtoolsRoutes.ts
  - packages/http/src/DiagnosticsRoute.ts
  - packages/http/src/index.ts
  - scripts/check-house-style.mjs
  - scripts/check-package-install.mjs
  - features/features/decision-log/decision-log.steps.test.ts
  - features/features/wire-versions/wire-versions.steps.test.ts
  - packages/audit/test/AuditDecisionSinkLive.test.ts
  - packages/audit/test/AuditEntry.characterisation.test.ts
  - packages/audit/test/AuditEntry.test.ts
  - packages/audit/test/AuditEntryDifferential.test.ts
  - packages/audit/test/UntrustedSeams.test.ts
  - packages/core/bench/UntrustedDecode.bench.ts
  - packages/core/test/DecisionLog.test.ts
  - packages/core/test/DecisionSinkForwarding.test.ts
  - packages/core/test/DecisionStream.test.ts
  - packages/core/test/DecisionStream.tst.ts
  - packages/core/test/DecodeRefusal.test.ts
  - packages/core/test/Delivery.test.ts
  - packages/core/test/PolicyCatalog.test.ts
  - packages/core/test/PolicyCatalog.tst.ts
  - packages/core/test/RecordIds.test.ts
  - packages/core/test/Redaction.property.test.ts
  - packages/core/test/Redaction.test.ts
  - packages/core/test/SinkCodec.test.ts
  - packages/core/test/SinkCodecAgreement.test.ts
  - packages/core/test/SinkRecord.tst.ts
  - packages/core/test/SinkWire.tst.ts
  - packages/core/test/StoredEnvelope.test.ts
  - packages/core/test/UntrustedSeams.test.ts
  - packages/core/test/fixtures/sinkWireV1.ts
  - packages/core/test/surface.test.ts
  - packages/devtools/test/dockModelFixtures.ts
  - packages/devtools/test/model/DiagnosticsWire.test.ts
  - packages/devtools/test/model/Inspect.test.ts
  - packages/devtools/test/model/PortCalls.test.ts
  - packages/devtools/test/model/PortCalls.tst.ts
  - packages/devtools/test/model/PortCards.test.ts
  - packages/devtools/test/model/Replay.test.ts
  - packages/devtools/test/model/Source.test.ts
  - packages/devtools/test/model/Source.tst.ts
  - packages/devtools/test/model/StreamSource.test.ts
  - packages/devtools/test/model/sseText.ts
  - packages/devtools/test/react/DecisionLog.test.tsx
  - packages/devtools/test/react/DevtoolsDock.test.tsx
  - packages/devtools/test/react/Inspector.test.tsx
  - packages/devtools/test/react/ServicesPanel.characterisation.test.tsx
  - packages/devtools/test/react/TimelineLifetime.test.tsx
  - packages/devtools/test/react/useTimeline.test.tsx
  - packages/devtools/test/surface.test.ts
  - packages/devtools/test/surface.tst.ts
  - packages/effect-ui/test/DecisionLayer.test.ts
  - packages/http/test/DecisionLogHttp.test.ts
  - packages/http/test/DecisionLogHttp.tst.ts
  - packages/http/test/DecisionsRoute.test.ts
  - packages/http/test/DevtoolsCors.test.ts
  - packages/http/test/DevtoolsRouteAddress.tst.ts
  - packages/http/test/DiagnosticsRoute.test.ts
  - packages/http/test/RedactedLogHttp.test.ts
  - packages/http/test/StoredEnvelopeWire.test.ts
  - packages/http/test/decisionStream.test.ts
findings:
  critical: 0
  warning: 4
  info: 6
  total: 10
  necessity: 0
status: issues_found
---

# Phase QD-120: Code Review Report

**Reviewed:** 2026-12-05T04:09:23Z
**Depth:** standard
**Files Reviewed:** 96
**Status:** issues_found

## Summary

Read in full: `Redaction.ts`, `SinkEmit.ts`, `DecisionLog.ts`, `DecisionStream.ts`, `SinkCodec.ts` (diff), `PolicyCatalog.ts`, `StreamSource.ts`, `Source.ts`, `PortCalls.ts`, `DiagnosticsWire.ts`, `DecisionStreamRoute.ts`, `DevtoolsCors.ts`, `DiagnosticsRoute.ts`, the `Replay`/`Verdict`/`Inspect` diffs and both scripts' diffs. Tests were checked for what they pin against what their titles claim. The two behavioural claims below were reproduced by running the code (a throwaway test, since deleted; no source file was modified).

No fail-open path was found in the redaction projection. The allowlist, the minimal record, the typed placeholder and the single delivery function hold on every exit read. The defects are an accuracy bug in the `erased` statement, a reader that ignores `erased` (the silent misread D-04 exists to prevent), a reconnect loop with no refusal on a non-stream 200, and a policy-ref ambiguity rule that contradicts D-03.

Accepted limits were not re-reported: no `Retry-After`, no terminal frame on a reauth refusal (INV-QD-471), the id counted both as a resource field and as the resource id (BEH-QD-907), and the unredacted default (NO_REDACTION).

## Warnings

### WR-01: Devtools replay and baseline ignore `erased`, so a redacted record is replayed as if it were the original

**File:** `packages/devtools/src/model/Replay.ts:79-96` and `:139-169` (also `packages/devtools/src/react/DecisionLog.tsx` resource column)
**Issue:** D-04 justified moving the wire version because a reader that ignores `erased` "would present a redacted record as the original: a silent failure". Nothing under `packages/devtools/src` reads `erased` (`grep erased` finds no hit). Only the `Withheld` outcome is handled. A record that is only partly erased (`Decided` or `Failed`, `erased: { resourceFields: 2, resourceId: 1 }`) takes this path:
1. `replayInput` seeds the simulator with the projected resource. The fields and the id the audience may not see are missing from it.
2. `baselineDiff` runs `compareOutcomes(logged, simulated)` and returns `Checked`, with `caveat` set only for a truncated trace or a failed baseline.
3. A policy that reads an erased field now denies with "resource attribute 'x' has no value" where the log shows Allow. The Baseline card then reports "differs - HasResourceAttribute ... was allowed and is now denied", which is an artefact of the redaction. A policy that reads only kept fields can show a green tick for a record whose input was reduced.
Both are a silent misread of a redacted record as an authoritative one.
**Fix:** Add a caveat arm for an erased record and use it in both places.
```ts
// Replay.ts
| { readonly _tag: "BaselineErased"; readonly reason: string }
// replayInput: when decision.erased !== undefined, keep Replayable but add unseeded entries
//   for the erased classes (or return NotReplayable when erased.total/resourceId).
// baselineDiff: if (decision.erased !== undefined) return { _tag: "NotCompared", evaluationId, caveat: { _tag: "BaselineErased", reason: "..." } };
```
Show the same marker on the log row (an "erased" badge from `entry.decision.erased`), so the resource column is not read as the whole resource.

### WR-02: Re-projecting an already-projected record inflates `erased.resourceFields` for nested-path allowlists

**File:** `packages/core/src/Redaction.ts:202-220` (`cutResource`; consumed at `:437-455`)
**Issue:** `erasedKeys` treats a key as reduced when `!Object.is(kept[key], original[key])`. `project` builds a fresh object for any key it keeps partly (`meta.owner`, `meta.*`, `*`), so on a second projection of the same record the reference check is false again and the key is counted again, though nothing new was erased. This breaks BEH-QD-910 ("every erasure is stated once however many sinks it passed through"). It happens on every `DecisionLog.ingest` of a peer record under the same redaction, and on every `decisionSinkAll` composite followed by a member with an overlapping allowlist. Reproduced (resource `{id, meta:{owner,ssn}, title}`):
```
Paths ["meta.owner","title"]  once  -> {"resourceFields":2,"resourceId":1,"text":1}
                              twice -> {"resourceFields":3,"resourceId":1,"text":1}
Paths ["*"]                   once  -> {"resourceFields":1,"text":1}
                              twice -> {"resourceFields":2,"text":1}
```
Flat allowlists are idempotent, which is the only shape `Delivery.test.ts:141` ("erasures counted once") and `Redaction.test.ts` exercise, so the defect is unpinned. The count is what a viewer reads as "how much was withheld", and it only ever drifts upward.
**Fix:** Decide "reduced" structurally, not by reference. Compare the key's kept value to the original's with a deep equality (`Equal.equals` or a small structural walk), or count a key as reduced only when `project` removed or replaced something inside it. Add a property test that `redactRecord(r, redactRecord(r, x))` has the same `erased` as one pass, with nested and `*` paths in the generated allowlists.

### WR-03: `sourceFromStream` treats any 2xx as a stream, so a 200 that is not an event stream reconnects forever and never reports `Refused`

**File:** `packages/devtools/src/model/StreamSource.ts:76-83, 129-137, 150-153, 195-206`
**Issue:** `statusClass` only looks at the status. `connect` sets `Connected` the moment a 2xx arrives, without checking `content-type: text/event-stream`. `fetch` follows redirects, so an expired session behind an SSO or reverse-proxy login redirect arrives as `200 text/html`. `Sse.decode` yields no events, the body ends, and the state becomes `Disconnected(Ended)`. The wait then restarts from the first step because `Connected` was reached (`position.failures = 0`), so the next attempt comes after `random(0, 500)` ms. The source requests roughly twice a second indefinitely, flaps `Connected`/`Disconnected`/`Connecting`, and never reaches the terminal `Refused` that D-18 reserves for exactly this ("a refusal asking again will not change"). A server that accepts and immediately closes behaves the same way.
**Fix:** Require the media type before declaring `Connected`, and treat a served-but-wrong response as a refusal:
```ts
const type = response.headers["content-type"] ?? "";
if (served === "Served" && !type.toLowerCase().startsWith(EVENT_STREAM)) {
  return SourceState.Refused({ status: response.status });
}
```
Reset `failures` on `Connected` only once the connection delivered a frame or stayed open for a minimum time, so an accept-then-close server backs off instead of resetting to the 0-500 ms step.

### WR-04: `declaredPolicies` picks a name for a policy that has several, contradicting D-03

**File:** `packages/core/src/PolicyCatalog.ts:176-203` (and `refsByKey` at `:126-137`)
**Issue:** D-03 says: "two names for one policy ... give no key. The emitter never picks a name." Each catalog answers `None` for a policy it holds under two names, and `declaredPolicies` then counts only the `Some` answers. A policy named `a` and `b` in catalog X and `c` in catalog Y gets Y's `c` stamped on every record, though three names declare it. The doc comment states this behaviour ("another catalog's single ref stands"), so the code agrees with its comment and not with the decision. A consumer filtering by `policyRef` then attributes the record to one of three names chosen by which catalog happened to be unambiguous.
**Fix:** Make an ambiguous catalog veto, not abstain. Give the per-catalog shape a three-way answer (`Named | Ambiguous | Undeclared`), and have `declaredPolicies` return none when any catalog says `Ambiguous` or when the distinct refs are not exactly one. If the abstaining behaviour is wanted, amend D-03 and BEH-QD-906/907 rather than keeping the contradiction.

## Info

### IN-01: Obligation record's `spanId` is the discharge span, but the field docs say it is the decision's span

**File:** `packages/core/src/SinkRecordFields.ts:140-143`; `packages/core/src/Handover.ts:123-126`
**Issue:** `currentSpanIds` is read inside `Effect.fn("qadi.discharge")`, so an obligation record carries the `qadi.discharge` span's `spanId` (same trace, a different span from its decision's `qadi.evaluate` span). The field comment, "The span id of the decision's span", is wrong, and a reader who joins `obligation.spanId` to `decision.spanId` finds nothing. D-02 says "the span the obligation gate ran in", so the code matches the decision and the comment does not.
**Fix:** Reword the two comments to "the span the obligation gate ran in", and state that the join to a decision is `evaluationId`.

### IN-02: The reauth loop rechecks once immediately after the connect-time guard

**File:** `packages/http/src/DecisionStreamRoute.ts:215-218`
**Issue:** `Effect.repeat(recheck, Schedule.spaced(interval))` runs `recheck` at once and then every interval. `addGuardedRoute` has just run the same check for this request, so every connection does a second `SubjectExtractor` lookup at t=0. With a live store behind the extractor that is a doubled lookup per connect, and a transient lookup failure in that window ends a stream that connected successfully.
**Fix:** Sleep one interval before the first run: `Effect.sleep(interval).pipe(Effect.andThen(Effect.repeat(recheck, Schedule.spaced(interval))))`.

### IN-03: `connect` and `backoffMillis` are plain effectful functions where AGENTS.md section 5 asks for `Effect.fn`

**File:** `packages/devtools/src/model/StreamSource.ts:97-99, 109-170`
**Issue:** Neither is on a per-record hot path and neither is in the `UNTRACED_BUDGET` table, so the "every effectful function is `Effect.fn`" rule applies and the gate does not catch it. The per-record closures in `SinkEmit.ts` and `DecisionLog.ts` are justified by ADR-QD-073 in their comments. These two are once per connection attempt.
**Fix:** `const connect = Effect.fn("qadi.devtools.sourceFromStream.connect")(function* (options, frames, position, onConnected) { ... })`.

### IN-04: A `Redaction` is a structural type, so a host-built value bypasses the construction checks and the defensive copy

**File:** `packages/core/src/Redaction.ts:72-75, 114-136`; `packages/core/src/DecisionSink.ts` (`redaction` field)
**Issue:** The interface and `ResourceRedaction.Paths` are both exported, so `{ resource: ResourceRedaction.Paths({ paths }), subjectAttributes: "Kept" }` type-checks with no `redaction()` call. That value skips the empty-path, empty-segment and duplicate checks and keeps `paths` as the host's own mutable array, which the host can later extend (the copy in `redaction()` exists to prevent exactly that widening). `redactPortRow` calls `erasesResourceId` outside the `Result.try` that protects records, so a malformed hand-built path set throws into the diagnostics read (a 500) instead of failing closed.
**Fix:** Brand `Redaction` (a unique-symbol field only `redaction()` and `NO_REDACTION` set), or re-validate and copy in `deliverRecord`/`makeDecisionLog`. Wrap `redactPortRow`'s check in the same fail-closed handling as `tryRedact`.

### IN-05: A seq gap from an unencodable record is counted as a server-queue drop

**File:** `packages/core/src/DecisionStream.ts:309-347` (`makeGapCounter`), `:140-168` (`encodeDecisionStream`)
**Issue:** `encodeRecord` may answer `None` for a record it could not encode and drop its frame. The reader sees a hole in `seq` within one connection and adds it to `serverQueue`, though the PubSub dropped nothing. The viewer's "lost to the server queue" figure is then wrong by the number of unencodable records. The record is lost to the viewer, so the total is right and the stage label is not.
**Fix:** Either keep the stage honest (a third count for "withheld by the writer", fed by a frame the writer sends), or document in BEH-QD-911 that `serverQueue` includes writer-side refusals.

### IN-06: `check-package-install` accepts a name mentioned twice in the compiled consumer, including in a comment, as "used"

**File:** `scripts/check-package-install.mjs` (`mentionedBeyondImport`, `used`)
**Issue:** For `VALUE_PROBES` (`DEFAULT_REAUTH_INTERVAL`, `ERASED_TEXT`, `EVALUATE_SPAN_NAME`) a use is two regex hits for the name in `out/consumer.js`. `tsc` keeps comments, so an import plus a comment that names the value passes with the `expect(...)` deleted. The guard exists so a probe cannot be deleted into silence, and this one can.
**Fix:** Strip comments before counting, or count only matches that are not on the import line and not inside a comment, e.g. compile with `removeComments` for the consumer or test for `expect\(\s*"[^"]*"\s*,\s*NAME\b`.

---

_Reviewed: 2026-12-05T04:09:23Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
