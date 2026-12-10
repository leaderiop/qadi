/**
 * Viewing a React page as another subject through the sandbox (ADR-QD-248, BEH-QD-1041, DVEXR-03).
 *
 * The page is a `QadiProvider` whose subject holds `reader` and whose guard asks for `editor`, with `<QadiDevtools>` mounted
 * beside it. The renderer is wrapped only to read the run's model and sandbox controller, because the Sandbox tab's subject
 * choice is a later plan's panel. The host's own subject atom is read through `useSubject`, to show a switch never writes it.
 */
import { act, cleanup, render, screen } from "@testing-library/react";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Allow,
  AttributeResolver,
  EvaluationIdLive,
  EvaluationServicesNone,
  GatePolicy,
  eq,
  fromRoles,
  gateKeyOf,
  hasAttribute,
  hasRole,
  literal,
  makeSubject,
  makeSubjectId,
  permission,
  portsLayer,
  role,
} from "@qadi/core";
import type { AuthSubject } from "@qadi/core";
import { Can, QadiProvider, dehydrateDecisions, hydrateDecisions, makeQadiAtoms, useProvidedDevtoolsFeed, useSubject } from "@qadi/react";
import { CandidateSubject, Hold, sandboxText } from "@qadi/devtools";
import * as Option from "effect/Option";
import { QadiDevtools } from "../../src/react/QadiDevtools.tsx";
import type { IslandInput } from "../../src/Mount.ts";

const rendered = vi.hoisted((): { inputs: Array<IslandInput> } => ({ inputs: [] }));
vi.mock("../../src/dock/Renderer.tsx", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../src/dock/Renderer.tsx")>();
  return {
    ...actual,
    dockRenderer: {
      render: (input: Parameters<typeof actual.dockRenderer.render>[0]) => {
        rendered.inputs.push(input);
        return actual.dockRenderer.render(input);
      },
    },
  };
});

afterEach(() => {
  cleanup();
  rendered.inputs.length = 0;
});

const input = (): IslandInput => {
  const last = rendered.inputs.at(-1);
  if (last === undefined) throw new Error("the dock was never rendered");
  return last;
};

const settle = (): Promise<void> =>
  act(async () => {
    await Effect.runPromise(Effect.forEach([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], () => Effect.yieldNow));
  });

const editor = role({ name: "editor", permissions: [permission("docs", "edit")] });
const needsEditor = hasRole("editor");
/** The page's own subject: a reader, who is denied the guard. */
const page: AuthSubject = fromRoles({ id: "u1", roles: [role({ name: "reader", permissions: [] })] });
const atoms = () => makeQadiAtoms(Layer.merge(portsLayer({}), EvaluationIdLive));

const seen: { subject?: AuthSubject | undefined } = {};
function Probe() {
  seen.subject = useSubject();
  return null;
}

const tree = () => (
  <QadiProvider atoms={atoms()} subject={page} instrument>
    <Can policy={needsEditor} pending="pending" fallback="denied" failure="failed">
      allowed
    </Can>
    <QadiDevtools />
    <Probe />
  </QadiProvider>
);

describe("viewing a React page as a declared role", () => {
  it("follows the chosen subject, names it in the banner text and the lane's origin, and never writes the page's own subject", async () => {
    render(tree());
    await settle();
    expect(screen.getByText("denied")).toBeDefined();
    const { model, sessions } = input();
    const own = seen.subject;

    expect(await Effect.runPromise(sessions.sandbox.start())).toEqual({ _tag: "Done" });
    await settle();
    expect(screen.getByText("denied")).toBeDefined();

    expect(await Effect.runPromise(sessions.sandbox.setSubject(CandidateSubject.Role({ role: editor })))).toEqual({ _tag: "Done" });
    await settle();
    expect(screen.getByText("allowed")).toBeDefined();

    const sandbox = sessions.sandbox.state.getSnapshot().sandbox;
    if (sandbox === undefined) throw new Error("the sandbox is off");
    const banner = sandboxText.banner(sandbox, undefined);
    expect(`${banner.lead}${banner.detail}`).toBe("This page is decided by devtools — as any subject holding role editor, on fixtures");
    const lane = model.sandboxLane.getSnapshot();
    const newest = lane.at(-1);
    if (newest === undefined) throw new Error("the sandbox decided nothing");
    expect(newest.origin.subjectPhrase).toBe("any subject holding role editor");
    // The provider's subject is `u1`, which the dock's mount takes as its `subjectKey`: the real operator.
    expect(newest.origin.operator).toBe("u1");
    expect(sandboxText.laneOrigin(newest.origin)).toBe("devtools sandbox · as any subject holding role editor · operator: u1");

    // The host's subject atom is the object it was given, before and after the switch.
    expect(seen.subject).toBe(own);
    expect(seen.subject).toBe(page);
    await Effect.runPromise(sessions.sandbox.reset());
  });
});

/** The gate registry the provider's feed carries, for reading what each guard registers. */
const registered: { gates?: NonNullable<ReturnType<typeof useProvidedDevtoolsFeed>>["gates"] | undefined } = {};
function GatesProbe() {
  registered.gates = useProvidedDevtoolsFeed()?.gates;
  return null;
}

