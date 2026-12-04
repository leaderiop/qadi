---
"@qadi/core": patch
"@qadi/devtools": patch
---

`decodeDecisionStream` and `sourceFromEventSource` throw at the call for a `syncTimeout` that is not a finite, non-negative duration. An infinite wait held every prelude frame while a server never sent `synced`. Zero is still accepted.
