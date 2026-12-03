/**
 * `subjectPending` and `awaitingSubject`, exercised without rendering.
 *
 * The provider writes the subject from an effect, so for one render a settled
 * result is the previous subject's answer; these two decide when that window
 * is open and mark the result so `outcomeOf` reads it as a re-check
 * (ADR-QD-218). `outcomeOf` is `@qadi/core`'s.
 */
import {
  Allow,
  Deny,
  SeededAllow,
  SeededDeny,
  attributeResolverPort,
  currentDecision,
  isSeeded,
  makeSubject,
  makeSubjectId,
  outcomeOf,
} from "@qadi/core";
import type { AllowingTrace, ClientDecision, DecisionResult, DenyingTrace, EvaluationError } from "@qadi/core";
import * as Cause from "effect/Cause";
import * as Option from "effect/Option";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as FastCheck from "fast-check";
import { describe, expect, it } from "vitest";
import { awaitingSubject, subjectPending } from "../src/SubjectPending.ts";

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


const cause: EvaluationError = attributeResolverPort.failure([makeSubjectId("u"), "standing"], "down");

const decisionArbitrary: FastCheck.Arbitrary<ClientDecision> = FastCheck.constantFrom<
  ClientDecision
>(evaluatedAllow, evaluatedDeny, seededAllow, seededDeny);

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


// Catches: dropping the negation, comparing by identity, comparing by id alone.
describe("subjectPending", () => {
  const held = makeSubject({ id: "u1", permissions: ["doc:read"], attributes: { team: { name: "a" } } });

  it("is not pending when neither side has a subject", () => {
    expect(subjectPending(undefined, undefined)).toBe(false);
  });

  it("is pending when only the asked subject is missing", () => {
    expect(subjectPending(undefined, held)).toBe(true);
  });

  it("is pending when only the held subject is missing", () => {
    expect(subjectPending(held, undefined)).toBe(true);
  });

  it("is not pending for the same object", () => {
    expect(subjectPending(held, held)).toBe(false);
  });

  it("is not pending for a fresh subject equal by structure", () => {
    expect(
      subjectPending(
        makeSubject({ id: "u1", permissions: ["doc:read"], attributes: { team: { name: "a" } } }),
        held,
      ),
    ).toBe(false);
  });

  it("is pending for the same id with a role added", () => {
    expect(
      subjectPending(makeSubject({ id: "u1", roles: ["admin"] }), makeSubject({ id: "u1" })),
    ).toBe(true);
  });

  it("is pending for another id", () => {
    expect(subjectPending(makeSubject({ id: "u2" }), makeSubject({ id: "u1" }))).toBe(true);
  });

  it("is not pending for equal nested attributes built separately", () => {
    expect(
      subjectPending(
        makeSubject({ id: "u1", attributes: { profile: { tags: ["x", "y"], limits: { n: 1 } } } }),
        makeSubject({ id: "u1", attributes: { profile: { tags: ["x", "y"], limits: { n: 1 } } } }),
      ),
    ).toBe(false);
  });
});

// Catches: marking regardless of `pending`, and a mark that reads a settled result as an answer.
describe("awaitingSubject", () => {
  it("returns the very result it was given when nothing is pending", () => {
    FastCheck.assert(
      FastCheck.property(resultArbitrary, (result) => {
        expect(awaitingSubject(result, false)).toBe(result);
      }),
    );
  });

  it("reads Pending for a first ask or a held seed and Rechecking for anything else while pending", () => {
    FastCheck.assert(
      FastCheck.property(resultArbitrary, (result) => {
        const tag = outcomeOf(awaitingSubject(result, true))._tag;
        // A seed, settled or already waiting, reads Pending: with no current key it is covered by nothing.
        const heldSeed = AsyncResult.isSuccess(result) && isSeeded(result.value);
        expect(tag).toBe(AsyncResult.isInitial(result) || heldSeed ? "Pending" : "Rechecking");
      }),
    );
  });

  it("never reads a previous subject's settled seed as an answer while pending", () => {
    for (const seed of [seededAllow, seededDeny]) {
      const settled: DecisionResult = AsyncResult.success(seed);
      expect(outcomeOf(settled)._tag).not.toBe("Pending");
      const pending = awaitingSubject(settled, true);
      expect(outcomeOf(pending)._tag).toBe("Pending");
      expect(currentDecision(pending)).toBeUndefined();
    }
  });

  it("returns a result that is already waiting as the same object", () => {
    FastCheck.assert(
      FastCheck.property(
        resultArbitrary.filter((result) => result.waiting),
        (result) => {
          expect(awaitingSubject(result, true)).toBe(result);
        },
      ),
    );
  });

  it("keeps a failure's cause", () => {
    FastCheck.assert(
      FastCheck.property(
        resultArbitrary.filter(AsyncResult.isFailure),
        (result) => {
          const marked = awaitingSubject(result, true);
          expect(AsyncResult.isFailure(marked) && marked.cause).toBe(result.cause);
        },
      ),
    );
  });
});
