/**
 * A guard decided by a sandbox override, end to end (ADR-QD-248, BEH-QD-1033, INV-QD-501).
 *
 * A provider over a host layer that counts every evaluation it makes, one guard whose host verdict is a
 * denial, and the island's way in: `useProvidedDevtoolsFeed().sandbox`. Entering renders the override's
 * verdict from an atom set and registry of the override's own; leaving returns the host's verdict with no
 * host evaluation, because the guard kept its host read mounted throughout. Vitest resolves `#sandbox` to
 * the live slot (`vitest.config.ts`); the off module is tested directly (`SandboxSeamOff.test.ts`).
 */
import { DecisionCache, DecisionSink, EvaluationServicesNone, GatePolicy, decisionCacheLayer, gateKeyOf, hasRole, makeSubject } from "@qadi/core";
import * as Context from "effect/Context";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Result from "effect/Result";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { act, render, screen } from "@testing-library/react";
import { Component, StrictMode, Suspense } from "react";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { build as liveBuild, sandboxSlot } from "../src/SandboxSeamLive.ts";
import { Can, QadiProvider, makeQadiAtoms, useDecisionSuspense, useProvidedDevtoolsFeed, useQadiContext } from "../src/index.ts";
import type { ProvidedDevtoolsFeed } from "../src/index.ts";
import { settle } from "./support/settle.ts";

const isEditor = hasRole("editor");
const isAdmin = hasRole("admin");
const visitor = makeSubject({ id: "u1" });
const editor = makeSubject({ id: "sandbox-user", roles: ["editor"] });

/** A host layer whose sink counts every evaluation the host makes. */
const countingHost = () => {
  const evaluations = { count: 0 };
  const sink = Layer.succeed(DecisionSink, {
    record: () =>
      Effect.sync(() => {
        evaluations.count += 1;
      }),
  });
  return { evaluations, atoms: makeQadiAtoms(Layer.merge(EvaluationServicesNone, sink)) };
};

/** What the probe inside the provider hands the test: the feed, and the host registry. */
interface Probed {
  feed?: ProvidedDevtoolsFeed | undefined;
  registry?: ReturnType<typeof useQadiContext>["registry"];
}

const required = <A,>(value: A | undefined, what: string): A => {
  if (value === undefined) throw new Error(`${what} was never captured`);
  return value;
};

const probeInto = (seen: Probed) => () => {
  seen.feed = useProvidedDevtoolsFeed();
  seen.registry = useQadiContext("test").registry;
  return null;
};

describe("a guard decided by an override", () => {
  it("renders the override's verdict, and the host's again after leaving, with no host evaluation", async () => {
    const { evaluations, atoms } = countingHost();
    const seen: Probed = {};
    const Probe = probeInto(seen);
    render(
      <QadiProvider atoms={atoms} subject={visitor}>
        <Can policy={isEditor} pending="pending" fallback="denied">
          allowed
        </Can>
        <Probe />
      </QadiProvider>,
    );
    await settle();
    expect(screen.getByText("denied")).toBeDefined();
    const sandbox = required(required(seen.feed, "the feed").sandbox, "the seam");
    const registry = required(seen.registry, "the host registry");
    const hostSubjectWrites: Array<unknown> = [];
    const stopListening = registry.subscribe(atoms.subject, (value) => hostSubjectWrites.push(value));
    const hostEvaluations = evaluations.count;
    expect(hostEvaluations).toBeGreaterThan(0);

    act(() => sandbox.enter({ layer: EvaluationServicesNone, subject: editor }));
    await settle();
    expect(screen.getByText("allowed")).toBeDefined();
    expect(sandbox.active()).toBe(true);

    act(() => sandbox.leave());
    await settle();
    expect(screen.getByText("denied")).toBeDefined();
    expect(sandbox.active()).toBe(false);

    // The host's subject atom was never written, and no question was asked of the host again.
    expect(registry.get(atoms.subject)).toBe(visitor);
    expect(hostSubjectWrites).toEqual([]);
    expect(evaluations.count).toBe(hostEvaluations);
    stopListening();
  });

  it("keeps registering the guard with the host's gate registry, and the override's state is what it renders", async () => {
    const { atoms } = countingHost();
    const seen: Probed = {};
    const Probe = probeInto(seen);
    render(
      <QadiProvider atoms={atoms} subject={visitor} instrument>
        <Can policy={isEditor} pending="pending" fallback="denied">
          allowed
        </Can>
        <Probe />
      </QadiProvider>,
    );
    await settle();
    const gates = required(seen.feed, "the feed").gates;
    expect(gates.instances()).toHaveLength(1);
    expect(gates.instances()[0]?.state).toBe("Denied");

    act(() => required(required(seen.feed, "the feed").sandbox, "the seam").enter({ layer: EvaluationServicesNone, subject: editor }));
    await settle();
    expect(gates.instances()).toHaveLength(1);
    expect(gates.instances()[0]?.state).toBe("Allowed");

    act(() => required(required(seen.feed, "the feed").sandbox, "the seam").leave());
    await settle();
    expect(gates.instances()).toHaveLength(1);
    expect(gates.instances()[0]?.state).toBe("Denied");
  });
});

