---
"@qadi/core": patch
"@qadi/devtools": patch
---

`decodeDecisionStream` and `sourceFromEventSource` take an optional `capacity`, defaulting to `DEFAULT_LOG_CAPACITY` (500), the server's own bound. A reader's live half is a sliding queue of that many live frames, so a reader more than `capacity` live frames behind loses the oldest it has not pulled, silently, as the server's subscription does. The backlog sent before `synced` is never truncated: when `synced` arrives within `syncTimeout` the backlog arrives whole; when it does not, there is no backlog, and its frames arrive live under the same bound.

A `capacity` that is not a positive integer (zero, negative, fractional, `NaN`, `Infinity`) throws when `decodeDecisionStream` is called or when `sourceFromEventSource` builds its source, never inside the stream.

See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.
