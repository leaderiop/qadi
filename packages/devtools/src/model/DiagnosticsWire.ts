/**
 * The diagnostics reading as bytes: a closed wire schema, the server-side read that fills it, and
 * the client decode (ADR-QD-236, BEH-QD-915).
 *
 * A host serves its own reading to a remote devtools panel on the guarded diagnostics route
 * (`diagnosticsRoute`, BEH-QD-914), and that reading leaves the process, so it is an exit that
 * redaction covers and a body a hostile server may forge.
 *
 * - {@link makeDiagnosticsRead} builds the host's layer once, in the caller's scope, as the poll does
 *   (`wiringReader`), and answers the per-request read: wiring, port activity and, when a collector
 *   was handed over, the port-call rows.
 * - {@link decodeDiagnostics} reads a body back through core's `untrustedDecoder`, refusing an
 *   undeclared key and a body nested past the decode bound.
 *
 * **The wire has the failure and not its words.** `WiringRead.Failed.reason` is the pretty-printed
 * trace of the layer's build failure, which can quote anything the layer touched, so the wire's
 * `Failed` carries no text and a viewer is told only that the wiring failed.
 *
 * **Every port-call row is projected before it is encoded.** A row carries the resource id of a
 * scoped question, the one erasable position a row has, so each one goes through core's
 * `redactPortRow` with the audience's `Redaction` (BEH-QD-908, INV-QD-467). A row's port-specific
 * values travel as `fields`, span values only (INV-QD-044): a string, a number or a boolean.
 *
 * Hydration activity is not on the wire: it is a reading of the browser's own page, so a server
 * has none to serve.
 */
import * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import type * as Scope from "effect/Scope";
import { NO_REDACTION, PORT_NAMES, redactPortRow, untrustedDecoder } from "@qadi/core";
import type { Redaction } from "@qadi/core";
import { wiringReader } from "./Diagnostics.ts";
import type { DiagnosticsOptions, WiringRead } from "./Diagnostics.ts";
import type { EvaluationRow, PortCall, PortCallLog, PortCallOutcome } from "./PortCalls.ts";
import { portActivity } from "./Wiring.ts";
import type { CacheReport, PortActivity, PortReport, WiringReport } from "./Wiring.ts";

/** `unknown` when `A` and `B` name the same keys and `never` otherwise: a drifted pair cannot be called. */
type SameKeys<A, B> = [keyof A] extends [keyof B] ? ([keyof B] extends [keyof A] ? unknown : never) : never;

const WiredServiceNameWire = Schema.Literals([
  ...PORT_NAMES,
  "EvaluationId",
  "CurrentSubject",
  "DecisionCache",
  "DecisionSink",
]);

const PortReportWire = Schema.Struct({
  port: WiredServiceNameWire,
  name: Schema.optionalKey(Schema.String),
  required: Schema.Boolean,
  present: Schema.Boolean,
  defaulted: Schema.optionalKey(Schema.Boolean),
  consequence: Schema.String,
});

const CacheReportWire = Schema.Struct({
  present: Schema.Boolean,
  size: Schema.optionalKey(Schema.Finite),
});

const WiringReportWire = Schema.Struct({
  ports: Schema.Array(PortReportWire),
  cache: CacheReportWire,
});

/** What the wiring read says, as a closed set: `Failed` carries no reason text. */
const WiringReadWire = Schema.Union([
  Schema.TaggedStruct("NotHanded", {}),
  Schema.TaggedStruct("Failed", {}),
  Schema.TaggedStruct("Read", { report: WiringReportWire }),
]);

const PortActivityWire = Schema.Struct({
  port: Schema.Literals(PORT_NAMES),
  calls: Schema.Finite,
  retries: Schema.Finite,
  timeouts: Schema.Finite,
  translationCalls: Schema.Finite,
});

/** A span value, the only kind of value a port-call row carries (INV-QD-044). */
const SpanValueWire = Schema.Union([Schema.String, Schema.Finite, Schema.Boolean]);

/** How a call or an evaluation ended: a tag and, for a failure, one of three kinds, never text (INV-QD-044). */
const PortCallOutcomeWire = Schema.Union([
  Schema.TaggedStruct("Answered", {}),
  Schema.TaggedStruct("Failed", { kind: Schema.Literals(["Error", "Defect", "Interrupted"]) }),
]);

const PortCallWire = Schema.Struct({
  _tag: Schema.Literals(PORT_NAMES),
  span: Schema.String,
  at: Schema.Finite,
  durationMillis: Schema.optionalKey(Schema.Finite),
  outcome: Schema.optionalKey(PortCallOutcomeWire),
  traceId: Schema.String,
  spanId: Schema.String,
  parentSpanId: Schema.optionalKey(Schema.String),
  fields: Schema.Record(Schema.String, SpanValueWire),
});