/**
 * A layer the override is built over that keeps hold of the override's own registry, so a test can ask whether it was disposed.
 *
 * A node nothing reads is dropped a macrotask after its last reader leaves whether or not its registry was disposed, so
 * what a scope closing shows is not disposal; reading from a disposed registry throws, and that is.
 */
const releasable = () => {
  const held: { registry?: AtomRegistry.AtomRegistry } = {};
  const probe = Layer.effectDiscard(
    Effect.gen(function* () {
      held.registry = yield* AtomRegistry.AtomRegistry;
    }),
  );
  const disposed = (): boolean => {
    try {
      required(held.registry, "the override's registry").get(Atom.make(0));
      return false;
    } catch {
      return true;
    }
  };
  return { disposed, layer: Layer.merge(EvaluationServicesNone, probe) };
};

describe("every way an override ends", () => {
  const tree = (atoms: ReturnType<typeof makeQadiAtoms>, subject: typeof visitor | undefined, probe: ReactElement): ReactElement => (
    <QadiProvider atoms={atoms} subject={subject}>
      <Can policy={isEditor} pending="pending" fallback="denied">
        allowed
      </Can>
      {probe}
    </QadiProvider>
  );

  it("leave disposes the override's registry and the guard reads the host's verdict again", async () => {
    const { atoms } = countingHost();
    const seen: Probed = {};
    const Probe = probeInto(seen);
    const { layer, disposed } = releasable();
    render(
      <QadiProvider atoms={atoms} subject={visitor}>
        <Can policy={isEditor} pending="pending" fallback="denied">
          allowed
        </Can>
        <Probe />
      </QadiProvider>,
    );
    await settle();
    const sandbox = required(required(seen.feed, "the feed").sandbox, "the seam");

    act(() => sandbox.enter({ layer, subject: editor }));
    await settle();
    expect(screen.getByText("allowed")).toBeDefined();
    expect(disposed()).toBe(false);

    act(() => sandbox.leave());
    await settle();
    expect(disposed()).toBe(true);
    expect(screen.getByText("denied")).toBeDefined();
  });

  it("leave with no override set does nothing and tells no one", async () => {
    const { atoms } = countingHost();
    const seen: Probed = {};
    const Probe = probeInto(seen);
    let renders = 0;
    const Counting = () => {
      renders += 1;
      return null;
    };
    render(
      <QadiProvider atoms={atoms} subject={visitor}>
        <Probe />
        <Counting />
      </QadiProvider>,
    );
    await settle();
    const before = renders;
    const sandbox = required(required(seen.feed, "the feed").sandbox, "the seam");
    act(() => sandbox.leave());
    await settle();
    expect(sandbox.active()).toBe(false);
    expect(renders).toBe(before);
  });

  it("a change of the provider's subject id ends the override; the same id with other attributes keeps it", async () => {
    const { atoms } = countingHost();
    const seen: Probed = {};
    const Probe = probeInto(seen);
    const { layer, disposed } = releasable();
    const ui = (subject: typeof visitor) => tree(atoms, subject, <Probe />);
    const view = render(ui(visitor));
    await settle();
    const sandbox = required(required(seen.feed, "the feed").sandbox, "the seam");
    act(() => sandbox.enter({ layer, subject: editor }));
    await settle();
    expect(screen.getByText("allowed")).toBeDefined();

    // The same id, other attributes: the sandbox stands.
    view.rerender(ui(makeSubject({ id: "u1", attributes: { team: "news" } })));
    await settle();
    expect(sandbox.active()).toBe(true);
    expect(disposed()).toBe(false);
    expect(screen.getByText("allowed")).toBeDefined();

    // Another id: it ends, its registry goes, and the host's verdict for the new subject shows.
    view.rerender(ui(makeSubject({ id: "u2" })));
    await settle();
    expect(sandbox.active()).toBe(false);
    expect(disposed()).toBe(true);
    expect(screen.getByText("denied")).toBeDefined();
  });

  it("the provider's unmount disposes the override's registry", async () => {
    const { atoms } = countingHost();
    const seen: Probed = {};
    const Probe = probeInto(seen);
    const { layer, disposed } = releasable();
    const view = render(tree(atoms, visitor, <Probe />));
    await settle();
    const sandbox = required(required(seen.feed, "the feed").sandbox, "the seam");
    act(() => sandbox.enter({ layer, subject: editor }));
    await settle();
    expect(disposed()).toBe(false);

    view.unmount();
    await settle();
    expect(disposed()).toBe(true);
    expect(sandbox.active()).toBe(false);
  });

  it("entering twice replaces the first override and disposes its registry", async () => {
    const { atoms } = countingHost();
    const seen: Probed = {};
    const Probe = probeInto(seen);
    const first = releasable();
    const second = releasable();
    render(tree(atoms, visitor, <Probe />));
    await settle();
    const sandbox = required(required(seen.feed, "the feed").sandbox, "the seam");

    act(() => sandbox.enter({ layer: first.layer, subject: editor }));
    await settle();
    act(() => sandbox.enter({ layer: second.layer, subject: editor }));
    await settle();
    expect(first.disposed()).toBe(true);
    expect(second.disposed()).toBe(false);
    expect(sandbox.active()).toBe(true);
    expect(screen.getByText("allowed")).toBeDefined();
  });

  it("two providers hold two overrides", async () => {
    const { atoms } = countingHost();
    const one: Probed = {};
    const other: Probed = {};
    const ProbeOne = probeInto(one);
    const ProbeOther = probeInto(other);
    render(
      <>
        <QadiProvider atoms={atoms} subject={visitor}>
          <ProbeOne />
        </QadiProvider>
        <QadiProvider atoms={atoms} subject={visitor}>
          <ProbeOther />
        </QadiProvider>
      </>,
    );
    await settle();
    const first = required(required(one.feed, "the first feed").sandbox, "the first seam");
    const second = required(required(other.feed, "the second feed").sandbox, "the second seam");
    act(() => first.enter({ layer: EvaluationServicesNone, subject: editor }));
    expect(first.active()).toBe(true);
    expect(second.active()).toBe(false);
  });
});

