import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Latch from "effect/Latch";
import * as Layer from "effect/Layer";
import * as Metric from "effect/Metric";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as Tracer from "effect/Tracer";
import * as TestClock from "effect/testing/TestClock";
import {
  DecisionSink,
  denyWhen,
  describeEncodeRefusal,
  evaluate,
  hasRelationship,
  hasRole,
  permitWhen,
  rules,
  SinkRecordNotEncodable,
} from "@qadi/core";
import { collectingLogger, collectingTracer, isolatedMetrics, qadiTestLayer, subjectWith } from "@qadi/testing";
import { decodeAuditEntry } from "../src/AuditEntry.ts";
import { AuditDecisionSinkLive } from "../src/AuditDecisionSinkLive.ts";
import type { AuditDecisionSinkOptions } from "../src/AuditDecisionSinkLive.ts";
import {
  commitBreakerTransitionsTotal,
  stageBreakerTransitionsTotal,
  trailBreakerTransitionsTotal,
} from "../src/CircuitBreaker.ts";
import { AuditPortReply } from "../src/AuditPortReply.ts";
import { AuditTrailPortTest } from "../src/AuditTrailPortTest.ts";
import { AuditStagingPortTest } from "../src/AuditStagingPortTest.ts";
import { durabilityOf } from "../src/AuditWriteOutcome.ts";
import type { AuditWriteOutcome } from "../src/AuditWriteOutcome.ts";
import { decisionRecord, failedWithCause, httpClientError, obligationRecord } from "./helpers.ts";

