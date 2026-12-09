/**
 * The seal, stated from outside the diff (ADR-QD-247, INV-QD-491, T-125-53, T-125-54): a diff run
 * with the remedies grant, over questions of every origin including a strengthened one, reaches no
 * host port, writes no record to a sink and no entry to a cache, though all seven are in the scope it
 * runs in.
 *
 * Two of its checks are negatives, the failures a screenshot could never show, so the last step is a
 * control: the same recording port does record when it is used directly, and the diff did run.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import {
  AttributeResolver,
  DecisionCache,
  allOf,
  attributeResolverPort,
  customPredicatePort,
  decisionCacheLayer,
  decisionHistoryPort,
  gte,
  hasAttribute,
  hasRelationship,
  makeDecisionLog,
  makeSubjectId,
  mergePorts,
  PortReply,
  recordingPort,
  relationshipResolverPort,
  scriptedPort,
  signatureHistoryPort,
} from "@qadi/core";
import type { Policy } from "@qadi/core";
import { diffQuestions } from "../../src/model/DiffQuestions.ts";
import { policyDiff } from "../../src/model/PolicyDiff.ts";
import { RemediesGrant } from "../../src/model/RemediesGrant.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";

const DIES = "a diff run reached a host port";

const loaded: Policy = allOf([hasAttribute("clearance", gte(2)), hasRelationship("owner")]);
const draft: Policy = allOf([hasAttribute("clearance", gte(1)), hasRelationship("owner")]);

/** Thirty-two pins, each asking about a document, so the set holds weakenings and strengthenings too. */
const pins: ReadonlyArray<{ readonly input: SimulationInput }> = Array.from({ length: 32 }, (_, index) => ({
  input: {
    subject: { id: `user-${String(index)}`, roles: ["editor"], attributes: { clearance: index % 3 } },
    action: "read",
    resource: { id: "doc-1" },
    relationships: [{ subjectId: `user-${String(index)}`, relation: "owner", resourceId: "doc-1" }],
  },
}));

describe("a diff run in a scope that holds every host service", () => {
  it.effect("reaches no port, writes no record and leaves the cache empty", () =>
    Effect.gen(function* () {
      const attributes = recordingPort(attributeResolverPort, scriptedPort(attributeResolverPort, () => PortReply.die(DIES), "live").layer);
      const relationships = recordingPort(relationshipResolverPort, scriptedPort(relationshipResolverPort, () => PortReply.die(DIES), "live").layer);
      const history = recordingPort(decisionHistoryPort, scriptedPort(decisionHistoryPort, () => PortReply.die(DIES), "live").layer);
      const custom = recordingPort(customPredicatePort, scriptedPort(customPredicatePort, () => PortReply.die(DIES), "live").layer);
      const signatures = recordingPort(signatureHistoryPort, scriptedPort(signatureHistoryPort, () => PortReply.die(DIES), "live").layer);
      const log = yield* makeDecisionLog({ environment: "Server" });
      const cache = yield* DecisionCache;

      const set = diffQuestions({
        simulator: undefined,
        pins,
        records: [],
        loaded,
        draft,
        grant: RemediesGrant.Granted(),
      });
      assert.isTrue(set.questions.length >= 40);
      assert.isTrue(set.questions.some((question) => question.from === "Synthesised"));
      assert.isTrue(set.questions.some((question) => question.from === "Weakening"));

      const result = yield* policyDiff(loaded, draft, set.questions, set).pipe(
        Effect.provide(
          Layer.mergeAll(
            mergePorts({
              AttributeResolver: attributes.layer,
              RelationshipResolver: relationships.layer,
              DecisionHistory: history.layer,
              CustomPredicate: custom.layer,
              SignatureHistory: signatures.layer,
            }),
            log.layer,
          ),
        ),
      );

      // The run happened: every question was asked of both policies, and the diff found a widening.
      assert.strictEqual(result._tag, "Diffed");
      if (result._tag === "Diffed") {
        assert.strictEqual(result.evaluated, set.questions.length);
        assert.isTrue(result.widenings.length > 0);
      }
      assert.strictEqual(attributes.calls.length, 0);
      assert.strictEqual(relationships.calls.length, 0);
      assert.strictEqual(history.calls.length, 0);
      assert.strictEqual(custom.calls.length, 0);
      assert.strictEqual(signatures.calls.length, 0);
      assert.deepStrictEqual(yield* log.snapshot, []);
      assert.strictEqual(yield* cache.size, 0);

      // The control: the same recording port does record when it is used, so zero above is a finding.
      yield* AttributeResolver.resolve(makeSubjectId("alice"), "clearance").pipe(
        Effect.provide(attributes.layer),
        Effect.exit,
      );
      assert.strictEqual(attributes.calls.length, 1);
    }).pipe(Effect.provide(decisionCacheLayer())));
});