describe("what the island reads and listens to", () => {
  const tree = (atoms: ReturnType<typeof makeQadiAtoms>, subject: typeof visitor | undefined, probe: ReactElement): ReactElement => (
    <QadiProvider atoms={atoms} subject={subject}>
      <Can policy={isEditor} pending="pending" fallback="denied">
        allowed
      </Can>
      {probe}
    </QadiProvider>
  );

  it("yourself is the provider's own subject, never the override's, and subscribe hears every change of the override", async () => {
    const { atoms } = countingHost();
    const seen: Probed = {};
    const Probe = probeInto(seen);
    render(tree(atoms, visitor, <Probe />));
    await settle();
    const sandbox = required(required(seen.feed, "the feed").sandbox, "the seam");
    const heard: Array<boolean> = [];
    const stop = sandbox.subscribe(() => heard.push(sandbox.active()));

    expect(sandbox.yourself()).toBe(visitor);
    act(() => sandbox.enter({ layer: EvaluationServicesNone, subject: editor }));
    expect(sandbox.yourself()).toBe(visitor);
    act(() => sandbox.leave());
    expect(heard).toEqual([true, false]);

    stop();
    act(() => sandbox.enter({ layer: EvaluationServicesNone, subject: editor }));
    expect(heard).toEqual([true, false]);
  });

  it("an end the page causes, a change of the provider's subject, is heard as the override no longer being active", async () => {
    const { atoms } = countingHost();
    const seen: Probed = {};
    const Probe = probeInto(seen);
    const view = render(tree(atoms, visitor, <Probe />));
    await settle();
    const sandbox = required(required(seen.feed, "the feed").sandbox, "the seam");
    act(() => sandbox.enter({ layer: EvaluationServicesNone, subject: editor }));
    const heard: Array<boolean> = [];
    sandbox.subscribe(() => heard.push(sandbox.active()));

    view.rerender(tree(atoms, makeSubject({ id: "u2" }), <Probe />));
    await settle();
    expect(heard).toEqual([false]);
  });

  it("reask asks the override's question again once it has an answer, and asks no other question", async () => {
    const { atoms } = countingHost();
    const seen: Probed = {};
    const Probe = probeInto(seen);
    // The override's cache, counting every ask that reaches it: a re-ask is a second ask of the same question.
    const asks = { count: 0 };
    const counting = Layer.effect(
      DecisionCache,
      Effect.gen(function* () {
        const inner = Context.get(yield* Layer.build(decisionCacheLayer()), DecisionCache);
        return {
          ...inner,
          getOrCompute: (...args: Parameters<typeof inner.getOrCompute>) =>
            Effect.sync(() => {
              asks.count += 1;
            }).pipe(Effect.andThen(inner.getOrCompute(...args))),
        };
      }),
    );
    render(tree(atoms, visitor, <Probe />));
    await settle();
    const sandbox = required(required(seen.feed, "the feed").sandbox, "the seam");
    act(() => sandbox.enter({ layer: Layer.merge(EvaluationServicesNone, counting), subject: editor }));
    await settle();
    const answered = asks.count;
    expect(answered).toBeGreaterThan(0);

    const key = gateKeyOf(GatePolicy.Body({ policy: isEditor }), undefined);
    act(() => sandbox.reask(key._tag === "Some" ? key.value : "no key"));
    await settle();
    expect(asks.count).toBe(answered + 1);

    act(() => sandbox.reask("a question nobody asked"));
    await settle();
    expect(asks.count).toBe(answered + 1);
  });
});

