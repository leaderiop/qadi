/**
 * A seed of the real subject never answers for the sandbox subject (ADR-QD-248, INV-QD-463, T-126-16).
 *
 * The host is hydrated with a server allow for a subject whose own client resolver never answers, so its guard
 * shows the seed. Entering a sandbox as that same subject, with identical grants, builds an atom set and a registry
 * of the override's own that no seed ever reached: the guard reads `Pending` first and then the sandbox's own
 * verdict, here a denial the seed contradicts, and the seed's decision id never appears on it.
 */
import {
  Allow,
  AttributeResolver,
  EvaluationIdLive,
  EvaluationServicesNone,
  eq,
  hasAttribute,
  literal,
  makeSubject,
  makeSubjectId,
} from "@qadi/core";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  Can,
  QadiProvider,
  dehydrateDecisions,
  hydrateDecisions,
  makeQadiAtoms,
  useProvidedDevtoolsFeed,
} from "../src/index.ts";
import type { ProvidedDevtoolsFeed } from "../src/index.ts";
import { settle } from "./support/settle.ts";

const standing = hasAttribute("standing", eq(literal("good")));
const reader = makeSubject({ id: "u1" });
const SEED_ID = "eval-seed-allow";

const serverAllow = new Allow({
  evaluationId: SEED_ID,
  subjectId: makeSubjectId("u1"),
  durationMillis: 2,
  trace: { policyTag: "HasAttribute", allowed: true, children: [], obligations: [] },
});

const layerResolving = (resolve: () => Effect.Effect<unknown>) =>
  Layer.merge(Layer.merge(EvaluationServicesNone, Layer.succeed(AttributeResolver, { resolve })), EvaluationIdLive);

describe("a seeded guard entering a sandbox as itself", () => {
  it("reads Pending first, then the sandbox's own verdict, never the seed", async () => {
    const atoms = makeQadiAtoms(layerResolving(() => Effect.never), { onHydrationMismatch: () => {} });
    const initialValues = hydrateDecisions(atoms, dehydrateDecisions([{ policy: standing, decision: serverAllow }]), reader);
    const gate = Effect.runSync(Deferred.make<void>());
    const sandboxLayer = layerResolving(() => Deferred.await(gate).pipe(Effect.as("poor")));

    const seen: { feed?: ProvidedDevtoolsFeed | undefined } = {};
    const Probe = () => {
      seen.feed = useProvidedDevtoolsFeed();
      return null;
    };
    render(
      <QadiProvider atoms={atoms} subject={reader} initialValues={initialValues} instrument>
        <Can policy={standing} pending="pending" fallback="denied">
          allowed
        </Can>
        <Probe />
      </QadiProvider>,
    );
    await settle();
    const feed = seen.feed;
    if (feed?.sandbox === undefined) throw new Error("the feed carries no seam");
    const decisionIds: Array<string | undefined> = [];
    const stop = feed.gates.subscribe(() => {
      for (const instance of feed.gates.instances()) decisionIds.push(instance.decisionId);
    });
    // The host shows its seed, so the id the registry would carry is the seed's.
    expect(screen.getByText("allowed")).toBeDefined();
    expect(feed.gates.instances()[0]?.decisionId).toBe(SEED_ID);

    act(() => feed.sandbox?.enter({ layer: sandboxLayer, subject: reader }));
    await settle();
    expect(screen.getByText("pending")).toBeDefined();
    expect(screen.queryByText("allowed")).toBeNull();

    act(() => {
      Effect.runSync(Deferred.succeed(gate, undefined));
    });
    await settle();
    expect(screen.getByText("denied")).toBeDefined();
    expect(screen.queryByText("allowed")).toBeNull();
    expect(feed.gates.instances()[0]?.decisionId).not.toBe(SEED_ID);
    expect(decisionIds).not.toContain(SEED_ID);
    stop();
  });
});
