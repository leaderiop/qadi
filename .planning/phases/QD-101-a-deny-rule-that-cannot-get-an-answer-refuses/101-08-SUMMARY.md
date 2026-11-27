---
phase: QD-101-a-deny-rule-that-cannot-get-an-answer-refuses
plan: 08
subsystem: audit-http-devtools
tags: [sink-wire, wire-versioning, audit, http, devtools, tests]
requires:
  - phase: QD-101
    provides: "101-04 rules walk marks and refuses; 101-05 sink wire version 3 (reads 2 and 3); 101-07 trace readers read the mark"
provides:
  - "an audit row of the member table's refusal is written as version 3 with `undetermined: true` and decoded back with the mark"
  - "audit, http and devtools tests read version 3, keep reading retained version 2, and refuse version 4"
  - "the AccessDenied schema carries a marked trace through encode and decode; the public projection and the wire body carry none"
affects: [101-11, 101-13, 101-14]
actuals:
  tokens: 16000
  tasks: 2
  commits: 2
plan_head_before: 3296b97aa8e5d18d760df5b4133879244d91ebbb
plan_head_after: 922cd1c90b8ac6e16b4eef95eee0277ba213acc4
tech-stack:
  added: []
  patterns: ["a retained older record is read and then written back at the writer's version, so the expected bytes of a retained record are the version-3 text"]
key-files:
  created: []
  modified:
    - packages/audit/src/AuditEntry.ts
    - packages/audit/test/AuditDecisionSinkLive.test.ts
    - packages/audit/test/AuditEntry.characterisation.test.ts
    - packages/audit/test/AuditEntry.test.ts
    - packages/audit/test/AuditEntryDifferential.test.ts
    - packages/audit/test/UntrustedSeams.test.ts
    - packages/http/test/QadiHttpError.test.ts
    - packages/http/test/StoredEnvelopeWire.test.ts
    - packages/http/test/decisionStream.test.ts
    - packages/devtools/test/model/Source.test.ts
key-decisions:
  - "Test the mark through `AccessDenied`'s own schema, not through the HTTP wire body: the body is `AccessDeniedPublic` (no trace), so the plan's 'body encodes with the mark' is read as 'the class that carries the trace carries the mark, and the body never does'"
  - "http fixtures are inline literals (copies of core's V3 fixtures, cited by name) because no package imports another package's test fixtures"
requirements-completed: [DENY-01]
duration: 20min
completed: 2026-11-27
status: complete
---

# Phase 101 Plan 08: The audit, http and devtools readers read wire version 3 Summary

**An audit row of a deny that could not be established is written as version 3 with `"undetermined":true` and decoded back with it; audit, http and devtools read versions 2 and 3, refuse 4, and the public denial body still has no trace.**

## Accomplishments