describe("a suspending read under an override", () => {
  const Suspending = () => <span>{useDecisionSuspense(isEditor)._tag}</span>;
  const suspended = (atoms: ReturnType<typeof makeQadiAtoms>, probe: ReactElement): ReactElement => (
    <QadiProvider atoms={atoms} subject={visitor}>
      <Suspense fallback="loading">
        <Suspending />
      </Suspense>
      {probe}
    </QadiProvider>
  );

  it("reads the override's answer while one is set and the host's again after leaving, never the host's under the override", async () => {
    const { atoms } = countingHost();
    const seen: Probed = {};
    const Probe = probeInto(seen);
    render(suspended(atoms, <Probe />));
    await settle();
    expect(screen.getByText("Deny")).toBeDefined();
    const sandbox = required(required(seen.feed, "the feed").sandbox, "the seam");

    act(() => sandbox.enter({ layer: EvaluationServicesNone, subject: editor }));
    await settle();
    expect(screen.getByText("Allow")).toBeDefined();

    act(() => sandbox.leave());
    await settle();
    expect(screen.getByText("Deny")).toBeDefined();
  });

  it("suspends while the override is being asked, and is not left waiting when the override ends first", async () => {
    const { atoms } = countingHost();
    const seen: Probed = {};
    const Probe = probeInto(seen);
    // A layer whose cache never answers, so the override's question stays pending until the override ends.
    const never = Layer.effectDiscard(Effect.never);
    render(suspended(atoms, <Probe />));
    await settle();
    const sandbox = required(required(seen.feed, "the feed").sandbox, "the seam");

    act(() => sandbox.enter({ layer: Layer.merge(EvaluationServicesNone, never), subject: editor }));
    await settle();
    expect(screen.queryByText("loading")).not.toBeNull();

    act(() => sandbox.leave());
    await settle();
    expect(screen.getByText("Deny")).toBeDefined();
  });
});

