---
"@qadi/effect-ui": minor
---

The decision layer has a development-only override seam (ADR-QD-248). `@qadi/effect-ui` gains an internal `#sandbox` import condition, shaped like `@qadi/devtools-ui`'s: under `development`, a client-role `decisionLayer({ gates })` registers a seam that can hold an override, and under every other condition it registers none. While an override is set, every `Can`, `Cannot` and `decision` entry is decided in the override's own services under a subject key minted for that activation, and never through the host's `evaluate`, its decisions route or `SetSubject`. A hydration seed of the real subject is never read for it, and the hydration counters do not move. The override ends when it is left, when the page's own subject changes and when the decision layer's scope closes.

`sandboxSeamOf(gates)` is the one new export: the seam of the decision layer built over a gate registry, `undefined` outside development, for a layer built without `gates` and when none is built over the registry. The seam's type is package-private.

The seam also tells the island who the page is (`yourself()`), announces an end the page makes (`subscribe(listener)`), asks a held `Rechecking` question again once it has an answer (`reask(key)`) and answers whether a key is one it minted for an activation in its layer's life (`owns(key)`), which the island reads so it does not take its own sandbox's key, the current one or an earlier one, for a change of subject; none of them is exported. `@qadi/effect-ui` is an optional peer of `@qadi/devtools-ui`; nothing here needs an upgrade.
