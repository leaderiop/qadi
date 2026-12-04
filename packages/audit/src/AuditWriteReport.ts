/**
 * How the pipeline reports an {@link AuditWriteOutcome}: one pure projection to
 * its metric labels, its log line and its lost-entry label, and one `emit` that
 * applies it.
 *
 * Package-private (ADR-QD-099): the labels and messages are the pipeline's own
 * wire to its operators, not a caller's API. A caller who wants the outcome
 * itself reads it through `AuditDecisionSinkOptions.onOutcome`.
 *
 * The projection is a pure function so a test asserts every leaf exactly, with
 * no registry and no logger; `emit` is the only place a metric is updated or a
 * line logged on the write path. Labels map to the module-scope counters below
 * through closed `Record`s, never a `Metric.withAttributes` built per call: the
 * registry keys on the metric object, so a counter re-declared per call fails
 * silently.
 */
import type * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import * as Metric from "effect/Metric";
import { reportEncodeRefusal } from "@qadi/core";
import type { SinkRecordNotEncodable } from "@qadi/core";
import type { AuditStagingError } from "./AuditStagingPort.ts";
import { UnwrittenStaging, unwrittenRow } from "./AuditWriteOutcome.ts";
import type {
  AuditWriteOutcome,
  InterruptedStaging,
  LostWord,
  WrittenStaging,
} from "./AuditWriteOutcome.ts";

/** `qadi_audit_writes_total`'s `outcome` values. */
export type WritesLabel = "encode_failed" | "written" | "write_failed" | "skipped_open" | "interrupted";

/** `qadi_audit_staging_total`'s `outcome` values. */
export type StagingLabel =
  | "staged"
  | "failed"
  | "skipped_open"
  | "failed_open"
  | "commit_failed"
  | "stage_shed"
  | "commit_shed"
  | "stage_interrupted"
  | "commit_interrupted";

/** `qadi_audit_entries_lost_total`'s labels: what stopped the write, and what staging did. */
export interface LostLabel {
  readonly after: "write_failed" | "skipped_open";
  readonly staging: LostWord;
}

/** One log line: the level, the exact message, and the cause appended to it, if any. */
export interface LogLine {
  readonly level: "Warn" | "Info";
  readonly message: string;
  readonly cause: Cause.Cause<AuditStagingError> | undefined;
}

/**
 * What one outcome reports. `log` is this package's own line, if any: a refused
 * record has none, because `emitWriteOutcome` hands it to `@qadi/core`'s
 * `reportEncodeRefusal` (ARCH-25), and that match is the one place saying so.
 */
export interface AuditWriteReport {
  readonly writes: WritesLabel;
  readonly staging: ReadonlyArray<StagingLabel>;
  readonly lost: LostLabel | undefined;
  readonly log: LogLine | undefined;
}

interface StagingReport {
  readonly staging: ReadonlyArray<StagingLabel>;
  readonly log: LogLine | undefined;
}

/** What stopped the trail write, as an unwritten line words it; "circuit breaker open" is the trail breaker's. */
type NotWrittenBecause = "trail write failed" | "circuit breaker open";

/** Why a lost entry's staging could not hold it, keyed by the row's word. */
const LOST_CLAUSE: Record<LostWord, string> = {
  not_wired: "no staging port wired",
  failed: "staging failed",
  shed: "stage breaker open",
};
const NOT_WRITTEN_STAGED_SUFFIX = "its staged copy is left for reconciliation";
const COMMIT_FAILED =
  "audit staging commit failed: entry is durable in the trail, but its " +
  "staged copy will remain marked uncommitted in the staging store";
const COMMIT_SHED =
  "audit staging commit shed: entry is durable in the trail, but its " +
  "staged copy will remain marked uncommitted in the staging store, because the commit breaker is open";
const COMMIT_INTERRUPTED =
  "audit staging commit interrupted: entry is durable in the trail, but its " +
  "staged copy may remain marked uncommitted in the staging store";
const INTERRUPTED_IN_WRITE = "audit entry interrupted: the trail write was unanswered";
const INTERRUPTED_IN_STAGE =
  "audit entry interrupted: staging was unanswered and the trail write never ran, so it may be in neither store";

// Builders, not literals: a `Match` arm returning an object literal infers
// `string` for its labels, and the closed label unions are the point.
const stagingReport = (staging: ReadonlyArray<StagingLabel>, log: StagingReport["log"]): StagingReport => ({
  staging,
  log,
});
const auditReport = (
  writes: WritesLabel,
  staged: StagingReport,
  lost: LostLabel | undefined,
): AuditWriteReport => ({ writes, staging: staged.staging, lost, log: staged.log });

