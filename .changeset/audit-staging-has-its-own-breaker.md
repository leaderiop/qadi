---
"@qadi/audit": minor
---

Audit staging runs under two circuit breakers of its own, one for `stage` and one for `commit`, each built from the same three options (`failureThreshold`, `resetTimeoutMs`, `storeCallTimeout`) when a staging port is wired. A record no longer waits on a staging store that keeps failing: while the stage breaker is open, a stage is not attempted and is reported as `StageShed`, and while the commit breaker is open, a commit is not attempted and is reported as `CommitShed`, each reported like any other outcome. A late or failed stage counts toward the stage breaker and a late or failed commit toward the commit breaker, so a stage that succeeds never hides a commit that keeps failing. The trail breaker and the two staging breakers never move one another.

**Breaking.** A match over `WrittenStaging` gains `StageShed` and `CommitShed`, and a match over `UnwrittenStaging` gains `StageShed`; an exhaustive `Match.tagsExhaustive` over either stops compiling until the new arms are added. The public `AuditPortReply` union gains `Held` and `HeldUninterruptibly`, so an exhaustive match over it needs two more arms.

`qadi_audit_staging_total` gains the words `stage_shed` and `commit_shed`, and `qadi_audit_entries_lost_total` gains `staging: "shed"`, so a dashboard or alert keyed on the closed set of words meets new ones. The new metrics `qadi_audit_stage_circuit_breaker_transitions_total` and `qadi_audit_commit_circuit_breaker_transitions_total` count the stage breaker's and the commit breaker's transitions; the trail breaker's metric is unchanged.

`AuditPortReply` gains `Held({ started, release })`, which opens `started` when the store call starts and answers `Ok` once `release` opens, so a test can hold a store call open. `AuditPortReply.HeldUninterruptibly({ started, release })` holds a store call open even through a store deadline, as an adapter that makes itself uninterruptible does.

See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.
