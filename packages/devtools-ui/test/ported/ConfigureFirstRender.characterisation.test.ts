/**
 * Pins what a reader sees of a dock model on its first read, after a `configure`, and when its inputs are refused.
 *
 * Ported from `@qadi/devtools`'s `ConfigureFirstRender.characterisation.test.tsx`, which was held byte for byte
 * (with one dated exception, the two `Starting` lines reading `questions=Rows`). That file pinned the React hooks
 * (`useDockModel`, `useDiagnostics`, `useTimeline`, `useScoped`) and what a commit of a reader of the model's
 * stores saw. The island has no hook: `mountIsland` builds and configures the model synchronously before it
 * returns, so the same rule is stated at the one place it can still be broken, the model's stores. A row reads
 * every line the two stores publish from the moment the mount returns, in the old file's own format, through
 * `mountDock`. Owner row 2 is the exception for the mount and the reads: `mountDock(…, true)` is the mount,
 * unmount, mount that `StrictMode` runs, and `configure` replaces what `Activity`'s hide and show did.
 *
 * C4 and C6 hold the owner's approved values (2026-12-06), which the island reads where the hooks read others: C4's
 * subscribe counts are 1 and 2 (the hook retried a failed subscribe once, the mount subscribes once), and C6's first
 * read is `1@50` where the hook's first render read `0@500` and then `1@50`.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { GatePolicy, hasPermission, permission } from "@qadi/core";
import type { GateInstance, GateRegistry } from "@qadi/core";
import type { DiagnosticsStatus, DockModel } from "@qadi/devtools";
import { inAct } from "../dock/act.ts";
import { decisionRecord, settle, sourceOf } from "../support/fixtures.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";

const canRead = hasPermission(permission("doc", "read"));

const guard = (id: string): GateInstance => ({
  id,
  binding: "react",
  kind: "Can",
  policy: GatePolicy.Body({ policy: canRead }),
  state: "Allowed",
  decisionId: undefined,
  resource: undefined,
  element: undefined,
});

/** A diagnostics layer that never finishes building, so the poll stays `Starting`. */
const neverBuilt = () => ({ layer: Layer.effectDiscard(Effect.never) });

const asked = () => [{ policy: canRead }];

/** A gate registry holding the given guards, counting `subscribe` calls and live listeners. */
const makeRegistry = (ids: ReadonlyArray<string>) => {
  const instances = ids.map(guard);
  const live = new Set<() => void>();
  const counts = { subscribes: 0 };
  const fails = { subscribe: false };
  const registry: GateRegistry = {
    instances: () => instances,
    subscribe: (listener) => {
      counts.subscribes += 1;
      if (fails.subscribe) throw new Error("the registry refused the subscription");
      live.add(listener);
      return () => {
        live.delete(listener);
      };
    },
  };
  return {
    registry,
    failSubscribe: () => {
      fails.subscribe = true;
    },
    subscribes: () => counts.subscribes,
    listeners: () => live.size,
  };
};

/** The model's `isUnsampled`, which the barrel keeps out: no sample has been taken yet, or a stop preceded the first. */
const isUnsampled = (status: DiagnosticsStatus): boolean =>
  status._tag === "Starting" || (status._tag === "Stopped" && !status.sampled);

/** The line the old reader logged on one commit: the poll's status and what the questions store holds. */
const lineOf = (model: DockModel): string => {
  const { status } = model.diagnostics.getSnapshot();
  const q = model.questions.getSnapshot();
  const ids = q.instances.map((instance) => instance.id).join(",");
  return `diag=${status._tag} unsampled=${isUnsampled(status)} gates=${q.gates._tag}[${ids}] questions=${q.questions._tag}`;
};

/** Every line the model's two stores publish from now on, and the one it reads at this moment. */
const reader = (dock: MountedDock) => {
  const lines: Array<string> = [lineOf(dock.model)];
  const record = () => {
    lines.push(lineOf(dock.model));
  };
  const release = [dock.model.diagnostics.subscribe(record), dock.model.questions.subscribe(record)];
  return { lines, stop: () => release.forEach((off) => off()) };
};

/** The same lines with a repeat of the line before it dropped. */
const distinct = <A,>(lines: ReadonlyArray<A>): ReadonlyArray<A> =>
  lines.filter((line, index) => index === 0 || lines[index - 1] !== line);

