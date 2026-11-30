---
"@qadi/devtools": patch
---

The policy tree and `inspect` show a rule row whose effect is outside the closed union as `deny`, the effect it is evaluated as, instead of the raw value (or a crash for a non-string), and remedies read the same `effectiveEffect` from `@qadi/core`.
