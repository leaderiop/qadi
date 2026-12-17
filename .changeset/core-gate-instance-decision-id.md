---
"@qadi/core": minor
---

**Breaking.** `GateInstance` gains `decisionId: string | undefined`, the evaluation id of the decision a gate renders, so the dock joins a gate to its log row. It is read from the one `outcomeOf` read by the new `decisionIdOf`: the decision's `evaluationId` for an `Allowed` or `Denied` outcome (a client's own decision or a settled seed), and `undefined` while `Pending`, `Rechecking` or `Failed`. It is an identity, never a verdict: nothing reads it to decide, reuse or cache a decision.

Upgrade: a writer that builds a `GateInstance` itself (a binding of your own, a test double) sets `decisionId`, to `decisionIdOf(outcome)` or to `undefined`. A reader changes nothing. ADR-QD-243.
