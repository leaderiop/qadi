/**
 * The one read of a decision result, exercised as a pure function.
 *
 * What a guard renders, what the gate registry reports and what
 * `currentDecision` returns are all projections of `outcomeOf`, so the rules
 * (ADR-QD-017's stale read, INV-QD-006's failure-is-not-denial, BEH-QD-149's
 * seeded-is-decided) are asserted here once, over every shape an
 * `AsyncResult` can take. The atom-driven rows that reach those shapes through
 * a real decision atom stay in `@qadi/react`, which owns the atoms.
 */
import * as Cause from "effect/Cause";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as FastCheck from "fast-check";
import { describe, expect, it } from "vitest";
import { attributeResolverPort } from "../src/AttributeResolver.ts";
import { Allow, Deny } from "../src/Decision.ts";
import type { AllowingTrace, DenyingTrace } from "../src/Decision.ts";
import type { DecisionResult } from "../src/DecisionOutcome.ts";
import { currentDecision, outcomeOf } from "../src/DecisionOutcome.ts";
import type { EvaluationError } from "../src/Errors.ts";
import { makeSubjectId } from "../src/Identity.ts";
import type { ClientDecision } from "../src/SeededDecision.ts";
import { SeededAllow, SeededDeny, isSeeded, permits } from "../src/SeededDecision.ts";
import { SubjectKey } from "../src/SubjectKey.ts";

const subjectId = makeSubjectId("u1");
const allowTrace: AllowingTrace = {
  policyTag: "HasAttribute",
  allowed: true,
  children: [],
  obligations: [],
};
const denyTrace: DenyingTrace = {
  policyTag: "HasAttribute",
  allowed: false,
  reason: "no",
  children: [],
  obligations: [],
};

const evaluatedAllow = new Allow({
  evaluationId: "e-allow",
  subjectId,
  durationMillis: 1,
  trace: allowTrace,
});
const evaluatedDeny = new Deny({
  evaluationId: "e-deny",
  subjectId,
  durationMillis: 1,
  trace: denyTrace,
});
const seededAllow = new SeededAllow({
  evaluationId: "s-allow",
  subjectId,
  durationMillis: 0,
  obligations: [],
  disclosure: { _tag: "Withheld" },
});
const seededDeny = new SeededDeny({
  evaluationId: "s-deny",
  subjectId,
  durationMillis: 0,
  disclosure: { _tag: "Withheld" },
});


describe("outcomeOf", () => {
  it("returns one shared value for the two non-answers", () => {
    const initial: DecisionResult = AsyncResult.initial();
    expect(outcomeOf(initial)).toBe(outcomeOf(AsyncResult.initial(true)));
    const recheck: DecisionResult = AsyncResult.success(evaluatedAllow, { waiting: true });
    const failedRecheck: DecisionResult = AsyncResult.failure(Cause.fail(cause), {
      waiting: true,
    });
    expect(outcomeOf(recheck)).toBe(outcomeOf(failedRecheck));
  });

  it("carries a failure's cause, and nothing else", () => {
    const failed = outcomeOf(
      AsyncResult.failure(Cause.fail(cause), {
        previousSuccess: Option.some(AsyncResult.success(evaluatedAllow)),
      }),
    );
    expect(failed._tag).toBe("Failed");
    expect(Object.keys(failed).sort()).toEqual(["_tag", "cause"]);
  });
});

const cause: EvaluationError = attributeResolverPort.failure([makeSubjectId("u"), "standing"], "down");

const keyOf = (digit: string): SubjectKey =>
  Schema.decodeUnknownSync(SubjectKey)(`u1#${digit.repeat(43)}`);
const keyA = keyOf("A");
const keyB = keyOf("B");
const keyedAllow = new SeededAllow({
  evaluationId: "k-allow",
  subjectId,
  subjectKey: keyA,
  durationMillis: 0,
  obligations: [],
  disclosure: { _tag: "Withheld" },
});
const keyedDeny = new SeededDeny({
  evaluationId: "k-deny",
  subjectId,
  subjectKey: keyA,
  durationMillis: 0,
  disclosure: { _tag: "Withheld" },
});

const decisionArbitrary: FastCheck.Arbitrary<ClientDecision> = FastCheck.constantFrom<
  ClientDecision
>(evaluatedAllow, evaluatedDeny, seededAllow, seededDeny, keyedAllow, keyedDeny);

