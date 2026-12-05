---
"@qadi/core": minor
---

`@qadi/core` now holds the gate registry contract that `@qadi/react`, `@qadi/effect-ui` and `@qadi/devtools` share. It exports `makeGateRegistry(options?)`, the types `GateRegistry` (`instances()` and `subscribe()`), `GateRegistryOptions` (`onIdCollision`, `onListenerThrew`), `GateInstance`, `GateKind`, `GateHandle`, `GateWriter`, `GateBinding` (`"react"` or `"effect-ui"`) and `GatePolicy` (`Body` holding a policy, or `Ref` holding the reference an Effect UI gate names), and two functions: `gateWriterFor(registry)`, the only way to a registry's writer, which answers `undefined` for anything `makeGateRegistry` did not build, and `gateKeyOf(policy, resource)`, which gives a guard and an asked question one key, the policy's reference identity joined with the resource's canonical key (`None` when either cannot be keyed). A body and a reference to the same policy on the same resource are one key, so a guard that holds a policy and a gate that holds only its reference are one question.

Core reports nothing by default: a registry built here calls `onIdCollision` and `onListenerThrew` only when supplied, and contains a reporter that throws. The writer is no longer package-private to one binding; a consumer that holds a registry can register into it, which is accepted because the registry feeds only a development panel and never decides anything.
