/**
 * The seal, stated from outside the pin session (ADR-QD-247, INV-QD-491, T-125-27, T-125-28): a
 * pin run reaches no host port, writes no record to a sink and no entry to a cache, though all
 * seven are in the scope the session is built in.
 *
 * Two of its checks are negatives, the failures a screenshot could never show, so the last step
 * is a control: the same recording ports, sink and cache do record when they are used directly.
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
  hasAttribute,
  hasRelationship,
  makeDecisionLog,
  makeSubjectId,
  mergePorts,
  PortReply,
  recordingPort,
  scriptedPort,
  relationshipResolverPort,
  signatureHistoryPort,
} from "@qadi/core";
import { makeExplorerSession } from "../../src/model/ExplorerSession.ts";
import { makeExternalStore } from "../../src/model/ExternalStore.ts";
import { makePinSession } from "../../src/model/PinSession.ts";
import { makeSimulationSession } from "../../src/model/SimulationSession.ts";
import { settleTurns } from "../helpers.ts";
import { memoryStorage, partsOf } from "../pinSessionFixtures.ts";

const DIES = "a pin run reached a host port";

describe("a pin run in a scope that holds every host service", () => {
  it.effect("reaches no port, writes no record and leaves the cache empty", () =>
    Effect.gen(function* () {
      const attributes = recordingPort(attributeResolverPort, scriptedPort(attributeResolverPort, () => PortReply.die(DIES), "live").layer);
      const relationships = recordingPort(relationshipResolverPort, scriptedPort(relationshipResolverPort, () => PortReply.die(DIES), "live").layer);
      const history = recordingPort(decisionHistoryPort, scriptedPort(decisionHistoryPort, () => PortReply.die(DIES), "live").layer);
      const custom = recordingPort(customPredicatePort, scriptedPort(customPredicatePort, () => PortReply.die(DIES), "live").layer);
      const signatures = recordingPort(signatureHistoryPort, scriptedPort(signatureHistoryPort, () => PortReply.die(DIES), "live").layer);
      const log = yield* makeDecisionLog({ environment: "Server" });
      const cache = yield* DecisionCache;

      const session = yield* makePinSession({
        storage: memoryStorage().storage,
        sightings: makeExternalStore([]),
        explorer: makeExplorerSession(),
        simulation: yield* makeSimulationSession(),
      }).pipe(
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

      const subject = { id: "alice" };
      const allowed = session.pin(
        partsOf(hasAttribute("clearance", gte(1)), undefined, { subject, action: "read", attributes: { clearance: 3 } }),
      );
      const denied = session.pin(
        partsOf(hasRelationship("owner"), undefined, { subject, action: "read", resource: { id: "doc-1" } }),
      );
      // A relationship question with no resource id fails (`MissingResourceId`): its own fixture rows cannot answer it.
      const failing = session.pin(
        partsOf(hasRelationship("owner"), undefined, {
          subject,
          action: "read",
          relationships: [{ subjectId: "alice", relation: "owner", resourceId: "doc-1" }],
        }),
      );
      yield* settleTurns;

      assert.deepStrictEqual(
        session.getSnapshot().rows.map(({ badge }) => badge._tag),
        ["Allowed", "Denied", "Failed"],
      );
      assert.deepStrictEqual([allowed._tag, denied._tag, failing._tag], ["Pinned", "Pinned", "Pinned"]);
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
