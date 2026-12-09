# 40 — Exploring

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-BEH-40                                    |
> | Revision       | 1.0                                            |
> | Effective Date | 2026-12-09                                     |
> | Status         | Specified                                      |
> | Author         | Qadi Engineering                               |
> | Classification | Functional Specification                       |
> | Change History | 1.0 (2026-12-09): BEH-QD-1019 and the document's opening, written as decided before the code (ADR-QD-248, CCR-QD-566) |

_Previous: [39 — Policy Work](./39-devtools-policy-work.md)_

---

A developer can ask who can do what, see the app as another subject, and force states and faults, and neither of the last two can be
reached outside development ([ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md)).
This document states what Phase 126 builds, in the order its plans build it: the completed seal; the candidate subjects and the host's
subject directory; the permissions matrix, its cells, its source and its explanation; who-can, its permission and its words; the one
grant concept; the Access tab; port faults, where they apply and their one list; the sandbox, its subject, its holds, its lane, its
banner and its tab; the three development-only conditions; view-as; and the subject-key rule.

**This revision states the behaviour as decided**, before any code, so the tests the later plans write cite behaviours that already say
what must hold. Each section names its decision in ADR-QD-248, the requirement it serves, the invariant that holds it and the layer of
test that will pin it; the plan that builds a behaviour rewrites its section as built, with the test paths, as file 39 was.

**Nothing here computes a verdict.** Every verdict comes from core's `evaluate`, through `simulate` or core's own batch functions
`decideEach` and `decideSubjects`, in the sealed environment ([INV-QD-486](../invariants.md#inv-qd-486-every-verdict-and-re-run-in-qadidevtools-and-qadidevtools-ui-comes-from-cores-evaluate-through-simulate), [ADR-QD-004](../decisions/004-single-effect-evaluator.md)).
A matrix and a who-can list are presentation: enforcement stays `addGuardedRoute` and `guardApi`, which re-evaluate per request. The
models are public in `@qadi/devtools`, with their sentences beside them, so the island now and the CLI and the MCP server in Phase 127
render one value. The island paints the words and decides nothing ([INV-QD-478](../invariants.md#inv-qd-478-the-island-reaches-only-its-closed-import-set-and-a-renderer-decides-nothing)).

---

## BEH-QD-1019: A sealed evaluation writes no host sink, cache, metric, span or log line

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) section a. ·
> **Requirement:** DVEXR-01, DVEXR-02, DVEXR-03, DVEXR-04 ·
> **Invariant:** [INV-QD-497](../invariants.md#inv-qd-497-an-evaluation-in-the-sealed-environment-writes-no-host-sink-cache-metric-span-or-log-line)

```ts
// packages/core/src/EvaluationEnvironment.ts, public from "@qadi/core"
export type EvaluationShadowing = "none" | "sealed"; // was "none" | "sinkAndCache"; a full-union edit, no third member kept
// `evaluationEnvironment({ ports, idPrefix, clock, shadow })` installs, for "sealed" and over what `none` installs (nothing):
//   DecisionSink                    a discarding sink, as before
//   the decision cache              a private `decisionCacheLayer()`, as before
//   Metric.MetricRegistry           a fresh registry per layer build: Layer.sync(Metric.MetricRegistry, () => new Map())
//   References.TracerEnabled        false
//   References.MinimumLogLevel      "None"
```

```
REQUIREMENT: An evaluation run inside `evaluationEnvironment({ shadow: "sealed" })` MUST write nothing to the host's decision sink,
             nothing to its decision cache, none of core's six evaluation metrics to the host's metric registry, no `qadi.evaluate`
             or port span to the host's tracer, and no denial log line to the host's loggers. The sealed arm MUST install the
             discarding sink and the private cache as `"sinkAndCache"` did, a fresh `Metric.MetricRegistry` (an empty `Map`, the
             mechanism `@qadi/testing`'s `isolatedMetrics` uses), `References.TracerEnabled` set to `false` and
             `References.MinimumLogLevel` set to `"None"`, each by `Layer.succeed` or `Layer.sync` of effect's own reference, so core
             builds nothing new. `"none"` MUST install none of the five and stay the choice of an environment whose decisions are
             real.

REQUIREMENT: Every devtools run MUST go through the sealed arm: `simulate` (and with it every run that calls it: the Simulator, the
             pins, the policy diff, impact replay and why-not's re-runs), the export's run, the matrix, who-can, a faulted run and the
             sandbox. `simulationLayer`, `exportTest`'s run and the text the export writes MUST name `"sealed"`; the name
             `"sinkAndCache"` MUST NOT remain anywhere in shipped source, a golden or a type pin.

REQUIREMENT: Core MUST prove the seal by evaluating inside the sealed arm with a real sink, a real cache, a `MetricRegistry`, a
             collecting tracer and a collecting logger provided in the outer scope, over a denial, a failing port and a timing-out
             port, and finding all five outer services untouched. `shadow` MUST stay a required option with no default, so a
             forgotten seal is a compile error and never a silent choice (ADR-QD-146).
```

The caveat is stated once, with the invariant: a metric write that happens off the evaluating fiber ignores the fiber's registry and
lands in the default registry. Every metric `evaluate` writes is on-fiber (`EvaluationMetrics.ts`), which is why the fresh registry is a
seal for these runs; `@qadi/react`'s hydration counts are off-fiber by design (ADR-QD-052) and are not written by an evaluation.

**Must not.** The sealed arm MUST NOT be a third shadowing member beside `"none"` and `"sealed"`, and MUST NOT silence the logs with
`Logger.layer([])`: that replaces the host's loggers rather than quieting the sealed run's own lines, so an outer collecting logger
would stop seeing the host's own events too. A sealed run with a denial MUST NOT leave a `qadi_decisions_total` count, a span or a log
line behind it.

**Tests.** `@qadi/core`'s `EvaluationEnvironment` test (the five outer services, over a denial, a port failure and a timing-out port),
its type pin (the closed union), and, per feature, a seal test in `@qadi/devtools` for the matrix, who-can, a faulted `simulate` and the
sandbox, each with a real sink, cache, metric registry, collecting tracer and logger and a counting live port layer in scope.
Specified in [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md)
and [ADR-QD-146](../decisions/146-one-evaluation-environment-states-its-shadowing.md).
