import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as TestClock from "effect/testing/TestClock";
import {
  AttributeResolverNone,
  CustomPredicateNone,
  DecisionHistoryUnknown,
  RelationshipResolverNever,
  SignatureHistoryNone,
  currentSubjectLayer,
  evaluate,
  evaluationEnvironment,
  fromJsonValue,
  isAllowed,
  makeSubject,
  mergePorts,
} from "@qadi/core";

describe("exported decision", () => {
  // Recorded outcome: Allow, from evaluation "ev-HasResourceAttribute".
  it.effect("Allow for alice", () =>
    Effect.gen(function* () {
      const policy = yield* fromJsonValue({
        _tag: "HasResourceAttribute",
        attribute: "status",
        matcher: {
          _tag: "Eq",
          ref: {
            _tag: "LiteralRef",
            value: "open",
          },
        },
      });
      const ports = mergePorts({
        AttributeResolver: AttributeResolverNone,
        DecisionHistory: DecisionHistoryUnknown,
        RelationshipResolver: RelationshipResolverNever,
        CustomPredicate: CustomPredicateNone,
        SignatureHistory: SignatureHistoryNone,
      });
      const subject = makeSubject({
        id: "alice",
        roles: [],
        permissions: [],
        attributes: {},
      });
      const decision = yield* evaluate(policy, {
        resource: {
          id: "doc-1",
          status: "open",
        },
      }).pipe(
        Effect.provide(
          Layer.merge(
            currentSubjectLayer(subject),
            evaluationEnvironment({ ports, idPrefix: "sim", clock: TestClock.layer(), shadow: "sinkAndCache" }),
          ),
        ),
      );
      expect(isAllowed(decision)).toBe(true);
      if (isAllowed(decision)) {
        expect(decision.visibleFields).toBeUndefined();
        expect(decision.obligations.map((duty) => duty.id)).toEqual([]);
      }
    }),
  );
});