/** A cache whose nth ask (counted from 1) waits until the test opens it, counting every ask that reaches it. */
const gatedAsks = (waitFor: ReadonlyArray<number>) => {
  const asks = { count: 0 };
  const gates = new Map(waitFor.map((nth) => [nth, Deferred.makeUnsafe<void>()]));
  const layer = Layer.effect(
    DecisionCache,
    Effect.gen(function* () {
      const inner = Context.get(yield* Layer.build(decisionCacheLayer()), DecisionCache);
      return {
        ...inner,
        getOrCompute: (...args: Parameters<typeof inner.getOrCompute>) =>
          Effect.suspend(() => {
            asks.count += 1;
            const gate = gates.get(asks.count);
            return (gate === undefined ? Effect.void : Deferred.await(gate)).pipe(Effect.andThen(inner.getOrCompute(...args)));
          }),
      };
    }),
  );
  const open = (nth: number): void => {
    const gate = gates.get(nth);
    if (gate !== undefined) Deferred.doneUnsafe(gate, Effect.void);
  };
  return { asks, layer: Layer.merge(EvaluationServicesNone, layer), open };
};

describe("an override with nothing to end, and a question asked again at the wrong time", () => {
  const tree = (atoms: ReturnType<typeof makeQadiAtoms>, probe: ReactElement): ReactElement => (
    <QadiProvider atoms={atoms} subject={visitor}>
      <Can policy={isEditor} pending="pending" fallback="denied">
        allowed
      </Can>
      {probe}
    </QadiProvider>
  );
  const keyOfEditor = (): string => {
    const key = gateKeyOf(GatePolicy.Body({ policy: isEditor }), undefined);
    return key._tag === "Some" ? key.value : "no key";
  };

  it("a leave and a reask with no override set tell no listener and change nothing", async () => {
    const { atoms } = countingHost();
    const seen: Probed = {};
    const Probe = probeInto(seen);
    render(tree(atoms, <Probe />));
    await settle();
    const sandbox = required(required(seen.feed, "the feed").sandbox, "the seam");
    const heard: Array<boolean> = [];
    sandbox.subscribe(() => heard.push(sandbox.active()));

    act(() => sandbox.leave());
    act(() => sandbox.reask(keyOfEditor()));
    await settle();
    expect(heard).toEqual([]);
    expect(sandbox.active()).toBe(false);
  });

  it("waits for a question that has no answer yet, and for one being asked again, before asking it once more", async () => {
    const { atoms } = countingHost();
    const seen: Probed = {};
    const Probe = probeInto(seen);
    const gated = gatedAsks([1, 2]);
    render(tree(atoms, <Probe />));
    await settle();
    const sandbox = required(required(seen.feed, "the feed").sandbox, "the seam");

    act(() => sandbox.enter({ layer: gated.layer, subject: editor }));
    await settle();
    expect(gated.asks.count).toBe(1);
    act(() => sandbox.reask(keyOfEditor()));
    await settle();
    expect(gated.asks.count).toBe(1);

    // The first answer arrives, and only then is the question asked again: that ask is held.
    act(() => gated.open(1));
    await settle();
    expect(gated.asks.count).toBe(2);

    // Asked again while that ask is in flight: it waits for the answer, then asks once more.
    act(() => sandbox.reask(keyOfEditor()));
    await settle();
    expect(gated.asks.count).toBe(2);
    act(() => gated.open(2));
    await settle();
    expect(gated.asks.count).toBe(3);
    expect(screen.getByText("allowed")).toBeDefined();
  });
});

/** Shows what a render under it threw. */
class Boundary extends Component<{ readonly children: ReactElement }, { readonly error: unknown }> {
  override state: { readonly error: unknown } = { error: undefined };
  static getDerivedStateFromError(error: unknown): { readonly error: unknown } {
    return { error };
  }
  override render(): ReactElement {
    return this.state.error === undefined ? this.props.children : <span>{`failed: ${String(this.state.error)}`}</span>;
  }
}

