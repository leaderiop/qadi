/**
 * The lens driver over a real dock model (DVISL-07, ADR-QD-242, ADR-QD-193).
 *
 * The driver owns no rule the session does not: what is held here is what it draws from the
 * session and the guard list, the three exits (a pick, `Escape`, unmount) and the order `Escape`
 * closes things in. happy-dom has no layout and no hit testing, so rects and hits are stubbed with
 * recorded geometry (`../support/lensPage.ts`).
 *
 * The cases of `@qadi/devtools`'s `react/Lens.adapter.test.tsx` are re-expressed here without
 * React; the mapping is in the plan 122-13 summary.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Scope from "effect/Scope";
import { makeDockModel, makeExternalStore, pickedOf } from "@qadi/devtools";
import type { LensSession, QuestionsSnapshot, ReadableStore } from "@qadi/devtools";
import { afterEach, vi } from "vitest";
import { makeLensDriver } from "../../src/lens/Driver.ts";
import type { ThemeChoice } from "../../src/Options.ts";
import { boxIds, boxOfGate, drivenLens, hitting, measuring, overlayHosts } from "../support/lensPage.ts";

afterEach(() => {
  document.body.innerHTML = "";
});

const marker = (): HTMLElement => {
  const element = document.createElement("span");
  document.body.appendChild(element);
  return element;
};

const control = (parent: HTMLElement): HTMLButtonElement => {
  const element = document.createElement("button");
  parent.appendChild(element);
  return element;
};

const escape = (): void => {
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
};

/** A pointer click on `target`, which a capture listener on `document` sees first. */
const click = (target: Element, detail = 1): MouseEvent => {
  const event = new MouseEvent("click", { bubbles: true, cancelable: true, detail, clientX: 3, clientY: 4 });
  target.dispatchEvent(event);
  return event;
};

