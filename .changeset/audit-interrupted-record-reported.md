---
"@qadi/audit": minor
---

A caller's interruption of `record` is reported. `AuditDecisionSinkLive` lets a caller interrupt it only inside a store call (`stage`, `write`, `commit`), and the record is then reported once, through the same counters, log line and `onOutcome` as any other outcome: `Interrupted` with `StageUnanswered` inside the stage, `Interrupted` with the stage's answer inside the trail write, and `Written` with `CommitInterrupted` inside the commit. The breakers still count nothing for it.

**Breaking.** `AuditWriteOutcome` gains `Interrupted`, `WrittenStaging` gains `CommitInterrupted`, `Durability` gains `Unknown`, and `InterruptedStaging` is a new export; an exhaustive match over any of them needs the new arms. `qadi_audit_writes_total` gains `interrupted` and `qadi_audit_staging_total` gains `stage_interrupted` and `commit_interrupted`; an interrupted entry is never counted as lost.

See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.
