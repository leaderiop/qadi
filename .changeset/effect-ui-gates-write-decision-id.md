---
"@qadi/effect-ui": minor
---

A `Can` or `Cannot` registered through `decisionLayer({ gates })` now writes `decisionId`, the evaluation id of the decision it renders (`@qadi/core`'s `decisionIdOf`), so the dock links it to its log row and flashes it when it is decided again. It renders no marker element and hands the registry `element: undefined`, so the dock lists it as not locatable (headless, it has no node of its own) and the lens draws no box for it; the render is the same whether or not it is registered. With no `gates`, a registry with no writer or the server role, nothing registers, as before.

Upgrade: nothing to change in a gate. A test that compares a registered instance whole includes `decisionId`. ADR-QD-243.
