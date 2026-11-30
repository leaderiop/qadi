---
"@qadi/devtools": patch
---

No export changes. Before a feed is built, the dock reads that feed's own initial snapshot, the same value by reference, so the hand-over from the pre-build readout to the built feed is not seen as a change. A stopped feed's notice takes its copy, test ids and focus target from one row per feed; every string, test id, focus target and role is unchanged.
