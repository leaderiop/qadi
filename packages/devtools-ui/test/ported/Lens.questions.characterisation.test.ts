/**
 * Pins the lens over the questions store, through the mounted dock, while the store republishes.
 *
 * Ported from `@qadi/devtools`'s `Lens.questions.characterisation.test.tsx`. Its rows are held from their first commit
 * and a later row goes in a new file. Each row reads what the page shows (the overlay's position, the pick, the
 * subscriptions) and never how the lens reads the store, so the dock's inputs are the only seam the rows touch: the same
 * rows hold however the lens is handed the guards it lists. Owner row 2 mounts the island in place of rendering the
 * panel with props, the guards reaching it as the dock's `gates` registry; owner row 7 draws the overlay outside the
 * dock, in its own open root, with a box's rect written as custom properties, so the position a row reads is
 * `--qd-y` where the old row read the `top` of a `style` attribute string. Every value is the old file's: 100, 300 and
 * the ids.
 */
import { assert, describe, it } from "@effect/vitest";
import { afterEach, vi } from "vitest";
import { isPicking, pickedOf } from "@qadi/devtools";
import type { LensSession, ReadableStore, QuestionsSnapshot } from "@qadi/devtools";
import { hasPermission, permission } from "@qadi/core";
import type { GateInstance } from "@qadi/core";
import { inAct } from "../dock/act.ts";
import { makeGateRegistryDouble, openDock } from "../support/fixtures.ts";
import { openGuards } from "../support/questionsInput.ts";
import { gate } from "../support/gatesInput.ts";
import { boxIds, boxOfGate, hitting } from "../support/lensPage.ts";
import { mountDock } from "../support/mountDock.ts";
import type { ModelAdapter } from "../support/mountDock.ts";

const read = hasPermission(permission("doc", "read"));
const originalRangeRect = Range.prototype.getBoundingClientRect;

const guard = (id: string, element: HTMLElement): GateInstance => gate(read, { id, element });

const control = (): HTMLButtonElement => {
  const element = document.createElement("button");
  document.body.appendChild(element);
  return element;
};

/** Each element measures to the rect its top names, so the overlay's `--qd-y` says which element is drawn. */
const measuredAt = (tops: ReadonlyMap<Node, number>) => {
  Range.prototype.getBoundingClientRect = function (this: Range): DOMRect {
    const top = tops.get(this.startContainer) ?? 0;
    return {
      top,
      left: 10,
      width: 40,
      height: 20,
      right: 50,
      bottom: top + 20,
      x: 10,
      y: top,
      toJSON: () => ({}),
    };
  };
};

/** The ids of the boxes the overlay marks as hovered. */
const hoveredIds = (): ReadonlyArray<string> =>
  boxIds().filter((id) => boxOfGate(id)?.classList.contains("qd-lens-box--hovered") === true);

/** The overlay's `--qd-y` of each box named (all drawn, by default), in document order, without its unit. */
const overlayTops = (ids: ReadonlyArray<string> = boxIds()): ReadonlyArray<string> =>
  ids.map((id) => {
    const box = boxOfGate(id);
    return box instanceof HTMLElement ? box.style.getPropertyValue("--qd-y").replace("px", "") : "";
  });

const mount = async (gates: ReadonlyArray<GateInstance>) => {
  const double = makeGateRegistryDouble(gates);
  const dock = await inAct(() => mountDock({ gates: double.registry, questions: () => [] }));
  await openDock(dock);
  return { dock, lens: dock.model.lens, double };
};

afterEach(() => {
  vi.restoreAllMocks();
  Range.prototype.getBoundingClientRect = originalRangeRect;
  document.body.innerHTML = "";
});

