---
"@qadi/effect-ui": minor
---

`decisionLayer` takes an optional `gates`, a registry from `@qadi/core`'s `makeGateRegistry`, so the dock lists the gates a page renders. It is opt-in and client-only: each mounted `Can` and `Cannot` registers once as an `"effect-ui"` instance holding the policy reference its prop names, reports its state from the one `outcomeOf` read and unregisters when it unmounts; with no `gates`, a registry with no writer or the server role, nothing registers. The dock joins such a gate to the React guard that asks the same question on the same resource.

A page state the client refuses is now counted as one hydration drop in `@qadi/core`'s `qadi_hydration_dropped_total`, under `MalformedPayload`, `PayloadTooDeep`, `PayloadSubjectMismatch`, `StaticPayload` or `PayloadWithFailure`, and the adopted entries, the re-checks and the mismatches are written to core's other hydration counters, where the dock's hydration block reads them. `qadi_effect_ui_page_state_refusals_total` is not declared.
