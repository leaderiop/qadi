---
"@qadi/react": minor
---

Each guard registered in an atom set's `gates` registry now writes `decisionId`, the evaluation id of the decision it renders (`@qadi/core`'s `decisionIdOf` of its one `outcomeOf` read), so the dock links a picked guard to its log row and flashes it when it is decided again. Instrumentation stays opt-in, and with `instrument` off nothing registers, as before.

Upgrade: nothing to change in a guard. A test that reads `useGateInstances()` and compares whole instances includes `decisionId`. ADR-QD-243.
