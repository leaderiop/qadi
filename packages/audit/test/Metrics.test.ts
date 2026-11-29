import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Metric from "effect/Metric";
import * as TestClock from "effect/testing/TestClock";
import { DecisionSink } from "@qadi/core";
import { isolatedMetrics } from "@qadi/testing";
import { AuditDecisionSinkLive } from "../src/AuditDecisionSinkLive.ts";
import { LOST_COUNTERS, STAGING_COUNTERS, WRITES_COUNTERS } from "../src/AuditWriteReport.ts";
import {
  commitBreakerTransitionsTotal,
  stageBreakerTransitionsTotal,
  trailBreakerTransitionsTotal,
} from "../src/CircuitBreaker.ts";
import { AuditTrailPortTest } from "../src/AuditTrailPortTest.ts";
import { AuditPortReply } from "../src/AuditPortReply.ts";
import { AuditStagingPortTest } from "../src/AuditStagingPortTest.ts";
import { driveExit } from "./driveExit.ts";
import type { ExitSpec } from "./driveExit.ts";
import { decisionRecord } from "./helpers.ts";

describe("qadi_audit_writes_total", () => {
  it.effect("carries its documented description", () =>
    Effect.gen(function* () {
      // The registry key is `type:id:description:attributes`; each tagged series
      // carries the base counter's id, type and description (ADR-QD-123).
      for (const series of Object.values(WRITES_COUNTERS)) {
        assert.strictEqual(series.id, "qadi_audit_writes_total");
        assert.strictEqual(series.type, "Counter");
        assert.strictEqual(series.description, "SinkRecords the audit pipeline received, tagged by outcome.");
      }
      // And a record is counted under exactly the series of what became of it.
      const { layer: trail } = AuditTrailPortTest();
      const written = yield* isolatedMetrics(
        Effect.gen(function* () {
          const sink = yield* DecisionSink;
          yield* sink.record(decisionRecord());
          return yield* Metric.value(WRITES_COUNTERS.written);
        }).pipe(Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), trail))),
      );
      assert.strictEqual(written.count, 1);
    }));
});

