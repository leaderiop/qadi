/**
 * The live joins, which `#joins` resolves to under `development` (ADR-QD-249, BEH-QD-1074, INV-QD-516): the
 * cause join is `@qadi/devtools`' own `causedBy`, the chip is on, and the module is marked with the sentinel the
 * bundle checks look for.
 */
import { CausedBy, causedBy } from "@qadi/devtools";
import type { CommandIndex } from "@qadi/devtools";
import { describe, expect, it } from "vitest";
import { joins as resolved } from "../../src/joins/Joins.ts";
import { joins } from "../../src/joins/JoinsLive.ts";

describe("the live joins (INV-QD-516)", () => {
  it("is marked as the live build, joins by causedBy and has the chip", () => {
    expect(joins.build).toBe("qadi-joins-live");
    expect(joins.causeOf).toBe(causedBy);
    expect(joins.chip).toBe(true);
    expect(Object.keys(joins).sort()).toEqual(["build", "causeOf", "chip"]);
  });

  it("is what the island's one entry resolves to under the test condition", () => {
    expect(resolved).toBe(joins);
  });

  it("answers the Command, no Command recorded and not covered, and never a blank", () => {
    const index: CommandIndex = { coversFrom: 100, byTrace: new Map([["t-1", { name: "test/Publish", path: "/Article", seq: 0 }]]) };
    const answer = (at: number, traceId: string | undefined) => joins.causeOf?.({ at, traceId }, index);

    expect(answer(200, "t-1")).toEqual(CausedBy.Command({ name: "test/Publish", path: "/Article" }));
    expect(answer(200, "t-2")).toEqual(CausedBy.NoCommandRecorded());
    expect(answer(200, undefined)).toEqual(CausedBy.NoCommandRecorded());
    expect(answer(50, "t-2")).toEqual(CausedBy.NotRecording());
  });
});
