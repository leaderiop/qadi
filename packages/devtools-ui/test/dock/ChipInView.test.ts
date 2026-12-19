/**
 * A chip editor keeps its focused input in view after Enter adds a chip (BEH-QD-1078, R2).
 *
 * In a narrow dock a new chip can wrap the row and move the input past its scroller's edge, and the browser does not scroll a
 * focused element that layout moved. happy-dom lays nothing out, so the test reads the call the editor makes: the input asks to
 * be scrolled into view, the nearest way on both axes, after a chip it added, and only while it holds focus.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { makeSubject } from "@qadi/core";
import { accessDock, one } from "../support/accessFixtures.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { inAct } from "./act.ts";

const original = Element.prototype.scrollIntoView;
const scrolled: Array<{ readonly node: Element; readonly options: unknown }> = [];

beforeEach(() => {
  scrolled.length = 0;
  Element.prototype.scrollIntoView = function (this: Element, options?: boolean | ScrollIntoViewOptions) {
    scrolled.push({ node: this, options });
  };
});

afterEach(() => {
  Element.prototype.scrollIntoView = original;
});

/** Types `text` into `input` and presses Enter, with focus on the input when `focused`. */
const addChip = async (input: HTMLInputElement | null, text: string, focused: boolean): Promise<HTMLInputElement> => {
  if (input === null) throw new Error("there is no input");
  if (focused) await inAct(() => input.focus());
  await inAct(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await inAct(() => input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
  return input;
};

const actionInput = (dock: MountedDock): HTMLInputElement | null =>
  one(dock, "qadi-access-actions")?.querySelector<HTMLInputElement>("input") ?? null;

const roleInput = (dock: MountedDock): HTMLInputElement | null =>
  dock.root.querySelector<HTMLInputElement>("[data-testid=qadi-access-subject-roles] input");

describe("a chip editor keeps its focused input in view (BEH-QD-1078)", () => {
  it("the Access form's action editor scrolls its input into view, nearest on both axes, after Enter adds a chip", async () => {
    const dock = await accessDock();
    const input = await addChip(actionInput(dock), "read", true);
    expect(one(dock, "qadi-access-actions")?.querySelectorAll(".qd-chip")).toHaveLength(1);
    expect(scrolled.filter((call) => call.node === input)).toEqual([{ node: input, options: { block: "nearest", inline: "nearest" } }]);
  });

  it("the subject card's field editor does the same", async () => {
    const dock = await accessDock();
    await inAct(() => {
      const { draft } = dock.model.matrix.getSnapshot();
      dock.model.matrix.setQuestion({ ...draft, typed: [makeSubject({ id: "alice" })] });
    });
    const input = await addChip(roleInput(dock), "editor", true);
    expect(scrolled.filter((call) => call.node === input)).toEqual([{ node: input, options: { block: "nearest", inline: "nearest" } }]);
  });

  it("an input that does not hold focus is never scrolled", async () => {
    const dock = await accessDock();
    const input = await addChip(actionInput(dock), "read", false);
    expect(one(dock, "qadi-access-actions")?.querySelectorAll(".qd-chip")).toHaveLength(1);
    expect(scrolled.filter((call) => call.node === input)).toEqual([]);
  });
});
