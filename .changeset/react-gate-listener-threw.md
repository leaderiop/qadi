---
"@qadi/react": patch
---

A gate registry now reports the first value one of its listeners throws, once per registry, where it used to swallow it silently. By default this is a development-mode warning. `makeGateRegistry({ onListenerThrew })` and `makeQadiAtoms(layer, { onGateListenerThrew })` take a reporter that replaces the warning and also runs in production. Every listener is still called, and the registry still never throws into a guard.
