---
"@qadi/devtools": minor
---

A record's port calls join its decision by span, and the diagnostics reading has a wire. A `PortCall` row gains `traceId`, `spanId` and `parentSpanId`, and `callsOf(record, log)` answers `RecordCalls`: `Calls{ calls }` or `NotRetained{ reason }`, with `reason` one of `CacheHit`, `Coalesced`, `Evicted` or `NotCollected`. An empty list of calls now appears only when the collector saw the evaluation and it asked no port, so a cache hit, a coalesced waiter or an evicted record reads "calls not retained" and not "made none". The collector keeps `DEFAULT_PORT_CALL_CAPACITY` (200) calls against the log's 500 records, and a record past that reads `Evicted`.

`DiagnosticsWire`, `makeDiagnosticsRead` and `decodeDiagnostics` are the diagnostics route's two ends: the read projects each port-call row by the audience's `Redaction` before it is encoded and sends a failed wiring build as `Failed` with no text, and the client decodes through `@qadi/core`'s `untrustedDecoder`, refusing an undeclared key as a typed `Result`, never a throw. `SourceRead` gains `dropped`, read from `@qadi/core`'s `DroppedRecords`. Additive: the timeline and the dock read as before.
