---
"@qadi/devtools": minor
---

A run with `Slow` or `Timeout` armed always finishes. Under the deterministic clock such a fault used to sleep on a test clock nothing advanced, so the Simulator, the matrix and who-can never ended and `Run` stayed disabled until a reload. The clock now moves to the end of an injected delay without waiting: `Slow` decides with the delay as its virtual duration and `Timeout` fails with the port's typed error. A host port's own timer under the live source still waits its real time, so a healthy port is not timed out. Changing the clock, the source or the armed faults now ends a run in flight.

`dockText.views.words` gains `virtual`, the words for a virtual duration.

Upgrade: a hand-built `DockText` adds `views.words.virtual: (millis: number) => string`. Nothing else needs a change.