describe("a suspending read under an override, by what the override answered", () => {
  const Suspending = () => <span>{useDecisionSuspense(isEditor)._tag}</span>;
  const suspended = (atoms: ReturnType<typeof makeQadiAtoms>, probe: ReactElement): ReactElement => (
    <QadiProvider atoms={atoms} subject={visitor}>
      <Boundary>
        <Suspense fallback="loading">
          <Suspending />
        </Suspense>
      </Boundary>
      {probe}
    </QadiProvider>
  );

  it("hands back a denial as the override decided it, where the host would have allowed", async () => {
    const { atoms } = countingHost();
    const seen: Probed = {};
    const Probe = probeInto(seen);
    render(
      <QadiProvider atoms={atoms} subject={editor}>
        <Boundary>
          <Suspense fallback="loading">
            <Suspending />
          </Suspense>
        </Boundary>
        <Probe />
      </QadiProvider>,
    );
    await settle();
    expect(screen.getByText("Allow")).toBeDefined();
    const sandbox = required(required(seen.feed, "the feed").sandbox, "the seam");

    act(() => sandbox.enter({ layer: EvaluationServicesNone, subject: makeSubject({ id: "sandbox-visitor" }) }));
    await settle();
    expect(screen.getByText("Deny")).toBeDefined();
  });

  it("throws what an override that could not decide failed with, as the host's read would", async () => {
    const { atoms } = countingHost();
    const seen: Probed = {};
    const Probe = probeInto(seen);
    const failing = Layer.effect(
      DecisionCache,
      Effect.gen(function* () {
        const inner = Context.get(yield* Layer.build(decisionCacheLayer()), DecisionCache);
        return { ...inner, getOrCompute: () => Effect.die("the override failed") };
      }),
    );
    const quiet = vi.spyOn(console, "error").mockImplementation(() => undefined);
    render(suspended(atoms, <Probe />));
    await settle();
    const sandbox = required(required(seen.feed, "the feed").sandbox, "the seam");

    act(() => sandbox.enter({ layer: Layer.merge(EvaluationServicesNone, failing), subject: editor }));
    await settle();
    quiet.mockRestore();
    expect(screen.getByText("failed: the override failed")).toBeDefined();
  });

  it("suspends again while the override asks a question it already answered, and shows the new answer when it arrives", async () => {
    const { atoms } = countingHost();
    const seen: Probed = {};
    const Probe = probeInto(seen);
    const gated = gatedAsks([2]);
    render(suspended(atoms, <Probe />));
    await settle();
    const sandbox = required(required(seen.feed, "the feed").sandbox, "the seam");

    act(() => sandbox.enter({ layer: gated.layer, subject: editor }));
    await settle();
    expect(screen.getByText("Allow")).toBeDefined();

    const key = gateKeyOf(GatePolicy.Body({ policy: isEditor }), undefined);
    act(() => sandbox.reask(key._tag === "Some" ? key.value : "no key"));
    await settle();
    expect(gated.asks.count).toBe(2);
    expect(screen.queryByText("loading")).not.toBeNull();

    act(() => gated.open(2));
    await settle();
    expect(screen.getByText("Allow")).toBeDefined();
  });
});

