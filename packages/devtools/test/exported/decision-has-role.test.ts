import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as TestClock from "effect/testing/TestClock";
import {
  CustomPredicateNone,
  attributeResolverFromRecord,
  currentSubjectLayer,
  decisionHistoryFromEvents,
  evaluate,
  evaluationEnvironment,
  fromJsonValue,
  isAllowed,
  makeSubject,
  mergePorts,
  relationshipResolverFromEdges,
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

// "ports.attributes" (Unseeded): replace with the real value.
const stand_in_4: Readonly<Record<string, unknown>> = {};

// "ports.relationships" (Unseeded): replace with the real value.
const stand_in_5: ReadonlyArray<RelationshipEdgeInput> = [];

// "ports.history" (Unseeded): replace with the real value.
const stand_in_6: ReadonlyArray<ActedEventInput> = [];

// "ports.signatures" (Unseeded): replace with the real value.
const stand_in_7: ReadonlyArray<SignatureInput> = [];

describe("exported decision", () => {
  // Recorded outcome: Allow, from evaluation "ev-has-role".
  it.effect("Allow for alice, read", () =>
    Effect.gen(function* () {
      const policy = yield* fromJsonValue({
        _tag: "Not",
        policy: {
          _tag: "HasRole",
          role: "suspended",
        },
      });
      const ports = mergePorts({
        AttributeResolver: attributeResolverFromRecord(stand_in_4),
        DecisionHistory: decisionHistoryFromEvents(stand_in_6),
        RelationshipResolver: relationshipResolverFromEdges(stand_in_5),
        CustomPredicate: CustomPredicateNone,
        SignatureHistory: signatureHistoryFromSignatures(stand_in_7),
      });
      const subject = makeSubject({
        id: "alice",
        roles: stand_in_1,
        permissions: stand_in_2,
        attributes: stand_in_3,
      });
      const decision = yield* evaluate(policy, {
        action: "read",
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
      expect(isAllowed(decision)).toBe(true);
      if (isAllowed(decision)) {
        expect(decision.visibleFields).toBeUndefined();
        expect(decision.obligations.map((duty) => duty.id)).toEqual([]);
      }
    }),
  );
});