describe("AuditDecisionSinkLive — the assembled pipeline", () => {
  it.effect("a DecisionRecord writes through to the trail port", () =>
    Effect.gen(function* () {
      const { layer: trail, written } = AuditTrailPortTest();

      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(decisionRecord({ evaluationId: "e1" }));
      }).pipe(Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), trail)));

      assert.strictEqual(written().length, 1);
      assert.strictEqual(written()[0]?.record.evaluationId, "e1");
    }));

  it.effect("rows are written as wire version 3", () =>
    Effect.gen(function* () {
      const { layer: trail, written } = AuditTrailPortTest();
      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(decisionRecord({ evaluationId: "e1" }));
      }).pipe(Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), trail)));
      const record = written()[0]?.record;
      assert.strictEqual(record !== undefined && "version" in record ? record.version : undefined, 3);
    }));

  it.effect("an ObligationRecord writes through too", () =>
    Effect.gen(function* () {
      const { layer: trail, written } = AuditTrailPortTest();

      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(obligationRecord({ evaluationId: "e2" }));
      }).pipe(Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), trail)));

      assert.strictEqual(written()[0]?.record._tag, "Obligations");
    }));

  it.effect("DecisionSink.record never fails, even when the trail port write fails", () =>
    Effect.gen(function* () {
      const { layer: trail } = AuditTrailPortTest({
        write: () => AuditPortReply.Fail({ cause: "offline" }),
      });

      const result = yield* Effect.result(
        Effect.gen(function* () {
          const sink = yield* DecisionSink;
          yield* sink.record(decisionRecord());
        }).pipe(Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), trail))),
      );

      assert.strictEqual(result._tag, "Success");
    }));

  it.effect("without staging wired, a write failure simply isn't recorded, and nothing throws", () =>
    Effect.gen(function* () {
      const { layer: trail, written } = AuditTrailPortTest({
        write: () => AuditPortReply.Fail({ cause: "offline" }),
      });

      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(decisionRecord());
      }).pipe(Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), trail)));

      assert.strictEqual(written().length, 0);
    }));

  it.effect("with staging wired, a successful write commits the staged entry", () =>
    Effect.gen(function* () {
      const { layer: trail } = AuditTrailPortTest();
      const { layer: staging, staged, committed } = AuditStagingPortTest();

      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(decisionRecord());
      }).pipe(
        Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), Layer.mergeAll(trail, staging))),
      );

      assert.strictEqual(staged().length, 0);
      assert.strictEqual(committed().length, 1);
    }));

  it.effect("with staging wired, a write failure leaves the staged entry un-discarded", () =>
    Effect.gen(function* () {
      const { layer: trail } = AuditTrailPortTest({
        write: () => AuditPortReply.Fail({ cause: "offline" }),
      });
      const { layer: staging, staged, committed } = AuditStagingPortTest();

      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(decisionRecord());
      }).pipe(
        Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), Layer.mergeAll(trail, staging))),
      );

      assert.strictEqual(staged().length, 1);
      assert.strictEqual(committed().length, 0);
    }));

  it.effect("once the breaker trips, write() is never attempted again until reset", () =>
    Effect.gen(function* () {
      const { layer: trail, written, calls } = AuditTrailPortTest({
        write: () => AuditPortReply.Fail({ cause: "offline" }),
      });

      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        // failureThreshold defaults to 5.
        for (let i = 0; i < 5; i++) {
          yield* sink.record(decisionRecord({ evaluationId: `fail-${i}` }));
        }
        assert.strictEqual(calls().length, 5);

        // The breaker is now open — further records must not attempt write().
        yield* sink.record(decisionRecord({ evaluationId: "skipped-1" }));
        yield* sink.record(decisionRecord({ evaluationId: "skipped-2" }));
        assert.strictEqual(calls().length, 5);
      }).pipe(Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), trail)));

      assert.strictEqual(written().length, 0);
    }));

  it.effect("while open, an unwired deployment genuinely loses the entry", () =>
    Effect.gen(function* () {
      const { layer: trail, written } = AuditTrailPortTest({
        write: () => AuditPortReply.Fail({ cause: "offline" }),
      });

      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        for (let i = 0; i < 5; i++) {
          yield* sink.record(decisionRecord({ evaluationId: `fail-${i}` }));
        }
        // Open now; this one is dropped, not staged (nothing to stage into).
        yield* sink.record(decisionRecord({ evaluationId: "lost" }));
      }).pipe(Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), trail)));

      assert.strictEqual(written().length, 0);
    }));

  it.effect("while open, a staged deployment keeps the entry recoverable", () =>
    Effect.gen(function* () {
      const { layer: trail } = AuditTrailPortTest({
        write: () => AuditPortReply.Fail({ cause: "offline" }),
      });
      const { layer: staging, staged } = AuditStagingPortTest();

      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        for (let i = 0; i < 5; i++) {
          yield* sink.record(decisionRecord({ evaluationId: `fail-${i}` }));
        }
        // Open now; write() is skipped but stage() still runs.
        yield* sink.record(decisionRecord({ evaluationId: "recoverable" }));
      }).pipe(
        Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), Layer.mergeAll(trail, staging))),
      );

      // 5 failed-write stages (left un-discarded) + 1 open-skip stage.
      assert.strictEqual(staged().length, 6);
    }));

  it.effect("while open, a staging failure is a genuine, unrecoverable loss too", () =>
    Effect.gen(function* () {
      const { layer: trail } = AuditTrailPortTest({
        write: () => AuditPortReply.Fail({ cause: "offline" }),
      });
      const { layer: staging, staged, committed } = AuditStagingPortTest({
        stage: (entry) =>
          entry.record.evaluationId === "lost" ? AuditPortReply.Fail({ cause: "staging offline" }) : undefined,
      });

      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        for (let i = 0; i < 5; i++) {
          yield* sink.record(decisionRecord({ evaluationId: `fail-${i}` }));
        }
        // Open now; stage() also fails, so this entry has nowhere to land.
        yield* sink.record(decisionRecord({ evaluationId: "lost" }));
      }).pipe(
        Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), Layer.mergeAll(trail, staging))),
      );

      // The 5 failed-write entries staged normally; "lost" never made it.
      assert.strictEqual(staged().length, 5);
      assert.strictEqual(committed().length, 0);
    }));

  it.effect("a custom failureThreshold is honored", () =>
    Effect.gen(function* () {
      const { layer: trail, calls } = AuditTrailPortTest({
        write: () => AuditPortReply.Fail({ cause: "offline" }),
      });

      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(decisionRecord({ evaluationId: "a" }));
        yield* sink.record(decisionRecord({ evaluationId: "b" }));
        // Breaker should now be open with failureThreshold: 2.
        yield* sink.record(decisionRecord({ evaluationId: "c" }));
        assert.strictEqual(calls().length, 2);
      }).pipe(
        Effect.provide(Layer.provideMerge(AuditDecisionSinkLive({ failureThreshold: 2 }), trail)),
      );
    }));

  it.effect("a record whose resource cannot be encoded is dropped before ever reaching the port", () =>
    Effect.gen(function* () {
      const { layer: trail, written } = AuditTrailPortTest();

      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(decisionRecord({ resource: { handler: () => "nope" } }));
      }).pipe(Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), trail)));

      assert.strictEqual(written().length, 0);
    }));

  it.effect(
    "five poisoned Failed records do not trip the breaker for a JSON-text store; the next Decided record is written",
    () =>
      Effect.gen(function* () {
        // ARCH-09 C5: the store BEH-QD-250's prose describes — it persists
        // `JSON.stringify(entry)`, mapping a throw to `AuditWriteError`. A
        // cyclic resolver cause used to reach it, throw, and count as a store
        // failure; five of them opened the breaker and the healthy record
        // after them was dropped.
        // A write the store cannot serialise fails, with the throw as its cause.
        const { layer: trail, written } = AuditTrailPortTest({
          write: (entry) => {
            try {
              JSON.stringify(entry);
              return undefined;
            } catch (cause) {
              return AuditPortReply.Fail({ cause });
            }
          },
        });

        yield* Effect.gen(function* () {
          const sink = yield* DecisionSink;
          for (let i = 0; i < 5; i++) {
            yield* sink.record(failedWithCause(httpClientError(), `poisoned-${i}`));
          }
          yield* sink.record(decisionRecord({ evaluationId: "healthy" }));
        }).pipe(
          Effect.provide(Layer.provideMerge(AuditDecisionSinkLive({ failureThreshold: 5 }), trail)),
        );

        const rows = written().map((entry) => JSON.stringify(entry));
        assert.isTrue(rows.some((row) => row.includes('"evaluationId":"healthy"')));
        // Since the codec owns the encode, the poisoned records are not refused
        // either: each is written with its cause normalised, and the store's
        // JSON.stringify never throws, so the breaker never sees a failure.
        assert.strictEqual(rows.length, 6);
        assert.include(rows[0] ?? "", '"cause":{"name":"Error","message":"Request failed with status code 503"}');
      }),
  );

  it.effect("AuditTrailPort is a real Layer requirement, not optional like staging", () =>
    Effect.gen(function* () {
      // Type-level: AuditDecisionSinkLive's own signature requires AuditTrailPort
      // in R — this test documents the runtime symmetry with staging by
      // showing recording succeeds once it's actually provided.
      const { layer: trail, written } = AuditTrailPortTest();
      const program = Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(decisionRecord());
      }).pipe(Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), trail)));

      yield* program;
      assert.strictEqual(written().length, 1);
    }));

  it.effect(
    "an interrupted half-open probe releases its claim — H4 (ticket #38): a later probe " +
      "attempt is still possible, and the breaker doesn't wedge Open forever",
    () =>
      Effect.gen(function* () {
        const probeStarted = yield* Latch.make();
        // Only write attempt 6 — the half-open probe, once the breaker has
        // tripped on the default failureThreshold of 5 — hangs, standing in
        // for a client disconnect / `Effect.timeout` cutting the write off
        // mid-flight. `probeStarted` lets the test wait until the probe
        // genuinely holds the claim, not merely forked.
        const { layer: trail, calls } = AuditTrailPortTest({
          write: (_entry, call) =>
            call < 5
              ? AuditPortReply.Fail({ cause: "offline" })
              : call === 5
                ? AuditPortReply.Latch({ latch: probeStarted })
                : undefined,
        });
        const { layer: staging, staged, committed } = AuditStagingPortTest();

        yield* Effect.gen(function* () {
          const sink = yield* DecisionSink;

          // Trip the breaker: failureThreshold (default 5) consecutive
          // failures.
          for (let i = 0; i < 5; i++) {
            yield* sink.record(decisionRecord({ evaluationId: `fail-${i}` }));
          }
          // Past resetTimeoutMs (default 30 000ms): the next status read
          // moves Open -> HalfOpen.
          yield* TestClock.adjust("30 seconds");

          // The probe write, forked so the test can interrupt it mid-flight
          // — exactly the shape a client disconnect or `Effect.timeout`
          // wrapping `sink.record` produces in production.
          const probeFiber = yield* Effect.forkChild(
            sink.record(decisionRecord({ evaluationId: "probe" })),
          );
          yield* probeStarted.await;
          yield* Fiber.interrupt(probeFiber);

          // Under the bug, `claimProbe` is never released: `status` stays
          // wedged at `"HalfOpen"` forever, so every later call loses
          // `claimProbe`, re-reads `status` as still `"HalfOpen"` (not
          // `"Closed"`), and treats itself as `Open` — no write is ever
          // attempted again, no matter how long the backend has recovered.
          yield* sink.record(decisionRecord({ evaluationId: "still-recovering" }));
          assert.strictEqual(
            calls().length,
            6,
            "immediately after the interrupted probe, the reopened breaker still honors resetTimeoutMs",
          );

          // Once resetTimeoutMs elapses again, a fresh half-open window — and
          // a fresh probe — must be reachable. Under the bug this call would
          // never attempt write() at all, and the trail would see only 6 calls.
          yield* TestClock.adjust("30 seconds");
          yield* sink.record(decisionRecord({ evaluationId: "recovered" }));
          assert.strictEqual(calls().length, 7, "a later probe attempt is still possible");
        }).pipe(
          Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), Layer.mergeAll(trail, staging))),
        );

        // The recovered write actually committed its staged entry — full
        // round-trip recovery, not just an unstuck status read. Staging
        // itself stays bounded: it only ever grew by the calls this test
        // made (interrupted probe + one open-window entry + the recovered
        // one), never by an ever-growing backlog with no path to durability.
        assert.strictEqual(committed().length, 1, "the recovered probe's entry committed");
        assert.isBelow(staged().length, 10, "staging did not grow unbounded while the breaker recovered");
      }),
  );

  it.effect(
    "a probe interrupted while staging releases its claim at once — the next probe comes " +
      "resetTimeoutMs later, not twice that",
    () =>
      Effect.gen(function* () {
        const stageStarted = yield* Latch.make();
        const { layer: trail, calls } = AuditTrailPortTest({
          write: (_entry, call) => (call < 5 ? AuditPortReply.Fail({ cause: "offline" }) : undefined),
        });
        const { layer: staging } = AuditStagingPortTest({
          stage: (entry) =>
            entry.record.evaluationId === "probe" ? AuditPortReply.Latch({ latch: stageStarted }) : undefined,
        });
        yield* Effect.gen(function* () {
          const sink = yield* DecisionSink;
          for (let i = 0; i < 5; i++) {
            yield* sink.record(decisionRecord({ evaluationId: `fail-${i}` }));
          }
          yield* TestClock.adjust("30 seconds");
          const probe = yield* Effect.forkChild(
            sink.record(decisionRecord({ evaluationId: "probe" })),
          );
          yield* stageStarted.await; // the claim is held; staging is in flight
          yield* Fiber.interrupt(probe);
          yield* TestClock.adjust("30 seconds");
          yield* sink.record(decisionRecord({ evaluationId: "recovered" }));
          assert.strictEqual(
            calls().length,
            6,
            "a fresh probe is admitted one resetTimeoutMs after the interrupt",
          );
        }).pipe(
          Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), Layer.mergeAll(trail, staging))),
        );
      }),
  );

  // The review of ARCH-07 suspected a failed probe write could leave the half-open claim
  // held forever. It cannot: `Effect.exit` folds the failure into `recordFailure`, whose
  // `HalfOpen` branch reopens the breaker and clears `probeClaimed` itself. These two
  // tests pin that, for a typed failure and for a defect.
  const failedProbes: ReadonlyArray<readonly [string, AuditPortReply]> = [
    ["a typed AuditWriteError", AuditPortReply.Fail({ cause: "offline" })],
    ["a defect", AuditPortReply.Die({ defect: new Error("caller's trail store bug") })],
  ];
  for (const [label, failProbe] of failedProbes) {
    it.effect(
      `a half-open probe whose write fails with ${label} reopens the breaker and a fresh probe ` +
        "follows one resetTimeoutMs later — no wedge",
      () =>
        Effect.gen(function* () {
          const { layer: trail, calls } = AuditTrailPortTest({
            write: (_entry, call) =>
              call < 5 ? AuditPortReply.Fail({ cause: "offline" }) : call === 5 ? failProbe : undefined,
          });
          yield* Effect.gen(function* () {
            const sink = yield* DecisionSink;
            for (let i = 0; i < 5; i++) {
              yield* sink.record(decisionRecord({ evaluationId: `fail-${i}` }));
            }
            yield* TestClock.adjust("30 seconds");
            yield* sink.record(decisionRecord({ evaluationId: "probe-fails" }));
            assert.strictEqual(calls().length, 6);
            yield* sink.record(decisionRecord({ evaluationId: "still-open" }));
            assert.strictEqual(calls().length, 6, "reopened: no write is attempted");
            yield* TestClock.adjust("30 seconds");
            yield* sink.record(decisionRecord({ evaluationId: "probe-2" }));
            assert.strictEqual(calls().length, 7, "a fresh probe is admitted");
            yield* sink.record(decisionRecord({ evaluationId: "closed" }));
            assert.strictEqual(calls().length, 8, "the probe succeeded, so the breaker closed");
          }).pipe(Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), trail)));
        }),
    );
  }

  it.effect("an adapter that interrupts itself is a write failure and trips the breaker", () =>
    Effect.gen(function* () {
      const { layer: trail, calls } = AuditTrailPortTest({ write: () => AuditPortReply.Interrupt() });
      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        for (let i = 0; i < 3; i++) yield* sink.record(decisionRecord({ evaluationId: `i-${i}` }));
        assert.strictEqual(calls().length, 2, "the third record is skipped: the breaker is open");
      }).pipe(
        Effect.provide(
          Layer.provideMerge(AuditDecisionSinkLive({ failureThreshold: 2 }), trail),
        ),
      );
    }));

  it.effect("a caller's interruption of a Closed-state write is not a store failure", () =>
    Effect.gen(function* () {
      const started = [yield* Latch.make(), yield* Latch.make()];
      const { layer: trail, calls } = AuditTrailPortTest({
        write: (_entry, call) => {
          const latch = started[call];
          return latch === undefined ? undefined : AuditPortReply.Latch({ latch });
        },
      });
      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        for (const [i, latch] of started.entries()) {
          const fiber = yield* Effect.forkChild(
            sink.record(decisionRecord({ evaluationId: `c-${i}` })),
          );
          yield* latch.await;
          yield* Fiber.interrupt(fiber);
        }
        yield* sink.record(decisionRecord({ evaluationId: "third" }));
        assert.strictEqual(calls().length, 3, "two caller interruptions did not trip the breaker");
      }).pipe(
        Effect.provide(
          Layer.provideMerge(AuditDecisionSinkLive({ failureThreshold: 2 }), trail),
        ),
      );
    }));
});

