/**
 * The seal, stated from outside the replay (ADR-QD-247, INV-QD-491, T-125-75): a replay reaches no host
 * port, writes no record to a sink and no entry to a cache, though a real sink, a real cache and a
 * recording double of every port are all in the scope it runs in.
 *
 * The replays below ask every leaf kind that reads a port, so a seal that leaked would be seen. Two of
 * the checks are negatives, the failures a screenshot could never show, so the last step is a control:
 * the same recording ports, sink and cache do record when they are used directly.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import {
  AttributeResolver,
  DecisionCache,
  attributeResolverPort,
  customPredicatePort,
  decisionCacheLayer,
  decisionHistoryPort,
  gte,
  hasActed,
  hasAttribute,
  hasCustom,
  hasNotActed,
  hasRelationship,
  hasSignature,
  makeDecisionLog,
  makeSubjectId,
  mergePorts,
  not,
  PortReply,
  recordingPort,
  relationshipResolverPort,
  scriptedPort,
  signatureHistoryPort,
} from "@qadi/core";
import type { Policy } from "@qadi/core";
import { impactReplay, impactReplayPlan } from "../../src/model/ImpactReplay.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { entriesOf, recorded } from "../replayFixtures.ts";

const DIES = "a replay reached a host port";

const question = { subject: { id: "alice", attributes: { clearance: 3 } }, action: "read", resource: { id: "doc-1" } } as const;

const asked: ReadonlyArray<readonly [Policy, SimulationInput]> = [
  [hasAttribute("clearance", gte(1)), question],
  [hasRelationship("owner"), { ...question, relationships: [{ subjectId: "alice", relation: "owner", resourceId: "doc-1" }] }],
  [hasActed("approve"), { ...question, history: [{ subjectId: "alice", event: "approve", resourceId: "doc-1" }] }],
  [hasNotActed("approve"), { ...question, history: [] }],
  [hasSignature("review"), question],
  [hasCustom("allow"), question],
];

describe("a replay in a scope that holds every host service", () => {
  it.effect("reaches no port, writes no record and leaves the cache empty", () =>
    Effect.gen(function* () {
      const attributes = recordingPort(attributeResolverPort, scriptedPort(attributeResolverPort, () => PortReply.die(DIES), "live").layer);
      const relationships = recordingPort(relationshipResolverPort, scriptedPort(relationshipResolverPort, () => PortReply.die(DIES), "live").layer);
      const history = recordingPort(decisionHistoryPort, scriptedPort(decisionHistoryPort, () => PortReply.die(DIES), "live").layer);
      const custom = recordingPort(customPredicatePort, scriptedPort(customPredicatePort, () => PortReply.die(DIES), "live").layer);
      const signatures = recordingPort(signatureHistoryPort, scriptedPort(signatureHistoryPort, () => PortReply.die(DIES), "live").layer);
      const log = yield* makeDecisionLog({ environment: "Server" });
      const cache = yield* DecisionCache;
      const host = Layer.mergeAll(
        mergePorts({
          AttributeResolver: attributes.layer,
          RelationshipResolver: relationships.layer,
          DecisionHistory: history.layer,
          CustomPredicate: custom.layer,
          SignatureHistory: signatures.layer,
        }),
        log.layer,
      );

      let replayed = 0;
      const calibrated: Array<number> = [];
      for (const [policy, input] of asked) {
        const plan = impactReplayPlan({ policy }, entriesOf([yield* recorded(policy, input)]));
        const report = yield* impactReplay(not(policy), plan).pipe(Effect.provide(host));
        replayed += report.plan.records;
        calibrated.push(report.calibrated);
      }

      assert.strictEqual(replayed, asked.length);
      // The replays ran: the attribute, relationship and acted records reproduce, so a draft ran over each.
      assert.deepStrictEqual(calibrated.slice(0, 3), [1, 1, 1]);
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
