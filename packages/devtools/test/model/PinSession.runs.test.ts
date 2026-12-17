/**
 * What re-runs a pin, counted (ADR-QD-247, BEH-QD-996): a collecting tracer counts the
 * `qadi.devtools.pins.run` spans, so "only an edit that touches the pin" is a number and not a claim.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import type * as Tracer from "effect/Tracer";
import { toJson } from "@qadi/core";
import type { Policy } from "@qadi/core";
import { collectingTracer } from "@qadi/testing";
import { makeExplorerSession } from "../../src/model/ExplorerSession.ts";
import { makeExternalStore } from "../../src/model/ExternalStore.ts";
import type { PolicySighting } from "../../src/model/Catalogue.ts";
import { makePinSession } from "../../src/model/PinSession.ts";
import type { PinSession } from "../../src/model/PinSession.ts";
import { makeSimulationSession } from "../../src/model/SimulationSession.ts";
import { settleTurns } from "../helpers.ts";
import { canRead, canReadRevised, canWrite, declaredFrom, memoryStorage, named, partsOf } from "../pinSessionFixtures.ts";

const runSpans = (spans: ReadonlyArray<Tracer.Span>): number =>
  spans.filter(({ name }) => name === "qadi.devtools.pins.run").length;

const PINS: ReadonlyArray<readonly [Policy, string]> = [
  [canRead, "canRead"],
  [canRead, "canRead"],
  [canWrite, "canWrite"],
  [canWrite, "canWrite"],
];

/** Two named policies with two pins each, settled, and the span count restarted. */
const settled = (initial: ReadonlyArray<PolicySighting>) =>
  Effect.gen(function* () {
    const spans: Array<Tracer.Span> = [];
    const rail = makeExternalStore(initial);
    const explorer = makeExplorerSession({ sightings: initial });
    const simulation = yield* makeSimulationSession({ sightings: initial });
    const session: PinSession = yield* makePinSession({ storage: memoryStorage().storage, sightings: rail, explorer, simulation, declared: declaredFrom(rail) }).pipe(
      Effect.provide(collectingTracer(spans)),
    );
    const ids: Array<number> = [];
    for (const [policy, name] of PINS) {
      const made = session.pin(partsOf(policy, name));
      if (made._tag === "Pinned") ids.push(made.pin.id);
    }
    yield* settleTurns;
    assert.strictEqual(runSpans(spans), 4);
    spans.length = 0;
    return { session, rail, explorer, ids, spans };
  });

const badges = (session: PinSession) => session.getSnapshot().rows.map(({ badge }) => badge);

describe("what re-runs a pin", () => {
  it.effect("a new revision of one policy runs only its pins, and the other's keep their badge objects", () =>
    Effect.gen(function* () {
      const { session, rail, spans } = yield* settled([named("canRead", canRead), named("canWrite", canWrite)]);
      const before = badges(session);

      rail.set([named("canRead", canReadRevised), named("canWrite", canWrite)]);
      yield* settleTurns;

      assert.strictEqual(runSpans(spans), 2);
      const after = badges(session);
      assert.strictEqual(after[2], before[2]);
      assert.strictEqual(after[3], before[3]);
      assert.strictEqual(after[0]?._tag, "Denied");
    }));

  it.effect("the same hash again runs nothing, an expectation runs that pin once, a rename runs nothing", () =>
    Effect.gen(function* () {
      const { session, rail, ids, spans } = yield* settled([named("canRead", canRead), named("canWrite", canWrite)]);

      rail.set([named("canRead", canRead), named("canWrite", canWrite)]);
      yield* settleTurns;
      assert.strictEqual(runSpans(spans), 0);

      session.expect(ids[0] ?? -1, "Deny");
      yield* settleTurns;
      assert.strictEqual(runSpans(spans), 1);

      session.rename(ids[1] ?? -1, "another name");
      yield* settleTurns;
      assert.strictEqual(runSpans(spans), 1);
    }));

  it.effect("a name no sighting knows is not run, and a later sighting of it runs it once", () =>
    Effect.gen(function* () {
      const { session, rail, spans } = yield* settled([named("canRead", canRead), named("canWrite", canWrite)]);

      session.pin(partsOf(canRead, "audit"));
      yield* settleTurns;
      assert.strictEqual(runSpans(spans), 0);
      assert.strictEqual(session.getSnapshot().tally.unresolved, 1);

      rail.set([named("canRead", canRead), named("canWrite", canWrite), named("audit", canRead)]);
      yield* settleTurns;
      assert.strictEqual(runSpans(spans), 1);
      assert.strictEqual(session.getSnapshot().tally.unresolved, 0);
    }));

  it.effect("an explorer change that holds no draft runs nothing, and a draft runs only the pins it touches, once", () =>
    Effect.gen(function* () {
      const { session, explorer, spans } = yield* settled([named("canRead", canRead), named("canWrite", canWrite)]);

      explorer.setView("Json");
      explorer.editJson("{");
      explorer.setSightings([named("canWrite", canWrite), named("canRead", canRead)]);
      yield* settleTurns;
      assert.strictEqual(runSpans(spans), 0);

      explorer.choose(canRead);
      explorer.editJson(Effect.runSync(toJson(canReadRevised)));
      explorer.load();
      yield* settleTurns;
      assert.strictEqual(runSpans(spans), 2);
      assert.strictEqual(session.getSnapshot().rows.filter(({ draft }) => draft !== undefined).length, 2);

      explorer.choose(canRead);
      yield* settleTurns;
      assert.strictEqual(runSpans(spans), 2);
    }));
});