describe("AuditDecisionSinkLive — an encode refusal is observable", () => {

  it.effect("a refused record is logged with its refusal, path and evaluationId; no row is written", () =>
    Effect.gen(function* () {
      const { layer: trail, written } = AuditTrailPortTest();
      const { lines: logs, layer: logger } = collectingLogger();

      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(decisionRecord({ evaluationId: "poisoned", resource: { tags: new Set(["finance"]) } }));
      }).pipe(Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), Layer.mergeAll(trail, logger))));

      assert.strictEqual(written().length, 0);
      assert.strictEqual(logs.length, 1);
      assert.include(String(logs[0]?.message), "could not be encoded for the audit trail");
      assert.strictEqual(logs[0]?.annotations["qadi.refusal"], "Opaque");
      assert.strictEqual(logs[0]?.annotations["qadi.path"], "resource.tags");
      assert.strictEqual(logs[0]?.annotations["evaluationId"], "poisoned");
    }));

  it.effect("onRefused receives the refusal once and replaces the warning", () =>
    Effect.gen(function* () {
      const { layer: trail, written } = AuditTrailPortTest();
      const { lines: logs, layer: logger } = collectingLogger();
      const seen: Array<SinkRecordNotEncodable> = [];

      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(decisionRecord({ evaluationId: "poisoned", resource: { tags: new Set(["finance"]) } }));
      }).pipe(
        Effect.provide(
          Layer.provideMerge(AuditDecisionSinkLive({ onRefused: (r) => void seen.push(r) }), Layer.mergeAll(trail, logger)),
        ),
      );

      assert.strictEqual(written().length, 0);
      assert.strictEqual(logs.length, 0);
      assert.strictEqual(seen.length, 1);
      assert.strictEqual(seen[0]?.evaluationId, "poisoned");
      assert.strictEqual(seen[0]?.refusal._tag, "Opaque");
      const first = seen[0];
      assert.instanceOf(first, SinkRecordNotEncodable);
      if (first !== undefined) {
        assert.isFalse(Object.hasOwn(first, "reason"));
        assert.strictEqual(describeEncodeRefusal(first.refusal), "resource.tags: a Set has no JSON form");
      }
    }));

  it.effect("a throwing onRefused is logged, and the next healthy record is still written", () =>
    Effect.gen(function* () {
      const { layer: trail, written } = AuditTrailPortTest();
      const { lines: logs, layer: logger } = collectingLogger();

      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(decisionRecord({ evaluationId: "poisoned", resource: { tags: new Set(["finance"]) } }));
        yield* sink.record(decisionRecord({ evaluationId: "healthy" }));
      }).pipe(
        Effect.provide(
          Layer.provideMerge(
            AuditDecisionSinkLive({
              onRefused: () => {
                throw new Error("hook bug");
              },
            }),
            Layer.mergeAll(trail, logger),
          ),
        ),
      );

      assert.deepStrictEqual(written().map((e) => e.record.evaluationId), ["healthy"]);
      assert.strictEqual(logs.length, 1);
      assert.include(String(logs[0]?.message), "hook threw");
      assert.strictEqual(logs[0]?.annotations["evaluationId"], "poisoned");
    }));

  it.effect("a refusal with no path (EncodeFailed) logs an empty path and never the getter's text", () =>
    Effect.gen(function* () {
      const { layer: trail } = AuditTrailPortTest();
      const { lines: logs, layer: logger } = collectingLogger();
      const hostile = {
        get boom(): unknown {
          throw new Error("sentinel-getter-text");
        },
      };

      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(decisionRecord({ evaluationId: "hostile", resource: { nested: hostile } }));
      }).pipe(Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), Layer.mergeAll(trail, logger))));

      assert.strictEqual(logs.length, 1);
      assert.strictEqual(logs[0]?.annotations["qadi.refusal"], "EncodeFailed");
      assert.strictEqual(logs[0]?.annotations["qadi.path"], "");
      assert.notInclude(JSON.stringify([logs[0]?.message, logs[0]?.annotations]), "sentinel-getter-text");
    }));
});

