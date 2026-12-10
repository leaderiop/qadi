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
import { act, render, screen } from "@testing-library/react";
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
