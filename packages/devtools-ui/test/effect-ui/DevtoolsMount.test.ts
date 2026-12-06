/**
 * `devtoolsMount` mounts the island through `mountDevtools` and only forwards (BEH-QD-956, DVISL-08).
 *
 * Each case mounts an element that carries the mount on the real browser host of a happy-dom page, so
 * the body runs: one island host after commit, a configure on a changed argument, and the host gone
 * once the mount's scope closes.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { devtoolsMount } from "../../src/effect-ui/DevtoolsMount.ts";
import { mountDevtools } from "../../src/MountDevtools.ts";
import { decisionRecord, sourceOf } from "../support/fixtures.ts";
import { within } from "../support/mountDock.ts";
import { mountPage, settle } from "./support.ts";

const hostsOf = (container: HTMLElement): ReadonlyArray<Element> =>
  Array.from(container.querySelectorAll("div")).filter((element) => element.shadowRoot !== null);

/** The grid rows the one host's dock shows, once opened by its pill. */
const rowsOf = (container: HTMLElement) =>
  Effect.gen(function* () {
    const root = hostsOf(container)[0]?.shadowRoot;
    if (root === null || root === undefined) return yield* Effect.die(new Error("no island host with an open root"));
    const queries = within(root);
    const pill = queries.queryByRole("button", /^Open Qadi devtools/);
    if (pill !== null) yield* Effect.sync(() => pill.click());
    yield* settle;
    return queries.queryAllByRole("row").filter((row) => row.getAttribute("aria-rowindex") !== "1").length;
  });

describe("devtoolsMount (DVISL-08)", () => {
  it.effect("mounts one island host with an open root on its element after commit", () =>
    Effect.gen(function* () {
      const page = yield* mountPage(devtoolsMount({ options: {} }));

      assert.strictEqual(hostsOf(page.container).length, 1);
      assert.strictEqual(hostsOf(page.container)[0]?.shadowRoot?.mode, "open");

      yield* page.end;
    }),
  );

  it.effect("forwards a changed argument to the island's configure, so the model reads the new input", () =>
    Effect.gen(function* () {
      const first = [decisionRecord({ evaluationId: "a", at: 100 })];
      const second = [...first, decisionRecord({ evaluationId: "b", at: 200 })];
      const page = yield* mountPage(devtoolsMount({ options: { source: sourceOf(first) } }));
      assert.strictEqual(yield* rowsOf(page.container), 1);

      yield* page.setMount(devtoolsMount({ options: { source: sourceOf(second) } }));

      assert.strictEqual(yield* rowsOf(page.container), 2);
      assert.strictEqual(hostsOf(page.container).length, 1);

      yield* page.end;
    }),
  );

  it.effect("removes the host when the element's scope closes, and the element can be mounted again", () =>
    Effect.gen(function* () {
      const page = yield* mountPage(devtoolsMount({ options: {} }));
      const point = hostsOf(page.container)[0]?.parentElement;
      if (point === null || point === undefined) return yield* Effect.die(new Error("no mount point"));

      yield* page.end;

      assert.strictEqual(point.children.length, 0);
      const again = mountDevtools(point, {});
      assert.strictEqual(point.children.length, 1);
      again.unmount();
    }),
  );

  it.effect("refuses a second mount on its element, because the wrapper went through the island's mount record", () =>
    Effect.gen(function* () {
      const page = yield* mountPage(devtoolsMount({ options: {} }));
      const point = hostsOf(page.container)[0]?.parentElement;
      if (point === null || point === undefined) return yield* Effect.die(new Error("no mount point"));

      assert.throws(() => mountDevtools(point, {}), /already holds a mounted dock/);

      yield* page.end;
    }),
  );
});
