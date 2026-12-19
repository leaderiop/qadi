/**
 * The mounted dock carries the renderer's sentinel (DVPRE-03, ADR-QD-245).
 *
 * Gate 14 looks for this one string in the packed package's files: a static closure that holds it holds the dock,
 * and the on-demand mount's one dynamic closure must hold it exactly once. This pins that the renderer writes it
 * into the DOM it builds, so the string stands for the dock and is not dead text.
 */
import { describe, expect, it } from "vitest";
import { mountDock } from "../support/mountDock.ts";
import { inAct } from "./act.ts";

describe("the renderer's sentinel (DVPRE-03)", () => {
  it("is the value of one attribute on an element the renderer builds in the dock's root", async () => {
    const dock = await inAct(() => mountDock());
    const holders = dock.root.querySelectorAll('[data-qadi-renderer="qadi-dock-renderer"]');
    expect(holders.length).toBe(1);
  });
});
