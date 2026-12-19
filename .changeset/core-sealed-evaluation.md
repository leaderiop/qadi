---
"@qadi/core": minor
---

**Breaking.** `EvaluationShadowing` is `"none" | "sealed"`: the member that shadowed the decision sink and the decision cache is renamed `"sealed"`, not kept beside it, and the sealed environment now shadows more than those two. Besides the discarding sink and a private cache, `evaluationEnvironment({ …, shadow: "sealed" })` installs a fresh `MetricRegistry` per build, switches tracing off (`References.TracerEnabled` is `false`) and sets the minimum log level to `"None"`, inside the environment only, so an imagined decision is never counted, traced or logged as host traffic. The host's own tracer and loggers are not replaced: what the host logs outside the sealed run still reaches them. A metric written off the evaluating fiber (the hydration counters) is not an evaluation write and still reaches the default registry.

Upgrade: replace the old member with `"sealed"` wherever `shadow` is written (a hand-written environment, an exported test that spelled it). A test that counted the spans or metrics a sealed run produced (for example the `qadi.evaluate` spans of a simulation, or `decisionsTotal` after one) counts the answers instead: a sealed run produces none, so such an assertion now reads zero. `"none"` is unchanged.
