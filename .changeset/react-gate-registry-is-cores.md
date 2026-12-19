---
"@qadi/react": minor
---

**Breaking.** The gate registry contract moved to `@qadi/core`, so `@qadi/react` no longer exports `makeGateRegistry`, `GateRegistryOptions`, `GateInstance`, `GateKind`, `GateRegistry` or `GateRenderState`. Import the first five from `@qadi/core`, and use `GateState` where you used `GateRenderState` (the same five words). `QadiAtoms.gates` and `QadiProvider`'s `gates` prop are core's `GateRegistry`, and `useGateInstances()` returns core's `GateInstance`s, each now with a `binding` (`"react"` for every guard here), a `policy` that is a `GatePolicy.Body` holding the policy, and an `element` typed `object | undefined` where it was an `Element`.

A registry you build yourself for `gates` comes from core's `makeGateRegistry`, and it reports nothing by default: pass `onIdCollision` and `onListenerThrew` to keep the development warnings an atom set's own registry still gives (an atom set resolves them from `onGateIdCollision` and `onGateListenerThrew`). A hand-built `{ instances, subscribe }` registers nothing, as before.

See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.
