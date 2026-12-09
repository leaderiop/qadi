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

// "resource.meta" (Erased): replace with the real value.
const stand_in_1: string = "";

// "subject.roles" (Unseeded): replace with the real value.
const stand_in_2: ReadonlyArray<string> = [];

// "subject.permissions" (Unseeded): replace with the real value.
const stand_in_3: ReadonlyArray<PermissionKey> = [];

// "subject.attributes" (Unseeded): replace with the real value.
const stand_in_4: Readonly<Record<string, unknown>> = {};

// "ports.attributes" (Unseeded): replace with the real value.
const stand_in_5: Readonly<Record<string, unknown>> = {};

// "ports.relationships" (Unseeded): replace with the real value.
const stand_in_6: ReadonlyArray<RelationshipEdgeInput> = [];

// "ports.history" (Unseeded): replace with the real value.
const stand_in_7: ReadonlyArray<ActedEventInput> = [];

// "ports.signatures" (Unseeded): replace with the real value.
const stand_in_8: ReadonlyArray<SignatureInput> = [];

describe("exported decision", () => {
  // Recorded outcome: Allow, from evaluation "ev-reduced".
  // The dock's own run of this question did not give that outcome, so the case is skipped, never asserted:
  // fill in stand_in_1, stand_in_2, stand_in_3, stand_in_4, stand_in_5, stand_in_6, stand_in_7, stand_in_8 (the placeholders above), then remove .skip.
  it.effect.skip("Allow for alice, read", () =>
    Effect.gen(function* () {
      const policy = yield* fromJsonValue({
        _tag: "HasResourceAttribute",
        attribute: "meta",
        matcher: {
          _tag: "FieldMatch",
          field: "secret",
          matcher: {
            _tag: "Eq",
            ref: {
              _tag: "LiteralRef",
              value: "s",
            },
          },
        },
      });
      const ports = mergePorts({
        AttributeResolver: attributeResolverFromRecord(stand_in_5),
        DecisionHistory: decisionHistoryFromEvents(stand_in_7),
        RelationshipResolver: relationshipResolverFromEdges(stand_in_6),
        CustomPredicate: CustomPredicateNone,
        SignatureHistory: signatureHistoryFromSignatures(stand_in_8),
      });
      const subject = makeSubject({
        id: "alice",
        roles: stand_in_2,
        permissions: stand_in_3,
        attributes: stand_in_4,
      });
      const decision = yield* evaluate(policy, {
        action: "read",
        resource: {
          id: "doc-1",
          meta: stand_in_1,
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
