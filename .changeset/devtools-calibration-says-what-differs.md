---
"@qadi/devtools": minor
---

A "does not reproduce this decision" refusal whose two verdicts are the same now says what differs, instead of "gave Deny where the record says Deny". The `NotCalibrated` member of `EvaluateAllOutcome` and of `RemedyReport` gains an optional `difference`, and `whyNotText.calibrationRefusal` takes it as an optional second argument. A refusal whose verdicts differ reads as before.
