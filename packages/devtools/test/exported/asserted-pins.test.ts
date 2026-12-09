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

describe("exported pins", () => {
  // Pinned expectation: Allow.
  it.effect("alice may read", () =>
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
    }),
  );

  // Pinned expectation: Deny.
  it.effect("an editor is not an admin", () =>
    Effect.gen(function* () {
      const policy = yield* fromJsonValue({
        _tag: "HasRole",
        role: "admin",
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
        roles: [
          "editor",
        ],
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
      expect(isAllowed(decision)).toBe(false);
    }),
  );
});
