---
"@qadi/react": patch
---

No export changes. The hydration reporter types (`HydrationMismatch`, `HydrationMismatchReporter`, `HydrationDrop` and `HydrationDropReporter`) are declared in `HydrationEvent.ts` beside `DecisionEntry` and the events they carry, and the root names all five there; each keeps its name, its kind and its shape. The developer-signal table no longer states when an entry point resolves its reporter, because each entry point's own moment is pinned by a test.
