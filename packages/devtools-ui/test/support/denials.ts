/**
 * Recorded denials from a real `evaluate`, so a why-not test reads the same trace the evaluator wrote and the
 * session's calibration compares the simulator with the evaluator (ADR-QD-246).
 *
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
  evaluationId: string,
  options: { readonly policy?: Policy; readonly dept?: string; readonly at?: number } = {},
): Promise<StoredRecord> => {
  const policy = options.policy ?? twoBranchPolicy;
  return Effect.runPromise(
    evaluate(policy, {}).pipe(
      Effect.provide(Layer.mergeAll(currentSubjectLayer(subjectIn(options.dept ?? "sports")), EvaluationServicesNone)),
      Effect.map((decision) =>
        decisionRecord({ evaluationId, policy, outcome: new Decided({ decision }), ...(options.at === undefined ? {} : { at: options.at }) }),
      ),
    ),
  );
};
