---
phase: QD-106-audit-staging-has-its-own-breaker
plan: 09
subsystem: spec
tags: [spec, audit, circuit-breaker, traceability]
requires: ["106-07", "106-08"]
provides:
  - "BEH-QD-251, 252, 379, 380 and 578 to 580 restated for two breakers and fifteen leaves"
  - "INV-QD-051, 052, 106, 335 and 341 restated"
  - "traceability rows naming what each audit test file now pins; ADR-QD-159's commit-site amendment; the CCR-QD-499 row's revision list"
affects: [106-11, 106-12]
key-files:
  modified:
    - spec/behaviors/33-audit-pipeline.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/decisions/159-the-sink-emitter-reports-what-it-contains.md
    - spec/README.md
    - spec/overview.md
key-decisions:
  - "A statement the plan did not list but that the shipped sink falsified is restated too, each under its own amendment note: BEH-QD-379's 'Neither moves the breaker', BEH-QD-251's lost-entry requirement, and the overview's 'an internal circuit breaker'."
status: complete
phase_base: 23ed00a1242b2e55c1aa18e98a27114780242363
plan_head_before: 9354b8a97fd18b9b22f371cab225e734fcbd9264
plan_head_after: 5114fed0e6af0e6f23b864ee591f1b45aa1090e1
commits: 4
duration: 25min
completed: 2026-11-29
actuals:
  tokens: 14000
  tasks: 3
  commits: 4
---

# Phase 106 Plan 09: The spec states two breakers Summary

The audit behaviours, invariants, traceability rows, ADR-QD-159 and the CCR-QD-499 row now describe the sink as it ships: a trail breaker and a staging breaker, one-call probes, `Held`, and fifteen leaves.

## Commits

