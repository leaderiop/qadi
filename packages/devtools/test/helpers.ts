/**
 * Record builders for the devtools tests.
 *
 * Every test in this package needs `StoredRecord`s and none of them should need
 * an evaluator to get one — the model's whole contract is that it consumes
 * records, so building them directly is testing it at its actual boundary. The
 * few tests that *do* want a real evaluation (the end-to-end ones) call
 * `evaluate` and let a sink produce the record, which is a different and
 * deliberately smaller set.
 */
import * as Effect from "effect/Effect";
import * as TestClock from "effect/testing/TestClock";
import { DiagnosticsStatus } from "../src/model/DiagnosticsFeed.ts";
import { noStops } from "../src/model/StopLedger.ts";
import type { Parent } from "../src/model/ExternalStore.ts";
import type { DiagnosticsNoticeProps } from "../src/react/DiagnosticsNotice.tsx";
import {
  Allow,
  Decided,
  DecisionRecord,
  Deny,
  Failed,
  GatePolicy,
  hasPermission,
  makeResourceId,
  makeSubjectId,
  MissingResource,
  ObligationRecord,
  permission,
  StoredRecord,
} from "@qadi/core";
import type {
  AllowingTrace,
  DenyingTrace,
  EvaluationError,
  GateInstance,
  GateState,
  ObligationOutcome,
  Policy,
  Resource,
} from "@qadi/core";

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
      ...(options !== undefined && Object.hasOwn(options, "visibleFields")
        ? { visibleFields: options.visibleFields }
        : {}),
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
    trace: {
      ...(options?.trace ?? denyTrace),
      ...(options?.reason === undefined ? {} : { reason: options.reason }),
    },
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
      outcome:
        options?.outcome ?? new Decided({ decision: allow({ evaluationId: options?.evaluationId ?? "ev-1" }) }),
    }),
  });

/** A `Decision` record whose evaluation broke. Not a denial — INV-QD-006. */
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
    outcome: new Failed({
      error: options?.error ?? new MissingResource({ attribute: "doc.ownerId" }),
    }),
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
    }),
  });

// ---------------------------------------------------------------------------
// ARCH-02 — chain builder
// ---------------------------------------------------------------------------

/** An n-deep single-child chain, built iteratively so building cannot overflow. */
export const chain = <T>(wrap: (inner: T) => T, n: number, leaf: T): T => {
  let current = leaf;
  for (let i = 0; i < n; i++) current = wrap(current);
  return current;
};

/** Lets every fiber forked so far run to its next suspension before a clock step. */
export const settleTurns = Effect.gen(function* () {
  for (let i = 0; i < 20; i++) yield* Effect.yieldNow;
});

/** Settles every fiber, steps the clock one poll interval, settles again. */
export const tick = Effect.gen(function* () {
  yield* settleTurns;
  yield* TestClock.adjust("2 seconds");
  yield* settleTurns;
});

/** One live guard asking `policy`, in the Allowed state unless a test says otherwise. */
export const guard = (
  id: string,
  policy: Policy,
  fields?: { readonly state?: GateState; readonly resource?: Resource | undefined },
): GateInstance => ({
  id,
  binding: "react",
  kind: "Can",
  policy: GatePolicy.Body({ policy }),
  state: fields?.state ?? "Allowed",
  decisionId: undefined,
  resource: fields?.resource,
  element: undefined,
});

/**
 * An instance whose state is outside core's union: a registry from a newer core than the
 * dock was built against. Core keeps the `Unrecognised` row for it, so the tests that feed one
 * build it here, by intersection and with no cast.
 */
export const skewedState = (instance: GateInstance, state: string): GateInstance =>
  Object.assign({}, instance, { state });

/** A counter of one store's notifications, subscribed from now on. */
export const heardOn = (store: Parent) => {
  const heard = { calls: 0 };
  store.subscribe(() => {
    heard.calls += 1;
  });
  return heard;
};

/** Whether `run` threw and what it threw, so a falsy thrown value (`undefined`, `null`) still counts as a throw. */
export const thrownBy = (run: () => void): { readonly threw: boolean; readonly thrown: unknown } => {
  try {
    run();
    return { threw: false, thrown: undefined };
  } catch (thrown) {
    return { threw: true, thrown };
  }
};

/** The binding for a panel rendered on its own, in a live poll. */
export const liveNotice: DiagnosticsNoticeProps = {
  status: DiagnosticsStatus.Live(),
  onRestart: () => undefined,
  announced: { ledger: noStops, record: () => undefined },
};

/**
 * A thrown value that can be neither stringified nor asked for its message.
 *
 * The one hostile value the thrown-value tests share (ADR-QD-182): both its
 * `toString` and its `message` getter throw, so a copy of `thrownMessage` that
 * guards only one of them fails here.
 */
export const hostile = {
  toString(): string {
    throw new Error("toString threw");
  },
  get message(): string {
    throw new Error("message threw");
  },
};

/** An `Error` whose `message` getter throws, so `String` of it throws too. */
export const hostileError = Object.defineProperty(new Error("unread"), "message", {
  get(): string {
    throw new Error("message threw");
  },
});