describe("what the driver draws (DVISL-07)", () => {
  it.effect("has no overlay until the session says something is drawn, and boxes every locatable gate while picking", () =>
    Effect.gen(function* () {
      const { page, lens } = yield* drivenLens;
      page.register("a", marker());
      page.register("b", marker());
      assert.strictEqual(overlayHosts().length, 0);
      assert.isUndefined(lens.overlay.getSnapshot());

      lens.toggle();

      assert.strictEqual(overlayHosts().length, 1);
      assert.deepStrictEqual([...boxIds()].sort(), ["a", "b"]);
      assert.isFalse(overlayHosts()[0]?.shadowRoot?.querySelector<HTMLElement>(".qd-lens-legend")?.hidden);
      assert.strictEqual(lens.overlay.getSnapshot(), overlayHosts()[0]?.shadowRoot?.querySelector(".qd-lens-popover"));
    }),
  );

  it.effect("answers the overlay's host element while the overlay exists, for the sandbox banner to write its size on", () =>
    Effect.gen(function* () {
      const { page, lens } = yield* drivenLens;
      page.register("a", marker());
      assert.isUndefined(lens.host.getSnapshot());

      lens.toggle();

      assert.strictEqual(lens.host.getSnapshot(), overlayHosts()[0]);

      lens.toggle();

      assert.isUndefined(lens.host.getSnapshot());
    }),
  );

  it.effect("lists a gate with no node of its own as not locatable and never boxes it, an Effect UI gate included", () =>
    Effect.gen(function* () {
      const { page, lens } = yield* drivenLens;
      page.register("react-gate", marker());
      page.register("effect-ui-gate", undefined, { binding: "effect-ui" });

      lens.toggle();

      assert.deepStrictEqual(boxIds(), ["react-gate"]);
    }),
  );

  it.effect("boxes a gate that registers while picking, and drops one that unregisters, without a new listener", () =>
    Effect.gen(function* () {
      const { page, lens } = yield* drivenLens;
      lens.toggle();
      assert.deepStrictEqual(boxIds(), []);
      const late = page.register("late", marker());
      assert.deepStrictEqual(boxIds(), ["late"]);
      late.handle.unregister();
      assert.deepStrictEqual(boxIds(), []);
    }),
  );

  it.effect("draws the hovered gate thicker with its chip, from the pointer, and nothing hovered where the pointer is over nothing", () =>
    Effect.gen(function* () {
      const { page, lens } = yield* drivenLens;
      const a = marker();
      page.register("a", a);
      page.register("b", marker());
      lens.toggle();
      const undo = hitting(document, [control(a)]);
      try {
        document.dispatchEvent(new MouseEvent("pointermove", { clientX: 1, clientY: 1 }));
        assert.isTrue(boxOfGate("a")?.classList.contains("qd-lens-box--hovered"));
        assert.isFalse(boxOfGate("b")?.classList.contains("qd-lens-box--hovered"));
        assert.isNotNull(boxOfGate("a")?.querySelector(".qd-lens-chip"));
      } finally {
        undo();
      }
      const away = hitting(document, []);
      try {
        document.dispatchEvent(new MouseEvent("pointermove", { clientX: 2, clientY: 2 }));
        assert.isFalse(boxOfGate("a")?.classList.contains("qd-lens-box--hovered"));
      } finally {
        away();
      }
    }),
  );

  it.effect("boxes only the guards a panel row names while idle, and removes the overlay when the highlight ends", () =>
    Effect.gen(function* () {
      const { page, model, lens } = yield* drivenLens;
      page.register("a", marker());
      page.register("b", marker());

      model.lens.highlight(["a"]);
      assert.deepStrictEqual(boxIds(), ["a"]);
      assert.isTrue(overlayHosts()[0]?.shadowRoot?.querySelector<HTMLElement>(".qd-lens-legend")?.hidden);
      model.lens.highlight([]);
      assert.strictEqual(overlayHosts().length, 0);
      assert.isUndefined(lens.overlay.getSnapshot());
    }),
  );

  it.effect("draws each box in the verdict of its gate's state, and a gate that re-renders keeps one box", () =>
    Effect.gen(function* () {
      const { page, lens } = yield* drivenLens;
      const gate = page.register("a", marker());
      lens.toggle();
      assert.isTrue(boxOfGate("a")?.classList.contains("qd-lens-box--allowed"));
      const before = boxOfGate("a");
      gate.handle.update("Denied", "d-1");
      assert.isTrue(boxOfGate("a")?.classList.contains("qd-lens-box--denied"));
      assert.strictEqual(boxOfGate("a"), before);
      assert.deepStrictEqual(boxIds(), ["a"]);
    }),
  );

  it.effect("measures again on scroll and on resize", () =>
    Effect.gen(function* () {
      const { page, lens } = yield* drivenLens;
      page.register("a", marker());
      lens.toggle();
      const undo = measuring({ top: 70, left: 9, width: 11, height: 12 });
      try {
        window.dispatchEvent(new Event("scroll"));
        const element = boxOfGate("a");
        assert.strictEqual(element instanceof HTMLElement && element.style.getPropertyValue("--qd-y"), "70px");
      } finally {
        undo();
      }
      const again = measuring({ top: 80, left: 9, width: 11, height: 12 });
      try {
        window.dispatchEvent(new Event("resize"));
        const element = boxOfGate("a");
        assert.strictEqual(element instanceof HTMLElement && element.style.getPropertyValue("--qd-y"), "80px");
      } finally {
        again();
      }
    }),
  );
});