describe("the lens over the questions store, through the dock", () => {
  it("LQ1 a highlight follows a guard the questions store republishes with another element", async () => {
    const first = control();
    const second = control();
    measuredAt(
      new Map([
        [first, 100],
        [second, 300],
      ]),
    );
    const { lens, double } = await mount([guard("g1", first)]);

    await inAct(() => lens.highlight(["g1"]));
    assert.deepStrictEqual(overlayTops(), ["100"], "drawn over the first element");

    await inAct(() => double.add(guard("g1", second)));
    assert.deepStrictEqual(overlayTops(), ["300"], "moved to the element the store now lists");
  });

  it("LQ2 a pointer move and a click while picking resolve against the current list of the store", async () => {
    const early = control();
    const late = control();
    measuredAt(
      new Map([
        [early, 100],
        [late, 300],
      ]),
    );
    const { dock, lens, double } = await mount([guard("g1", early)]);
    // Picking is begun by the toolbar's `Lens` toggle, the button that replaced the Guards tab's pick button.
    await inAct(() => dock.within.getByRole("button", "Lens").click());

    await inAct(() => double.add(guard("g2", late)));
    const undo = hitting(document, [late]);
    try {
      await inAct(() => document.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, clientX: 5, clientY: 5 })));
      // While the lens is on every located guard is boxed and the hovered one is marked, where the old overlay
      // drew only the hovered one: the hovered box is the one asserted.
      assert.deepStrictEqual(hoveredIds(), ["g2"], "the guard registered while picking is hovered");
      assert.deepStrictEqual(overlayTops(["g2"]), ["300"], "over its own element");

      await inAct(() => document.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, clientX: 5, clientY: 5 })));
      assert.strictEqual(pickedOf(lens.getSnapshot()), "g2", "and picked");
      assert.isFalse(isPicking(lens.getSnapshot()), "picking ended");
    } finally {
      undo();
    }
  });

  it("LQ3 a guard dropped from the store while it is highlighted leaves no overlay", async () => {
    const element = control();
    measuredAt(new Map([[element, 100]]));
    const { lens, double } = await mount([guard("g1", element)]);

    await inAct(() => lens.highlight(["g1"]));
    assert.deepStrictEqual(boxIds(), ["g1"], "drawn while listed");

    await inAct(() => double.remove("g1"));
    assert.deepStrictEqual(boxIds(), [], "gone once the store lists no guard");
  });

  it("LQ4 the panel holds one subscription to each store across the publishes", async () => {
    const element = control();
    measuredAt(new Map([[element, 100]]));
    const double = makeGateRegistryDouble([guard("g1", element)]);
    const held = { lens: 0, questions: 0 };
    const counting = <A>(store: ReadableStore<A>, key: "lens" | "questions"): ReadableStore<A> => ({
      getSnapshot: store.getSnapshot,
      subscribe: (listener) => {
        held[key] += 1;
        const unsubscribe = store.subscribe(listener);
        return () => {
          held[key] -= 1;
          unsubscribe();
        };
      },
    });
    // What the renderer subscribes to is counted; the lens driver's own one subscription each is pinned by `Driver.test.ts`.
    const adapt: ModelAdapter = (model) => {
      const lens: LensSession = { ...model.lens, ...counting(model.lens, "lens") };
      const questions: ReadableStore<QuestionsSnapshot> = counting(model.questions, "questions");
      return { ...model, lens, questions };
    };
    const dock = await inAct(() => mountDock({ gates: double.registry, questions: () => [] }, false, adapt));
    await openGuards(dock);
    const mounted = { ...held };
    assert.isAbove(mounted.lens, 0, "the dock reads the lens");
    assert.isAbove(mounted.questions, 0, "and the questions store");

    await inAct(() => dock.model.lens.highlight(["g1"]));
    await inAct(() => double.add(guard("g1", control())));
    await inAct(() => dock.model.lens.toggle());
    await inAct(() => double.add(guard("g1", element)));
    assert.deepStrictEqual(held, mounted, "across the highlight, the publishes and picking");

    dock.handle.unmount();
    // The React root is unmounted a microtask after the scope closes, out of any host's commit.
    await inAct(() => Promise.resolve());
    assert.deepStrictEqual(held, { lens: 0, questions: 0 }, "after unmount");
  });
});
