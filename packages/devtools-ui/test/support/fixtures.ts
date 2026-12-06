/**
 * The model fixtures the ported shell, log and stop tests share, copied from `@qadi/devtools`'s own test
 * helpers and re-pointed to public names.
 *
 * A record is built directly from `@qadi/core`'s classes, because the dock's whole contract is that it
 * consumes records; no evaluator is needed to get one. `makeCollectorDouble` is the diagnostics poll's
 * probe: a collector whose snapshot counts its calls and answers by script, where a script that throws is
 * a defect in the sample and stops the poll.
 */
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Stream from "effect/Stream";
import { expect, vi } from "vitest";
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
import type {
  AllowingTrace,
  DenyingTrace,
  EvaluationError,
  ObligationOutcome,
  Policy,
} from "@qadi/core";
import type { PortCallCollector, PortCallLog, Source } from "@qadi/devtools";
import { inAct } from "../dock/act.ts";
import type { MountedDock } from "./mountDock.ts";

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
}): Allow =>
  new Allow({
    evaluationId: options?.evaluationId ?? "ev-1",
    subjectId: makeSubjectId(options?.subjectId ?? "alice"),
    durationMillis: options?.durationMillis ?? 1,
    trace: allowTrace,
  });

export const deny = (options?: {
  readonly evaluationId?: string;
  readonly subjectId?: string;
  readonly reason?: string;
}): Deny =>
  new Deny({
    evaluationId: options?.evaluationId ?? "ev-1",
    subjectId: makeSubjectId(options?.subjectId ?? "alice"),
    durationMillis: 1,
    trace: { ...denyTrace, ...(options?.reason === undefined ? {} : { reason: options.reason }) },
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

// ---------------------------------------------------------------------------
// Steps the ported tests share: driving the mounted dock the way a reader does.
// ---------------------------------------------------------------------------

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

/** Lets what a step scheduled commit, twice, as the old dock's tests did. */
export const settle = async (): Promise<void> => {
  await inAct(async () => {});
  await inAct(async () => {});
};

/** Opens the collapsed dock by its pill. */
export const openDock = (dock: MountedDock): Promise<void> =>
  inAct(() => dock.within.getByRole("button", /^Open Qadi devtools/).click());

/** Selects a tab by its role and name. */
export const goTo = (dock: MountedDock, tab: string): Promise<void> => inAct(() => dock.within.getByRole("tab", tab).click());

/** The text of the dock root's one alert region. */
export const alertText = (dock: MountedDock): string => dock.root.querySelector("[role=alert]")?.textContent ?? "";

/** The number of elements of the root that carry the alert role. */
export const alertCount = (dock: MountedDock): number => dock.root.querySelectorAll("[role=alert]").length;

/** The stop cards on the screen now. */
export const stopCards = (dock: MountedDock): ReadonlyArray<HTMLElement> =>
  Array.from(dock.root.querySelectorAll<HTMLElement>("[data-testid=qadi-stop-card]"));

/** The one stop card on the screen, once the screen has drawn it. */
export const stopCard = async (dock: MountedDock): Promise<HTMLElement> => {
  await inAct(() => vi.waitFor(() => expect(stopCards(dock).length).toBe(1)));
  const [card] = stopCards(dock);
  if (card === undefined) throw new Error("no stop card");
  return card;
};
