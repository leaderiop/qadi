/**
 * The pure model builders the island's tests share: records, traces, a collector double and sources.
 *
 * Nothing here touches React or `act`, so a test that drives the dock without `act` (the Effect UI host)
 * can import a record without switching React's act environment on; `fixtures.ts` re-exports all of it
 * beside the steps that drive a mounted dock.
 */
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Stream from "effect/Stream";
import {
  Allow,
  Decided,
  DecisionRecord,
  Deny,
  Failed,
  MissingResource,
  ObligationRecord,
  StoredRecord,
  hasPermission,
  makeResourceId,
  makeSubjectId,
  permission,
} from "@qadi/core";
import { NO_DROPS } from "@qadi/core";
import type { AllowingTrace, DenyingTrace, EvaluationError, ObligationOutcome, Policy } from "@qadi/core";
import type { PortCallCollector, PortCallLog, Source } from "@qadi/devtools";

export const read = permission("doc", "read");
export const readPolicy: Policy = hasPermission(read);

/** A minimal allowing trace for the policy above. */
export const allowTrace: AllowingTrace = {
  policyTag: "HasPermission",
  allowed: true,
  children: [],
  obligations: [],
};

export const denyTrace: DenyingTrace = {
  policyTag: "HasPermission",
  allowed: false,
  reason: "the subject does not hold doc:read",
  children: [],
  obligations: [],
};

export const allow = (options?: {
  readonly evaluationId?: string;
  readonly subjectId?: string;
  readonly durationMillis?: number;
  readonly trace?: AllowingTrace;
  readonly visibleFields?: ReadonlyArray<string> | undefined;
  readonly obligations?: ReadonlyArray<Allow["obligations"][number]>;
}): Allow =>
  new Allow({
    evaluationId: options?.evaluationId ?? "ev-1",
    subjectId: makeSubjectId(options?.subjectId ?? "alice"),
    durationMillis: options?.durationMillis ?? 1,
    trace: {
      ...(options?.trace ?? allowTrace),
      // The decision reads both from its trace, so an override goes into the trace.
      ...(options !== undefined && Object.hasOwn(options, "visibleFields") ? { visibleFields: options.visibleFields } : {}),
      ...(options?.obligations === undefined ? {} : { obligations: options.obligations }),
    },
  });

export const deny = (options?: {
  readonly evaluationId?: string;
  readonly subjectId?: string;
  readonly reason?: string;
  readonly trace?: DenyingTrace;
}): Deny =>
  new Deny({
    evaluationId: options?.evaluationId ?? "ev-1",
    subjectId: makeSubjectId(options?.subjectId ?? "alice"),
    durationMillis: 1,
    trace: { ...(options?.trace ?? denyTrace), ...(options?.reason === undefined ? {} : { reason: options.reason }) },
  });

/** A `Decision` record, stamped. The workhorse of these tests. */
export const decisionRecord = (options?: {
  readonly evaluationId?: string;
  readonly at?: number;
  readonly environment?: string;
  readonly subjectId?: string;
  readonly policy?: Policy;
  readonly action?: string;
  readonly resource?: Record<string, unknown>;
  readonly cache?: DecisionRecord["cache"];
  readonly erased?: DecisionRecord["erased"];
  readonly traceId?: string;
  readonly spanId?: string;
  readonly policyRef?: string;
  readonly outcome?: DecisionRecord["outcome"];
}): StoredRecord =>
  new StoredRecord({
    environment: options?.environment ?? "Server",
    record: new DecisionRecord({
      evaluationId: options?.evaluationId ?? "ev-1",
      at: options?.at ?? 1_000,
      subjectId: makeSubjectId(options?.subjectId ?? "alice"),
      policy: options?.policy ?? readPolicy,
      ...(options?.resource === undefined ? {} : { resource: options.resource }),
      ...(options?.action === undefined ? {} : { action: options.action }),
      ...(options?.cache === undefined ? {} : { cache: options.cache }),
      ...(options?.erased === undefined ? {} : { erased: options.erased }),
      ...(options?.traceId === undefined ? {} : { traceId: options.traceId }),
      ...(options?.spanId === undefined ? {} : { spanId: options.spanId }),
      ...(options?.policyRef === undefined ? {} : { policyRef: options.policyRef }),
      outcome:
        options?.outcome ?? new Decided({ decision: allow({ evaluationId: options?.evaluationId ?? "ev-1" }) }),
    }),
  });

