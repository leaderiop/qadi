---
"@qadi/devtools": minor
---

A "does not reproduce this decision" refusal now says more than its two verdicts. The `NotCalibrated` member of `EvaluateAllOutcome` and of `RemedyReport` gains an optional `difference`, `{ _tag: "Differs" | "NotCompared", sentence }`, and `whyNotText.calibrationRefusal` takes it as an optional second argument. `Differs` is carried where the two verdicts are the same and names the first differing node by its quoted label and path with both readings. `NotCompared` says a redacted record was not compared and what it lacks, lists no field to supply, and its fix asks for a record whose resource was kept. A compared record whose verdicts differ reads as before.