describe("a held question under the override", () => {
  /** The override's cache, counting every ask that reaches it, by the question's policy. */
  const countingByPolicy = (asks: { editor: number; admin: number }) =>
    Layer.effect(
      DecisionCache,
      Effect.gen(function* () {
        const inner = Context.get(yield* Layer.build(decisionCacheLayer()), DecisionCache);
        return {
          ...inner,
          getOrCompute: (...args: Parameters<typeof inner.getOrCompute>) =>
            Effect.sync(() => {
              if (args[0].policy === isEditor) asks.editor += 1;
              else asks.admin += 1;
            }).pipe(Effect.andThen(inner.getOrCompute(...args))),
        };
      }),
    );

  it("asks only the held question again: a second guard of the override keeps its answer", async () => {
    const { atoms } = countingHost();
    const seen: Probed = {};
    const Probe = probeInto(seen);
    const asks = { editor: 0, admin: 0 };
    render(
      <QadiProvider atoms={atoms} subject={visitor}>
        <Can policy={isEditor} pending="pending" fallback="denied-editor">
          allowed-editor
        </Can>
        <Can policy={isAdmin} pending="pending" fallback="denied-admin">
          allowed-admin
        </Can>
        <Probe />
      </QadiProvider>,
    );
    await settle();
    const sandbox = required(required(seen.feed, "the feed").sandbox, "the seam");
    act(() => sandbox.enter({ layer: Layer.merge(EvaluationServicesNone, countingByPolicy(asks)), subject: editor }));
    await settle();
    expect(asks).toEqual({ editor: 1, admin: 1 });

    const key = gateKeyOf(GatePolicy.Body({ policy: isEditor }), undefined);
    act(() => sandbox.reask(key._tag === "Some" ? key.value : "no key"));
    await settle();
    // Only the held question was asked again; the admin guard kept its answer and never read `Rechecking`.
    expect(asks).toEqual({ editor: 2, admin: 1 });
  });
});

describe("a seam kept past its provider", () => {
  it("is refused an enter once the provider has unmounted, and sets nothing", async () => {
    const { atoms } = countingHost();
    const seen: Probed = {};
    const Probe = probeInto(seen);
    const view = render(
      <QadiProvider atoms={atoms} subject={visitor}>
        <Probe />
      </QadiProvider>,
    );
    await settle();
    const sandbox = required(required(seen.feed, "the feed").sandbox, "the seam");
    expect(Result.isSuccess(sandbox.enter({ layer: EvaluationServicesNone, subject: editor }))).toBe(true);
    view.unmount();
    await settle();

    const refused = sandbox.enter({ layer: EvaluationServicesNone, subject: editor });
    expect(refused).toEqual(Result.fail("NoBinding"));
    expect(sandbox.active()).toBe(false);
  });

  it("stays open under StrictMode's second setup of the same provider", async () => {
    const { atoms } = countingHost();
    const seen: Probed = {};
    const Probe = probeInto(seen);
    render(
      <StrictMode>
        <QadiProvider atoms={atoms} subject={visitor}>
          <Can policy={isEditor} pending="pending" fallback="denied">
            allowed
          </Can>
          <Probe />
        </QadiProvider>
      </StrictMode>,
    );
    await settle();
    const sandbox = required(required(seen.feed, "the feed").sandbox, "the seam");
    expect(Result.isSuccess(sandbox.enter({ layer: EvaluationServicesNone, subject: editor }))).toBe(true);
    await settle();
    expect(screen.getByText("allowed")).toBeDefined();
  });
});

describe("a suspending read under an override that answers late", () => {
  const Suspending = () => <span>{useDecisionSuspense(isEditor)._tag}</span>;

  it("evaluates once however many times React retries the render, and shows the answer when it lands", async () => {
    const { atoms } = countingHost();
    const seen: Probed = {};
    const Probe = probeInto(seen);
    // The override's first ask is held, as a `Slow` fault holds a port: the render suspends and is retried while it waits.
    const slow = gatedAsks([1]);
    render(
      <QadiProvider atoms={atoms} subject={visitor}>
        <Suspense fallback="loading">
          <Suspending />
        </Suspense>
        <Probe />
      </QadiProvider>,
    );
    await settle();
    const sandbox = required(required(seen.feed, "the feed").sandbox, "the seam");

    act(() => sandbox.enter({ layer: slow.layer, subject: editor }));
    // Several turns with the answer still held: each is a chance for a render to rebuild the question.
    await settle();
    await settle();
    await settle();
    expect(screen.queryByText("loading")).not.toBeNull();
    expect(slow.asks.count).toBe(1);

    await act(async () => {
      slow.open(1);
      await settle();
      await settle();
    });
    expect(screen.getByText("Allow")).toBeDefined();
    expect(slow.asks.count).toBe(1);
  });
});

describe("the live slot's marker", () => {
  it("is carried on the slot the live module makes, and names this binding", () => {
    const slot = sandboxSlot(() => undefined);
    expect(slot?.build).toBe(liveBuild);
    expect(slot?.build).toBe("qadi-sandbox-live:react");
  });
});
