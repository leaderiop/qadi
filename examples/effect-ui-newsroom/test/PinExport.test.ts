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
  isAllowed,
  makeSubject,
  mergePorts,
} from "@qadi/core";
import { catalog } from "../src/domain/policies.ts";

describe("exported pin", () => {
  // Pinned expectation: Allow.
  it.effect("omar · publish · no resource", () =>
    Effect.gen(function* () {
      // Exported at policy hash ff908719.
      const policy = yield* Effect.fromOption(catalog.resolve(catalog.ref("publishArticle")));
      const ports = mergePorts({
        AttributeResolver: AttributeResolverNone,
        DecisionHistory: DecisionHistoryUnknown,
        RelationshipResolver: RelationshipResolverNever,
        CustomPredicate: CustomPredicateNone,
        SignatureHistory: SignatureHistoryNone,
      });
      const subject = makeSubject({
        id: "omar",
        roles: [
          "editor",
        ],
        permissions: [],
        attributes: {},
      });
      const decision = yield* evaluate(policy, {
        action: "publish",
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
});
