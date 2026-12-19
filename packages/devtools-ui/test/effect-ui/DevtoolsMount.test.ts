/**
 * `devtoolsMount` mounts the island through `mountDevtools` and only forwards (BEH-QD-956, DVISL-08).
 *
 * Each case mounts an element that carries the mount on the real browser host of a happy-dom page, so
 * the body runs: one island host after commit, a configure on a changed argument, and the host gone
 * once the mount's scope closes.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { afterEach, vi } from "vitest";
import { GatePolicy, definePolicies, hasPermission, permission } from "@qadi/core";
import type { GateInstance, PolicyRefWire } from "@qadi/core";
import { devtoolsMount } from "../../src/effect-ui/DevtoolsMount.ts";
import { mountDevtools } from "../../src/MountDevtools.ts";
import { gate, gatesProp } from "../support/gatesInput.ts";
import { decisionRecord, sourceOf } from "../support/records.ts";
import { eventStream, held, stubFetch } from "../support/streams.ts";
import { within } from "../support/within.ts";
import { mountPage, settle } from "./support.ts";

const hostsOf = (container: HTMLElement): ReadonlyArray<Element> =>
  Array.from(container.querySelectorAll("div")).filter((element) => element.shadowRoot !== null);

/** The grid rows the one host's dock shows, once opened by its pill. */
const rowsOf = (container: HTMLElement) =>
  Effect.gen(function* () {
    const root = hostsOf(container)[0]?.shadowRoot;
    if (root === null || root === undefined) return yield* Effect.die(new Error("no island host with an open root"));
    const queries = within(root);
    const pill = queries.queryByRole("button", /^Qadi devtools/);
    if (pill !== null) yield* Effect.sync(() => pill.click());
    yield* settle;
    return queries.queryAllByRole("row").filter((row) => row.getAttribute("aria-rowindex") !== "1").length;
  });

/** Waits on the real clock until `read` answers `wanted`, then asserts it, so a failure names what was read. */
const until = (read: () => Effect.Effect<number>, wanted: number) =>
  Effect.gen(function* () {
    for (let i = 0; i < 100 && (yield* read()) !== wanted; i++) {
      yield* Effect.promise(() => new Promise<void>((resolve) => setTimeout(resolve, 10)));
    }
    assert.strictEqual(yield* read(), wanted);
  });

describe("devtoolsMount (DVISL-08)", () => {
  it.effect("mounts one island host with an open root on its element after commit", () =>
    Effect.gen(function* () {
      const page = yield* mountPage(devtoolsMount({}));

      assert.strictEqual(hostsOf(page.container).length, 1);
      assert.strictEqual(hostsOf(page.container)[0]?.shadowRoot?.mode, "open");
    }),
  );

  it.effect("forwards a changed argument to the island's configure, so the model reads the new input", () =>
    Effect.gen(function* () {
      const first = [decisionRecord({ evaluationId: "a", at: 100 })];
      const second = [...first, decisionRecord({ evaluationId: "b", at: 200 })];
      const page = yield* mountPage(devtoolsMount({ source: sourceOf(first) }));
      assert.strictEqual(yield* rowsOf(page.container), 1);

      yield* page.setMount(devtoolsMount({ source: sourceOf(second) }));

      assert.strictEqual(yield* rowsOf(page.container), 2);
      assert.strictEqual(hostsOf(page.container).length, 1);
    }),
  );

  it.effect("removes the host when the element's scope closes, and the element can be mounted again", () =>
    Effect.gen(function* () {
      const page = yield* mountPage(devtoolsMount({}));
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
      const page = yield* mountPage(devtoolsMount({}));
      const point = hostsOf(page.container)[0]?.parentElement;
      if (point === null || point === undefined) return yield* Effect.die(new Error("no mount point"));

      assert.throws(() => mountDevtools(point, {}), /already holds a mounted dock/);
    }),
  );
});

const readPolicy = hasPermission(permission("doc", "read"));
const writePolicy = hasPermission(permission("doc", "write"));
const deletePolicy = hasPermission(permission("doc", "delete"));
const catalog = definePolicies({ canRead: readPolicy });
/** A reference some other catalog issued, which `catalog` does not name. */
const strangerRef = definePolicies({ canWrite: writePolicy }).ref("canWrite");

/** A guard that asks for `ref` by reference, as an Effect UI gate registers its policy. */
const refGuard = (id: string, ref: PolicyRefWire): GateInstance => ({
  ...gate(readPolicy, { id, binding: "effect-ui" }),
  policy: GatePolicy.Ref({ ref }),
});

/** The questions the one host's open dock lists in its Guards tab. */
const questionsIn = (container: HTMLElement) =>
  Effect.gen(function* () {
    const root = hostsOf(container)[0]?.shadowRoot;
    if (root === null || root === undefined) return yield* Effect.die(new Error("no island host with an open root"));
    const queries = within(root);
    const pill = queries.queryByRole("button", /^Qadi devtools/);
    if (pill !== null) yield* Effect.sync(() => pill.click());
    yield* settle;
    yield* Effect.sync(() => queries.getByRole("tab", "Guards").click());
    yield* settle;
    return root.querySelectorAll("[data-testid=qadi-question]").length;
  });

describe("devtoolsMount derives the questions from the registry and a catalog (ADR-QD-245, DVPRE-02)", () => {
  const gates = gatesProp([
    refGuard("a", catalog.ref("canRead")),
    refGuard("b", catalog.ref("canRead")),
    refGuard("c", strangerRef),
  ]);

  it.effect("lists one question for two gates that ask the same reference of the same resource, and none for an unresolvable reference", () =>
    Effect.gen(function* () {
      const page = yield* mountPage(devtoolsMount({ gates, catalog }));

      assert.strictEqual(yield* questionsIn(page.container), 1);
    }),
  );

  it.effect("lists the explicit questions instead of the derived ones when `questions` is given", () =>
    Effect.gen(function* () {
      const questions = () => [
        { policy: writePolicy, resource: undefined },
        { policy: deletePolicy, resource: undefined },
      ];
      const page = yield* mountPage(devtoolsMount({ gates, catalog, questions }));

      assert.strictEqual(yield* questionsIn(page.container), 2);
    }),
  );
});

afterEach(() => vi.unstubAllGlobals());

describe("devtoolsMount forwards a changed subjectKey, so the dock rebuilds (ADR-QD-245, DVPRE-02)", () => {
  it.effect("empties the open dock's log before the next subject's first record shows", () =>
    Effect.gen(function* () {
      const bob = held();
      stubFetch([() => Promise.resolve(eventStream([decisionRecord({ evaluationId: "alice-row" })])), bob.answer]);
      const page = yield* mountPage(devtoolsMount({ url: "/api", subjectKey: "alice" }));
      yield* until(() => rowsOf(page.container), 1);

      yield* page.setMount(devtoolsMount({ url: "/api", subjectKey: "bob" }));
      yield* until(() => rowsOf(page.container), 0);

      yield* Effect.sync(() => bob.send([decisionRecord({ evaluationId: "bob-row" })]));
      yield* until(() => rowsOf(page.container), 1);
    }),
  );
});
