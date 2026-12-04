---
"@qadi/core": minor
---

`@qadi/core` now exports the decision readers: `outcomeOf`, `currentDecision`, `DecisionOutcome` (the type and its `Data.taggedEnum` constructors, guards and `$match`) and `DecisionResult`. A decision result, an `AsyncResult` of a `ClientDecision`, reads into one of five outcomes (`Pending`, `Rechecking`, `Allowed`, `Denied`, `Failed`), and only `Allowed` carries an allow. The outcome and the result are generic in the error, defaulting to `EvaluationError`, so a binding that carries its own error reads through the same function. A UI binding reads decisions from here without depending on `@qadi/react`.

See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.