describe("the three exits, and Escape's order (DVISL-07)", () => {
  it.effect("a pick leaves picking, keeps the overlay for the popover, and consumes the click", () =>
    Effect.gen(function* () {
      const { page, model, lens } = yield* drivenLens;
      const a = marker();
      const inside = control(a);
      page.register("a", a);
      lens.toggle();
      const undo = hitting(document, [inside]);
      try {
        const event = click(inside);

        assert.isTrue(event.defaultPrevented, "a pick is consumed");
        assert.strictEqual(pickedOf(model.lens.getSnapshot()), "a");
        assert.strictEqual(lens.popover.getSnapshot(), "a");
        assert.strictEqual(overlayHosts().length, 1);
        assert.isTrue(boxOfGate("a")?.classList.contains("qd-lens-box--picked"));
        assert.deepStrictEqual(boxIds(), ["a"], "the picked gate stays outlined; the others are no longer drawn");
        assert.isTrue(overlayHosts()[0]?.shadowRoot?.querySelector<HTMLElement>(".qd-lens-legend")?.hidden);
      } finally {
        undo();
      }
    }),
  );

  it.effect("a click on nothing guarded is not consumed and does not leave picking", () =>
    Effect.gen(function* () {
      const { page, model, lens } = yield* drivenLens;
      page.register("a", marker());
      const stray = document.createElement("button");
      document.body.appendChild(stray);
      lens.toggle();
      const undo = hitting(document, [stray]);
      try {
        const event = click(stray);
        assert.isFalse(event.defaultPrevented);
        assert.strictEqual(model.lens.getSnapshot()._tag, "Picking");
      } finally {
        undo();
      }
    }),
  );

  it.effect("Escape while picking leaves picking and removes the overlay", () =>
    Effect.gen(function* () {
      const { page, model, lens } = yield* drivenLens;
      page.register("a", marker());
      lens.toggle();
      assert.strictEqual(overlayHosts().length, 1);

      escape();

      assert.strictEqual(model.lens.getSnapshot()._tag, "Idle");
      assert.strictEqual(overlayHosts().length, 0);
    }),
  );

  it.effect("Escape with a popover open closes the popover first, keeps the session's pick, and a second Escape does nothing", () =>
    Effect.gen(function* () {
      const { page, model, lens } = yield* drivenLens;
      const a = marker();
      const inside = control(a);
      page.register("a", a);
      lens.toggle();
      const undo = hitting(document, [inside]);
      try {
        click(inside);
      } finally {
        undo();
      }
      assert.strictEqual(lens.popover.getSnapshot(), "a");

      escape();

      assert.isUndefined(lens.popover.getSnapshot());
      assert.strictEqual(pickedOf(model.lens.getSnapshot()), "a", "the row the pick selected stays selected");
      assert.strictEqual(overlayHosts().length, 0, "nothing is left to draw");
      escape();
      assert.strictEqual(overlayHosts().length, 0);
    }),
  );

  it.effect("closePopover closes the popover the way Escape does, and picking again opens it again", () =>
    Effect.gen(function* () {
      const { page, lens } = yield* drivenLens;
      const a = marker();
      const inside = control(a);
      page.register("a", a);
      const pick = (): void => {
        lens.toggle();
        const undo = hitting(document, [inside]);
        try {
          click(inside);
        } finally {
          undo();
        }
      };
      pick();
      lens.closePopover();
      assert.isUndefined(lens.popover.getSnapshot());
      assert.strictEqual(overlayHosts().length, 0);
      pick();
      assert.strictEqual(lens.popover.getSnapshot(), "a");
      assert.strictEqual(overlayHosts().length, 1);
    }),
  );

  it.effect("a popover that is closed stays closed through a highlight, and starting to pick again drops it", () =>
    Effect.gen(function* () {
      const { page, model, lens } = yield* drivenLens;
      const a = marker();
      const inside = control(a);
      page.register("a", a);
      lens.toggle();
      const undo = hitting(document, [inside]);
      try {
        click(inside);
      } finally {
        undo();
      }
      lens.closePopover();
      model.lens.highlight(["a"]);
      assert.isUndefined(lens.popover.getSnapshot());
      assert.deepStrictEqual(boxIds(), ["a"]);
      model.lens.cancel();
      lens.toggle();
      assert.isUndefined(lens.popover.getSnapshot());
    }),
  );

  it.effect("unmount while picking removes the overlay and every listener, and a key afterwards does nothing", () =>
    Effect.gen(function* () {
      const scope = yield* Scope.make();
      const model = yield* makeDockModel();
      const dockHost = document.createElement("div");
      document.body.appendChild(dockHost);
      const driver = yield* makeLensDriver({
        model,
        dockRoot: dockHost.attachShadow({ mode: "open" }),
        theme: makeExternalStore<ThemeChoice>("system"),
      }).pipe(Scope.provide(scope));
      driver.toggle();
      assert.strictEqual(overlayHosts().length, 1);

      yield* Scope.close(scope, Exit.void);

      assert.strictEqual(overlayHosts().length, 0);
      model.lens.toggle();
      assert.strictEqual(overlayHosts().length, 0, "the session moves and nothing draws");
      escape();
    }),
  );
});

