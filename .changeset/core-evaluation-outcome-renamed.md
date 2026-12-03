---
"@qadi/core": minor
---

**Breaking.** The sink's outcome type `DecisionOutcome` (`Decided | Failed`) is now `EvaluationOutcome`. Nothing else about the sink changes: its records, its wire and its tags are as they were. The name `DecisionOutcome` is being given to the decision reader that moves into `@qadi/core` from `@qadi/react`, so code that names the sink type must import `EvaluationOutcome` instead.

See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.
