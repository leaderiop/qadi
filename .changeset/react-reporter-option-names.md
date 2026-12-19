---
"@qadi/react": patch
---

A reporter passed to `makeQadiAtoms` as `onGateIdCollision` that throws is announced under `onGateIdCollision`, the option it was passed through; a registry built directly with `@qadi/core`'s `makeGateRegistry` contains a throwing `onIdCollision` and keeps its entries. Every developer signal's reporter is now resolved through one table that states where its default speaks, how often and the option each entry point reports it under, and nothing else a consumer sees changes.