/** One `qadi.evaluate` span the server's collector saw, so a remote record's calls are joinable (ADR-QD-246). */
const EvaluationRowWire = Schema.Struct({
  spanId: Schema.String,
  at: Schema.Finite,
  durationMillis: Schema.optionalKey(Schema.Finite),
  outcome: Schema.optionalKey(PortCallOutcomeWire),
});

const PortCallsWire = Schema.Struct({
  calls: Schema.Array(PortCallWire),
  evaluations: Schema.optionalKey(Schema.Array(EvaluationRowWire)),
  dropped: Schema.Finite,
  capacity: Schema.Finite,
  evictedThrough: Schema.optionalKey(Schema.Finite),
});

/**
 * A diagnostics reading as it crosses the wire.
 *
 * Closed at every level: the client's strict decode refuses a key it does not name. `portCalls` is
 * absent when no collector was handed over. `environment` and `epoch` name the log the reading's
 * routes serve and are written both or neither (ADR-QD-245). `deployment` is the server's own word for
 * whether it is a development or a production deployment, written only by a preset and absent from a
 * reading no preset built (ADR-QD-249).
 */
export const DiagnosticsWire = Schema.Struct({
  wiring: WiringReadWire,
  activity: Schema.Array(PortActivityWire),
  portCalls: Schema.optionalKey(PortCallsWire),
  environment: Schema.optionalKey(Schema.String),
  epoch: Schema.optionalKey(Schema.Finite),
  deployment: Schema.optionalKey(Schema.Literals(["development", "production"])),
});
export type DiagnosticsWire = typeof DiagnosticsWire.Type;

type WirePortReport = (typeof PortReportWire)["Type"];
type WireCacheReport = (typeof CacheReportWire)["Type"];
type WirePortActivity = (typeof PortActivityWire)["Type"];
type WirePortCall = (typeof PortCallWire)["Type"];
type WirePortCalls = (typeof PortCallsWire)["Type"];
type WireOutcome = (typeof PortCallOutcomeWire)["Type"];
type WireEvaluationRow = (typeof EvaluationRowWire)["Type"];
type WireWiring = (typeof WiringReadWire)["Type"];

/** What {@link makeDiagnosticsRead} is handed: the poll's layer and collector, and who is reading. */
export interface DiagnosticsReadOptions extends Pick<DiagnosticsOptions, "layer" | "collector"> {
  /**
   * What the audience may see of a port-call row. Defaults to `NO_REDACTION`, the whole row.
   *
   * Applied to every row of every read, before it is encoded.
   */
  readonly redaction?: Redaction | undefined;
  /**
   * The identity of the log the reading's routes serve, set by the server preset.
   *
   * Written onto every answer as `environment` and `epoch`, both or neither: given none, neither key
   * is written and the wire is the one a host without a preset serves.
   */
  readonly log?: { readonly environment: string; readonly epoch: number } | undefined;
  /**
   * Whether the server that built this read is a development or a production deployment, set by the server preset.
   *
   * Written onto every answer as `deployment`; absent writes no key, and a client reads that as undeclared, never as
   * development.
   */
  readonly deployment?: "development" | "production" | undefined;
}

const portReportOf = (row: PortReport & SameKeys<PortReport, WirePortReport>): WirePortReport => ({
  port: row.port,
  ...(row.name === undefined ? {} : { name: row.name }),
  required: row.required,
  present: row.present,
  ...(row.defaulted === undefined ? {} : { defaulted: row.defaulted }),
  consequence: row.consequence,
});

const cacheReportOf = (cache: CacheReport & SameKeys<CacheReport, WireCacheReport>): WireCacheReport => ({
  present: cache.present,
  ...(cache.size === undefined ? {} : { size: cache.size }),
});

const reportOf = (report: WiringReport): (typeof WiringReportWire)["Type"] => ({
  ports: report.ports.map(portReportOf),
  cache: cacheReportOf(report.cache),
});

const wiringOf: (read: WiringRead) => WireWiring = Match.type<WiringRead>().pipe(
  Match.tagsExhaustive({
    NotHanded: (): WireWiring => ({ _tag: "NotHanded" }),
    // The host's reason text stays in the host's process.
    Failed: (): WireWiring => ({ _tag: "Failed" }),
    Read: ({ report }): WireWiring => ({ _tag: "Read", report: reportOf(report) }),
  }),
);

const activityOf = (row: PortActivity & SameKeys<PortActivity, WirePortActivity>): WirePortActivity => ({
  port: row.port,
  calls: row.calls,
  retries: row.retries,
  timeouts: row.timeouts,
  translationCalls: row.translationCalls,
});

