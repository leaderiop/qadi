/**
 * Drives `AuditDecisionSinkLive` through one exit of `record` with scripted
 * ports and reports what the target record did — the ARCH-35 harness that ties
 * what the pipeline emits to what `describeAuditWriteOutcome` says it should.
 */
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Latch from "effect/Latch";
import * as Layer from "effect/Layer";
import * as Metric from "effect/Metric";
import * as Record from "effect/Record";
import * as TestClock from "effect/testing/TestClock";
import { DecisionSink } from "@qadi/core";
import type { DecisionSinkShape, SinkRecord } from "@qadi/core";
import { collectingLogger, isolatedMetrics } from "@qadi/testing";
import { AuditDecisionSinkLive } from "../src/AuditDecisionSinkLive.ts";
import type { AuditEntry } from "../src/AuditEntry.ts";
import { AuditPortReply } from "../src/AuditPortReply.ts";
import { AuditStagingPortTest } from "../src/AuditStagingPortTest.ts";
import { AuditTrailPortTest } from "../src/AuditTrailPortTest.ts";
import type { AuditWriteOutcome } from "../src/AuditWriteOutcome.ts";
import { LOST_COUNTERS, STAGING_COUNTERS, WRITES_COUNTERS } from "../src/AuditWriteReport.ts";
import type { InvalidAuditSinkOption } from "../src/InvalidAuditSinkOption.ts";
import type { StagingLabel, WritesLabel } from "../src/AuditWriteReport.ts";
import { decisionRecord } from "./helpers.ts";

/** One exit of `record`, described by how each port answers the target record. */
export interface ExitSpec {
  readonly wired: boolean;
  /** The breaker is Open when the target arrives: a first record has already tripped it. */
  readonly open: boolean;
  readonly encode: "ok" | "refused";
  readonly stage: AuditPortReply;
  readonly write: AuditPortReply;
  readonly commit: AuditPortReply;
  /**
   * The staging breaker's state around the target. `stage`: it is open when the target arrives, a
   * record whose stage failed having opened it. `commit`: it opens while the target's write runs, so
   * the target's commit is shed.
   */
  readonly shed: "none" | "stage" | "commit";
}

/** The harness's own deadline, explicit so a hung row's clock adjustment is read off it. */
const STORE_CALL_TIMEOUT = "5 seconds";
/** Past one deadline, well inside the 30 s reset timeout. */
const PAST_DEADLINE = "6 seconds";

const hangs = (reply: AuditPortReply): boolean => reply._tag === "Never" || reply._tag === "Latch";

export type LabelCounts<K extends string> = { readonly [P in K]: number };

export interface ObservedLog {
  readonly level: string;
  readonly message: string;
  readonly evaluationId: unknown;
}

export interface ExitObservation {
  readonly outcome: AuditWriteOutcome;
  readonly writes: LabelCounts<WritesLabel>;
  readonly staging: LabelCounts<StagingLabel>;
  readonly lost: number;
  /** The `after/staging` label pairs the lost-entry counter moved for, e.g. `"write_failed/not_wired"`. */
  readonly lostLabels: ReadonlyArray<string>;
  readonly logs: ReadonlyArray<ObservedLog>;
  readonly rows: number;
  readonly hookCalls: number;
  /** How many times the staging port's `stage` ran for the target. */
  readonly stageCalls: number;
  /** How many times the staging port's `commit` ran during the target. */
  readonly commitCalls: number;
}