/**
 * The unwritten line, read from the staging's row: a Lost entry warns that it
 * was dropped and names the row's word, a StagingOnly one informs that its staged
 * copy is left (ARCH-95, ADR-QD-161).
 */
const unwrittenLine = (because: NotWrittenBecause, staging: UnwrittenStaging): LogLine => {
  const row = unwrittenRow(staging);
  return row.durability === "Lost"
    ? { level: "Warn", message: `audit entry dropped: ${because} and ${LOST_CLAUSE[row.lost]}`, cause: undefined }
    : { level: "Info", message: `audit entry not written: ${because}; ${NOT_WRITTEN_STAGED_SUFFIX}`, cause: undefined };
};

const writtenStagingReport: (self: WrittenStaging) => StagingReport = Match.type<WrittenStaging>().pipe(
  Match.tagsExhaustive({
    NotWired: () => stagingReport([], undefined),
    StageFailed: () => stagingReport(["failed"], undefined),
    StageShed: () => stagingReport(["stage_shed"], undefined),
    Committed: () => stagingReport(["staged"], undefined),
    CommitFailed: (s) =>
      stagingReport(["staged", "commit_failed"], { level: "Warn", message: COMMIT_FAILED, cause: s.cause }),
    CommitShed: () =>
      stagingReport(["staged", "commit_shed"], { level: "Warn", message: COMMIT_SHED, cause: undefined }),
    CommitInterrupted: () =>
      stagingReport(["staged", "commit_interrupted"], {
        level: "Warn",
        message: COMMIT_INTERRUPTED,
        cause: undefined,
      }),
  }),
);

/** The interrupted line: what staging answered, read from the same row an unwritten line reads. */
const interruptedLine = (staging: UnwrittenStaging): LogLine => {
  const row = unwrittenRow(staging);
  return row.durability === "Lost"
    ? {
        level: "Warn",
        message: `${INTERRUPTED_IN_WRITE} and ${LOST_CLAUSE[row.lost]}, so it may be in neither store`,
        cause: undefined,
      }
    : { level: "Info", message: `${INTERRUPTED_IN_WRITE}; ${NOT_WRITTEN_STAGED_SUFFIX}`, cause: undefined };
};

const interruptedStagingReport: (self: InterruptedStaging) => StagingReport = Match.type<InterruptedStaging>().pipe(
  Match.tagsExhaustive({
    NotWired: () => stagingReport([], interruptedLine(UnwrittenStaging.NotWired())),
    Staged: () => stagingReport(["staged"], interruptedLine(UnwrittenStaging.Staged())),
    StageFailed: () => stagingReport(["failed"], interruptedLine(UnwrittenStaging.StageFailed())),
    StageShed: () => stagingReport(["stage_shed"], interruptedLine(UnwrittenStaging.StageShed())),
    StageUnanswered: () =>
      stagingReport(["stage_interrupted"], { level: "Warn", message: INTERRUPTED_IN_STAGE, cause: undefined }),
  }),
);

const writeFailedStagingReport: (self: UnwrittenStaging) => StagingReport = Match.type<UnwrittenStaging>().pipe(
  Match.tagsExhaustive({
    NotWired: (s) => stagingReport([], unwrittenLine("trail write failed", s)),
    Staged: (s) => stagingReport(["staged"], unwrittenLine("trail write failed", s)),
    StageFailed: (s) => stagingReport(["failed"], unwrittenLine("trail write failed", s)),
    StageShed: (s) => stagingReport(["stage_shed"], unwrittenLine("trail write failed", s)),
  }),
);

const skippedStagingReport: (self: UnwrittenStaging) => StagingReport = Match.type<UnwrittenStaging>().pipe(
  Match.tagsExhaustive({
    NotWired: (s) => stagingReport(["skipped_open"], unwrittenLine("circuit breaker open", s)),
    Staged: (s) => stagingReport(["staged"], unwrittenLine("circuit breaker open", s)),
    StageFailed: (s) => stagingReport(["failed_open"], unwrittenLine("circuit breaker open", s)),
    StageShed: (s) => stagingReport(["stage_shed"], unwrittenLine("circuit breaker open", s)),
  }),
);

const lostLabel = (after: LostLabel["after"], staging: UnwrittenStaging): LostLabel | undefined => {
  const row = unwrittenRow(staging);
  return row.durability === "Lost" ? { after, staging: row.lost } : undefined;
};

/**
 * What one outcome reports — pure, one arm per leaf, exhaustive by
 * construction (BEH-QD-252's table).
 */