describe("AuditDecisionSinkLive — an entry lost after a write failure is witnessed", () => {
  const failingStage = AuditStagingPortTest({
    stage: () => AuditPortReply.Fail({ cause: "staging offline" }),
  });

  it.effect("unwired, a failed write logs the drop with its evaluationId", () =>
    Effect.gen(function* () {
      const { layer: trail } = AuditTrailPortTest({
        write: () => AuditPortReply.Fail({ cause: "offline" }),
      });
      const { lines: logs, layer: logger } = collectingLogger();

      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(decisionRecord({ evaluationId: "lost-u" }));
      }).pipe(Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), Layer.mergeAll(trail, logger))));

      assert.strictEqual(logs.length, 1);
      assert.strictEqual(
        String(logs[0]?.message),
        "audit entry dropped: trail write failed and no staging port wired",
      );
      assert.strictEqual(logs[0]?.annotations["evaluationId"], "lost-u");
    }));

  it.effect("unwired, a write that dies is a loss too and logs the same drop", () =>
    Effect.gen(function* () {
      const { layer: trail } = AuditTrailPortTest({
        write: () => AuditPortReply.Die({ defect: new Error("trail bug") }),
      });
      const { lines: logs, layer: logger } = collectingLogger();

      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(decisionRecord({ evaluationId: "lost-d" }));
      }).pipe(Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), Layer.mergeAll(trail, logger))));

      assert.strictEqual(logs.length, 1);
      assert.strictEqual(
        String(logs[0]?.message),
        "audit entry dropped: trail write failed and no staging port wired",
      );
      assert.strictEqual(logs[0]?.annotations["evaluationId"], "lost-d");
    }));

  it.effect("wired, a failed stage then a failed write logs the drop", () =>
    Effect.gen(function* () {
      const { layer: trail } = AuditTrailPortTest({
        write: () => AuditPortReply.Fail({ cause: "offline" }),
      });
      const { lines: logs, layer: logger } = collectingLogger();

      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(decisionRecord({ evaluationId: "lost-w" }));
      }).pipe(
        Effect.provide(
          Layer.provideMerge(AuditDecisionSinkLive(), Layer.mergeAll(trail, failingStage.layer, logger)),
        ),
      );

      assert.strictEqual(logs.length, 1);
      assert.strictEqual(
        String(logs[0]?.message),
        "audit entry dropped: trail write failed and staging failed",
      );
      assert.strictEqual(logs[0]?.annotations["evaluationId"], "lost-w");
    }));

  it.effect("wired, a staged entry whose write fails is not reported as dropped", () =>
    Effect.gen(function* () {
      const { layer: trail } = AuditTrailPortTest({
        write: () => AuditPortReply.Fail({ cause: "offline" }),
      });
      const { layer: staging, staged } = AuditStagingPortTest();
      const { lines: logs, layer: logger } = collectingLogger();

      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(decisionRecord({ evaluationId: "kept" }));
      }).pipe(
        Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), Layer.mergeAll(trail, staging, logger))),
      );

      assert.strictEqual(staged().length, 1);
      assert.isFalse(logs.some((l) => String(l.message).includes("dropped")));
    }));
});

