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
  // Recorded outcome: Allow, from evaluation "ev-composite".
  it.effect("Allow for alice, read", () =>
    Effect.gen(function* () {
      const policy = yield* fromJsonValue({
        _tag: "AllOf",
        policies: [
          {
            _tag: "HasAction",
            action: "read",
            fields: [
              "title",
              "body",
            ],
          },
          {
            _tag: "Obliged",
            obligation: {
              id: "audit",
              attributes: {},
              advisory: false,
            },
            policy: {
              _tag: "Not",
              policy: {
                _tag: "HasRole",
                role: "suspended",
              },
            },
          },
        ],
        fieldStrategy: "Intersection",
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
        action: "read",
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
        expect(decision.visibleFields).toEqual([
          "title",
          "body",
        ]);
        expect(decision.obligations.map((duty) => duty.id)).toEqual([
          "audit",
        ]);
      }
    }),
  );
});
