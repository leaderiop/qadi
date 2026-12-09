import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as TestClock from "effect/testing/TestClock";
import {
  CustomPredicateNone,
  PortReply,
  attributeResolverPort,
  currentSubjectLayer,
  decisionHistoryFromEvents,
  evaluate,
  evaluationEnvironment,
  fromJsonValue,
  makeSubject,
  mergePorts,
  relationshipResolverFromEdges,
  scriptedPort,
  signatureHistoryFromSignatures,
} from "@qadi/core";
import type {
  ActedEventInput,
  PermissionKey,
  RelationshipEdgeInput,
  SignatureInput,
} from "@qadi/core";

// "subject.roles" (Unseeded): replace with the real value.
const stand_in_1: ReadonlyArray<string> = [];

// "subject.permissions" (Unseeded): replace with the real value.
const stand_in_2: ReadonlyArray<PermissionKey> = [];

// "subject.attributes" (Unseeded): replace with the real value.
const stand_in_3: Readonly<Record<string, unknown>> = {};

// "ports.relationships" (Unseeded): replace with the real value.
const stand_in_4: ReadonlyArray<RelationshipEdgeInput> = [];

// "ports.history" (Unseeded): replace with the real value.
const stand_in_5: ReadonlyArray<ActedEventInput> = [];

// "ports.signatures" (Unseeded): replace with the real value.
const stand_in_6: ReadonlyArray<SignatureInput> = [];

describe("exported decision", () => {
  // Recorded outcome: a failure, AttributeResolveError, from evaluation "ev-failing-port".
  it.effect("a failure, AttributeResolveError for alice", () =>
    Effect.gen(function* () {
      const policy = yield* fromJsonValue({
        _tag: "HasAttribute",
        attribute: "clearance",
        matcher: {
          _tag: "Gte",
          value: 1,
        },
      });
      const ports = mergePorts({
        AttributeResolver: scriptedPort(attributeResolverPort, () => PortReply.fail("the recorded port failure")).layer,
        DecisionHistory: decisionHistoryFromEvents(stand_in_5),
        RelationshipResolver: relationshipResolverFromEdges(stand_in_4),
        CustomPredicate: CustomPredicateNone,
        SignatureHistory: signatureHistoryFromSignatures(stand_in_6),
      });
      const subject = makeSubject({
        id: "alice",
        roles: stand_in_1,
        permissions: stand_in_2,
        attributes: stand_in_3,
      });
      const failure = yield* Effect.flip(evaluate(policy).pipe(
        Effect.provide(
          Layer.merge(
            currentSubjectLayer(subject),
            evaluationEnvironment({ ports, idPrefix: "sim", clock: TestClock.layer(), shadow: "sinkAndCache" }),
          ),
        ),
      ));
      expect(failure._tag).toBe("AttributeResolveError");
    }),
  );
});