describe("what the driver refuses to act on (DVISL-07, T-122-34)", () => {
  it.effect("a pointer over the overlay's own popover resolves to nothing, even above a guard, and its click is not consumed", () =>
    Effect.gen(function* () {
      const { page, model, lens } = yield* drivenLens;
      const a = marker();
      const inside = control(a);
      page.register("a", a);
      lens.toggle();
      const host = overlayHosts()[0];
      assert.isDefined(host);
      const undo = hitting(document, [host ?? a, inside]);
      const inner = hitting(host?.shadowRoot ?? document, []);
      try {
        document.dispatchEvent(new MouseEvent("pointermove", { clientX: 1, clientY: 1 }));
        assert.isFalse(boxOfGate("a")?.classList.contains("qd-lens-box--hovered"));
        const event = click(inside);
        assert.isFalse(event.defaultPrevented);
        assert.strictEqual(model.lens.getSnapshot()._tag, "Picking");
      } finally {
        inner();
        undo();
      }
    }),
  );

  it.effect("a pointer over the dock resolves to nothing even where the dock sits inside a guard", () =>
    Effect.gen(function* () {
      const { page, model, lens, dockRoot } = yield* drivenLens;
      const wrapper = marker();
      wrapper.appendChild(dockRoot.host);
      page.register("wrapper", wrapper);
      lens.toggle();
      const undo = [hitting(document, [dockRoot.host, wrapper]), hitting(dockRoot, [])];
      try {
        document.dispatchEvent(new MouseEvent("pointermove", { clientX: 1, clientY: 1 }));
        assert.isFalse(boxOfGate("wrapper")?.classList.contains("qd-lens-box--hovered"));
        const event = click(dockRoot.host);
        assert.isFalse(event.defaultPrevented, "a click on the dock's own control is the dock's");
        assert.strictEqual(model.lens.getSnapshot()._tag, "Picking");
      } finally {
        undo.forEach((restore) => restore());
      }
    }),
  );

  it.effect("while only a row is highlighted, a pointer and a click over a guard pick nothing and are not consumed", () =>
    Effect.gen(function* () {
      const { page, model } = yield* drivenLens;
      const a = marker();
      const inside = control(a);
      page.register("a", a);
      model.lens.highlight(["a"]);
      const undo = hitting(document, [inside]);
      try {
        document.dispatchEvent(new MouseEvent("pointermove", { clientX: 1, clientY: 1 }));
        const event = click(inside);
        assert.isFalse(event.defaultPrevented);
        assert.strictEqual(model.lens.getSnapshot()._tag, "Idle");
        assert.isUndefined(pickedOf(model.lens.getSnapshot()));
      } finally {
        undo();
      }
    }),
  );

  it.effect("a consumed click reaches no listener on its target or on the page after the driver's capture", () =>
    Effect.gen(function* () {
      const { page, lens } = yield* drivenLens;
      const a = marker();
      const inside = control(a);
      page.register("a", a);
      lens.toggle();
      let reached = 0;
      inside.addEventListener("click", () => {
        reached += 1;
      });
      // Removed with the test's scope, so a page handler this case adds is not heard by the cases after it.
      const pageListener = new AbortController();
      yield* Effect.addFinalizer(() => Effect.sync(() => pageListener.abort()));
      document.addEventListener(
        "click",
        () => {
          reached += 1;
        },
        { signal: pageListener.signal },
      );
      const undo = hitting(document, [inside]);
      try {
        click(inside);
      } finally {
        undo();
      }
      assert.strictEqual(reached, 0, "the page's own handlers never saw the pick");
    }),
  );

  it.effect("an open that throws part-way closes what it acquired, so no overlay host stays on the page", () =>
    Effect.gen(function* () {
      const { page, lens } = yield* drivenLens;
      page.register("a", marker());
      const add = document.addEventListener.bind(document);
      const spy = vi.spyOn(document, "addEventListener").mockImplementation((...args: Parameters<Document["addEventListener"]>) => {
        if (args[0] === "keydown") throw new Error("the page refused a listener");
        add(...args);
      });
      yield* Effect.addFinalizer(() => Effect.sync(() => spy.mockRestore()));

      assert.throws(() => lens.toggle(), /the page refused a listener/);

      assert.strictEqual(overlayHosts().length, 0, "the host the failed open added is gone");
    }),
  );

  it.effect("Escape is the only key that leaves, a key alone leaves a highlight alone, and Escape does not clear one", () =>
    Effect.gen(function* () {
      const { page, model, lens } = yield* drivenLens;
      page.register("a", marker());
      lens.toggle();
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      assert.strictEqual(model.lens.getSnapshot()._tag, "Picking", "another key does not leave picking");
      model.lens.highlight(["a"]);
      assert.deepStrictEqual(boxIds(), ["a"]);

      escape();

      assert.deepStrictEqual(boxIds(), ["a"], "a panel's highlight is the panel's to end");
    }),
  );
});