describe("AuditDecisionSinkLive — onOutcome and the record span", () => {

  it.effect("onOutcome receives each record's outcome once, after its report", () =>
    Effect.gen(function* () {
      const { layer: trail } = AuditTrailPortTest();
      const seen: Array<AuditWriteOutcome> = [];

      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(decisionRecord({ evaluationId: "a" }));
        yield* sink.record(decisionRecord({ evaluationId: "b", resource: { tags: new Set(["x"]) } }));
      }).pipe(
        Effect.provide(
          Layer.provideMerge(AuditDecisionSinkLive({ onOutcome: (o) => void seen.push(o) }), trail),
        ),
      );

      assert.deepStrictEqual(
        seen.map((o) => o._tag),
        ["Written", "Refused"],
      );
    }));

  it.effect("onRefused replaces the warning but onOutcome still sees the refusal", () =>
    Effect.gen(function* () {
      const { layer: trail } = AuditTrailPortTest();
      const refusals: Array<SinkRecordNotEncodable> = [];
      const seen: Array<AuditWriteOutcome> = [];

      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(decisionRecord({ evaluationId: "p", resource: { tags: new Set(["x"]) } }));
      }).pipe(
        Effect.provide(
          Layer.provideMerge(
            AuditDecisionSinkLive({ onRefused: (r) => void refusals.push(r), onOutcome: (o) => void seen.push(o) }),
            trail,
          ),
        ),
      );

      assert.strictEqual(refusals.length, 1);
      assert.strictEqual(seen.length, 1);
      assert.strictEqual(seen[0]?._tag, "Refused");
    }));

  it.effect("a lost entry reaches onOutcome as Lost, carrying the entry", () =>
    Effect.gen(function* () {
      const { layer: trail } = AuditTrailPortTest({
        write: () => AuditPortReply.Fail({ cause: "offline" }),
      });
      const seen: Array<AuditWriteOutcome> = [];

      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(decisionRecord({ evaluationId: "gone" }));
      }).pipe(
        Effect.provide(
          Layer.provideMerge(AuditDecisionSinkLive({ onOutcome: (o) => void seen.push(o) }), trail),
        ),
      );

      const [outcome] = seen;
      assert.isDefined(outcome);
      if (outcome === undefined || outcome._tag === "Refused") return assert.fail("expected a non-refused outcome");
      assert.strictEqual(durabilityOf(outcome), "Lost");
      assert.strictEqual(outcome.entry.record.evaluationId, "gone");
    }));

  it.effect("a throwing onOutcome is logged, and the next record is still written", () =>
    Effect.gen(function* () {
      const { layer: trail, written } = AuditTrailPortTest();
      const { lines: logs, layer: logger } = collectingLogger();
      let calls = 0;

      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(decisionRecord({ evaluationId: "first" }));
        yield* sink.record(decisionRecord({ evaluationId: "second" }));
      }).pipe(
        Effect.provide(
          Layer.provideMerge(
            AuditDecisionSinkLive({
              onOutcome: () => {
                calls += 1;
                throw new Error("hook bug");
              },
            }),
            Layer.mergeAll(trail, logger),
          ),
        ),
      );

      assert.strictEqual(calls, 2);
      assert.strictEqual(written().length, 2);
      assert.strictEqual(logs.length, 2);
      assert.strictEqual(String(logs[0]?.message), "qadi/audit: an onOutcome hook threw");
      assert.strictEqual(logs[0]?.annotations["evaluationId"], "first");
      assert.include(String(logs[0]?.annotations["qadi.cause"]), "hook bug");
    }));

  it.effect("record has a span carrying the outcome path and its durability", () =>
    Effect.gen(function* () {
      const { layer: trail } = AuditTrailPortTest({
        write: () => AuditPortReply.Fail({ cause: "offline" }),
      });
      const spans: Array<Tracer.Span> = [];
      const tracer = Layer.succeed(
        Tracer.Tracer,
        Tracer.make({
          span: (options) => {
            const span = new Tracer.NativeSpan(options);
            spans.push(span);
            return span;
          },
        }),
      );

      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(decisionRecord({ evaluationId: "traced" }));
      }).pipe(Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), Layer.mergeAll(trail, tracer))));

      const span = spans.find((s) => s.name === "qadi.audit.record");
      assert.isDefined(span);
      assert.strictEqual(span?.attributes.get("qadi.audit.outcome"), "WriteFailed.NotWired");
      assert.strictEqual(span?.attributes.get("qadi.audit.durability"), "Lost");
    }));
});

