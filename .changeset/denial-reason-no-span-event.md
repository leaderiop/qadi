---
"@qadi/core": patch
"@qadi/http": patch
---

A denial's reason no longer reaches a span event. Effect's default `tracerLogger` copies a log line onto the current span as an event, which a tracer exporter ships: core's denial line (`qadi.reason`, inside `qadi.evaluate`) reached it whenever the host logged at `Debug`, and `@qadi/http`'s denial line, at `Warning`, reached the request span under the default level. Both lines are now written without `tracerLogger`; every other logger the host installed still receives them.
