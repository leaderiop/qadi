---
"@qadi/devtools": minor
---

**Breaking.** 0.13: the React dock is replaced by the island. `DevtoolsDock` and `DevtoolsDockProps` are removed from `@qadi/devtools/react`, with no alias; that entry keeps the hooks over the feeds (`useTimeline`, `useTimelineStore`, `useDiagnostics`, the simulation session's hooks) and their types. The dock is now `@qadi/devtools-ui`'s island, and its options are the old props field for field, plus `shell`.

What reads differently in the dock: its tabs are a `tablist` with arrow keys, and the tab that was "React" is "Guards"; an empty log explains its cause (no source, a refused or stopped stream, a connection being retried, a process with no `DecisionSink`) and its fix, where it said "No decisions to show."; a Services card for a service that is not a port reads "not a port" where it read "never called".

The headless model gains `connection`, a store of `ConnectionView` (what the source is doing), and the explanation of an empty or failed dock (`DockExplanation`, `explanationText`, `explanationFix`, `explanationAlert`, `StoppedFeed`), the gate-to-decision link (`GateDecisionLink`, `gateDecisionLink`, `gateLinkReason`, `explanationTopOf`, `redecidedGates`), and makes public the reading names the island paints from: `policyLabel`, `displayOfGateState`, `isLocatable`, `locatableIds`, `heldIndex`, `heldValue`, `HydrationDropsView`, `unwiredHydration`, `readOutcome`, `CallsView`, `CardTone`, `PortCardRow`, `erasedInputOf`, `grantPath`, `roleSummary`, the stop ledger (`StopLedger`, `announcesStop`, `noStops`, `recordStop`, `stoppedKey`), `DisplayState`, `FAILURE_IS_NOT_A_DENIAL`, `displayOfNodeStatus`, `displayOfVerdict`, `withheldSentence`, `isChanged`, `makeExternalStore` and `ExternalStore`.

Upgrade: `DevtoolsDock` is gone. Use `mountDevtools` from `@qadi/devtools-ui` on any host, `QadiDevtools` from `@qadi/devtools-ui/react` in React (the same props), or `devtoolsMount` from `@qadi/devtools-ui/effect-ui` in Effect UI. See "0.13: the React dock is replaced by the island" in the upgrade guide, `/docs/reference/upgrading/`.