/** A `Decision` record whose evaluation broke. Not a denial. */
export const failedRecord = (options?: {
  readonly evaluationId?: string;
  readonly at?: number;
  readonly environment?: string;
  readonly subjectId?: string;
  readonly error?: EvaluationError;
}): StoredRecord =>
  decisionRecord({
    ...(options?.evaluationId === undefined ? {} : { evaluationId: options.evaluationId }),
    ...(options?.at === undefined ? {} : { at: options.at }),
    ...(options?.environment === undefined ? {} : { environment: options.environment }),
    ...(options?.subjectId === undefined ? {} : { subjectId: options.subjectId }),
    outcome: new Failed({ error: options?.error ?? new MissingResource({ attribute: "doc.ownerId" }) }),
  });

export const obligationRecord = (options?: {
  readonly evaluationId?: string;
  readonly at?: number;
  readonly environment?: string;
  readonly outcome?: ObligationOutcome;
  readonly obligationIds?: ReadonlyArray<string>;
  readonly subjectId?: string;
  readonly action?: string;
  readonly resourceId?: string;
  readonly traceId?: string;
  readonly spanId?: string;
}): StoredRecord =>
  new StoredRecord({
    environment: options?.environment ?? "Server",
    record: new ObligationRecord({
      evaluationId: options?.evaluationId ?? "ev-1",
      at: options?.at ?? 1_001,
      outcome: options?.outcome ?? "Discharged",
      obligationIds: options?.obligationIds ?? ["audit"],
      ...(options?.subjectId === undefined ? {} : { subjectId: makeSubjectId(options.subjectId) }),
      ...(options?.action === undefined ? {} : { action: options.action }),
      ...(options?.resourceId === undefined ? {} : { resourceId: makeResourceId(options.resourceId) }),
      ...(options?.traceId === undefined ? {} : { traceId: options.traceId }),
      ...(options?.spanId === undefined ? {} : { spanId: options.spanId }),
    }),
  });

const emptyLog: PortCallLog = { calls: [], dropped: 0, capacity: 10 };

/**
 * A port-call collector whose snapshot counts its calls and answers by script.
 *
 * `script` is given the 1-based call number and answers that sample's log; the default answers an empty
 * log every time.
 */
export const makeCollectorDouble = (
  script: (call: number) => PortCallLog = () => emptyLog,
): {
  readonly state: { calls: number };
  readonly collector: PortCallCollector;
} => {
  const state = { calls: 0 };
  return {
    state,
    collector: {
      layer: Layer.empty,
      snapshot: Effect.sync(() => {
        state.calls += 1;
        return script(state.calls);
      }),
    },
  };
};

/** A source whose read succeeds with one record, then dies: the timeline stops with a reason of `boom`. */
export const dyingSource = (): Source => ({
  read: Effect.succeed({
    backlog: [decisionRecord({ evaluationId: "a", at: 100 })],
    live: Stream.die(new Error("boom")),
  }),
});

/** A collector that throws on every call and counts the calls: the diagnostics poll stops before it took a reading. */
export const throwing = () =>
  makeCollectorDouble(() => {
    throw new Error("the collector blew up");
  });

/** A source that delivers `records` as its backlog and nothing live. */
export const sourceOf = (records: ReadonlyArray<StoredRecord>): Source => ({
  read: Effect.succeed({ backlog: records, live: Stream.empty, dropped: Effect.succeed(NO_DROPS) }),
});