- `ddde222b` `docs(106-09): the audit behaviours state two breakers and fifteen leaves`: BEH-QD-251, 252, 379, 380, 578, 579, 580; `33-audit-pipeline.md` Rev 1.37. Seven `Amended in CCR-QD-499 (2026-11-28)` notes, each quoting the replaced text; the BEH-QD-252 table has fifteen rows (`Written.StageShed`, `Written.CommitShed`, `WriteFailed.StageShed`, `Skipped.StageShed` new, with the report's own words).
- `039a6e45` `docs(106-09): the audit invariants state two breakers and fifteen leaves`: INV-QD-051, 052, 106, 335, 341; `invariants.md` Rev 1.247. Five amendment notes.
- `1a12ddc4` `docs(106-09): trace the staging breaker's pins and list the revisions`: `traceability.md` Rev 1.360, ADR-QD-159 Rev 1.9 (amendment appended, Status gains `; amended 2026-11-28 (ADR-QD-219)`), `README.md` Rev 1.447 (CCR-QD-499 row lists every revision).
- `5114fed0` `docs(106-09): the overview names the sink's two breakers`: `overview.md` Rev 1.154; `README.md` Rev 1.448.

The log lines and words in the table are copied from `AuditWriteReport.ts` (`LOST_CLAUSE`, `COMMIT_SHED`, `unwrittenLine`) as plan 106-05 left them.

## Revisions written

| Document | Revision | Entry |
| -------- | -------- | ----- |
| `spec/behaviors/33-audit-pipeline.md` | 1.36 to 1.37 | BEH-QD-251, 252, 379, 380 and 578 to 580 |
| `spec/invariants.md` | 1.246 to 1.247 | INV-QD-051, 052, 106, 335 and 341 |
| `spec/traceability.md` | 1.359 to 1.360 | the audit test rows |
| `spec/decisions/159-the-sink-emitter-reports-what-it-contains.md` | 1.8 to 1.9 | the commit site |
| `spec/overview.md` | 1.153 to 1.154 | the two breakers |
| `spec/README.md` | 1.446 to 1.448 | the CCR-QD-499 row, extended twice |

The CCR-QD-499 row now lists, with revisions read from each Document Control: README 1.448, ADR-QD-219 1.0, `decisions/index.yaml`, ADR-QD-056 1.20, 126 1.2, 158 1.8, 159 1.9, 161 1.7, overview 1.154, `25-inspection.md` 1.43, `33-audit-pipeline.md` 1.37, `invariants.md` 1.247, `traceability.md` 1.360.

## Classification (STAGE-04 edge)

Every statement about one breaker, the probe bound's two calls, the eleven leaves or the six unwritten leaves, with its verdict.

### BEH-QD-251
| Statement | Verdict |
| --------- | ------- |
| trip on `write` failure, not on `AuditStagingError` "tracked separately" | restated: "which the staging breaker counts (BEH-QD-252)" |
| "While open, record() MUST still call stage()" | restated: while the trail breaker is open, the stage is offered to the staging breaker |
| one atomic transition per event (`Ref.modify`) | confirmed: holds per instance, `CircuitBreaker.ts` unchanged in structure |
| no public error type for a tripped breaker | confirmed: `StageShed`/`CommitShed` are outcome values, not errors |
| claim released on every exit, "including an interruption during staging" | restated: both breakers' claims, "the call the permit guards" |
| claimed window ages out `resetTimeoutMs` plus the probe's bound; "two with staging wired, one without" | restated: the bound is `storeCallTimeout`, each permit one call; the `Duration.infinity` clause confirmed |
| a failure on an already-Open breaker is no transition; outcomes count only for their window; caller interruption is not a failure; the sink's own deadline is a failed attempt; `writes_total` counts every record once | confirmed |
| lost entry: "staging was not wired or failed" | restated (unlisted in the plan): "…or was shed by its own breaker" |
| prose: `qadi_audit_circuit_breaker_transitions_total`, `Effect.exit` on `write` | confirmed: the trail's series and write path, unchanged |
| the CCR-QD-436 and CCR-QD-498 notes | left as written (history) |

### BEH-QD-379
| Statement | Verdict |
| --------- | ------- |
| each of stage, write, commit bounded separately | confirmed |
| a write at the deadline fails inside the breaker's attempt; a half-open probe settles | confirmed |
| "Neither moves the breaker" (stage, commit) | restated (unlisted in the plan): "Neither moves the trail breaker", and a new requirement counts each as a failed attempt of the staging breaker |
| default 5 s, `Duration.infinity`, zero refused, caller interruption | confirmed |
| "at most one deadline per store call: three with staging wired" | confirmed as an upper bound (a shed call makes no store call) |
| infinity gives one more `resetTimeoutMs` (CCR-QD-498 note) | confirmed, history |

### BEH-QD-380
Reply union and requirements: restated (`Held`, one requirement line). The no-record list (Fail, Die, Interrupt, Never, Latch) is confirmed: `Held` answers `Ok`, so it records and is not on it.

### BEH-QD-252, 578, 579, 580
| Statement | Verdict |
| --------- | ------- |
| an `AuditStagingError` never blocks `record()` | confirmed: a shed is a value, not an error |
| no `discard`; commit and stage failures tracked as `commit_failed`, `failed`, `failed_open` | confirmed; `stage_shed` and `commit_shed` stated in the table |
| staged-but-unwritten reported at info | confirmed |
| one outcome per record, reported once, hook after metrics | confirmed |
| "The eleven outcomes" and the eleven-row table | restated: fifteen outcomes, four rows added |
| CCR-QD-439 note, "six unwritten rows" | left (history); a new note says eight, and `Written.CommitShed` warns without being lost |
| BEH-QD-578: three rows, "A fourth variant" | restated: four rows, `StageShed` Lost with `shed`, "A fifth variant" |
| BEH-QD-579: eleven leaves, six unwritten (three stagings each), `Written.CommitFailed` warns, scope paragraph, "nineteen rows" | restated: fifteen, eight (four each), `Written.CommitShed` added, the paragraph says three leaves warn without being lost; the row count is now 26 rows plus the 18-row matrix (the file runs 46 tests: 1 cover, 15, 8, 3 and 19 matrix) |
| BEH-QD-580: union membership, written staging's match | restated; "No output changed" confirmed (it describes the earlier refactor) |

### Invariants
| Statement | Verdict |
| --------- | ------- |
| INV-QD-051 Source (outcomes never change the write) | restated: the staging breaker's state included; Enforcement names the never-silent property and the matrix |
| INV-QD-052 (no write while Open; claim bound) | restated: two instances, no stage or commit while staging is Open, `resetTimeoutMs` plus `storeCallTimeout` with staging wired or not; the Enforcement's "through staging" release test now says "for a stage" through the staging breaker |
| INV-QD-106 "eleven leaves", "a twelfth outcome" | restated: fifteen, "a sixteenth"; Enforcement names the never-silent property |
| INV-QD-335 per-instance announcement; "`CircuitBreaker.test.ts` unedited" | restated: each instance announces to its own metric; that file is now "edited only to give each test breaker its metric and read it by its new name", and the Table row and `Metrics.test.ts` are named |
| INV-QD-341 "six unwritten leaves", "a fourth staging variant" | restated: eight, "a fifth" |

### Elsewhere
| Statement | Verdict |
| --------- | ------- |
| `overview.md`, "a failed write counts on the breaker" and "an internal circuit breaker" | restated (unlisted in the plan, a fourth commit): the trail's and staging's, "two internal circuit breakers" |
| ADR-QD-056, 126, 158, 161 (eleven leaves, two deadlines, a fourth variant) | confirmed superseded by the amendments plan 106-03 wrote; the original text stays as history |
| ADR-QD-159's W10 row (`CommitFailed` as a value, line 203) | amended: the site is `commitEntry` under the staging breaker, `CommitShed` is a value too; the row's disposition stands |
| `spec/traceability.md:926` "`transitionsTotal` read by reference" (the orchestrator's note) | corrected to `trailBreakerTransitionsTotal` |
| ADR-QD-016, 095, 037, 099, 123 breaker mentions | confirmed: none says one breaker or a probe bound |
| AuditPortReply.tst.ts traceability row "six-mode union" | restated: seven-mode, `Held` needing both latches |

## Decisions Made

- A statement the shipped sink falsified is restated even when the plan did not list it (BEH-QD-379's "Neither moves the breaker", the lost-entry requirement of BEH-QD-251, the overview's two sentences), each under its own amendment note quoting the old text: a normative document that still says one breaker is false, and the plan's classification edge requires every such statement accounted for.
- The 26-rows count in BEH-QD-579 excludes the plan's matrix, which is its own describe; the file's total is 46 tests.

## Deviations from Plan

**1. [Rule 2 - Missing critical] The overview named one breaker**
- **Found during:** Task 3 classification grep for "breaker" across `spec/`.
- **Issue:** `spec/overview.md` said "a failed write counts on the breaker" and "an internal circuit breaker", false after plan 106-07.
- **Fix:** both sentences restated; `overview.md` revised (1.154), the CCR-QD-499 row and `README.md` updated (1.448).
- **Files modified:** `spec/overview.md`, `spec/README.md`
- **Commit:** `5114fed0` (a fourth commit; the plan named three)

**2. Two requirements restated beyond the plan's list** (BEH-QD-379 "Neither moves the breaker"; BEH-QD-251's lost-entry requirement naming "failed" staging only). Same reason, same amendment-note form; no heading changed.

No test expectation moved; no production file changed. `.planning/config.json` and `.planning/state.json` not staged.

## Verification

- `pnpm spec:verify:strict` (21 pass, 0 fail, 0 skip), `node scripts/spec-revise.mjs --check`, `pnpm spec:examples` (125 blocks compile) and `pnpm spec:api` (945 exports) exit 0 on the final tree.
- `git diff 23ed00a1 -- spec/behaviors/33-audit-pipeline.md` and `spec/invariants.md` show 0 removed `## ` headings.
- Acceptance greps: four `Written/WriteFailed/Skipped.(StageShed|CommitShed)` rows (base 0); `The fifteen outcomes` 1; `Amended in CCR-QD-499 (2026-11-28)` 7 in the behaviours file; `stagingBreakerTransitionsTotal` in `invariants.md` 1; `fifteen leaves` in INV-QD-106 1; `(\`transitionsTotal\` read by reference` 0 in traceability, `trailBreakerTransitionsTotal` 3; one `## Amendment (2026-11-28, ADR-QD-` in ADR-QD-159.
- No plan id, decision id, requirement id or phase number in any added line (the only grep hits were already-present history text on the re-rendered Change History lines).

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

Commits `ddde222b`, `039a6e45`, `1a12ddc4` and `5114fed0` are ancestors of HEAD; every file in `key-files` exists and carries the changes above.