/** The keys every row carries, which the wire states as members of its own. */
const BASE_KEYS: ReadonlySet<string> = new Set([
  "_tag",
  "span",
  "traceId",
  "spanId",
  "parentSpanId",
  "at",
  "durationMillis",
  "outcome",
]);

/** A row's port-specific values: the ones that are span values. */
const fieldsOf = (row: PortCall): WirePortCall["fields"] =>
  Object.fromEntries(
    Object.entries(row).flatMap(([key, value]): ReadonlyArray<readonly [string, string | number | boolean]> =>
      BASE_KEYS.has(key)
        ? []
        : typeof value === "string" ||
            typeof value === "boolean" ||
            (typeof value === "number" && Number.isFinite(value))
          ? [[key, value]]
          : [],
    ),
  );

const outcomeOf: (outcome: PortCallOutcome) => WireOutcome = Match.type<PortCallOutcome>().pipe(
  Match.tagsExhaustive({
    Answered: (): WireOutcome => ({ _tag: "Answered" }),
    Failed: ({ kind }): WireOutcome => ({ _tag: "Failed", kind }),
  }),
);

const evaluationOf = (row: EvaluationRow): WireEvaluationRow => ({
  spanId: row.spanId,
  at: row.at,
  ...(row.durationMillis === undefined ? {} : { durationMillis: row.durationMillis }),
  ...(row.outcome === undefined ? {} : { outcome: outcomeOf(row.outcome) }),
});

const callOf = (row: PortCall): WirePortCall => ({
  _tag: row._tag,
  span: row.span,
  at: row.at,
  ...(row.durationMillis === undefined ? {} : { durationMillis: row.durationMillis }),
  ...(row.outcome === undefined ? {} : { outcome: outcomeOf(row.outcome) }),
  traceId: row.traceId,
  spanId: row.spanId,
  ...(row.parentSpanId === undefined ? {} : { parentSpanId: row.parentSpanId }),
  fields: fieldsOf(row),
});

const portCallsOf = (log: PortCallLog, redaction: Redaction): WirePortCalls => ({
  calls: log.calls.map((row) => callOf(redactPortRow(redaction, row))),
  dropped: log.dropped,
  capacity: log.capacity,
  ...(log.evictedThrough === undefined ? {} : { evictedThrough: log.evictedThrough }),
  ...(log.evaluations === undefined ? {} : { evaluations: log.evaluations.map(evaluationOf) }),
});

const encodeWire = Schema.encodeResult(DiagnosticsWire);

/**
 * The host's diagnostics read: builds its layer once, in the caller's scope, and answers the read
 * a route serves.
 *
 * Each run of the returned read samples afresh (the wiring over the one build, the port activity,
 * the collector's snapshot) and projects every port-call row with `options.redaction` before it
 * encodes. The layer is built when this effect runs, not per read, and is released with the scope,
 * so an asynchronous layer works and a request does not rebuild every port. It is its own build
 * (see `DiagnosticsOptions.layer`).
 *
 * The read's error channel is `never`: a layer that fails to build is the wire's `Failed`, with no
 * text. A failed encode is a defect, which `diagnosticsRoute` turns into an empty 500.
 */
export const makeDiagnosticsRead = Effect.fn("qadi.devtools.makeDiagnosticsRead")(function* (
  options?: DiagnosticsReadOptions,
): Effect.fn.Return<Effect.Effect<Schema.Json>, never, Scope.Scope> {
  const wiring: Effect.Effect<WiringRead> = yield* wiringReader(options?.layer);
  const redaction = options?.redaction ?? NO_REDACTION;
  const collector = options?.collector;
  const identity = options?.log === undefined ? {} : { environment: options.log.environment, epoch: options.log.epoch };
  const deployment = options?.deployment === undefined ? {} : { deployment: options.deployment };
  return Effect.gen(function* () {
    const log = collector === undefined ? undefined : yield* collector.snapshot;
    const wire: DiagnosticsWire = {
      wiring: wiringOf(yield* wiring),
      activity: (yield* portActivity).map(activityOf),
      ...(log === undefined ? {} : { portCalls: portCallsOf(log, redaction) }),
      ...identity,
      ...deployment,
    };
    return yield* Result.match(encodeWire(wire), {
      onFailure: (error) => Effect.die(error),
      onSuccess: (json) => Effect.succeed(json),
    });
  });
});

const decoder = untrustedDecoder(DiagnosticsWire, { unknownKeys: "refuse" });

/**
 * A body as a diagnostics reading, or the reason it is not one.
 *
 * Text goes through core's untrusted decoder: `NotJson`, `TooDeep` past the decode bound, or
 * `Malformed` for an undeclared key, a `Failed` that carries text, or any other shape the wire does
 * not state. Never throws.
 */
export const decodeDiagnostics = decoder.decodeText;