/** Every audit counter series, read through its export (ADR-QD-123). */
const readCounts = Effect.gen(function* () {
  const count = (series: Metric.Counter<number>) => Effect.map(Metric.value(series), (v) => v.count);
  return {
    writes: {
      encode_failed: yield* count(WRITES_COUNTERS.encode_failed),
      written: yield* count(WRITES_COUNTERS.written),
      write_failed: yield* count(WRITES_COUNTERS.write_failed),
      skipped_open: yield* count(WRITES_COUNTERS.skipped_open),
    } satisfies LabelCounts<WritesLabel>,
    staging: {
      staged: yield* count(STAGING_COUNTERS.staged),
      failed: yield* count(STAGING_COUNTERS.failed),
      skipped_open: yield* count(STAGING_COUNTERS.skipped_open),
      failed_open: yield* count(STAGING_COUNTERS.failed_open),
      commit_failed: yield* count(STAGING_COUNTERS.commit_failed),
      stage_shed: yield* count(STAGING_COUNTERS.stage_shed),
      commit_shed: yield* count(STAGING_COUNTERS.commit_shed),
    } satisfies LabelCounts<StagingLabel>,
    lost: {
      "write_failed/not_wired": yield* count(LOST_COUNTERS.write_failed.not_wired),
      "write_failed/failed": yield* count(LOST_COUNTERS.write_failed.failed),
      "skipped_open/not_wired": yield* count(LOST_COUNTERS.skipped_open.not_wired),
      "skipped_open/failed": yield* count(LOST_COUNTERS.skipped_open.failed),
      "write_failed/shed": yield* count(LOST_COUNTERS.write_failed.shed),
      "skipped_open/shed": yield* count(LOST_COUNTERS.skipped_open.shed),
    },
  };
});

type Counts = Effect.Success<typeof readCounts>;

const lostTotal = (counts: Counts): number => Object.values(counts.lost).reduce((sum, n) => sum + n, 0);

const lostLabelsMoved = (before: Counts, after: Counts): ReadonlyArray<string> =>
  Record.keys(after.lost).filter((label) => after.lost[label] > before.lost[label]);

/** Opened by the harness: the target's write has started, and the target's write may finish. */
export interface HeldLatches {
  readonly started: Latch.Latch;
  readonly release: Latch.Latch;
}

/** The scripted trail write for one record: the target answers the spec, `shed` succeeds, any other trips the breaker. */
export const trailReplyFor = (spec: ExitSpec, evaluationId: string, held: HeldLatches): AuditPortReply | undefined =>
  evaluationId === "target"
    ? spec.shed === "commit"
      ? AuditPortReply.Held(held)
      : spec.write
    : evaluationId === "shed"
      ? undefined
      : AuditPortReply.Fail({ cause: "trip" });

/** The scripted stage for one record: the target answers the spec, `shed` fails (opening the staging breaker). */
export const stageReplyFor = (spec: ExitSpec, evaluationId: string): AuditPortReply | undefined =>
  evaluationId === "target"
    ? spec.stage
    : evaluationId === "shed"
      ? AuditPortReply.Fail({ cause: "shed" })
      : undefined;

/**
 * Sends the target through the sink as `spec` describes and returns `snapshot`'s value, taken after
 * every record that sets the scene and before the target settles: the `shed` record of `shed: "stage"`
 * (its stage fails, opening the staging breaker at `failureThreshold: 1`) goes first, then the `trip`
 * record of `open`. For `shed: "commit"` the target's write is held while `shed` is sent, so its
 * commit meets an open staging breaker. A hung reply settles only at the sink's deadline, so the
 * clock is moved past it. Shared by both harnesses, so the scene is written once.
 */
export const sendTarget = <A>(
  sink: DecisionSinkShape,
  spec: ExitSpec,
  target: SinkRecord,
  held: HeldLatches,
  snapshot: Effect.Effect<A>,
): Effect.Effect<A> =>
  Effect.gen(function* () {
    if (spec.shed === "stage") yield* sink.record(decisionRecord({ evaluationId: "shed" }));
    if (spec.open) yield* sink.record(decisionRecord({ evaluationId: "trip" }));
    if (spec.shed === "commit") {
      const fiber = yield* Effect.forkChild(sink.record(target));
      yield* held.started.await;
      yield* sink.record(decisionRecord({ evaluationId: "shed" }));
      const marks = yield* snapshot;
      yield* held.release.open;
      yield* Fiber.join(fiber);
      return marks;
    }
    const marks = yield* snapshot;
    if (hangs(spec.stage) || hangs(spec.write) || hangs(spec.commit)) {
      const fiber = yield* Effect.forkChild(sink.record(target));
      yield* TestClock.adjust(PAST_DEADLINE);
      yield* Fiber.join(fiber);
    } else {
      yield* sink.record(target);
    }
    return marks;
  });

