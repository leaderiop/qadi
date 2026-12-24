---
"@qadi/react": patch
---

A payload is counted once, however often a first render hydrates it. React runs a first render's state initialiser twice in Strict Mode, and again when it starts the render over, and each run added to `qadi_hydration_seeded_total` and `qadi_hydration_dropped_total`, so the devtools could read two seeds for one question. The same payload object now counts again only after this client has answered one of its seeds, as when a page is shown again.

Seeding is unchanged, and `onDropped` is still called on every run.