describe("AuditDecisionSinkLive names itself (ARCH-93)", () => {
  it.effect("AuditDecisionSinkLive names itself", () =>
    Effect.gen(function* () {
      const { layer: trail } = AuditTrailPortTest();
      yield* Effect.gen(function* () {
        assert.propertyVal(yield* DecisionSink, "name", "AuditDecisionSinkLive");
      }).pipe(Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), trail)));
    }));
});

describe("an audit row of a deny that could not be established (ADR-QD-214)", () => {
  /** A member table whose deny row asks a relationship no resolver is wired for. */
  const memberTable = rules([denyWhen(hasRelationship("blocked")), permitWhen(hasRole("member"))], {
    combining: "DenyOverrides",
  });

  it.effect("is written as version 3 with the mark, and read back with it", () =>
    Effect.gen(function* () {
      const { layer: trail, written } = AuditTrailPortTest();

      yield* evaluate(memberTable, { resource: { id: "r1" } }).pipe(
        Effect.provide(
          Layer.provideMerge(AuditDecisionSinkLive(), Layer.mergeAll(trail, qadiTestLayer(subjectWith({ roles: ["member"] })))),
        ),
      );

      const entry = written()[0];
      assert.isDefined(entry);
      const text = JSON.stringify(entry?.record);
      assert.include(text, '"version":3');
      assert.include(text, '"undetermined":true');

      const read = decodeAuditEntry({ record: entry?.record, sequenceNumber: 1 });
      assert.isTrue(Result.isSuccess(read));
      if (Result.isFailure(read)) return;
      const outcome = read.success.record._tag === "Decision" ? read.success.record.outcome : undefined;
      assert.strictEqual(outcome?._tag, "Decided");
      if (outcome?._tag !== "Decided") return;
      assert.strictEqual(outcome.decision._tag, "Deny");
      assert.strictEqual(outcome.decision.trace.undetermined, true);
      assert.strictEqual(outcome.decision.trace.reason, "rules[0] could not be established");
    }));
});

