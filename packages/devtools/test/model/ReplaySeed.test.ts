/**
 * The replay source's refusals and its calibration (ADR-QD-247, BEH-QD-1010, BEH-QD-1011, INV-QD-495): a
 * record that cannot be honestly seeded is refused by name before any evaluation, a seed that does not
 * reproduce its record is refused after one, and the three leaf kinds the spike measured as never
 * calibrating (the owner shipped the source as measured) read `Unreplayable`, never an answer.
 */
import { assert, describe, it } from "@effect/vitest";
import { vi } from "vitest";
import * as Effect from "effect/Effect";
import {
  Decided,
  MissingResource,
  Withheld,
  gte,
  hasActed,
  hasAttribute,
  hasNotActed,
  hasRelationship,
  hasRole,
  not,
} from "@qadi/core";
import { replaySeed } from "../../src/model/ReplaySeed.ts";
import type { ReplaySeed } from "../../src/model/ReplaySeed.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { editorReads } from "../coverageFixtures.ts";
import { decisionRecord, failedRecord } from "../helpers.ts";
import { evaluationRuns } from "../evaluationRuns.ts";
import { decisionOf, recorded } from "../replayFixtures.ts";

// The seal hides the evaluation span, so evaluations are counted at `simulate` (`evaluationRuns.ts`).
vi.mock("../../src/model/Simulation.ts", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../src/model/Simulation.ts")>();
  const { countingSimulate } = await import("../evaluationRuns.ts");
  return { ...original, simulate: countingSimulate(original.simulate) };
});

/** The reason a seed refused with, or a thrown error naming what it was instead. */
const reasonOf = (seed: ReplaySeed): string => {
  if (seed._tag !== "Unreplayable") throw new Error("expected Unreplayable, got Calibrated");
  return seed.reason._tag;
};

const resourceInput: SimulationInput = { ...editorReads, resource: { id: "doc-1", level: 3 } };

describe("replaySeed refuses before any run", () => {
  it.effect("names a withheld record, a recorded failure and an erased input, and evaluates nothing", () =>
    Effect.gen(function* () {
      const withheld = decisionRecord({ policy: hasRole("editor"), outcome: new Withheld({ kept: "Allow" }) });
      const failed = failedRecord({ error: new MissingResource({ attribute: "level" }) });
      const fields = yield* recorded(hasRole("editor"), resourceInput, { erased: { resourceFields: 1 } });
      const identifier = yield* recorded(hasRole("editor"), resourceInput, { erased: { resourceId: 1 } });
      const whole = yield* recorded(hasRole("editor"), resourceInput, { erased: { total: true } });

      const before = evaluationRuns.count;
      const reasons = yield* Effect.forEach([withheld, failed, fields, identifier, whole], (record) =>
        replaySeed(decisionOf(record)).pipe(Effect.map(reasonOf)),
      );

      assert.deepStrictEqual(reasons, ["Withheld", "RecordedFailure", "Erased", "Erased", "Erased"]);
      assert.strictEqual(evaluationRuns.count - before, 0);
    }));

  it.effect("seeds a record whose redaction replaced only text, which changes no input", () =>
    Effect.gen(function* () {
      const record = yield* recorded(hasRole("editor"), resourceInput, { erased: { text: 2, paths: ["note"] } });
      assert.strictEqual((yield* replaySeed(decisionOf(record)))._tag, "Calibrated");
    }));
});

describe("replaySeed calibrates against the recorded trace", () => {
  it.effect("seeds the recorded input and the leaves the trace says were met", () =>
    Effect.gen(function* () {
      const entry = decisionOf(yield* recorded(hasRole("editor"), resourceInput, { evaluationId: "ev-7" }));
      const seed = yield* replaySeed(entry);

      if (seed._tag !== "Calibrated") throw new Error("expected Calibrated");
      assert.deepStrictEqual(seed.input.subject, { id: "alice", roles: ["editor"] });
      assert.strictEqual(seed.input.action, "read");
      assert.deepStrictEqual(seed.input.resource, { id: "doc-1", level: 3 });
      assert.strictEqual(seed.entry, entry);
      assert.strictEqual(seed.recorded, entry.decision.outcome);
      assert.instanceOf(seed.recorded, Decided);
    }));

  it.effect("refuses a seed that does not reproduce: a denied attribute under not", () =>
    Effect.gen(function* () {
      // The record was allowed because the attribute read 1, below 5; a seed holds no attributes, so its
      // denial reads "missing" and the trace differs.
      const record = yield* recorded(not(hasAttribute("clearance", gte(5))), {
        subject: { id: "alice", attributes: { clearance: 1 } },
        action: "read",
      });
      assert.strictEqual(reasonOf(yield* replaySeed(decisionOf(record))), "DoesNotReproduce");
    }));

  it.effect("seeds a record whose attribute was absent, since the base seed holds none either", () =>
    Effect.gen(function* () {
      const record = yield* recorded(not(hasAttribute("clearance", gte(5))), { subject: { id: "alice" }, action: "read" });
      assert.strictEqual((yield* replaySeed(decisionOf(record)))._tag, "Calibrated");
    }));

  it.effect("reads a denied relationship or acted record and any not-acted record as Unreplayable", () =>
    Effect.gen(function* () {
      // The seed holds no port rows beyond the edits the allowed leaves build, so a recorded "no relation"
      // or "no event" reads as an unwired port in the replay (ADR-QD-247 "Measured"): the trace differs.
      const question = { subject: { id: "alice" }, action: "read", resource: { id: "doc-1" } } as const;
      const event = { subjectId: "alice", event: "approve", resourceId: "doc-1" };
      const records = yield* Effect.forEach(
        [
          [hasRelationship("owner"), { ...question, relationships: [] }],
          [hasActed("approve"), { ...question, history: [] }],
          [hasNotActed("approve"), { ...question, history: [] }],
          [hasNotActed("approve"), { ...question, history: [event] }],
        ] as const,
        ([policy, input]) => recorded(policy, input),
      );

      const reasons = yield* Effect.forEach(records, (record) => replaySeed(decisionOf(record)).pipe(Effect.map(reasonOf)));

      assert.deepStrictEqual(reasons, Array(4).fill("DoesNotReproduce"));
    }));

  it.effect("calibrates an allowed relationship or acted record, whose leaf the seed can build the rows for", () =>
    Effect.gen(function* () {
      const question = { subject: { id: "alice" }, action: "read", resource: { id: "doc-1" } } as const;
      const edge = { subjectId: "alice", relation: "owner", resourceId: "doc-1" };
      const event = { subjectId: "alice", event: "approve", resourceId: "doc-1" };
      const records = yield* Effect.forEach(
        [
          [hasRelationship("owner"), { ...question, relationships: [edge] }],
          [hasActed("approve"), { ...question, history: [event] }],
        ] as const,
        ([policy, input]) => recorded(policy, input),
      );

      const seeds = yield* Effect.forEach(records, (record) => replaySeed(decisionOf(record)));

      assert.deepStrictEqual(seeds.map(({ _tag }) => _tag), ["Calibrated", "Calibrated"]);
    }));
});
