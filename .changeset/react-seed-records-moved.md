---
"@qadi/react": minor
---

**Breaking.** `SeededAllow`, `SeededDeny`, `SeededDecision`, `ClientDecision`, `AllowDisclosure`, `DenyDisclosure`, `permits` and `isSeeded` are no longer exported from `@qadi/react`; import them from `@qadi/core`. They are the same records and functions, moved, and `@qadi/react` keeps no re-export. Nothing else changes: the hydration payload's shape, version and bytes are as they were.

See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.