describe("the stage and commit breakers (ADR-QD-219)", () => {
  const stageFails = AuditPortReply.Fail({ cause: "stage offline" });
  const writeFails = AuditPortReply.Fail({ cause: "write offline" });
  const commitFails = AuditPortReply.Fail({ cause: "commit offline" });
  const record = (evaluationId: string) => decisionRecord({ evaluationId });
  const pathsOf = (outcomes: ReadonlyArray<AuditWriteOutcome>): ReadonlyArray<string> =>
    outcomes.map((o) => (o._tag === "Refused" ? o._tag : `${o._tag}/${o.staging._tag}`));

  /** The sink over scripted ports (`staging` absent: not wired), collecting each outcome it reports. */
  const sinkOver = (
    trail: ReturnType<typeof AuditTrailPortTest>,
    staging: ReturnType<typeof AuditStagingPortTest> | undefined,
    options: AuditDecisionSinkOptions,
  ) => {
    const outcomes: Array<AuditWriteOutcome> = [];
    const layer = Layer.provideMerge(
      AuditDecisionSinkLive({ ...options, onOutcome: (o) => void outcomes.push(o) }),
      staging === undefined ? trail.layer : Layer.mergeAll(trail.layer, staging.layer),
    );
    return { outcomes, layer };
  };

  /** Stage call 0 fails and opens the stage breaker at once; call 1 is held (the probe); later calls succeed. */
  const probeScript = (held: Latch.Latch) => (_entry: unknown, call: number) =>
    call === 0 ? stageFails : call === 1 ? AuditPortReply.Latch({ latch: held }) : undefined;

  /** Commit call 0 fails and opens the commit breaker at once; call 1 is held (the probe); later calls succeed. */
  const commitProbeScript = (held: Latch.Latch) => (_handle: unknown, _entry: unknown, call: number) =>
    call === 0 ? commitFails : call === 1 ? AuditPortReply.Latch({ latch: held }) : undefined;

  const opened = (frequency: Metric.FrequencyState): number => frequency.occurrences.get("Open") ?? 0;

  it.effect(
    "interrupting a record while its stage is the stage probe releases the claim, and the next window's record is the probe",
    () =>
      Effect.gen(function* () {
        const held = yield* Latch.make();
        const trail = AuditTrailPortTest();
        const staging = AuditStagingPortTest({ stage: probeScript(held) });
        const { outcomes, layer } = sinkOver(trail, staging, { failureThreshold: 1, resetTimeoutMs: 1000 });
        yield* Effect.gen(function* () {
          const sink = yield* DecisionSink;
          yield* sink.record(record("opens"));
          yield* TestClock.adjust("1 second");
          const probe = yield* Effect.forkChild(sink.record(record("probe")));
          yield* held.await;
          yield* Fiber.interrupt(probe);
          // The release reopened the stage breaker at this instant (BEH-QD-251), so a record at once is shed.
          yield* sink.record(record("at-once"));
          yield* TestClock.adjust("1 second");
          yield* sink.record(record("next-window"));
        }).pipe(Effect.provide(layer));
        assert.deepStrictEqual(pathsOf(outcomes), [
          "Written/StageFailed",
          "Interrupted/StageUnanswered",
          "Written/StageShed",
          "Written/Committed",
        ]);
        assert.strictEqual(staging.stageCalls().length, 3);
      }),
  );

  it.effect("while one record's stage is the stage probe, a concurrent record's stage is shed", () =>
    Effect.gen(function* () {
      const held = yield* Latch.make();
      const trail = AuditTrailPortTest();
      const staging = AuditStagingPortTest({ stage: probeScript(held) });
      const { outcomes, layer } = sinkOver(trail, staging, { failureThreshold: 1, resetTimeoutMs: 1000 });
      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(record("opens"));
        yield* TestClock.adjust("1 second");
        const probe = yield* Effect.forkChild(sink.record(record("probe")));
        yield* held.await;
        yield* sink.record(record("concurrent"));
        yield* Fiber.interrupt(probe);
      }).pipe(Effect.provide(layer));
      assert.deepStrictEqual(pathsOf(outcomes), ["Written/StageFailed", "Written/StageShed", "Interrupted/StageUnanswered"]);
      assert.strictEqual(staging.stageCalls().length, 2, "the concurrent record never reached the store");
    }));

  it.effect("the stage breaker opens at failureThreshold stage failures, not one before", () =>
    Effect.gen(function* () {
      const trail = AuditTrailPortTest();
      const staging = AuditStagingPortTest({ stage: () => stageFails });
      const { outcomes, layer } = sinkOver(trail, staging, { failureThreshold: 2 });
      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        for (const id of ["a", "b", "c"]) yield* sink.record(record(id));
      }).pipe(Effect.provide(layer));
      assert.deepStrictEqual(pathsOf(outcomes), ["Written/StageFailed", "Written/StageFailed", "Written/StageShed"]);
      assert.strictEqual(staging.stageCalls().length, 2);
    }));

  it.effect("a record at the stage breaker's reset is its probe; one a millisecond before is shed", () =>
    Effect.gen(function* () {
      const trail = AuditTrailPortTest();
      const staging = AuditStagingPortTest({ stage: (_entry, call) => (call === 0 ? stageFails : undefined) });
      const { outcomes, layer } = sinkOver(trail, staging, { failureThreshold: 1, resetTimeoutMs: 1000 });
      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(record("opens"));
        yield* TestClock.adjust("999 millis");
        yield* sink.record(record("just-before"));
        yield* TestClock.adjust("1 millis");
        yield* sink.record(record("at-reset"));
      }).pipe(Effect.provide(layer));
      assert.deepStrictEqual(pathsOf(outcomes), ["Written/StageFailed", "Written/StageShed", "Written/Committed"]);
    }));

  it.effect(
    "the commit breaker opens at failureThreshold commit failures, a stage success between them resetting nothing",
    () =>
      Effect.gen(function* () {
        const trail = AuditTrailPortTest();
        const staging = AuditStagingPortTest({ commit: () => commitFails });
        const { outcomes, layer } = sinkOver(trail, staging, { failureThreshold: 2 });
        yield* Effect.gen(function* () {
          const sink = yield* DecisionSink;
          for (const id of ["a", "b", "c"]) yield* sink.record(record(id));
        }).pipe(Effect.provide(layer));
        // Each record's stage succeeds between the two commit failures, and the commit breaker is not the stage's,
        // so the second failure still opens it.
        assert.deepStrictEqual(
          pathsOf(outcomes),
          ["Written/CommitFailed", "Written/CommitFailed", "Written/CommitShed"],
          "a stage success reset the commit breaker",
        );
        assert.strictEqual(staging.stageCalls().length, 3);
        assert.strictEqual(staging.commitCalls().length, 2);
      }),
  );

  it.effect("a record at the commit breaker's reset is its probe; one a millisecond before is shed", () =>
    Effect.gen(function* () {
      const trail = AuditTrailPortTest();
      const staging = AuditStagingPortTest({ commit: (_handle, _entry, call) => (call === 0 ? commitFails : undefined) });
      const { outcomes, layer } = sinkOver(trail, staging, { failureThreshold: 1, resetTimeoutMs: 1000 });
      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(record("opens"));
        yield* TestClock.adjust("999 millis");
        yield* sink.record(record("just-before"));
        yield* TestClock.adjust("1 millis");
        yield* sink.record(record("at-reset"));
      }).pipe(Effect.provide(layer));
      assert.deepStrictEqual(pathsOf(outcomes), ["Written/CommitFailed", "Written/CommitShed", "Written/Committed"]);
    }));

  it.effect(
    "interrupting a record while its commit is the commit probe releases the claim, and the next window's record is the probe",
    () =>
      Effect.gen(function* () {
        const held = yield* Latch.make();
        const trail = AuditTrailPortTest();
        const staging = AuditStagingPortTest({ commit: commitProbeScript(held) });
        const { outcomes, layer } = sinkOver(trail, staging, { failureThreshold: 1, resetTimeoutMs: 1000 });
        yield* Effect.gen(function* () {
          const sink = yield* DecisionSink;
          yield* sink.record(record("opens"));
          yield* TestClock.adjust("1 second");
          const probe = yield* Effect.forkChild(sink.record(record("probe")));
          yield* held.await;
          yield* Fiber.interrupt(probe);
          // The release reopened the commit breaker at this instant (BEH-QD-251), so a record at once is shed.
          yield* sink.record(record("at-once"));
          yield* TestClock.adjust("1 second");
          yield* sink.record(record("next-window"));
        }).pipe(Effect.provide(layer));
        assert.deepStrictEqual(pathsOf(outcomes), [
          "Written/CommitFailed",
          "Written/CommitInterrupted",
          "Written/CommitShed",
          "Written/Committed",
        ]);
        assert.strictEqual(staging.commitCalls().length, 3);
        assert.strictEqual(trail.written().length, 4);
      }),
  );

  it.effect("while one record's commit is the commit probe, a concurrent record's commit is shed", () =>
    Effect.gen(function* () {
      const held = yield* Latch.make();
      const trail = AuditTrailPortTest();
      const staging = AuditStagingPortTest({ commit: commitProbeScript(held) });
      const { outcomes, layer } = sinkOver(trail, staging, { failureThreshold: 1, resetTimeoutMs: 1000 });
      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(record("opens"));
        yield* TestClock.adjust("1 second");
        const probe = yield* Effect.forkChild(sink.record(record("probe")));
        yield* held.await;
        yield* sink.record(record("concurrent"));
        yield* Fiber.interrupt(probe);
      }).pipe(Effect.provide(layer));
      assert.deepStrictEqual(pathsOf(outcomes), ["Written/CommitFailed", "Written/CommitShed", "Written/CommitInterrupted"]);
      assert.strictEqual(staging.commitCalls().length, 2, "the concurrent record's commit never reached the store");
    }));

  it.effect("the three breakers move independently, each on its own metric", () =>
    Effect.gen(function* () {
      const scene = (
        stage: AuditPortReply | undefined,
        write: AuditPortReply | undefined,
        commit: AuditPortReply | undefined,
      ) =>
        Effect.gen(function* () {
          const trail = AuditTrailPortTest({ write: (_entry, call) => (call === 0 ? write : undefined) });
          const staging = AuditStagingPortTest({
            stage: (_entry, call) => (call === 0 ? stage : undefined),
            commit: (_handle, _entry, call) => (call === 0 ? commit : undefined),
          });
          const { outcomes, layer } = sinkOver(trail, staging, { failureThreshold: 1 });
          const transitions = yield* isolatedMetrics(
            Effect.gen(function* () {
              const sink = yield* DecisionSink;
              yield* sink.record(record("first"));
              yield* sink.record(record("second"));
              return {
                trail: opened(yield* Metric.value(trailBreakerTransitionsTotal)),
                stage: opened(yield* Metric.value(stageBreakerTransitionsTotal)),
                commit: opened(yield* Metric.value(commitBreakerTransitionsTotal)),
              };
            }).pipe(Effect.provide(layer)),
          );
          return { paths: pathsOf(outcomes), transitions, rows: trail.written().length };
        });

      const stageOnly = yield* scene(stageFails, undefined, undefined);
      assert.deepStrictEqual(stageOnly.paths, ["Written/StageFailed", "Written/StageShed"]);
      assert.deepStrictEqual(stageOnly.transitions, { trail: 0, stage: 1, commit: 0 });
      assert.strictEqual(stageOnly.rows, 2, "the closed trail breaker kept writing");

      const trailOnly = yield* scene(undefined, writeFails, undefined);
      assert.deepStrictEqual(trailOnly.paths, ["WriteFailed/Staged", "Skipped/Staged"]);
      assert.deepStrictEqual(trailOnly.transitions, { trail: 1, stage: 0, commit: 0 });

      const both = yield* scene(stageFails, writeFails, undefined);
      assert.deepStrictEqual(both.paths, ["WriteFailed/StageFailed", "Skipped/StageShed"]);
      assert.deepStrictEqual(both.transitions, { trail: 1, stage: 1, commit: 0 });

      const commitOnly = yield* scene(undefined, undefined, commitFails);
      assert.deepStrictEqual(commitOnly.paths, ["Written/CommitFailed", "Written/CommitShed"]);
      assert.deepStrictEqual(
        commitOnly.transitions,
        { trail: 0, stage: 0, commit: 1 },
        "a stage success did not reset the commit breaker",
      );
      assert.strictEqual(commitOnly.rows, 2);
    }));

  it.effect("a record stages, then writes, then commits", () =>
    Effect.gen(function* () {
      const calls: Array<string> = [];
      const scripts = (writeAnswer: AuditPortReply | undefined) => ({
        trail: AuditTrailPortTest({
          write: () => {
            calls.push("write");
            return writeAnswer;
          },
        }),
        staging: AuditStagingPortTest({
          stage: () => {
            calls.push("stage");
            return undefined;
          },
          commit: () => {
            calls.push("commit");
            return undefined;
          },
        }),
      });

      const healthy = scripts(undefined);
      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(record("one"));
      }).pipe(Effect.provide(sinkOver(healthy.trail, healthy.staging, {}).layer));
      assert.deepStrictEqual(calls, ["stage", "write", "commit"]);

      calls.length = 0;
      const failing = scripts(writeFails);
      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(record("fails"));
        calls.length = 0;
        yield* sink.record(record("skipped"));
      }).pipe(Effect.provide(sinkOver(failing.trail, failing.staging, { failureThreshold: 1 }).layer));
      assert.deepStrictEqual(calls, ["stage"], "with the trail breaker open it stages only");
    }));

  it.effect("with no staging port, neither the stage nor the commit breaker exists", () =>
    Effect.gen(function* () {
      const trail = AuditTrailPortTest({ write: () => writeFails });
      const { outcomes, layer } = sinkOver(trail, undefined, { failureThreshold: 1 });
      const { stage, commit } = yield* isolatedMetrics(
        Effect.gen(function* () {
          const sink = yield* DecisionSink;
          yield* sink.record(record("fails"));
          yield* sink.record(record("skipped"));
          return {
            stage: yield* Metric.value(stageBreakerTransitionsTotal),
            commit: yield* Metric.value(commitBreakerTransitionsTotal),
          };
        }).pipe(Effect.provide(layer)),
      );
      assert.deepStrictEqual(pathsOf(outcomes), ["WriteFailed/NotWired", "Skipped/NotWired"]);
      assert.deepStrictEqual(
        [...stage.occurrences.values(), ...commit.occurrences.values()].filter((n) => n !== 0),
        [],
      );
    }));

  it.effect("a record's commit takes its permit after the trail permit is released", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];
      const { outcomes, layer } = sinkOver(AuditTrailPortTest(), AuditStagingPortTest(), {});
      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(record("nested"));
      }).pipe(Effect.provide(Layer.merge(layer, collectingTracer(spans))));
      assert.deepStrictEqual(pathsOf(outcomes), ["Written/Committed"]);
      const recordSpan = spans.find((s) => s.name === "qadi.audit.record");
      assert.isDefined(recordSpan);
      const permits = spans.filter((s) => s.name === "qadi.audit.circuitBreaker.withPermit");
      assert.strictEqual(permits.length, 3);
      // With the commit inside the trail permit, the commit's span was a child of the trail's, and the trail's
      // span covered the staging store's latency.
      assert.deepStrictEqual(
        permits.map((p) => Option.map(p.parent, (parent) => parent.spanId)),
        permits.map(() => Option.some(recordSpan?.spanId)),
        "a permit span was nested in another permit",
      );
    }));
});