describe("qadi_audit_circuit_breaker_transitions_total", () => {
  // Issue #107: the `0 = Closed, 1 = HalfOpen, 2 = Open` gauge this describe
  // block used to assert on is gone, replaced by this one tagged frequency
  // (`CircuitBreaker.ts`'s own doc comment on `trailBreakerTransitionsTotal` explains the
  // trade). "Current state" is still checked below, through
  // `AuditDecisionSinkLive`'s own `breaker.status` read where a test needs
  // it — the channel that trade-off comment says is the right one for that
  // question, not a metrics-registry snapshot.

  it.effect("tripping to Open counts exactly one transition to 'Open'", () =>
    Effect.gen(function* () {
      const { layer: trail } = AuditTrailPortTest({
        write: () => AuditPortReply.Fail({ cause: "offline" }),
      });

      const transitions = yield* isolatedMetrics(
        Effect.gen(function* () {
          const sink = yield* DecisionSink;
          for (let i = 0; i < 5; i++) yield* sink.record(decisionRecord({ evaluationId: `e-${i}` }));
          return yield* Metric.value(trailBreakerTransitionsTotal);
        }).pipe(Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), trail))),
      );

      assert.strictEqual(transitions.occurrences.get("Open"), 1);
    }));

  it.effect(
    "the breaker also trips on a write defect, not just a typed AuditWriteError (ticket #47)",
    () =>
      Effect.gen(function* () {
        // Every write dies rather than failing with the port's own typed
        // error — before ticket #47, `Effect.result` around `trailPort.write`
        // let this unwind past `breaker.recordFailure` entirely, so the
        // breaker would never trip no matter how unhealthy the store was.
        const { layer: brokenTrail } = AuditTrailPortTest({
          write: () => AuditPortReply.Die({ defect: new Error("caller's trail store bug") }),
        });

        const transitions = yield* isolatedMetrics(
          Effect.gen(function* () {
            const sink = yield* DecisionSink;
            for (let i = 0; i < 5; i++) yield* sink.record(decisionRecord({ evaluationId: `e-${i}` }));
            return yield* Metric.value(trailBreakerTransitionsTotal);
          }).pipe(Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), brokenTrail))),
        );

        assert.strictEqual(transitions.occurrences.get("Open"), 1);
      }),
  );

  it.effect("carries its documented description, and every status is pre-registered at zero", () =>
    Effect.gen(function* () {
      // A single trip to Open is what materializes the metric in this test's
      // isolated registry at all — `Metric.update` is what registers a metric
      // Effect's own registry, not merely being defined at module scope, so a
      // breaker that never transitions (the sibling test below) never
      // populates this frequency's entry either. Once materialized,
      // `preregisteredWords` is what puts `Closed`/`HalfOpen` in the snapshot
      // at zero alongside the one word that actually fired.
      const { layer: trail } = AuditTrailPortTest({
        write: () => AuditPortReply.Fail({ cause: "offline" }),
      });

      const transitions = yield* isolatedMetrics(
        Effect.gen(function* () {
          const sink = yield* DecisionSink;
          for (let i = 0; i < 5; i++) yield* sink.record(decisionRecord({ evaluationId: `e-${i}` }));
          return yield* Metric.value(trailBreakerTransitionsTotal);
        }).pipe(Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), trail))),
      );

      assert.strictEqual(trailBreakerTransitionsTotal.id, "qadi_audit_circuit_breaker_transitions_total");
      assert.strictEqual(trailBreakerTransitionsTotal.type, "Frequency");
      assert.strictEqual(
        trailBreakerTransitionsTotal.description,
        "Circuit breaker state transitions, by the state transitioned to.",
      );
      assert.deepStrictEqual(
        [...transitions.occurrences.entries()].sort(([a], [b]) => a.localeCompare(b)),
        [
          ["Closed", 0],
          ["HalfOpen", 0],
          ["Open", 1],
        ],
      );
    }));

  it("the stage breaker's transitions metric is declared once, with its own id", () => {
    assert.strictEqual(
      stageBreakerTransitionsTotal.id,
      "qadi_audit_stage_circuit_breaker_transitions_total",
    );
    assert.strictEqual(stageBreakerTransitionsTotal.type, "Frequency");
    assert.strictEqual(
      stageBreakerTransitionsTotal.description,
      "Stage circuit breaker state transitions, by the state transitioned to.",
    );
  });

  it("the commit breaker's transitions metric is declared once, with its own id", () => {
    assert.strictEqual(
      commitBreakerTransitionsTotal.id,
      "qadi_audit_commit_circuit_breaker_transitions_total",
    );
    assert.strictEqual(commitBreakerTransitionsTotal.type, "Frequency");
    assert.strictEqual(
      commitBreakerTransitionsTotal.description,
      "Commit circuit breaker state transitions, by the state transitioned to.",
    );
  });

  it.effect("closing from half-open counts a transition to 'HalfOpen' and one to 'Closed'", () =>
    Effect.gen(function* () {
      // Only the first five writes fail — the recovery write must succeed,
      // or the breaker reopens instead of closing.
      const { layer: trail } = AuditTrailPortTest({
        write: (entry) =>
          entry.record.evaluationId.startsWith("fail-") ? AuditPortReply.Fail({ cause: "offline" }) : undefined,
      });

      const transitions = yield* isolatedMetrics(
        Effect.gen(function* () {
          const sink = yield* DecisionSink;
          for (let i = 0; i < 5; i++) yield* sink.record(decisionRecord({ evaluationId: `fail-${i}` }));
          yield* TestClock.adjust("30 seconds");
          // A status read transitions Open -> HalfOpen; the next successful
          // write then closes it.
          yield* sink.record(decisionRecord({ evaluationId: "recovers" }));
          return yield* Metric.value(trailBreakerTransitionsTotal);
        }).pipe(Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), trail))),
      );

      assert.strictEqual(transitions.occurrences.get("HalfOpen"), 1);
      assert.strictEqual(transitions.occurrences.get("Closed"), 1);
    }));

  it.effect("a success on an already-closed breaker announces no transition at all", () =>
    Effect.gen(function* () {
      const { layer: trail } = AuditTrailPortTest();

      const transitions = yield* isolatedMetrics(
        Effect.gen(function* () {
          const sink = yield* DecisionSink;
          yield* sink.record(decisionRecord());
          return yield* Metric.value(trailBreakerTransitionsTotal);
        }).pipe(Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), trail))),
      );

      // `announceTransition` never ran at all, so every word is still at its
      // preregistered zero. See the "documented description" test above for the
      // case where one fired.
      assert.deepStrictEqual(
        [...transitions.occurrences.values()].filter((n) => n !== 0),
        [],
      );
    }));
});

