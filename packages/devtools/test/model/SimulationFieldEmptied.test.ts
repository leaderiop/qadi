/** A field that is listed and empty says so, so a reader sees that they stated it (BEH-QD-975). */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { hasRole } from "@qadi/core";
import { makeSimulationSession } from "../../src/model/SimulationSession.ts";
import type { SimulationSession } from "../../src/model/SimulationSession.ts";
import { sighting } from "../simulationFixtures.ts";

const emptied = (session: SimulationSession) =>
  session.getSnapshot().fields.filter((field) => field.emptied).map((field) => field.key);

describe("an emptied field", () => {
  it.effect("is one listed with nothing in it, never one nobody touched", () =>
    Effect.gen(function* () {
      const session = yield* makeSimulationSession({ sightings: [sighting(hasRole("a"))] });
      assert.deepStrictEqual(emptied(session), []);

      session.addChip("roles", "editor");
      session.addChip("subjectAttributes", "team:news");
      assert.deepStrictEqual(emptied(session), []);

      session.removeChip("roles", 0);
      session.removeChip("subjectAttributes", 0);
      assert.deepStrictEqual(emptied(session), ["roles", "subjectAttributes"]);

      session.addChip("roles", "author");
      assert.deepStrictEqual(emptied(session), ["subjectAttributes"]);
    }));
});
