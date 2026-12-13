/**
 * The joins outside development (ADR-QD-249, BEH-QD-1074, INV-QD-516): the off module has no join and no chip, and a
 * dock built over it draws the Log's nine columns and no `caused by` line, even when the host's recorder holds an index.
 *
 * `Mount.ts` reads its joins from `Joins.ts`, so mocking that one module gives the dock a production build draws.
 */
import { CausedBy, dockText } from "@qadi/devtools";
import type { CommandIndex } from "@qadi/devtools";
import { describe, expect, it, vi } from "vitest";
import { joins } from "../../src/joins/JoinsOff.ts";
import { inAct } from "../dock/act.ts";
import { bodyRows, cellsOf, click, decisionRecord, mountOpen } from "../support/fixtures.ts";

vi.mock("../../src/joins/Joins.ts", async () => {
  const off = await import("../../src/joins/JoinsOff.ts");
  return { joins: off.joins };
});

/** An index that would name a Command for `t-1`, so a dock that drew a join would show it. */
const index: CommandIndex = { coversFrom: 0, byTrace: new Map([["t-1", { name: "test/Publish", path: "/Article", seq: 0 }]]) };

describe("the off joins (INV-QD-516)", () => {
  it("is marked off, has no cause join and no chip", () => {
    expect(joins).toEqual({ build: "off", causeOf: undefined, chip: false });
    expect(Object.keys(joins).sort()).toEqual(["build", "causeOf", "chip"]);
  });

  it("is what a dock over it reads, and its grid has nine columns and no cause", async () => {
    const dock = await mountOpen([decisionRecord({ evaluationId: "a", at: 10, traceId: "t-1" })], { commands: () => index });
    expect(dock.sessions.joins).toBe(joins);

    const headers = dock.within.queryAllByRole("columnheader").map((cell) => cell.textContent);
    expect(headers).toEqual(["env", "subject", "action", "resource", "verdict", "ms", "pair", "id", "policy"]);
    expect(headers).toHaveLength(9);
    for (const row of bodyRows(dock)) expect(cellsOf(row)).toHaveLength(9);
    expect(dock.root.querySelector(".qd-col-cause")).toBeNull();
    expect(dock.root.querySelector(".qd-grid--cause")).toBeNull();
    expect(dock.root.textContent).not.toContain(dockText.joins.cell(CausedBy.Command({ name: "test/Publish", path: "/Article" })));
  });

  it("draws no `caused by` line in the Inspector", async () => {
    const dock = await mountOpen([decisionRecord({ evaluationId: "a", at: 10, traceId: "t-1" })], { commands: () => index });
    const [row] = bodyRows(dock);
    if (row === undefined) throw new Error("expected a row");
    await click(row);
    await inAct(() => undefined);

    expect(dock.root.querySelector("[data-testid=qadi-inspector-ids]")).not.toBeNull();
    expect(dock.root.querySelector("[data-testid=qadi-inspector-cause]")).toBeNull();
    expect(dock.root.querySelector(".qd-insp-cause")).toBeNull();
  });
});
