---
"@qadi/devtools": patch
---

No export changes. Before a feed is built, the dock reads that feed's own initial snapshot, the same value by reference, so the hand-over from the pre-build readout to the built feed is not seen as a change. A stopped feed's notice takes its copy, test ids and focus target from one row per feed; every string, test id, focus target and role is unchanged. The snapshots shared by every feed or pre-build readout that shows them are frozen with every value they hold: the diagnostics `Off` and `Starting` snapshots and their reading, the empty timeline a store built with no capacity starts from, the timeline's reading status, and the unwired and pending hydration views. A write to one now throws in strict mode instead of changing what every other reader shows; their types were always `readonly`, so a TypeScript caller is unaffected.
