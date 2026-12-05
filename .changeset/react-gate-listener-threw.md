---
"@qadi/react": patch
---

A gate registry now reports the first value one of its listeners throws, once per registry, where it used to swallow it silently. By default this is a development-mode warning. `makeQadiAtoms(layer, { onGateListenerThrew })` takes a reporter that replaces the warning and also runs in production, and `@qadi/core`'s `makeGateRegistry({ onListenerThrew })` takes one for a registry built directly, which reports nothing without it. Every listener is still called, and the registry still never throws into a guard.