describe("how the driver listens (DVISL-07, T-122-35)", () => {
  it.effect("hears a scroll in a nested scroller, which does not bubble, and registers it passive", () =>
    Effect.gen(function* () {
      const { page, lens } = yield* drivenLens;
      const a = marker();
      page.register("a", a);
      const recorded: Array<unknown> = [];
      const add = window.addEventListener.bind(window);
      window.addEventListener = (...args: Parameters<Window["addEventListener"]>) => {
        if (args[0] === "scroll") recorded.push(args[2]);
        add(...args);
      };
      try {
        lens.toggle();
      } finally {
        window.addEventListener = add;
      }
      assert.deepStrictEqual(recorded, [{ capture: true, passive: true }]);

      const undo = measuring({ top: 55, left: 1, width: 2, height: 3 });
      try {
        const scroller = document.createElement("div");
        document.body.appendChild(scroller);
        scroller.dispatchEvent(new Event("scroll", { bubbles: false }));
        const element = boxOfGate("a");
        assert.strictEqual(element instanceof HTMLElement && element.style.getPropertyValue("--qd-y"), "55px");
      } finally {
        undo();
      }
    }),
  );

  it.effect("a driver built while the session is already picking opens the overlay at once", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      model.lens.toggle();
      const dockHost = document.createElement("div");
      document.body.appendChild(dockHost);
      yield* makeLensDriver({
        model,
        dockRoot: dockHost.attachShadow({ mode: "open" }),
        theme: makeExternalStore<ThemeChoice>("system"),
      });
      assert.strictEqual(overlayHosts().length, 1);
    }),
  );

  it.effect("starting to pick again closes an open popover, and only the pick is marked picked", () =>
    Effect.gen(function* () {
      const { page, model, lens } = yield* drivenLens;
      const a = marker();
      const inside = control(a);
      page.register("a", a);
      page.register("b", marker());
      lens.toggle();
      const undo = hitting(document, [inside]);
      try {
        click(inside);
      } finally {
        undo();
      }
      model.lens.highlight(["b"]);
      assert.isTrue(boxOfGate("a")?.classList.contains("qd-lens-box--picked"));
      assert.isFalse(boxOfGate("b")?.classList.contains("qd-lens-box--picked"));
      assert.isTrue(boxOfGate("b")?.classList.contains("qd-lens-box--hovered"));

      lens.toggle();

      assert.isUndefined(lens.popover.getSnapshot());
      assert.strictEqual(model.lens.getSnapshot()._tag, "Picking");
    }),
  );
});

describe("the click and the subscriptions, re-expressed from the React adapter's cases (DVISL-07)", () => {
  it.effect("a click that made a pick is still consumed when a subscriber throws while being told of it, and its failure is not caught by the driver", () =>
    Effect.gen(function* () {
      const { page, model, lens } = yield* drivenLens;
      const a = marker();
      const target = control(a);
      page.register("a", a);
      lens.toggle();
      const undo = hitting(document, [target]);

      const boom = new Error("a subscriber failed");
      model.lens.subscribe(() => {
        if (pickedOf(model.lens.getSnapshot()) !== undefined) throw boom;
      });
      // A browser reports a listener's error to the window and carries on, and happy-dom
      // throws it out of `dispatchEvent`: the failure is read from whichever the DOM does.
      const surfaced: Array<unknown> = [];
      const report = (event: ErrorEvent): void => {
        surfaced.push(event.error);
        event.preventDefault();
      };
      window.addEventListener("error", report);
      const event = new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 });
      try {
        try {
          target.dispatchEvent(event);
        } catch (error) {
          surfaced.push(error);
        }
      } finally {
        window.removeEventListener("error", report);
        undo();
      }

      assert.strictEqual(pickedOf(model.lens.getSnapshot()), "a", "the pick was recorded");
      assert.isTrue(event.defaultPrevented, "the click was consumed");
      assert.isTrue(
        surfaced.some((error) => error === boom || (error instanceof AggregateError && error.errors.includes(boom))),
        "the subscriber's failure surfaced",
      );
    }),
  );

  it.effect("a click made with no pointer is placed by the control it was made on, not by a point it did not report", () =>
    Effect.gen(function* () {
      const { page, model, lens } = yield* drivenLens;
      const a = marker();
      const held = control(a);
      const beside = document.createElement("button");
      document.body.appendChild(beside);
      page.register("a", a);
      lens.toggle();

      const stub = hitting(document, [a]);
      try {
        const kept = click(beside, 0);
        assert.isFalse(kept.defaultPrevented, "a control no guard holds keeps its click");
        assert.isUndefined(pickedOf(model.lens.getSnapshot()), "nothing picked");
      } finally {
        stub();
      }
      const away = hitting(document, []);
      try {
        const picked = click(held, 0);
        assert.isTrue(picked.defaultPrevented, "a control a guard holds is a pick");
        assert.strictEqual(pickedOf(model.lens.getSnapshot()), "a");
      } finally {
        away();
      }
    }),
  );

  it.effect("the driver holds one subscription to the lens and one to the questions store while mounted and none after", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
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
      const lens: LensSession = { ...model.lens, ...counting(model.lens, "lens") };
      const questions: ReadableStore<QuestionsSnapshot> = counting(model.questions, "questions");
      const scope = yield* Scope.make();
      const dockHost = document.createElement("div");
      document.body.appendChild(dockHost);
      yield* makeLensDriver({
        model: { lens, questions },
        dockRoot: dockHost.attachShadow({ mode: "open" }),
        theme: makeExternalStore<ThemeChoice>("system"),
      }).pipe(Scope.provide(scope));
      assert.deepStrictEqual(held, { lens: 1, questions: 1 }, "while mounted");

      yield* Scope.close(scope, Exit.void);

      assert.deepStrictEqual(held, { lens: 0, questions: 0 }, "after unmount");
    }),
  );
});

