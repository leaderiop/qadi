/** A field whose last chip was removed shows `none` before its input, so the reader sees that they stated it (BEH-QD-975). */
import { beforeEach, describe, expect, it } from "vitest";
import { hasRole } from "@qadi/core";
import { chip, click, mountSimulator, sighting } from "../support/simulation.ts";

beforeEach(() => localStorage.clear());

describe("an emptied field in the Simulator", () => {
  it("shows none once its last chip is removed, and not before or after", async () => {
    const { dock } = await mountSimulator({ sightings: [sighting(hasRole("editor"))] });
    const input = () => {
      const found = dock.root.querySelector<HTMLInputElement>('[aria-label="Add roles"]');
      if (found === null) throw new Error("there is no roles input");
      return found;
    };
    const row = () => input().closest(".qd-sim-row");
    const said = () => Array.from(row()?.children ?? []).filter((child) => child.textContent === "none");

    expect(said()).toEqual([]);
    expect(input().hasAttribute("aria-describedby")).toBe(false);

    await chip(dock, "roles", "editor");
    await click(row()?.querySelector<HTMLButtonElement>(".qd-chip-remove") ?? null);

    const [none] = said();
    expect(none?.className).toBe("qd-muted qd-small");
    expect(none?.nextElementSibling).toBe(input());
    // The name stays; the word describes the field a keyboard reader is on after removing the chip.
    expect(input().getAttribute("aria-label")).toBe("Add roles");
    expect(input().getAttribute("aria-describedby")).toBe(none?.id);

    await chip(dock, "roles", "editor");
    expect(said()).toEqual([]);
  });
});
