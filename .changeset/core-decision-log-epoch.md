---
"@qadi/core": minor
---

0.13: `DecisionLog.epoch`. A decision log states its own epoch, the one every cursor it hands out carries, so a diagnostics reading can name the log it describes and a dock can tell another process's log from this one. A host that implements `DecisionLog` itself (a test double) adds the field; a host that only reads a log made by `makeDecisionLog` has nothing to change.

Upgrade: a hand-written `DecisionLog` gains `readonly epoch: number`. See "0.13: devtools in two calls, and the dock loads on demand in production" in the upgrade guide, `/docs/reference/upgrading/`.
