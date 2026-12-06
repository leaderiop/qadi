/**
 * The highlight lens as the dock shows it, on the code before ADR-QD-193.
 *
 * Ported from `@qadi/devtools`'s `Lens.dock.characterisation.test.tsx`. Every cell mounts the island and switches its
 * tabs, so the file depends on the dock's inputs and on nothing the panel takes. The registry, the guards and the pointer
 * stub are written in this file on purpose: a shared helper edited later would change what a held file means.
 *
 * Owner row 2 mounts the island in place of the old React dock; row 4 switches tabs with the `tab` role; row 5 names the tab
 * `Guards`; row 7 presses the toolbar's `Lens` toggle where the old file pressed the Guards tab's pick button, so the
 * words the button carried (`pick a control on the page`, `picking — …`) are the toggle's `aria-pressed`, and the
 * overlay is read in its own root outside the dock. The lens is the island's, not the panel's (the toolbar toggle works
 * from any tab), so four cells state what that changes and each says so in its title: a highlight and a pick are not
 * tied to the Guards tab's mount, and a pick's popover keeps its guard's box until it is closed. Every other
 * assertion is the old file's.
 */
import { assert, describe, it } from "@effect/vitest";
import { afterEach, beforeEach } from "vitest";
import { hasPermission, permission } from "@qadi/core";
import type { GateInstance } from "@qadi/core";
import { isPicking } from "@qadi/devtools";
import { inAct } from "../dock/act.ts";
import { goTo } from "../support/fixtures.ts";
import { gate, marker } from "../support/gatesInput.ts";
import {
  clickDocument,
  lensOn,
  moveOverPage,
  pickedRows,
  instanceRows,
  pointingAt,
  pressEscape,
  pressLens,
} from "../support/lensDock.ts";
import { boxIds, boxOfGate } from "../support/lensPage.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { openGuards } from "../support/questionsInput.ts";
import { makeGateRegistryDouble } from "../support/fixtures.ts";

const read = hasPermission(permission("doc", "read"));
const asked = [{ policy: read }];

const guard = (id: string, element: HTMLElement): GateInstance => gate(read, { id, element });

const originalScrollIntoView = Element.prototype.scrollIntoView;

const picking = (dock: MountedDock): boolean => isPicking(dock.model.lens.getSnapshot());

const highlight = (dock: MountedDock): Promise<void> =>
  inAct(() => dock.root.querySelector<HTMLElement>("[data-testid=qadi-highlight]")?.click());

const mount = async (double: ReturnType<typeof makeGateRegistryDouble>): Promise<MountedDock> =>
  openGuards(await inAct(() => mountDock({ gates: double.registry, reading: { questions: asked } })));

