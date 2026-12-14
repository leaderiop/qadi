/**
 * The Policies rail states its selection to assistive technology (BEH-QD-1076, WCAG 1.4.1 and 4.1.2): the selected
 * policy's button carries `aria-current="true"` and every other none, so the selection rests on neither its fill nor,
 * under forced colours, its bar alone.
 */
import { describe, expect, it, vi } from "vitest";
import { hasRole, labeled } from "@qadi/core";
import { inAct } from "./act.ts";
import { goTo, openDock } from "../support/fixtures.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";

const railItems = (dock: MountedDock): ReadonlyArray<HTMLButtonElement> =>
  Array.from(dock.root.querySelectorAll<HTMLButtonElement>("[data-testid=qadi-policy-rail-item]"));

const current = (dock: MountedDock): ReadonlyArray<string | null> => railItems(dock).map((item) => item.getAttribute("aria-current"));

describe("the Policies rail's selection (BEH-QD-1076)", () => {
  it("marks the selected policy's button aria-current and no other, and the mark follows a selection made by Enter", async () => {
    const dock = await inAct(() =>
      mountDock({
        catalogue: { policies: { docsEdit: labeled("docs.edit", hasRole("editor")), docsRead: labeled("docs.read", hasRole("viewer")) } },
      }),
    );
    await openDock(dock);
    await goTo(dock, /^Policies/);

    expect(railItems(dock)).toHaveLength(2);
    expect(current(dock)).toEqual(["true", null]);
    expect(railItems(dock)[0]?.classList.contains("qd-rail-item--selected")).toBe(true);

    // A native button's Enter activates it as a click does; happy-dom does not synthesise that click from the key.
    await inAct(() => railItems(dock)[1]?.click());

    expect(current(dock)).toEqual([null, "true"]);
    expect(railItems(dock)[1]?.classList.contains("qd-rail-item--selected")).toBe(true);
  });
});

describe("the Policy JSON textbox (128-UI-SPEC Reflow R2, ledger L-103)", () => {
  it("brings its whole box into the explorer's view when it takes focus, where Chromium would reveal only its caret", async () => {
    const dock = await inAct(() => mountDock({ catalogue: { policies: { docsRead: labeled("docs.read", hasRole("viewer")) } } }));
    await openDock(dock);
    await goTo(dock, /^Policies/);
    await inAct(() => dock.within.getByRole("button", "JSON").click());
    const box = dock.root.querySelector<HTMLTextAreaElement>("[data-testid=qadi-policy-json]");
    expect(box).not.toBeNull();
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
    try {
      await inAct(() => box?.focus());
      expect(scroll.mock.contexts).toContain(box);
      expect(scroll).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });
    } finally {
      scroll.mockRestore();
    }
  });
});
