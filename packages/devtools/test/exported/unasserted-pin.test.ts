import { describe, it } from "@effect/vitest";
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
  makeSubject,
  mergePorts,
} from "@qadi/core";

describe("exported pin", () => {
  // This pin has no expectation, so the test only checks that its question can be evaluated.
  it.effect("alice's question runs", () =>
    Effect.gen(function* () {
      const policy = yield* fromJsonValue({
        _tag: "HasPermission",
        permission: {
          resource: "doc",
          action: "read",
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
        permissions: [
          "doc:read",
        ],
        attributes: {},
      });
      yield* evaluate(policy, {
        action: "read",
      }).pipe(
        Effect.provide(
          Layer.merge(
            currentSubjectLayer(subject),
            evaluationEnvironment({ ports, idPrefix: "sim", clock: TestClock.layer(), shadow: "sinkAndCache" }),
          ),
        ),
      );
    }),
  );
});
