/**
 * A guard decided by a sandbox override, end to end (ADR-QD-248, BEH-QD-1033, INV-QD-501).
 *
 * A provider over a host layer that counts every evaluation it makes, one guard whose host verdict is a
 * denial, and the island's way in: `useProvidedDevtoolsFeed().sandbox`. Entering renders the override's
 * verdict from an atom set and registry of the override's own; leaving returns the host's verdict with no
 * host evaluation, because the guard kept its host read mounted throughout. Vitest resolves `#sandbox` to
 * the live slot (`vitest.config.ts`); the off module is tested directly (`SandboxSeamOff.test.ts`).
 */
import { DecisionSink, EvaluationServicesNone, hasRole, makeSubject } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { act, render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { Can, QadiProvider, makeQadiAtoms, useProvidedDevtoolsFeed, useQadiContext } from "../src/index.ts";
import type { ProvidedDevtoolsFeed } from "../src/index.ts";
import { settle } from "./support/settle.ts";

const isEditor = hasRole("editor");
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
