---
"@qadi/devtools": minor
---

**Breaking.** The dock model is public, incremental, batched and bounded, and its inputs are checked.

`GateInstanceLike` and `GateRegistryLike` are removed: the dock reads `@qadi/core`'s `GateRegistry` and `GateInstance`, so a host passes `atoms.gates` or the feed's `gates` as before and nothing else needs importing. `QuestionsSnapshot` gains a required `groups` (the live guards grouped by `gateKeyOf`, so an Effect UI gate joins the React guard that asks the same question, an unkeyable guard is listed alone and a hash collision is flagged, never merged silently).

A backlog or a live chunk now publishes once: `TimelineStore.acceptMany(records)` folds a batch in one pass, a subscriber is told once for a 5,000-record backlog, and a listener that throws on a batch ends the read with the whole batch already in the snapshot where it used to end it after the first record. `questionsIntervalMillis` and the diagnostics `intervalMillis` must be an integer from `MIN_INTERVAL_MILLIS` (1) to `MAX_INTERVAL_MILLIS` (600000) or absent; anything else throws at `configure` before anything moves.

New: `makeDockModel(options?)` and every type its members name (`DockModelOptions`, `DockSnapshot`, `LensSession`, `LensSnapshot`, `GateGroup`, `GatesView`, `QuestionsView` and the rest of the list in the package's overview), so a host builds the model in a `Scope` and drives it with `configure` with nothing rendered. `makeTimelineFeed` and `makeDockModel` take `{ nextFrame }`, an effect that completes at the host's next frame: absent, a chunk is folded as it arrives; present, live records wait in a pending batch bounded at the timeline's capacity and fold once per frame. `DockModel.drops` states what the read lost by stage (`serverQueue`, `disconnectGap`, `clientRing`, `backgrounded`) with `dropTotal` and `describeDrops`, an unknown stage never reading as zero, and the dock shows it beside the stop notice only when something was lost. `DockModel.bounds` states each store's bound and how full it is (`Ring`, `Mirror` or `Fixed`).

See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.
