---
"@qadi/effect-ui": patch
---

A hydrated page with a `Can` or a `Cannot` re-checks its seeds by itself. Each gate issues the start-up re-check from `init`, and only the first to run after adoption invalidates the decisions, so a page of many gates re-checks once and a fresh page issues no extra fetch. `RecheckOnAdoption` is still exported, for a page that asks only through `decision` or `decisions`. When such a page places neither and a held seed is re-checked late by anything else, the client layer logs one warning per build.