const mountRead = async (options: Parameters<typeof mountDock>[0], remount: boolean) => {
  const dock = await inAct(() => mountDock(options, remount));
  const watched = reader(dock);
  await settle();
  return { dock, ...watched };
};

const STARTING = "diag=Starting unsampled=true gates=Listed[a] questions=Rows";
const STARTING_B = "diag=Starting unsampled=true gates=Listed[b] questions=Rows";
const OFF = "diag=Off unsampled=false gates=Listed[a] questions=Absent";
const REFUSED = "emptyTimeline: capacity must be a non-negative integer, got -1";

describe("the first read of the dock model and what a remount does to it", () => {
  it("C1 a dock handed diagnostics and gates reads only its configured state", async () => {
    const a = makeRegistry(["a"]);
    const { lines } = await mountRead({ diagnostics: neverBuilt(), gates: a.registry, questions: asked }, false);

    assert.deepStrictEqual(distinct(lines), [STARTING]);
    assert.isTrue(lines.every((line) => line === STARTING));
    assert.strictEqual(a.subscribes(), 1);
    assert.strictEqual(a.listeners(), 1);
  });

  it("C2 the same dock mounted, unmounted and mounted again reads no unconfigured state and subscribes twice", async () => {
    const a = makeRegistry(["a"]);
    const { lines } = await mountRead({ diagnostics: neverBuilt(), gates: a.registry, questions: asked }, true);

    assert.deepStrictEqual(distinct(lines), [STARTING]);
    assert.isTrue(lines.every((line) => line === STARTING));
    assert.strictEqual(a.subscribes(), 2);
    assert.strictEqual(a.listeners(), 1);
  });

  it("C3 a dock handed gates and no diagnostics reads Off with the gates listed", async () => {
    for (const remount of [false, true]) {
      const a = makeRegistry(["a"]);
      const { lines, dock } = await mountRead({ gates: a.registry }, remount);

      assert.deepStrictEqual(distinct(lines), [OFF]);
      assert.isTrue(lines.every((line) => line === OFF));
      await inAct(() => dock.handle.unmount());
    }
  });

  it("C4 a registry whose subscribe throws is read as failed in every read and subscribed once", async () => {
    // Owner-approved values: the hook retried a failed subscribe once (2 calls, 3 mounted twice); the mount subscribes once (1, 2).
    for (const { remount, calls } of [
      { remount: false, calls: 1 },
      { remount: true, calls: 2 },
    ]) {
      const a = makeRegistry(["a"]);
      a.failSubscribe();
      const { lines, dock } = await mountRead({ gates: a.registry }, remount);

      assert.isAbove(lines.length, 0);
      assert.isTrue(lines.every((line) => line.includes("gates=Failed[]")));
      assert.strictEqual(a.subscribes(), calls);
      assert.strictEqual(a.listeners(), 0);
      await inAct(() => dock.handle.unmount());
    }
  });

  it("C5 the diagnostics options are read on every mount, never Off between two Starting", async () => {
    for (const remount of [false, true]) {
      const handed = await mountRead({ diagnostics: neverBuilt() }, remount);
      assert.isTrue(handed.lines.every((line) => line.startsWith("diag=Starting")));
      assert.isFalse(handed.lines.some((line) => line.startsWith("diag=Off")));
      const absent = await mountRead({}, remount);
      assert.isTrue(absent.lines.every((line) => line.startsWith("diag=Off")));
    }
  });
});

describe("the first read of a handed capacity", () => {
  it("C6 a capacity of 50 is read as 1 entry at 50 from the first read, never at the default 500 first", async () => {
    // Owner-approved value: the hook's first render read `0@500` and then `1@50`; the island builds the model with the
    // source's synchronous backlog and the handed capacity before the mount returns, so its first read is `1@50`.
    const source = sourceOf([decisionRecord({ evaluationId: "a", at: 100 })]);
    const readOf = (dock: MountedDock): string => {
      const { entries, capacity } = dock.model.timeline.getSnapshot();
      return `${entries.length}@${capacity}`;
    };

    const bounded = await inAct(() => mountDock({ source, capacity: 50 }));
    const seen = [readOf(bounded)];
    await settle();
    seen.push(readOf(bounded));
    assert.deepStrictEqual(seen, ["1@50", "1@50"]);

    // The same rule with no capacity handed: the default, from the first read.
    const omitted = await inAct(() => mountDock({ source }));
    const omittedSeen = [readOf(omitted)];
    await settle();
    omittedSeen.push(readOf(omitted));
    assert.deepStrictEqual(omittedSeen, ["1@500", "1@500"]);
  });
});