export const driveExit = (spec: ExitSpec): Effect.Effect<ExitObservation, InvalidAuditSinkOption> =>
  Effect.gen(function* () {
    const outcomes: Array<AuditWriteOutcome> = [];
    const isTarget = (entry: AuditEntry) => entry.record.evaluationId === "target";

    const held: HeldLatches = { started: yield* Latch.make(), release: yield* Latch.make() };
    // Any record that is neither the target nor `shed` is the `open` row's tripping record: its write fails.
    const trail = AuditTrailPortTest({
      write: (entry) => trailReplyFor(spec, entry.record.evaluationId, held),
    });
    const staging = AuditStagingPortTest({
      stage: (entry) => stageReplyFor(spec, entry.record.evaluationId),
      commit: () => spec.commit,
    });
    const { lines, layer: logger } = collectingLogger();
    const sinkLayer = Layer.provideMerge(
      AuditDecisionSinkLive({
        failureThreshold: 1,
        storeCallTimeout: STORE_CALL_TIMEOUT,
        onOutcome: (o) => void outcomes.push(o),
      }),
      Layer.mergeAll(trail.layer, spec.wired ? staging.layer : Layer.empty, logger),
    );
    const target =
      spec.encode === "ok"
        ? decisionRecord({ evaluationId: "target" })
        : decisionRecord({ evaluationId: "target", resource: { tags: new Set(["x"]) } });

    return yield* isolatedMetrics(
      Effect.gen(function* () {
        const sink = yield* DecisionSink;
        const marks = yield* sendTarget(
          sink,
          spec,
          target,
          held,
          Effect.gen(function* () {
            return {
              before: yield* readCounts,
              logsBefore: lines.length,
              outcomesBefore: outcomes.length,
              commitsBefore: staging.commitCalls().length,
            };
          }),
        );
        const { before, logsBefore, outcomesBefore, commitsBefore } = marks;
        const after = yield* readCounts;
        const writes = (label: WritesLabel) => after.writes[label] - before.writes[label];
        const stagingOf = (label: StagingLabel) => after.staging[label] - before.staging[label];
        const outcome = outcomes[outcomes.length - 1];
        if (outcome === undefined) return yield* Effect.die(new Error("onOutcome was never called"));
        const observation: ExitObservation = {
          outcome,
          writes: {
            encode_failed: writes("encode_failed"),
            written: writes("written"),
            write_failed: writes("write_failed"),
            skipped_open: writes("skipped_open"),
          },
          staging: {
            staged: stagingOf("staged"),
            failed: stagingOf("failed"),
            skipped_open: stagingOf("skipped_open"),
            failed_open: stagingOf("failed_open"),
            commit_failed: stagingOf("commit_failed"),
            stage_shed: stagingOf("stage_shed"),
            commit_shed: stagingOf("commit_shed"),
          },
          lost: lostTotal(after) - lostTotal(before),
          lostLabels: lostLabelsMoved(before, after),
          logs: lines.slice(logsBefore).map(
            (line): ObservedLog => ({
              level: line.level,
              message: String(Array.isArray(line.message) ? line.message[0] : line.message),
              evaluationId: line.annotations["evaluationId"],
            }),
          ),
          rows: trail.written().filter(isTarget).length,
          hookCalls: outcomes.length - outcomesBefore,
          stageCalls: staging.stageCalls().filter(isTarget).length,
          commitCalls: staging.commitCalls().length - commitsBefore,
        };
        return observation;
      }).pipe(Effect.provide(sinkLayer)),
    );
  });
