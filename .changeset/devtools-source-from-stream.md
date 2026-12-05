---
"@qadi/devtools": minor
---

**Breaking.** `sourceFromEventSource` and `DecisionEventSource` are removed; `sourceFromStream` replaces them. `EventSource` cannot send an `Authorization` header and reports a refusal and a dropped connection as the same silent `error`, so a viewer could not tell "you were refused" from "the network blinked" and a token had nowhere to go but the URL. `sourceFromStream({ url, httpClient })` fetches through the host's `HttpClient` layer (`FetchHttpClient.layer` in a browser, so the model stays runtime-neutral), reads the frames with `effect/encoding/Sse` and decodes them through `@qadi/core`'s `decodeDecisionStream`, so the prelude, `syncTimeout`, `capacity` and merge semantics are the old source's.

`headers` is an `Effect` of `Headers.Input`, run once per connection attempt so a refreshed token is used on the next attempt; a token never goes in the URL. Cookies for a cross-origin stream go through `FetchHttpClient.RequestInit`'s `credentials: "include"`, which covers every case `EventSource` did. A construction refusal is now prefixed `sourceFromStream:`, and `onMalformed` still receives `(frame, refusal)`. The read gains `connections`, each a `SourceConnection` whose `current` and `changes` are a `SourceState`: `Connecting`, `Connected`, `Refused{ status }` (terminal and never retried: 401, 403 and every other 4xx but 408 and 429) or `Disconnected{ cause }` (retried with a capped, jittered backoff and `Last-Event-ID`: 408, 429, 5xx and network errors), so a status strip can be a total match over it.

Replace `sourceFromEventSource({ url })` with `sourceFromStream({ url, httpClient: FetchHttpClient.layer })`; the examples and the website do. See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.