describe("switching the subject on a React page", () => {
  const alice = makeSubject({ id: "alice", roles: ["editor"] });
  const bob = makeSubject({ id: "bob" });
  const heldKey = Option.getOrThrow(gateKeyOf(GatePolicy.Body({ policy: needsEditor }), undefined));
  const decisionIds = (): ReadonlyArray<string | undefined> => registered.gates?.instances().map((instance) => instance.decisionId) ?? [];

  it("leaves no alice verdict on a bob guard, with bob's question held mid-evaluation", async () => {
    render(
      <QadiProvider atoms={atoms()} subject={page} instrument>
        <Can policy={needsEditor} pending="pending" fallback="denied" failure="failed">
          allowed
        </Can>
        <QadiDevtools />
        <GatesProbe />
      </QadiProvider>,
    );
    await settle();
    const { sessions } = input();
    await Effect.runPromise(sessions.sandbox.start());
    await Effect.runPromise(sessions.sandbox.setSubject(CandidateSubject.Typed({ subject: alice })));
    await settle();
    expect(screen.getByText("allowed")).toBeDefined();
    const aliceId = decisionIds()[0];
    expect(aliceId).toBeDefined();

    // Bob's question is asked and held, so it is mid-evaluation when the screen is read.
    await Effect.runPromise(sessions.sandbox.hold(heldKey, Hold.Pending()));
    await settle();
    const seenWhileSwitching: Array<string | undefined> = [];
    const stop = registered.gates?.subscribe(() => seenWhileSwitching.push(...decisionIds()));
    await Effect.runPromise(sessions.sandbox.setSubject(CandidateSubject.Typed({ subject: bob })));
    await settle();
    expect(screen.getByText("pending")).toBeDefined();
    expect(screen.queryByText("allowed")).toBeNull();

    await Effect.runPromise(sessions.sandbox.release(heldKey));
    await settle();
    expect(screen.getByText("denied")).toBeDefined();
    expect(screen.queryByText("allowed")).toBeNull();
    expect(decisionIds()[0]).not.toBe(aliceId);
    expect(seenWhileSwitching).not.toContain(aliceId);
    stop?.();
    await Effect.runPromise(sessions.sandbox.reset());
  });
});

describe("a seed of the real user viewed as a subject with identical grants", () => {
  const standing = hasAttribute("standing", eq(literal("good")));
  const SEED_ID = "eval-seed-allow";
  const real = makeSubject({ id: "u1", attributes: { standing: "good" } });
  const twin = makeSubject({ id: "twin", attributes: { standing: "good" } });
  const serverAllow = new Allow({
    evaluationId: SEED_ID,
    subjectId: makeSubjectId("u1"),
    durationMillis: 2,
    trace: { policyTag: "HasAttribute", allowed: true, children: [], obligations: [] },
  });
  const heldKey = Option.getOrThrow(gateKeyOf(GatePolicy.Body({ policy: standing }), undefined));

  it("reads Pending, then the sandbox's own verdict, never the seed", async () => {
    // The host's own attribute store never answers, so the seed is all the page has until the sandbox is on.
    const hostLayer = Layer.merge(
      Layer.merge(EvaluationServicesNone, Layer.succeed(AttributeResolver, { resolve: () => Effect.never })),
      EvaluationIdLive,
    );
    const hostAtoms = makeQadiAtoms(hostLayer, { onHydrationMismatch: () => {} });
    const initialValues = hydrateDecisions(hostAtoms, dehydrateDecisions([{ policy: standing, decision: serverAllow }]), real);
    render(
      <QadiProvider atoms={hostAtoms} subject={real} initialValues={initialValues} instrument>
        <Can policy={standing} pending="pending" fallback="denied" failure="failed">
          allowed
        </Can>
        <QadiDevtools />
        <GatesProbe />
      </QadiProvider>,
    );
    await settle();
    expect(screen.getByText("allowed")).toBeDefined();
    expect(decisionIds()).toEqual([SEED_ID]);

    const { sessions } = input();
    const seenEver: Array<string | undefined> = [];
    const stop = registered.gates?.subscribe(() => seenEver.push(...decisionIds()));
    await Effect.runPromise(sessions.sandbox.start());
    await Effect.runPromise(sessions.sandbox.hold(heldKey, Hold.Pending()));
    await settle();
    await Effect.runPromise(sessions.sandbox.setSubject(CandidateSubject.Typed({ subject: twin })));
    await settle();
    expect(screen.getByText("pending")).toBeDefined();
    expect(screen.queryByText("allowed")).toBeNull();

    await Effect.runPromise(sessions.sandbox.release(heldKey));
    await settle();
    // The twin's grants are the real user's, so the sandbox allows it, with an answer of its own.
    expect(screen.getByText("allowed")).toBeDefined();
    expect(decisionIds()[0]).not.toBe(SEED_ID);
    expect(seenEver).not.toContain(SEED_ID);
    stop?.();
    await Effect.runPromise(sessions.sandbox.reset());
  });

  function decisionIds(): ReadonlyArray<string | undefined> {
    return registered.gates?.instances().map((instance) => instance.decisionId) ?? [];
  }
});