describe("turning the lens on and off twice (DVISL-07 idempotency)", () => {
  it.effect("however many things ask for the overlay, there is one host, and it is removed once", () =>
    Effect.gen(function* () {
      const { page, model, lens } = yield* drivenLens;
      const a = marker();
      page.register("a", a);

      model.lens.highlight(["a"]);
      lens.toggle();
      model.lens.hover("a");
      page.register("b", marker());
      assert.strictEqual(overlayHosts().length, 1, "highlight, then picking, then a new gate");

      model.lens.cancel();
      model.lens.cancel();
      assert.strictEqual(overlayHosts().length, 0, "off twice");
      assert.doesNotThrow(() => model.lens.cancel());
    }),
  );
});

describe("a click while a popover is open (DVISL-07)", () => {
  /** Two guards, the first picked, so its popover is open. */
  const openOnFirst = Effect.gen(function* () {
    const driven = yield* drivenLens;
    const a = marker();
    const b = marker();
    const insideA = control(a);
    const insideB = control(b);
    driven.page.register("a", a);
    driven.page.register("b", b);
    driven.lens.toggle();
    const undo = hitting(document, [insideA]);
    try {
      click(insideA);
    } finally {
      undo();
    }
    return { ...driven, insideA, insideB };
  });

  it.effect("a click on another guard picks it, moves the one popover to it and consumes the click", () =>
    Effect.gen(function* () {
      const { model, lens, insideB } = yield* openOnFirst;
      assert.strictEqual(lens.popover.getSnapshot(), "a");

      const undo = hitting(document, [insideB]);
      try {
        const event = click(insideB);

        assert.isTrue(event.defaultPrevented);
        assert.strictEqual(lens.popover.getSnapshot(), "b");
        assert.strictEqual(pickedOf(model.lens.getSnapshot()), "b");
        assert.strictEqual(overlayHosts().length, 1);
      } finally {
        undo();
      }
    }),
  );

  it.effect("a click on no guard is the page's own: not consumed, and the popover stays", () =>
    Effect.gen(function* () {
      const { lens } = yield* openOnFirst;
      const stray = document.createElement("button");
      document.body.appendChild(stray);

      const undo = hitting(document, [stray]);
      try {
        const event = click(stray);

        assert.isFalse(event.defaultPrevented);
        assert.strictEqual(lens.popover.getSnapshot(), "a");
      } finally {
        undo();
      }
    }),
  );

  it.effect("a click on a guard with no popover open and no picking is the page's own, as before", () =>
    Effect.gen(function* () {
      const { page, lens } = yield* drivenLens;
      const a = marker();
      const inside = control(a);
      page.register("a", a);

      const undo = hitting(document, [inside]);
      try {
        const event = click(inside);

        assert.isFalse(event.defaultPrevented);
        assert.isUndefined(lens.popover.getSnapshot());
      } finally {
        undo();
      }
    }),
  );
});
