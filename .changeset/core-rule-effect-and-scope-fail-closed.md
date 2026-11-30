---
"@qadi/core": patch
---

A policy built in code whose rule `effect` is outside `"Permit" | "Deny"` is now a Deny row in `evaluate`, `toPredicate` and `explain` (it was a Permit row in the walk and in neither formula list of the predicate), and a history or signature leaf whose `scope` is outside `"Resource" | "Any"` is read as `"Resource"` (it was read subject-wide, so a resource-scoped `hasActed` could allow on any resource); such a leaf with no resource id fails `MissingResourceId`, and a `hasNotActed` read as `"Resource"` asks "not on this resource". `renderExplanation` names such a value and its reading instead of throwing. New export `effectiveEffect`, the effect a rule row is evaluated as. Decoded policies are unaffected: decode already refuses these values.