describe("the first read after the inputs are replaced", () => {
  const configured = async () => {
    const a = makeRegistry(["a"]);
    const b = makeRegistry(["b"]);
    const diagnostics = neverBuilt();
    const dock = await inAct(() => mountDock({ diagnostics, gates: a.registry, questions: asked }));
    await settle();
    return { a, b, dock, diagnostics };
  };

  const holdsOnlyB = (
    run: Awaited<ReturnType<typeof configured>>,
    lines: ReadonlyArray<string>,
    aSubscribes: number,
    bSubscribes: number,
  ) => {
    assert.deepStrictEqual(distinct(lines), [STARTING_B]);
    assert.isTrue(lines.every((line) => line === STARTING_B));
    assert.strictEqual(run.a.subscribes(), aSubscribes);
    assert.strictEqual(run.a.listeners(), 0);
    assert.strictEqual(run.b.subscribes(), bSubscribes);
    assert.strictEqual(run.b.listeners(), 1);
  };

  it("C7 inputs replaced while the dock is collapsed are the ones its first read after it opens holds", async () => {
    const run = await configured();
    const { lines } = reader(run.dock);
    lines.length = 0;
    await inAct(() => run.dock.handle.configure({ diagnostics: run.diagnostics, gates: run.b.registry, questions: asked }));
    await settle();

    holdsOnlyB(run, lines, 1, 1);
  });

  it("C8 a configure that keeps one input and replaces the other reads the new inputs on its first line", async () => {
    const run = await configured();
    const { lines } = reader(run.dock);
    lines.length = 0;
    await inAct(async () => {
      run.dock.handle.configure({ diagnostics: run.diagnostics, gates: run.a.registry, questions: asked });
      run.dock.handle.configure({ diagnostics: run.diagnostics, gates: run.b.registry, questions: asked });
    });
    await settle();

    assert.isTrue(lines.every((line) => line === STARTING_B || line === STARTING));
    assert.strictEqual(lineOf(run.dock.model), STARTING_B);
    assert.strictEqual(run.a.listeners(), 0);
    assert.strictEqual(run.b.listeners(), 1);
    assert.strictEqual(run.b.subscribes(), 1);
  });

  it("C9 three changes in a row leave the first read after them on the last inputs", async () => {
    const run = await configured();
    await inAct(async () => {
      run.dock.handle.configure({ diagnostics: run.diagnostics, gates: run.b.registry, questions: asked });
      run.dock.handle.configure({ diagnostics: run.diagnostics, gates: run.a.registry, questions: asked });
      run.dock.handle.configure({ diagnostics: run.diagnostics, gates: run.b.registry, questions: asked });
    });
    await settle();

    assert.strictEqual(lineOf(run.dock.model), STARTING_B);
    assert.strictEqual(run.a.listeners(), 0);
    assert.strictEqual(run.b.listeners(), 1);
  });
});

describe("a first configure that throws", () => {
  it("C10 a refused capacity mounts nothing and throws the model's own error", async () => {
    const a = makeRegistry(["a"]);

    let thrown: unknown;
    try {
      mountDock({ diagnostics: neverBuilt(), gates: a.registry, questions: asked, capacity: -1 });
    } catch (error) {
      thrown = error;
    }

    assert.instanceOf(thrown, Error);
    assert.strictEqual(thrown instanceof Error ? thrown.message : undefined, REFUSED);
    assert.strictEqual(a.listeners(), 0, "no registry subscription survives the refusal");
  });

  it("C11 a model that throws while it is built closes its scope before the error reaches the host", async () => {
    const a = makeRegistry(["a"]);

    let thrown: unknown;
    try {
      mountDock({ gates: a.registry, capacity: -1 });
    } catch (error) {
      thrown = error;
    }

    assert.instanceOf(thrown, Error);
    assert.strictEqual(thrown instanceof Error ? thrown.message : undefined, REFUSED);
    assert.strictEqual(a.listeners(), 0, "the scope was closed: nothing is left subscribed");
  });
});
