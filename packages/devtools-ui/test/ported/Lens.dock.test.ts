/**
 * The lens driver's listener lifetime and the reveal of a pick, through the dock.
 *
 * Ported from `@qadi/devtools`'s `Lens.dock.test.tsx`. Every cell mounts the island and switches its tabs, so the file
 * depends on the dock's inputs and on nothing the panel takes. Two properties are held here: the three document
 * listeners picking needs are added once on entering picking and are not touched again when the listed guards change,
 * and a pick made under a double mount reveals its row once and is still marked, with no second reveal, after the panel
 * is left and entered again. Two more hold what the handlers do with the page: the click a pick consumes has its default
 * action cancelled, and a click or a pointer move reaches a guard that registered after picking began.
 *
 * Owner row 2 mounts the island in place of the old React dock (`StrictMode` is `mountDock`'s remount, the double mount it
 * performs); owner row 4 switches tabs with the `tab` role; row 5 names the tab `Guards`; row 7 begins picking with the
 * toolbar's `Lens` toggle where the old file pressed the Guards tab's pick button, and the hit test is stubbed with
 * `elementsFromPoint`, which the lens uses to reach through open shadow roots. While the lens is on the overlay boxes
 * every located guard and marks the hovered one, so the late guard is asserted as the hovered box. Every other
 * expectation is the old file's.
 */
import { assert, describe, it } from "@effect/vitest";
import { afterEach, beforeEach, vi } from "vitest";
import { hasPermission, permission } from "@qadi/core";
import type { GateInstance } from "@qadi/core";
import { inAct } from "../dock/act.ts";
import { goTo, makeGateRegistryDouble } from "../support/fixtures.ts";
import { gate, marker } from "../support/gatesInput.ts";
import {
  clickDocument,
  hoveredIds,
  instanceRows,
  moveOverPage,
  pickedRows,
  pointingAt,
  pressLens,
} from "../support/lensDock.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { openGuards } from "../support/questionsInput.ts";

const read = hasPermission(permission("doc", "read"));
const asked = [{ policy: read }];

const guard = (id: string, element: HTMLElement): GateInstance => gate(read, { id, element });

const originalScrollIntoView = Element.prototype.scrollIntoView;

const mount = async (double: ReturnType<typeof makeGateRegistryDouble>, strict = false): Promise<MountedDock> =>
  openGuards(await inAct(() => mountDock({ gates: double.registry, reading: { questions: asked } }, strict)));

const watched = ["pointermove", "click", "keydown"];

/** The watched event types a spy was called with, in a fixed order. */
const watchedTypes = (calls: ReadonlyArray<ReadonlyArray<unknown>>): ReadonlyArray<string> =>
  calls
    .map((call) => call[0])
    .filter((type): type is string => typeof type === "string" && watched.includes(type))
    .sort();

describe("the lens driver through the dock", () => {
  let revealed = 0;

  beforeEach(() => {
    revealed = 0;
    // Only a row's reveal is counted: the dock's own tabs scroll themselves into view when focused.
    Element.prototype.scrollIntoView = function (this: Element) {
      if (this.getAttribute("data-testid") === "qadi-instance") revealed += 1;
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Element.prototype.scrollIntoView = originalScrollIntoView;
    document.body.innerHTML = "";
  });

  it("entering picking adds three document listeners, and a change in the listed guards while picking adds none", async () => {
    const a = marker();
    const b = marker();
    const double = makeGateRegistryDouble([guard("a", a)]);
    const dock = await mount(double);
    pointingAt(null);

    const added = vi.spyOn(document, "addEventListener");
    const removed = vi.spyOn(document, "removeEventListener");
    await pressLens(dock);
    assert.deepStrictEqual(watchedTypes(added.mock.calls), ["click", "keydown", "pointermove"]);
    assert.deepStrictEqual(watchedTypes(removed.mock.calls), [], "removed on entering");

    await inAct(() => double.add(guard("b", b)));
    assert.strictEqual(instanceRows(dock).length, 2, "both guards listed");
    assert.deepStrictEqual(
      watchedTypes(added.mock.calls),
      ["click", "keydown", "pointermove"],
      "added again by the change",
    );
    assert.deepStrictEqual(watchedTypes(removed.mock.calls), [], "removed by the change");
  });

  it("under a double mount a pick reveals its row once, and after a switch to the log and back the row is still marked with no second reveal", async () => {
    const a = marker();
    const dock = await mount(makeGateRegistryDouble([guard("a", a)]), true);
    pointingAt(a);

    await pressLens(dock);
    await clickDocument();
    assert.strictEqual(pickedRows(dock).length, 1, "the row picked");
    assert.strictEqual(revealed, 1, "one reveal at the pick");

    await goTo(dock, "Log");
    await goTo(dock, "Guards");
    assert.strictEqual(pickedRows(dock).length, 1, "the row still marked on the return");
    assert.strictEqual(revealed, 1, "no second reveal on the return");
  });

  it("a click a pick consumes has its default action cancelled, and a click over no guard keeps it", async () => {
    const link = document.createElement("a");
    link.setAttribute("href", "#guarded");
    document.body.appendChild(link);
    const other = marker();
    const dock = await mount(makeGateRegistryDouble([guard("a", link)]));
    await pressLens(dock);

    pointingAt(other);
    let proceeded = false;
    await inAct(() => {
      proceeded = other.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, clientX: 5, clientY: 5, detail: 1 }));
    });
    assert.isTrue(proceeded, "a click over no guard keeps its default action");
    assert.strictEqual(pickedRows(dock).length, 0, "nothing picked over no guard");

    pointingAt(link);
    await inAct(() => {
      proceeded = link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, clientX: 5, clientY: 5, detail: 1 }));
    });
    assert.isFalse(proceeded, "the picked link is not followed");
    assert.strictEqual(pickedRows(dock).length, 1, "the guard picked");
  });

  it("a guard that registers while picking is found by the next pointer move and the next click", async () => {
    const a = marker();
    const b = marker();
    const double = makeGateRegistryDouble([guard("a", a)]);
    const dock = await mount(double);
    pointingAt(null);
    await pressLens(dock);

    await inAct(() => double.add(guard("b", b)));
    pointingAt(b);
    await moveOverPage();
    // The lens boxes every located guard while it is on and marks the hovered one, where the old overlay drew only that one.
    assert.deepStrictEqual(hoveredIds(), ["b"], "the late guard is the one drawn as hovered");

    await clickDocument();
    assert.deepStrictEqual(
      instanceRows(dock).map((row) => row.dataset["qadiPicked"]),
      [undefined, "true"],
      "the late guard is the one picked",
    );
  });
});
