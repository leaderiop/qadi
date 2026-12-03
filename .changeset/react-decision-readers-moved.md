---
"@qadi/react": minor
---

**Breaking.** `outcomeOf`, `currentDecision`, `DecisionOutcome` and `DecisionResult` are no longer exported from `@qadi/react`; import them from `@qadi/core`. They read a decision result exactly as before, and `@qadi/react` keeps no re-export. Every guard and hook renders from `@qadi/core`'s `outcomeOf` as it did from the react copy.

See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.