- Tracer (`AuditDecisionSinkLive.test.ts`): the member table `rules([denyWhen(hasRelationship("blocked")), permitWhen(hasRole("member"))], DenyOverrides)` is evaluated for a member with `AuditDecisionSinkLive` wired through `evaluate` (no hand-built port layer); the stored row text holds `"version":3` and `"undetermined":true`, and `decodeAuditEntry` returns a `Deny` whose trace root has `undetermined: true` and reason `rules[0] could not be established`. The existing "rows are written as wire version 2" case now says 3.
- `AuditEntry.ts`: four doc passages (the entry's `record`, `encodeAuditEntry`, `decodeAuditEntry` and its migration note) name versions 2 and 3 and ADR-QD-214; comment lines only, the diff of `packages/audit/src` has no non-comment line.
- Audit tests: `AuditEntry.test.ts` (a version-3 row decodes to the same record as its version-2 twin, version 4 is `UnsupportedVersion`, `encodeAuditEntry` writes version 3), `AuditEntryDifferential.test.ts` (written bytes at version 3, unknown is 4), `AuditEntry.characterisation.test.ts` and `UntrustedSeams.test.ts` (the union message no longer prints `"version": 2`; A8 reads version 4).
- http tests: `decisionStream.test.ts` frame bytes are version 3; `StoredEnvelopeWire.test.ts` grew two rows (a marked deny passes through byte for byte; a retained version-2 record is read and written back as version 3), each case now has `text` (ingested) and `written` (encoded).
- `QadiHttpError.test.ts`: an `AccessDenied` produced by `assert` on the member table has `trace.undetermined === true`, encodes through `Schema.encodeSync(AccessDenied)` with `"undetermined":true` and decodes back with it; `toAccessDeniedPublic(denial)` has no `trace` key and the wire schema's encoding has exactly `_tag, policyTag, reason, subjectId` and no `undetermined` (T-101-13).
- devtools `Source.test.ts`: a version-3 frame decodes, a retained version-2 frame decodes to the same record, version 4 is `UnsupportedVersion` carrying 4. Hand-written `version: 2` literals in the Malformed and Inconsistent cases stay: they are retained-read evidence and still refuse for their own reason.

## Task Commits

1. **Task 1 (tracer): an audit row of an undetermined deny keeps its mark** - `3a4452d5` (test)
2. **Task 2: move the audit, http and devtools wire tests to version 3** - `922cd1c9` (test)

Tracer gate: `AuditDecisionSinkLive.test.ts` (36 passed) verified end-to-end before expansion. The plan's third commit (`docs(101-08)`) was folded into Task 1, as the plan's Task 1 owns the `AuditEntry.ts` docs.

## Decisions Made (autonomous)

- **The mark is tested through the `AccessDenied` class schema, and the wire body is pinned trace-free.** `ENFORCEMENT_ERROR_WIRE.AccessDenied` is `AccessDeniedPublic` (keys `_tag, policyTag, reason, subjectId`), so no HTTP response body carries a trace or its mark, before or after this plan. The plan's "an `AccessDenied` encodes into the response body with the mark" cannot hold for the route body without breaking the plan's own prohibition (no mark on any body that withheld the trace). Rejected: widening the wire body to carry the trace (breaks T-101-13 and ADR-QD-072's disclosure review).
- **Inline fixture literals in http.** Rejected: importing `packages/core/test/fixtures/sinkWireV3.ts` across packages (no package does that, and it is not in an exports map).
- **Version-2 literals kept where they are retained-read evidence** (Malformed/Inconsistent frames in `Source.test.ts`, `ROW_V2` in `AuditEntry.test.ts`).

## ax03 (Effect-native modules checked)

`Effect.flip`, `Effect.runSync` and `Schema.encodeSync/decodeUnknownSync` are the installed Effect modules used for the denial test; `Result` already used by the audit tests. No new code path outside tests, so no module replaced new code.

## Deviations from Plan

None - plan executed as written, apart from the reading of the `AccessDenied` body criterion recorded under Decisions and the folded docs commit.

## Findings (outside this plan's keys)

- `packages/audit/src/AuditArchive.ts` line 132 still says an entry's record says "its own wire version (`version: 2`)". It is outside this plan's file list and is an example of a per-entry field, not a statement of the writer's version; left for 101-14 (docs) to word as "version 2 or 3".
- The `gsd_run` binary resolves to the sibling checkout's `.claude/gsd-core` (a shadow warning is printed); it was used only as a tool, against this worktree's `.planning`.
- Verification: `pnpm vitest run packages/audit packages/http packages/devtools/test/model/Source.test.ts` 1094 passed; `pnpm vitest run packages/devtools` 2104 passed; `pnpm typecheck` and `pnpm lint` (oxlint, `check-house-style`) clean.

## Acceptance criteria

- `git diff` of `packages/audit/src` since the plan base: 0 non-comment lines changed; `packages/http/src` and `packages/devtools/src`: empty.
- `grep -c "version 3" packages/audit/src/AuditEntry.ts`: 2 (base 0).
- `AccessDeniedPublic` count in `QadiHttpError.test.ts` rose (3, from 0), and a new case asserts `Object.hasOwn(toAccessDeniedPublic(denial), "trace") === false`.

## Known Stubs

None.

## Threat Flags

None. T-101-13 holds: the public projection and the wire body of a marked `AccessDenied` carry no `trace` and no mark, pinned by a test; http src is unchanged.

## Self-Check: PASSED

- Commits `3a4452d5` and `922cd1c9` are ancestors of HEAD; all ten modified files exist.