/** Every shape an `AsyncResult<ClientDecision, EvaluationError>` can take. */
const resultArbitrary: FastCheck.Arbitrary<DecisionResult> = FastCheck.oneof(
  FastCheck.boolean().map((waiting): DecisionResult => AsyncResult.initial(waiting)),
  FastCheck.tuple(decisionArbitrary, FastCheck.boolean()).map(
    ([decision, waiting]): DecisionResult => AsyncResult.success(decision, { waiting }),
  ),
  FastCheck.tuple(FastCheck.option(decisionArbitrary, { nil: undefined }), FastCheck.boolean()).map(
    ([previous, waiting]): DecisionResult =>
      AsyncResult.failure(Cause.fail(cause), {
        previousSuccess:
          previous === undefined ? Option.none() : Option.some(AsyncResult.success(previous)),
        waiting,
      }),
  ),
);

describe("outcomeOf, over every result", () => {
  it("never reads a waiting result as an answer", () => {
    FastCheck.assert(
      FastCheck.property(resultArbitrary, (result) => {
        const tag = outcomeOf(result)._tag;
        if (result.waiting) expect(["Pending", "Rechecking"]).toContain(tag);
        if (AsyncResult.isInitial(result)) expect(tag).toBe("Pending");
      }),
    );
  });

  it("never reads a failure's previous success", () => {
    FastCheck.assert(
      FastCheck.property(resultArbitrary, (result) => {
        const outcome = outcomeOf(result);
        if (AsyncResult.isFailure(result) && !result.waiting) expect(outcome._tag).toBe("Failed");
        expect(Object.keys(outcome)).not.toContain("previousSuccess");
        expect(Object.keys(outcome)).not.toContain("value");
      }),
    );
  });

  it("agrees with currentDecision and permits", () => {
    FastCheck.assert(
      FastCheck.property(resultArbitrary, (result) => {
        const outcome = outcomeOf(result);
        const decision = currentDecision(result);
        const answered = outcome._tag === "Allowed" || outcome._tag === "Denied";
        expect(decision !== undefined).toBe(answered);
        if (outcome._tag === "Allowed" || outcome._tag === "Denied") {
          expect(decision).toBe(outcome.decision);
          expect(outcome._tag === "Allowed").toBe(permits(outcome.decision));
        }
        if (AsyncResult.isSuccess(result) && !result.waiting) expect(decision).toBe(result.value);
      }),
    );
  });
});

describe("outcomeOf, the covered re-check (INV-QD-463)", () => {
  const currentArbitrary: FastCheck.Arbitrary<SubjectKey | undefined> = FastCheck.constantFrom(
    keyA,
    keyB,
    undefined,
  );

  /** The rule table, row by row, written out independently of the implementation. */
  const expected = (result: DecisionResult, current: SubjectKey | undefined): string => {
    if (AsyncResult.isInitial(result)) return "Pending";
    if (!result.waiting) {
      if (AsyncResult.isFailure(result)) return "Failed";
      return permits(result.value) ? "Allowed" : "Denied";
    }
    if (AsyncResult.isFailure(result)) return "Rechecking";
    const decision = result.value;
    if (!isSeeded(decision)) return "Rechecking";
    const covered = decision.subjectKey !== undefined && decision.subjectKey === current;
    if (!covered) return "Pending";
    return permits(decision) ? "Allowed" : "Denied";
  };

  it("reads each result as its row of the table, for every current key", () => {
    FastCheck.assert(
      FastCheck.property(resultArbitrary, currentArbitrary, (result, current) => {
        expect(outcomeOf(result, current)._tag).toBe(expected(result, current));
        expect(currentDecision(result, current) !== undefined).toBe(
          ["Allowed", "Denied"].includes(expected(result, current)),
        );
      }),
    );
  });

  it("reads a waiting seed as its verdict only for its own key", () => {
    const waiting = (seed: ClientDecision): DecisionResult =>
      AsyncResult.success(seed, { waiting: true });
    expect(outcomeOf(waiting(keyedAllow), keyA)._tag).toBe("Allowed");
    expect(outcomeOf(waiting(keyedDeny), keyA)._tag).toBe("Denied");
    expect(outcomeOf(waiting(keyedAllow), keyB)._tag).toBe("Pending");
    expect(outcomeOf(waiting(keyedAllow))._tag).toBe("Pending");
    expect(outcomeOf(waiting(seededAllow), keyA)._tag).toBe("Pending");
    expect(outcomeOf(waiting(evaluatedAllow), keyA)._tag).toBe("Rechecking");
  });

  it("never reads a failure's previous success, whatever the key", () => {
    FastCheck.assert(
      FastCheck.property(resultArbitrary, currentArbitrary, (result, current) => {
        const outcome = outcomeOf(result, current);
        if (AsyncResult.isFailure(result)) {
          expect(outcome._tag).toBe(result.waiting ? "Rechecking" : "Failed");
        }
      }),
    );
  });
});
