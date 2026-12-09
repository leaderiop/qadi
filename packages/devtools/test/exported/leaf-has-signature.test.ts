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
  // Recorded outcome: Deny, from evaluation "ev-HasSignature".
  it.effect("Deny for alice", () =>
    Effect.gen(function* () {
      const policy = yield* fromJsonValue({
        _tag: "HasSignature",
        meaning: "approved",
        scope: "Resource",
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
        },
      }).pipe(
        Effect.provide(
          Layer.merge(
            currentSubjectLayer(subject),
            evaluationEnvironment({ ports, idPrefix: "sim", clock: TestClock.layer(), shadow: "sinkAndCache" }),
          ),
        ),
      );
      expect(isAllowed(decision)).toBe(false);
    }),
  );
});
