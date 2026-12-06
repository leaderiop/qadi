/**
 * Pins how many times a dock reads the gate registry's `instances()`, through the mount.
 *
 * Ported from `@qadi/devtools`'s `DockRegistryReads.test.tsx`, which pinned the count through `useDockModel`: a healthy
 * registry is read once and twice when the dock is mounted twice, a failing one never, and a `configure` that moves no
 * input reads nothing. A statement a host relies on is held by a test, so these cells hold it. The harness is the file's
 * own: a registry that counts both calls.
 *
 * Owner row 2: the hook is read at the mount. A host re-render that hands a new inputs record is `handle.configure`, and
 * the double mount StrictMode performs is `mountDock`'s `remount` (mount, unmount, mount on one element). Owner decision
 * of 2026-12-06 (the C4 value of `ConfigureFirstRender.characterisation`): the hook retried a failed `subscribe` once and
 * the mount subscribes once, so a registry whose subscribe throws is subscribed 1 time, and 2 when the dock is mounted
 * again, where the hook subscribed 2 and 3; the same mechanism and the same numbers, flagged in the SUMMARY. A failed
 * watch is still retried by any `configure` (the rule's one stated exception), so a registry that keeps refusing is
 * subscribed once more by each `configure`: one more `subscribe`, no read, and nothing published, until the registry
 * accepts.
 */
import { assert, describe, it } from "@effect/vitest";
import { GatePolicy, hasPermission, permission } from "@qadi/core";
import type { GateInstance, GateRegistry } from "@qadi/core";
import { inAct } from "../dock/act.ts";
import { settle } from "../support/fixtures.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";

const canRead = hasPermission(permission("doc", "read"));

/**
 * A gate registry that counts its `instances` and `subscribe` calls and can be made to refuse a subscribe.
 *
 * `refusing.on` is read at each `subscribe`, so a cell can mend the registry between two configures.
 */
const makeRegistry = (failing: boolean) => {
  const refusing = { on: failing };
  const held: ReadonlyArray<GateInstance> = [
    {
      id: "a",
      binding: "react",
      kind: "Can",
      policy: GatePolicy.Body({ policy: canRead }),
      state: "Allowed",
      decisionId: undefined,
      resource: undefined,
      element: undefined,
    },
  ];
  const counts = { reads: 0, subscribes: 0 };
  const registry: GateRegistry = {
    instances: () => {
      counts.reads += 1;
      return held;
    },
    subscribe: () => {
      counts.subscribes += 1;
      if (refusing.on) throw new Error("subscribe refused");
      return () => undefined;
    },
  };
  return { registry, counts, refusing };
};

const asked = () => [{ policy: canRead }];

type Inputs = NonNullable<Parameters<typeof mountDock>[0]>;

const mount = async (registry: GateRegistry, strict: boolean) => {
  const inputs = (interval?: number): Inputs => ({
    gates: registry,
    questions: asked,
    questionsIntervalMillis: interval,
  });
  const dock: MountedDock = await inAct(() => mountDock(inputs(), strict));
  await settle();
  return { dock, inputs };
};

/** What a host re-render that hands a new inputs record does. */
const configure = async (dock: MountedDock, value: Inputs): Promise<void> => {
  await inAct(() => dock.handle.configure(value));
  await settle();
};

describe("the gate registry reads of a dock built through the mount", () => {
  it("a healthy registry is read once under the hook and twice under StrictMode", async () => {
    for (const { strict, reads, subscribes } of [
      { strict: false, reads: 1, subscribes: 1 },
      { strict: true, reads: 2, subscribes: 2 },
    ]) {
      const { registry, counts } = makeRegistry(false);
      const { dock } = await mount(registry, strict);

      assert.strictEqual(counts.reads, reads);
      assert.strictEqual(counts.subscribes, subscribes);
      await inAct(() => dock.handle.unmount());
    }
  });

  it("a registry whose subscribe throws is subscribed again by each build and read never", async () => {
    for (const { strict, subscribes } of [
      { strict: false, subscribes: 1 },
      { strict: true, subscribes: 2 },
    ]) {
      const { registry, counts } = makeRegistry(true);
      const { dock } = await mount(registry, strict);

      assert.strictEqual(counts.reads, 0);
      assert.strictEqual(counts.subscribes, subscribes);
      await inAct(() => dock.handle.unmount());
    }
  });

  it("a re-render with a fresh inputs record holding the same fields reads nothing and subscribes nothing", async () => {
    const { registry, counts } = makeRegistry(false);
    const { dock, inputs } = await mount(registry, false);
    const before = { ...counts };

    await configure(dock, inputs());
    await configure(dock, inputs());

    assert.deepStrictEqual(counts, before);
  });

  it("a re-render that moves an input of the gates feed reads the registry once", async () => {
    const { registry, counts } = makeRegistry(false);
    const { dock, inputs } = await mount(registry, false);
    const before = counts.reads;

    await configure(dock, inputs(2_000));

    assert.strictEqual(counts.reads, before + 1);
  });

  it("a registry that keeps refusing is subscribed once more by each re-render, read never, and publishes nothing", async () => {
    const { registry, counts } = makeRegistry(true);
    const { dock, inputs } = await mount(registry, false);
    const { model } = dock;
    let heard = 0;
    const stores = [model.questions, model.services, model.diagnostics, model.dock];
    const unsubscribes = stores.map((store) =>
      store.subscribe(() => {
        heard += 1;
      }),
    );
    const before = { ...counts };

    for (const round of [1, 2, 3]) {
      await configure(dock, inputs());
      assert.deepStrictEqual(counts, { reads: before.reads, subscribes: before.subscribes + round });
    }

    assert.strictEqual(counts.reads, 0);
    assert.strictEqual(heard, 0);
    for (const unsubscribe of unsubscribes) unsubscribe();
    await inAct(() => dock.handle.unmount());
  });

  it("a registry that stops refusing is watched and read by the next commit, and then left alone", async () => {
    const { registry, counts, refusing } = makeRegistry(true);
    const { dock, inputs } = await mount(registry, false);
    let heard = 0;
    const unsubscribe = dock.model.questions.subscribe(() => {
      heard += 1;
    });
    const before = { ...counts };
    refusing.on = false;

    await configure(dock, inputs());

    assert.deepStrictEqual(counts, { reads: before.reads + 1, subscribes: before.subscribes + 1 });
    assert.isAbove(heard, 0);
    const mended = { ...counts };
    const heardMended = heard;

    await configure(dock, inputs());

    assert.deepStrictEqual(counts, mended);
    assert.strictEqual(heard, heardMended);
    unsubscribe();
    await inAct(() => dock.handle.unmount());
  });
});
