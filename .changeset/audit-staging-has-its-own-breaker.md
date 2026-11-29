---
"@qadi/audit": minor
---

Audit staging runs under its own circuit breaker, built from the same three options (`failureThreshold`, `resetTimeoutMs`, `storeCallTimeout`) when a staging port is wired. A record no longer waits on a staging store that keeps failing: while the staging breaker is open, a stage is not attempted and is reported as `StageShed`, and a commit is not attempted and is reported as `CommitShed`, each reported like any other outcome. A late or failed stage or commit counts toward the staging breaker, and the trail breaker and the staging breaker never move each other.

**Breaking.** A match over `WrittenStaging` gains `StageShed` and `CommitShed`, and a match over `UnwrittenStaging` gains `StageShed`; an exhaustive `Match.tagsExhaustive` over either stops compiling until the new arms are added.

`qadi_audit_staging_total` gains the words `stage_shed` and `commit_shed`, and `qadi_audit_entries_lost_total` gains `staging: "shed"`, so a dashboard or alert keyed on the closed set of words meets new ones. The new metric `qadi_audit_staging_circuit_breaker_transitions_total` counts the staging breaker's transitions; the trail breaker's metric is unchanged.

`AuditPortReply` gains `Held({ started, release })`, which opens `started` when the store call starts and answers `Ok` once `release` opens, so a test can hold a store call open.

See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.
