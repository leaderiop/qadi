/**
 * Nothing is left behind (DVISL-07, T-122-35): unmounting while the lens is on, a popover is open
 * and a flash is running removes the overlay host, interrupts the flash fiber and leaves as many
 * listeners removed as were added, on `document` and on `window` both.
 *
 * The count wraps `addEventListener` and `removeEventListener` on both for the test's duration
 * and restores them after. happy-dom has no layout and no hit testing, so the pick's hit is
 * stubbed (`../support/lensPage.ts`).
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Scope from "effect/Scope";
import * as TestClock from "effect/testing/TestClock";
import { makeDockModel, makeExternalStore } from "@qadi/devtools";
import { afterEach } from "vitest";
import { makeLensDriver } from "../../src/lens/Driver.ts";
import type { ThemeChoice } from "../../src/Options.ts";
import { gatePage, hitting, overlayHosts } from "../support/lensPage.ts";

afterEach(() => {
  document.body.innerHTML = "";
});

interface Count {
  added: number;
  removed: number;
}

/** Counts the listeners `target` was given and had taken away, until the returned restore runs. */
const counting = (target: EventTarget): { readonly count: Count; readonly restore: () => void } => {
  const count: Count = { added: 0, removed: 0 };
  const add = target.addEventListener;
  const remove = target.removeEventListener;
  target.addEventListener = (...args: Parameters<EventTarget["addEventListener"]>) => {
    count.added += 1;
    add.apply(target, args);
  };
  target.removeEventListener = (...args: Parameters<EventTarget["removeEventListener"]>) => {
    count.removed += 1;
    remove.apply(target, args);
  };
  return {
    count,
    restore: () => {
      target.addEventListener = add;
      target.removeEventListener = remove;
    },
  };
};

describe("unmount while the lens is on, a popover is open and a flash is running (DVISL-07)", () => {
  it.effect("removes the overlay host, interrupts the flash fiber and removes every listener it added", () =>
    Effect.gen(function* () {
      const onDocument = counting(document);
      const onWindow = counting(window);
      try {
        const scope = yield* Scope.make();
        const page = gatePage();
        const model = yield* makeDockModel();
        model.configure({ gates: page.registry });
        const dockHost = document.createElement("div");
        document.body.appendChild(dockHost);
        const driver = yield* makeLensDriver({
          model,
          dockRoot: dockHost.attachShadow({ mode: "open" }),
          theme: makeExternalStore<ThemeChoice>("system"),
        }).pipe(Scope.provide(scope));
        const element = document.createElement("span");
        const inside = document.createElement("button");
        element.appendChild(inside);
        document.body.appendChild(element);
        const gate = page.register("g", element, { decisionId: "e-1" });

        driver.toggle();
        const undo = hitting(document, [inside]);
        try {
          inside.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
        } finally {
          undo();
        }
        gate.handle.update("Allowed", "e-2");
        assert.strictEqual(driver.popover.getSnapshot(), "g", "a popover is open");
        assert.deepStrictEqual([...driver.flashing.getSnapshot()], ["g"], "a flash is running");
        assert.strictEqual(overlayHosts().length, 1);
        assert.isAbove(onDocument.count.added, 0);
        assert.isAbove(onWindow.count.added, 0);

        let published = 0;
        driver.flashing.subscribe(() => {
          published += 1;
        });
        yield* Scope.close(scope, Exit.void);

        assert.strictEqual(overlayHosts().length, 0, "no overlay host remains");
        assert.strictEqual(onDocument.count.removed, onDocument.count.added, "document listeners added equal removed");
        assert.strictEqual(onWindow.count.removed, onWindow.count.added, "window listeners added equal removed");
        yield* TestClock.adjust("2 seconds");
        assert.strictEqual(published, 0, "the flash fiber was interrupted: its expiry published nothing");
        assert.deepStrictEqual([...driver.flashing.getSnapshot()], ["g"], "nothing expired it");
      } finally {
        onWindow.restore();
        onDocument.restore();
      }
    }),
  );

  it.effect("adds no listener while the lens has never been on, and unmount then removes nothing and throws nothing", () =>
    Effect.gen(function* () {
      const onDocument = counting(document);
      const onWindow = counting(window);
      try {
        const scope = yield* Scope.make();
        const model = yield* makeDockModel();
        const dockHost = document.createElement("div");
        document.body.appendChild(dockHost);
        yield* makeLensDriver({
          model,
          dockRoot: dockHost.attachShadow({ mode: "open" }),
          theme: makeExternalStore<ThemeChoice>("system"),
        }).pipe(Scope.provide(scope));
        assert.strictEqual(onDocument.count.added, 0);
        assert.strictEqual(onWindow.count.added, 0);

        yield* Scope.close(scope, Exit.void);
        yield* Scope.close(scope, Exit.void);

        assert.strictEqual(onDocument.count.removed, 0);
        assert.strictEqual(onWindow.count.removed, 0);
      } finally {
        onWindow.restore();
        onDocument.restore();
      }
    }),
  );
});