describe("qadi_audit_staging_total", () => {
  it.effect("carries its documented description", () =>
    Effect.gen(function* () {
      const { layer: trail } = AuditTrailPortTest();
      const { layer: staging } = AuditStagingPortTest();
      for (const series of Object.values(STAGING_COUNTERS)) {
        assert.strictEqual(series.id, "qadi_audit_staging_total");
        assert.strictEqual(series.type, "Counter");
        assert.strictEqual(series.description, "AuditStagingPort.stage attempts, tagged by outcome.");
      }
      const staged = yield* isolatedMetrics(
        Effect.gen(function* () {
          const sink = yield* DecisionSink;
          yield* sink.record(decisionRecord());
          return yield* Metric.value(STAGING_COUNTERS.staged);
        }).pipe(Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), Layer.mergeAll(trail, staging)))),
      );
      assert.strictEqual(staged.count, 1);
    }));
});

describe("qadi_audit_entries_lost_total", () => {
  it.effect("carries its documented description", () =>
    Effect.gen(function* () {
      const { layer: trail } = AuditTrailPortTest({
        write: () => AuditPortReply.Fail({ cause: "offline" }),
      });
      for (const series of [
        LOST_COUNTERS.write_failed.not_wired,
        LOST_COUNTERS.write_failed.failed,
        LOST_COUNTERS.skipped_open.not_wired,
        LOST_COUNTERS.skipped_open.failed,
      ]) {
        assert.strictEqual(series.id, "qadi_audit_entries_lost_total");
        assert.strictEqual(series.type, "Counter");
        assert.strictEqual(series.description, "Audit entries in neither the trail nor staging, by what failed.");
      }
      const lost = yield* isolatedMetrics(
        Effect.gen(function* () {
          const sink = yield* DecisionSink;
          yield* sink.record(decisionRecord());
          return yield* Metric.value(LOST_COUNTERS.write_failed.not_wired);
        }).pipe(Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), trail))),
      );
      assert.strictEqual(lost.count, 1);
    }));

  const ok = AuditPortReply.Ok();
  const writeFails = AuditPortReply.Fail({ cause: "offline" });
  const stageFails = AuditPortReply.Fail({ cause: "stage offline" });
  const hangs = AuditPortReply.Never();
  const base: ExitSpec = { wired: false, open: false, encode: "ok", stage: ok, write: ok, commit: ok, shed: "none" };
  const cases: ReadonlyArray<{ readonly name: string; readonly spec: ExitSpec; readonly labels: ReadonlyArray<string> }> = [
    { name: "unwired, write failed", spec: { ...base, write: writeFails }, labels: ["write_failed/not_wired"] },
    { name: "unwired, write never settled", spec: { ...base, write: hangs }, labels: ["write_failed/not_wired"] },
    { name: "unwired, breaker open", spec: { ...base, open: true }, labels: ["skipped_open/not_wired"] },
    {
      name: "wired, stage and write failed",
      spec: { ...base, wired: true, stage: stageFails, write: writeFails },
      labels: ["write_failed/failed"],
    },
    {
      name: "wired, stage never settled and write failed",
      spec: { ...base, wired: true, stage: hangs, write: writeFails },
      labels: ["write_failed/failed"],
    },
    {
      name: "wired, breaker open, stage failed",
      spec: { ...base, wired: true, open: true, stage: stageFails },
      labels: ["skipped_open/failed"],
    },
    { name: "wired, staged, write failed (recoverable)", spec: { ...base, wired: true, write: writeFails }, labels: [] },
    { name: "wired, staged, write never settled (recoverable)", spec: { ...base, wired: true, write: hangs }, labels: [] },
    { name: "wired, breaker open, staged (recoverable)", spec: { ...base, wired: true, open: true }, labels: [] },
    { name: "written (never lost)", spec: base, labels: [] },
    { name: "written, commit never settled (never lost)", spec: { ...base, wired: true, commit: hangs }, labels: [] },
  ];
  for (const c of cases) {
    it.effect(`${c.name}: moves ${c.labels.length === 0 ? "nothing" : c.labels.join(", ")}`, () =>
      driveExit(c.spec).pipe(Effect.map((observed) => assert.deepStrictEqual(observed.lostLabels, c.labels))),
    );
  }
});
