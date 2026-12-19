---
"@qadi/core": minor
---

A reader's lost records are counted once, in core, from cursor `seq` gaps. `DecisionLogRead`, `DecisionLogEntries` and `decodeDecisionStream`'s read gain `dropped`, an `Effect` of `DroppedRecords`: `serverQueue` counts the entries a live subscription dropped because it pulled too slowly, and `disconnectGap` is a `GapCount`, `Exact{ count }` for what a resume missed between the reader's cursor and the first entry it was handed, or `Unknown` after an epoch change or an unrecoverable resume, never an exact zero. A retention eviction is not a drop. `NO_DROPS` is a reader that lost nothing and `addDropped` adds two counts, an unknown gap absorbing whatever it is added to, so a merged source folds its parts in any order. `@qadi/http` and `@qadi/devtools` carry the count and never compute one.

Additive: a reader that never reads `dropped` is unchanged.
