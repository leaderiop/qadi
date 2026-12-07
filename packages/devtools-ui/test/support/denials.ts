/**
 * Recorded denials from a real `evaluate`, so a why-not test reads the same trace the evaluator wrote and the
 * session's calibration compares the simulator with the evaluator (ADR-QD-246).
 *
 * The record's evaluation id is the decision's own, as a real sink writes it (a wire decode refuses a record whose two differ).
 * `deniedRecord` denies a subject who holds no role on a policy with two alternatives: the first is measured
 * (one requirement away) and the second short-circuited, so its department check was never asked.
 */
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import {
  Decided,
  EvaluationServicesNone,
  allOf,
  anyOf,
  currentSubjectLayer,
  eq,
  evaluate,
  hasAttribute,
  hasRole,
  literal,
  makeSubject,
} from "@qadi/core";
import type { AuthSubject, Policy, StoredRecord } from "@qadi/core";
import { decisionRecord } from "./records.ts";

export const twoBranchPolicy: Policy = anyOf([
  hasRole("admin"),
  allOf([hasRole("editor"), hasAttribute("dept", eq(literal("news")))]),
]);

const subjectIn = (dept: string): AuthSubject => makeSubject({ id: "alice", roles: [], permissions: [], attributes: { dept } });

/** The record of one real evaluation of `policy` for alice, who holds no role and works in `dept`. */
export const deniedRecord = (
  options: { readonly policy?: Policy; readonly dept?: string; readonly at?: number } = {},
): Promise<StoredRecord> => {
  const policy = options.policy ?? twoBranchPolicy;
  return Effect.runPromise(
    evaluate(policy, {}).pipe(
      Effect.provide(Layer.mergeAll(currentSubjectLayer(subjectIn(options.dept ?? "sports")), EvaluationServicesNone)),
      Effect.map((decision) =>
        decisionRecord({ evaluationId: decision.evaluationId, policy, outcome: new Decided({ decision }), ...(options.at === undefined ? {} : { at: options.at }) }),
      ),
    ),
  );
};

/**
 * The record of one real evaluation of `policy` for alice holding `roles`, so a diff test reads the traces the evaluator
 * wrote: the same policy with a role then without it flips exactly the nodes the roles decide.
 */
export const evaluatedRecord = (
  policy: Policy,
  roles: ReadonlyArray<string>,
  at: number,
  options: { readonly policyRef?: string } = {},
): Promise<StoredRecord> =>
  Effect.runPromise(
    evaluate(policy, {}).pipe(
      Effect.provide(
        Layer.mergeAll(
          currentSubjectLayer(makeSubject({ id: "alice", roles, permissions: [], attributes: {} })),
          EvaluationServicesNone,
        ),
      ),
      Effect.map((decision) =>
        decisionRecord({
          evaluationId: decision.evaluationId,
          policy,
          at,
          outcome: new Decided({ decision }),
          ...(options.policyRef === undefined ? {} : { policyRef: options.policyRef }),
        }),
      ),
    ),
  );
