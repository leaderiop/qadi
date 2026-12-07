/**
 * Evaluate all branches writes nothing (ADR-QD-246, INV-QD-042, DVEXP-01).
 *
 * Calibration and every leaf run are `simulate`, which shadows the sink and the cache. A run from a
 * debug panel that wrote a decision would put a fabricated row in the log a reviewer is reading, so
 * the claim is asserted with a real sink and a real cache in scope and a `Live` port that is reached.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import {
  allOf,
  attributeResolverPort,
  currentSubjectLayer,
  Decided,
  DecisionCache,
  decisionCacheLayer,
  evaluate,
  EvaluationServicesNone,
  gte,
  hasAttribute,
  hasRole,
  makeDecisionLog,
  makeSubject,
  PortReply,
  portsLayer,
  scriptedPort,
} from "@qadi/core";
import { prepareSource } from "../../src/model/SimulationSource.ts";
import { whyNot } from "../../src/model/WhyNot.ts";
import { evaluateAllBranches, verifyRemedies } from "../../src/model/WhyNotRun.ts";
import { decisionRecord } from "../helpers.ts";
import { entryOf } from "../simulationFixtures.ts";

describe("ADR-QD-246 INV-QD-042 DVEXP-01 evaluate all branches leaves the sink and the cache alone", () => {
  const policy = allOf([hasRole("editor"), hasAttribute("clearance", gte(1))]);

  it.effect("a run that reaches a live port writes no record and no cache entry", () =>
    Effect.gen(function* () {
      // Recorded before the cache is in scope: the record's own evaluation is not under test.
      const subject = makeSubject({ id: "alice", roles: [], permissions: [], attributes: {} });
      const decision = yield* evaluate(policy, {}).pipe(
        Effect.provide(Layer.mergeAll(currentSubjectLayer(subject), EvaluationServicesNone)),
      );
      const entry = entryOf(decisionRecord({ policy, outcome: new Decided({ decision }) }));
      const reading = whyNot(entry);
      if (reading._tag !== "Denied") return assert.fail(`expected Denied, read ${reading._tag}`);
      const port = scriptedPort(attributeResolverPort, () => PortReply.answer(5));

      yield* Effect.gen(function* () {
        const log = yield* makeDecisionLog({ environment: "Server" });
        const cache = yield* DecisionCache;

        const outcome = yield* evaluateAllBranches(
          entry,
          reading,
          { subject: { id: "alice" } },
          prepareSource("Live", {
            ports: portsLayer({ AttributeResolver: port.layer }),
            capture: undefined,
          }),
        ).pipe(Effect.provide(log.layer));

        // The run was not vacuous: the leaf was asked of the host's resolver and measured.
        assert.strictEqual(outcome._tag, "Evaluated");
        assert.strictEqual(port.calls.length, 1);
        assert.strictEqual((yield* log.snapshot).length, 0);
        assert.strictEqual(yield* cache.size, 0);
      }).pipe(Effect.provide(decisionCacheLayer()));
    }));
});

describe("ADR-QD-246 INV-QD-042 DVEXP-02 verifying remedies leaves the sink and the cache alone", () => {
  const policy = allOf([hasRole("editor"), hasAttribute("clearance", gte(1))]);

  it.effect("a verification that reaches a live port writes no record and no cache entry", () =>
    Effect.gen(function* () {
      // Recorded before the cache is in scope: the record's own evaluation is not under test.
      const subject = makeSubject({ id: "alice", roles: [], permissions: [], attributes: {} });
      const decision = yield* evaluate(policy, {}).pipe(
        Effect.provide(Layer.mergeAll(currentSubjectLayer(subject), EvaluationServicesNone)),
      );
      const entry = entryOf(decisionRecord({ policy, outcome: new Decided({ decision }) }));
      const reading = whyNot(entry);
      if (reading._tag !== "Denied") return assert.fail(`expected Denied, read ${reading._tag}`);
      const port = scriptedPort(attributeResolverPort, () => PortReply.answer(5));

      yield* Effect.gen(function* () {
        const log = yield* makeDecisionLog({ environment: "Server" });
        const cache = yield* DecisionCache;

        const report = yield* verifyRemedies(
          entry,
          reading,
          { subject: { id: "alice" } },
          prepareSource("Live", {
            ports: portsLayer({ AttributeResolver: port.layer }),
            capture: undefined,
          }),
        ).pipe(Effect.provide(log.layer));

        // The run was not vacuous: the role remedy reached the host's resolver and the remedies ran.
        if (report._tag !== "Verified") return assert.fail(`expected Verified, got ${report._tag}`);
        assert.isAbove(report.remedies.length, 0);
        assert.isAbove(port.calls.length, 0);
        assert.strictEqual((yield* log.snapshot).length, 0);
        assert.strictEqual(yield* cache.size, 0);
      }).pipe(Effect.provide(decisionCacheLayer()));
    }));
});
