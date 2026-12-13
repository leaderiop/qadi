/**
 * `runPins`: every pin run once through the pins model's own run, with no store, no explorer and no Simulator behind it
 * (ADR-QD-247, BEH-QD-996, ADR-QD-249).
 *
 * A host with no dock (the CLI's MCP server) runs a pins file by this one call, so the test that it answers what the dock's
 * session answers is the one that keeps the two from being two evaluators of a pin.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { hasRelationship } from "@qadi/core";
import { makeExplorerSession } from "../../src/model/ExplorerSession.ts";
import { makeExternalStore } from "../../src/model/ExternalStore.ts";
import { makePinSession, runPins } from "../../src/model/PinSession.ts";
import { PinBadge, PinStorageRead, PinUnresolvedReason } from "../../src/model/Pins.ts";
import type { Pin } from "../../src/model/Pins.ts";
import type { PolicySighting } from "../../src/model/Catalogue.ts";
import { makeSimulationSession } from "../../src/model/SimulationSession.ts";
import { settleTurns } from "../helpers.ts";
import { canRead, canWrite, declaredFrom, memoryStorage, named, partsOf, pinOf, question } from "../pinSessionFixtures.ts";

const allowRead = { ...pinOf(1, partsOf(canRead, undefined)), expectation: "Allow" } as const;
const denyRead = { ...pinOf(2, partsOf(canRead, undefined)), expectation: "Deny" } as const;

/** A pin whose run ends on a defect: its subject's permissions throw when the evaluation reads them. */
const dying = (id: number): Pin => {
  const base: Pin = { ...pinOf(id, partsOf(canRead, undefined)), expectation: "Allow" };
  const subject = {
    id: "alice",
    get permissions(): ReadonlyArray<`${string}:${string}`> {
      throw new Error("a fixture that dies");
    },
  };
  return { ...base, input: { ...base.input, subject } };
};

describe("runPins", () => {
  it.effect("tallies a pin that holds its expectation and one that does not, and says which", () =>
    Effect.gen(function* () {
      const run = yield* runPins([allowRead, denyRead]);

      assert.deepStrictEqual(run.tally, { passed: 1, failed: 1, pending: 0, unresolved: 0, unasserted: 0 });
      assert.deepStrictEqual(
        run.rows.map(({ pin, badge, assertion }) => [pin.id, badge._tag, assertion]),
        [
          [1, "Allowed", "Pass"],
          [2, "Allowed", "Fail"],
        ],
      );
    }),
  );

  it.effect("counts a pin with no expectation as not asserted, and a run that failed as Failed and never a denial", () =>
    Effect.gen(function* () {
      const unasserted = pinOf(3, partsOf(canRead, undefined));
      // A relationship asked of a resource that has no id cannot be answered: a port's failure, which is `Fail` for either expectation.
      const failing = {
        ...pinOf(4, partsOf(hasRelationship("owner"), undefined, { subject: question.subject, action: "read" })),
        expectation: "Deny",
      } as const;

      const run = yield* runPins([unasserted, failing]);

      assert.deepStrictEqual(run.tally, { passed: 0, failed: 1, pending: 0, unresolved: 0, unasserted: 1 });
      assert.deepStrictEqual(run.rows[1]?.badge, PinBadge.Failed({ error: "MissingResourceId" }));
      assert.strictEqual(run.rows[1]?.assertion, "Fail");
    }),
  );

  it.effect("resolves a named pin through the declared policies, and leaves one no declaration names unresolved", () =>
    Effect.gen(function* () {
      const byName = { ...pinOf(5, partsOf(canRead, "canRead")), expectation: "Allow" } as const;
      const gone = { ...pinOf(6, partsOf(canWrite, "canWrite")), expectation: "Allow" } as const;

      const declared = yield* runPins([byName, gone], { canRead });
      const nothing = yield* runPins([byName]);

      assert.deepStrictEqual(declared.rows[0]?.assertion, "Pass");
      assert.deepStrictEqual(declared.rows[1]?.badge, PinBadge.Unresolved({ reason: PinUnresolvedReason.UnknownName({ name: "canWrite" }) }));
      assert.strictEqual(declared.rows[1]?.assertion, undefined);
      assert.deepStrictEqual(declared.tally, { passed: 1, failed: 0, pending: 0, unresolved: 1, unasserted: 0 });
      assert.deepStrictEqual(nothing.tally, { passed: 0, failed: 0, pending: 0, unresolved: 1, unasserted: 0 });
    }),
  );

  it.effect("leaves a pin with no action unresolved, as the session does, and answers an empty list with an empty tally", () =>
    Effect.gen(function* () {
      const base = pinOf(7, partsOf(canRead, undefined));
      const { action: _action, ...input } = base.input;

      const run = yield* runPins([{ ...base, input }]);
      const none = yield* runPins([]);

      assert.deepStrictEqual(run.rows[0]?.badge, PinBadge.Unresolved({ reason: PinUnresolvedReason.CannotRun({ detail: "the question has no action" }) }));
      assert.deepStrictEqual(none, { rows: [], tally: { passed: 0, failed: 0, pending: 0, unresolved: 0, unasserted: 0 } });
    }),
  );

  it.effect("marks a pin whose run ends on a defect Failed, as the session does, and still runs the others", () =>
    Effect.gen(function* () {
      const run = yield* runPins([dying(8), allowRead]);

      assert.deepStrictEqual(run.rows[0]?.badge, PinBadge.Failed({ error: "Defect" }));
      assert.strictEqual(run.rows[0]?.assertion, "Fail");
      assert.deepStrictEqual(run.rows[1]?.badge._tag, "Allowed");
      assert.deepStrictEqual(run.tally, { passed: 1, failed: 1, pending: 0, unresolved: 0, unasserted: 0 });
    }),
  );

  it.effect("answers what the dock's session answers for the same pins, a pin that dies included: badge, assertion and tally", () =>
    Effect.gen(function* () {
      const sightings: ReadonlyArray<PolicySighting> = [named("canRead", canRead)];
      const rail = makeExternalStore(sightings);
      const pins = [
        pinOf(1, partsOf(canRead, "canRead")),
        { ...pinOf(2, partsOf(canRead, undefined)), expectation: "Deny" } as const,
        { ...pinOf(3, partsOf(canWrite, undefined)), expectation: "Allow" } as const,
        dying(4),
      ];
      const session = yield* makePinSession({
        storage: memoryStorage(PinStorageRead.Stored({ pins })).storage,
        sightings: rail,
        explorer: makeExplorerSession({ sightings }),
        simulation: yield* makeSimulationSession({ sightings }),
        declared: declaredFrom(rail),
      });
      yield* settleTurns;

      const run = yield* runPins(pins, declaredFrom(rail)());

      const shown = session.getSnapshot();
      assert.deepStrictEqual(run.tally, shown.tally);
      assert.deepStrictEqual(
        run.rows.map(({ pin, badge, assertion }) => [pin.id, badge, assertion]),
        shown.rows.map(({ pin, badge, assertion }) => [pin.id, badge, assertion]),
      );
    }),
  );
});
