---
"@qadi/react": patch
---

No export changes. Every hydration outcome is now counted and reported on the side it belongs to (embedding, hydrating or re-checking), so a call cannot report another side's outcome or run without its own report. `dehydrateDecisions` keeps its signature, its options, the bytes of its payload and its default warning.