describe("the lens through the dock", () => {
  let revealed = 0;
  const scrolls = () => revealed;

  beforeEach(() => {
    revealed = 0;
    // Only a row's reveal is counted: the dock's own tabs scroll themselves into view when focused.
    Element.prototype.scrollIntoView = function (this: Element) {
      if (this.getAttribute("data-testid") === "qadi-instance") revealed += 1;
    };
  });

  afterEach(() => {
    Element.prototype.scrollIntoView = originalScrollIntoView;
    document.body.innerHTML = "";
  });

  it("a pick, then a switch to the log and back", async () => {
    const a = marker();
    const dock = await mount(makeGateRegistryDouble([guard("a", a)]));
    pointingAt(a);

    await pressLens(dock);
    await clickDocument();
    assert.strictEqual(pickedRows(dock).length, 1, "the row picked");
    assert.strictEqual(scrolls(), 1, "one reveal at the pick");

    await goTo(dock, "Log");
    await goTo(dock, "Guards");
    assert.strictEqual(pickedRows(dock).length, 1, "the row picked before the switch");
    // The pick's popover is open and is not tied to the tab, so the toggle still reads on and the picked guard keeps its
    // box; nothing is picking. The old panel's button said `pick a control on the page`, and the old overlay held none.
    assert.isFalse(picking(dock), "not picking");
    assert.deepStrictEqual(boxIds(), ["a"], "the picked guard's box, anchoring its popover, and no other overlay on the return");
    assert.strictEqual(scrolls(), 1, "no reveal on the return");
  });

  it("a highlight, then a switch to the log and back", async () => {
    const a = marker();
    const dock = await mount(makeGateRegistryDouble([guard("a", a)]));

    await highlight(dock);
    assert.strictEqual(boxIds().length, 1, "drawn by the highlight");

    // The highlight is the lens session's, which the Guards tab's mount no longer owns: the outline stays while the log is
    // open, where the old overlay was removed with the panel.
    await goTo(dock, "Log");
    assert.strictEqual(boxIds().length, 1, "kept on the log");
    await goTo(dock, "Guards");
    assert.strictEqual(boxIds().length, 1, "kept on the return");
  });

  it("the highlight button pressed while picking", async () => {
    const a = marker();
    const dock = await mount(makeGateRegistryDouble([guard("a", a)]));
    pointingAt(null);

    await pressLens(dock);
    await highlight(dock);
    assert.strictEqual(boxIds().length, 1, "drawn by the highlight");
    assert.isFalse(lensOn(dock), "while picking, after the highlight, the toggle reads off");
    assert.isFalse(picking(dock), "the highlight ended picking");

    await moveOverPage();
    assert.strictEqual(boxIds().length, 1, "after a pointer move over the dock");
  });

  it("two pointer moves over one guard while picking", async () => {
    const a = marker();
    const dock = await mount(makeGateRegistryDouble([guard("a", a)]));
    pointingAt(a);

    await pressLens(dock);
    await moveOverPage();
    const first = boxOfGate("a");
    await moveOverPage();
    const second = boxOfGate("a");
    assert.isNotNull(first);
    assert.strictEqual(second, first, "the overlay after the second move");
    assert.strictEqual(boxIds().length, 1, "one overlay at a time");
  });

  it("a pick on a guard swallows its click and ends picking", async () => {
    const a = marker();
    let pressed = 0;
    a.addEventListener("click", () => {
      pressed += 1;
    });
    const dock = await mount(makeGateRegistryDouble([guard("a", a)]));
    pointingAt(a);

    await pressLens(dock);
    await inAct(() => a.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })));
    assert.strictEqual(pressed, 0, "the guard's own click");
    assert.strictEqual(pickedRows(dock).length, 1, "the row picked");
    assert.isFalse(picking(dock), "picking ended");
  });

  it("a click over no guard goes through and picking stays on", async () => {
    const a = marker();
    const stray = marker();
    let pressed = 0;
    stray.addEventListener("click", () => {
      pressed += 1;
    });
    const dock = await mount(makeGateRegistryDouble([guard("a", a)]));
    pointingAt(stray);

    await pressLens(dock);
    await inAct(() => stray.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })));
    assert.strictEqual(pressed, 1, "the stray click");
    assert.isTrue(picking(dock), "still picking");
    assert.isTrue(lensOn(dock), "and the toggle reads on");
    assert.strictEqual(pickedRows(dock).length, 0, "no row picked");
  });

  it("Escape after a pick keeps the pick", async () => {
    const a = marker();
    const dock = await mount(makeGateRegistryDouble([guard("a", a)]));
    pointingAt(a);

    await pressLens(dock);
    await clickDocument();
    // The first Escape closes the pick's popover and leaves the session's pick as it was.
    await pressEscape();
    assert.strictEqual(pickedRows(dock).length, 1, "the row still picked");
    assert.isFalse(lensOn(dock), "the toggle reads off");
  });

  it("entering picking again drops the pick, and leaving it does not restore it", async () => {
    const a = marker();
    const dock = await mount(makeGateRegistryDouble([guard("a", a)]));
    pointingAt(a);

    await pressLens(dock);
    await clickDocument();
    assert.strictEqual(pickedRows(dock).length, 1, "the row picked");

    pointingAt(null);
    // The pick's popover is open and the toggle reads on, so the first press closes it and the second enters picking.
    await pressLens(dock);
    assert.isFalse(picking(dock), "the first press closed the popover");
    await pressLens(dock);
    assert.isTrue(picking(dock), "picking again");
    assert.strictEqual(pickedRows(dock).length, 0, "the pick dropped on entering");

    await pressEscape();
    assert.isFalse(lensOn(dock), "not on after Escape");
    assert.strictEqual(pickedRows(dock).length, 0, "not restored on leaving");
  });

  it("a pick whose guard unmounted marks no row, and the guard mounted in its place is not marked", async () => {
    const a = marker();
    const b = marker();
    const double = makeGateRegistryDouble([guard("a", a)]);
    const dock = await mount(double);
    pointingAt(a);

    await pressLens(dock);
    await clickDocument();
    assert.strictEqual(pickedRows(dock).length, 1, "the row picked");

    await inAct(() => double.remove("a"));
    await inAct(() => double.add(guard("b", b)));
    assert.strictEqual(instanceRows(dock).length, 1, "one guard listed");
    assert.strictEqual(pickedRows(dock).length, 0, "no row marked");
  });

  it("a switch to the log while picking keeps picking, as the lens works from any tab, and a click then picks and leaves no listener", async () => {
    const a = marker();
    let pressed = 0;
    a.addEventListener("click", () => {
      pressed += 1;
    });
    const dock = await mount(makeGateRegistryDouble([guard("a", a)]));
    pointingAt(null);

    await pressLens(dock);
    await goTo(dock, "Log");
    assert.isTrue(picking(dock), "picking survives the switch");
    pointingAt(a);
    await inAct(() => a.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })));
    assert.strictEqual(pressed, 0, "the click picked the guard on the log, so it did not go through");
    assert.isFalse(picking(dock), "picking ended with the pick");

    // Escape closes the popover and the overlay with its three listeners: a click goes through again.
    await pressEscape();
    assert.strictEqual(document.body.querySelectorAll(".qd-lens-host").length, 0, "no overlay left");
    await inAct(() => a.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })));
    assert.strictEqual(pressed, 1, "the click went through once the lens was off");

    pointingAt(null);
    await goTo(dock, "Guards");
    assert.isFalse(lensOn(dock), "the toggle reads off on the return");
  });
});