export const describeAuditWriteOutcome: (self: AuditWriteOutcome) => AuditWriteReport = Match.type<AuditWriteOutcome>().pipe(
  Match.tagsExhaustive({
    Refused: () => auditReport("encode_failed", stagingReport([], undefined), undefined),
    Written: (o) => auditReport("written", writtenStagingReport(o.staging), undefined),
    WriteFailed: (o) =>
      auditReport("write_failed", writeFailedStagingReport(o.staging), lostLabel("write_failed", o.staging)),
    Skipped: (o) =>
      auditReport("skipped_open", skippedStagingReport(o.staging), lostLabel("skipped_open", o.staging)),
    // Not counted lost: where the entry is was not answered, so a loss is not known (BEH-QD-901).
    Interrupted: (o) => auditReport("interrupted", interruptedStagingReport(o.staging), undefined),
  }),
);

/** The leaf as a closed word — `"Refused"` or `"<Case>.<Staging>"` — for a span attribute. */
export const outcomePath: (self: AuditWriteOutcome) => string = Match.type<AuditWriteOutcome>().pipe(
  Match.tag("Refused", (o) => o._tag),
  Match.tag("Written", "WriteFailed", "Skipped", "Interrupted", (o) => `${o._tag}.${o.staging._tag}`),
  Match.exhaustive,
);

/**
 * Records received, by what became of them. Every record `record()` is handed
 * is counted exactly once, including those the trail breaker refused (`skipped_open`)
 * and those a caller interrupted before the write answered (`interrupted`)
 * — module scope, like every `qadi_*` metric (ADR-QD-123). Read it through
 * {@link WRITES_COUNTERS}: the untagged base reads zero and registers a
 * phantom series, so it is deliberately not exported.
 */
const writesTotal = Metric.counter("qadi_audit_writes_total", {
  description: "SinkRecords the audit pipeline received, tagged by outcome.",
});

export const WRITES_COUNTERS: Record<WritesLabel, Metric.Counter<number>> = {
  encode_failed: Metric.withAttributes(writesTotal, { outcome: "encode_failed" }),
  written: Metric.withAttributes(writesTotal, { outcome: "written" }),
  write_failed: Metric.withAttributes(writesTotal, { outcome: "write_failed" }),
  skipped_open: Metric.withAttributes(writesTotal, { outcome: "skipped_open" }),
  interrupted: Metric.withAttributes(writesTotal, { outcome: "interrupted" }),
};

/**
 * The staging outcomes, stage and commit alike, shed ones included, one series per
 * {@link StagingLabel}.
 *
 * Its description string predates the commit and shed words and stays, because it is part
 * of the registry key (ADR-QD-123).
 */
const stagingTotal = Metric.counter("qadi_audit_staging_total", {
  description: "AuditStagingPort.stage attempts, tagged by outcome.",
});

/**
 * One counter per {@link StagingLabel}.
 *
 * - `failed`: `stage()` failed while the write was (or could still be)
 *   attempted. The entry is recoverable through the trail only if that write
 *   then succeeds; if it fails, it is lost, and `WriteFailed.StageFailed` logs
 *   and counts it as such.
 * - `failed_open`: `stage()` failed while the trail breaker was Open, so neither
 *   staging nor the trail will ever hold the entry. Kept distinct from
 *   `failed` because the operator responses differ: that one says "staging is
 *   unhealthy", this one says "this entry is gone".
 * - `commit_failed`: a `commit` raised, typed or defect. A staging-side cleanup
 *   failure, not a compliance-record loss: `commit` only runs after the trail
 *   write succeeded, so the entry is already durable.
 * - `stage_shed`: the stage breaker was open, so `stage()` was never
 *   attempted, whatever the trail did.
 * - `commit_shed`: the commit breaker was open, so `commit` was never
 *   attempted. Like `commit_failed`, the entry is already durable in the trail.
 * - `stage_interrupted`: the caller interrupted `record` while `stage()` was
 *   unanswered, so whether staging holds the entry is unknown.
 * - `commit_interrupted`: the caller interrupted `record` while `commit` was
 *   unanswered. Like `commit_failed`, the entry is already durable in the trail.
 */
export const STAGING_COUNTERS: Record<StagingLabel, Metric.Counter<number>> = {
  staged: Metric.withAttributes(stagingTotal, { outcome: "staged" }),
  failed: Metric.withAttributes(stagingTotal, { outcome: "failed" }),
  skipped_open: Metric.withAttributes(stagingTotal, { outcome: "skipped_open" }),
  failed_open: Metric.withAttributes(stagingTotal, { outcome: "failed_open" }),
  commit_failed: Metric.withAttributes(stagingTotal, { outcome: "commit_failed" }),
  stage_shed: Metric.withAttributes(stagingTotal, { outcome: "stage_shed" }),
  commit_shed: Metric.withAttributes(stagingTotal, { outcome: "commit_shed" }),
  stage_interrupted: Metric.withAttributes(stagingTotal, { outcome: "stage_interrupted" }),
  commit_interrupted: Metric.withAttributes(stagingTotal, { outcome: "commit_interrupted" }),
};

const entriesLostTotal = Metric.counter("qadi_audit_entries_lost_total", {
  description: "Audit entries in neither the trail nor staging, by what failed.",
});

export const LOST_COUNTERS: Record<LostLabel["after"], Record<LostLabel["staging"], Metric.Counter<number>>> = {
  write_failed: {
    not_wired: Metric.withAttributes(entriesLostTotal, { after: "write_failed", staging: "not_wired" }),
    failed: Metric.withAttributes(entriesLostTotal, { after: "write_failed", staging: "failed" }),
    shed: Metric.withAttributes(entriesLostTotal, { after: "write_failed", staging: "shed" }),
  },
  skipped_open: {
    not_wired: Metric.withAttributes(entriesLostTotal, { after: "skipped_open", staging: "not_wired" }),
    failed: Metric.withAttributes(entriesLostTotal, { after: "skipped_open", staging: "failed" }),
    shed: Metric.withAttributes(entriesLostTotal, { after: "skipped_open", staging: "shed" }),
  },
};

/** The caller-supplied hooks `emit` calls. */
export interface AuditWriteEmitOptions {
  readonly onRefused: ((refusal: SinkRecordNotEncodable) => void) | undefined;
  readonly onOutcome: ((outcome: AuditWriteOutcome) => void) | undefined;
}

const evaluationIdOf: (self: AuditWriteOutcome) => string = Match.type<AuditWriteOutcome>().pipe(
  Match.tag("Refused", (o) => o.refusal.evaluationId),
  Match.tag("Written", "WriteFailed", "Skipped", "Interrupted", (o) => o.entry.record.evaluationId),
  Match.exhaustive,
);

/** Logs one line annotated with the record's `evaluationId`; an absent line logs nothing. */
const logLine = (line: AuditWriteReport["log"], evaluationId: string): Effect.Effect<void> =>
  line === undefined
    ? Effect.void
    : Effect.logWithLevel(line.level)(...(line.cause === undefined ? [line.message] : [line.message, line.cause])).pipe(
        Effect.annotateLogs({ evaluationId }),
      );

/**
 * Applies {@link describeAuditWriteOutcome}: updates the metrics, logs the line,
 * then calls `onOutcome`.
 *
 * Never fails and never dies: a hook that throws is a caller's bug, and one
 * record's report must not fail a decision (INV-QD-035). A log line annotates
 * `evaluationId` only — a correlation handle, never the subject, resource or
 * policy the entry carries (INV-QD-104).
 */
export const emitWriteOutcome = Effect.fn("qadi.audit.emitWriteOutcome")(function* (
  outcome: AuditWriteOutcome,
  options: AuditWriteEmitOptions,
) {
  const report = describeAuditWriteOutcome(outcome);
  const evaluationId = evaluationIdOf(outcome);

  yield* Match.value(outcome).pipe(
    Match.tag("Refused", (o) =>
      reportEncodeRefusal(o.refusal, {
        message:
          "qadi/audit: a decision record could not be encoded for the audit trail; no row was written",
        onRefused: options.onRefused,
      }),
    ),
    Match.tag("Written", "WriteFailed", "Skipped", "Interrupted", () => logLine(report.log, evaluationId)),
    Match.exhaustive,
  );

  yield* Metric.update(WRITES_COUNTERS[report.writes], 1);
  for (const label of report.staging) yield* Metric.update(STAGING_COUNTERS[label], 1);
  if (report.lost !== undefined) {
    yield* Metric.update(LOST_COUNTERS[report.lost.after][report.lost.staging], 1);
  }

  const hook = options.onOutcome;
  if (hook !== undefined) {
    yield* Effect.sync(() => hook(outcome)).pipe(
      Effect.catchCause((cause) =>
        Effect.logWarning("qadi/audit: an onOutcome hook threw").pipe(
          Effect.annotateLogs({ evaluationId, "qadi.cause": String(cause) }),
        ),
      ),
    );
  }
});
