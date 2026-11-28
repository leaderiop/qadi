/**
 * A hydrated seed answers a gate that mounts late, until this client answers.
 *
 * The registry removes a node nothing holds one macrotask after it is created, and a
 * seed is not held until a gate reads it. A gate that mounted late, one under an
 * Activity hidden and shown below the provider, or one that unmounted and mounted
 * again used to find no seed and stayed pending. Each case waits a real turn between
 * steps because the removal is a real macrotask no test clock controls, and
 * observes the rendered gate. The provider's subject is unset, or its resolver never
 * answers, wherever a seed alone has to render the text.
 */
import {
  Allow,
  AttributeResolver,
  Deny,
  EvaluationIdLive,
  EvaluationServicesNone,
  eq,
  hasAttribute,
  hasRole,
  literal,
  makeSubject,
  makeSubjectId,
} from "@qadi/core";
import type { AuthSubject } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { Activity, StrictMode } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Can, QadiProvider, dehydrateDecisions, hydrateDecisions, makeQadiAtoms } from "../src/index.ts";
import { settle } from "./support/settle.ts";

const isAdmin = hasRole("admin");
const standing = hasAttribute("standing", eq(literal("good")));
const reader: AuthSubject = makeSubject({ id: "u1" });
const another: AuthSubject = makeSubject({ id: "u2" });

const serverDeny = new Deny({
  evaluationId: "eval-deny",
  subjectId: makeSubjectId("u1"),
  durationMillis: 1,
  trace: {
    policyTag: "HasRole",
    allowed: false,
    reason: "subject lacks role 'admin'",
    children: [],
    obligations: [],
  },
});

const serverAllow = new Allow({
  evaluationId: "eval-allow",
  subjectId: makeSubjectId("u1"),
  durationMillis: 2,
  trace: { policyTag: "HasAttribute", allowed: true, children: [], obligations: [] },
});

const turn = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** An atom set whose attribute resolver answers by `resolve`. */
const atomsResolvingBy = (resolve: () => Effect.Effect<unknown>) =>
  makeQadiAtoms(
    Layer.merge(Layer.merge(EvaluationServicesNone, Layer.succeed(AttributeResolver, { resolve })), EvaluationIdLive),
    { onHydrationMismatch: () => {} },
  );

const seededDeny = (atoms: ReturnType<typeof makeQadiAtoms>) =>
  hydrateDecisions(atoms, dehydrateDecisions([{ policy: isAdmin, decision: serverDeny }]), reader);

const seededAllow = (atoms: ReturnType<typeof makeQadiAtoms>) =>
  hydrateDecisions(atoms, dehydrateDecisions([{ policy: standing, decision: serverAllow }]), reader);

describe("a seed for a gate that mounts late", () => {
  it("SD1 a gate mounted a macrotask late reads the seed", async () => {
    const atoms = makeQadiAtoms(EvaluationServicesNone);
    const initialValues = seededDeny(atoms);
    const ui = (withGate: boolean) => (
      <QadiProvider atoms={atoms} subject={undefined} initialValues={initialValues}>
        {withGate ? (
          <Can policy={isAdmin} pending="pending" fallback="denied">
            allowed
          </Can>
        ) : null}
      </QadiProvider>
    );

    const { rerender } = render(ui(false));
    await settle();
    await turn(20);
    rerender(ui(true));
    await settle();

    expect(screen.getByText("denied")).toBeDefined();
  });

  it("SD2 a gate mounted late reads the seed while the client is still asking", async () => {
    const atoms = atomsResolvingBy(() => Effect.never);
    const initialValues = seededAllow(atoms);
    const ui = (withGate: boolean) => (
      <QadiProvider atoms={atoms} subject={reader} initialValues={initialValues}>
        {withGate ? (
          <Can policy={standing} pending="pending" fallback="denied">
            allowed
          </Can>
        ) : null}
      </QadiProvider>
    );

    const { rerender } = render(ui(false));
    await settle();
    await turn(20);
    rerender(ui(true));
    await settle();

    expect(screen.getByText("allowed")).toBeDefined();
  });

  it("SD3 a gate under a hidden-then-shown Activity, the provider outside, reads the seed", async () => {
    const atoms = makeQadiAtoms(EvaluationServicesNone);
    const initialValues = seededDeny(atoms);
    const ui = (mode: "visible" | "hidden") => (
      <QadiProvider atoms={atoms} subject={undefined} initialValues={initialValues}>
        <Activity mode={mode}>
          <Can policy={isAdmin} pending="pending" fallback="denied">
            allowed
          </Can>
        </Activity>
      </QadiProvider>
    );

    const { rerender } = render(ui("visible"));
    await settle();
    rerender(ui("hidden"));
    await settle();
    await turn(20);
    rerender(ui("visible"));
    await settle();

    expect(screen.getByText("denied")).toBeDefined();
  });

  it("SD4 a gate that unmounts and mounts again later reads the seed", async () => {
    const atoms = makeQadiAtoms(EvaluationServicesNone);
    const initialValues = seededDeny(atoms);
    const ui = (withGate: boolean) => (
      <QadiProvider atoms={atoms} subject={undefined} initialValues={initialValues}>
        {withGate ? (
          <Can policy={isAdmin} pending="pending" fallback="denied">
            allowed
          </Can>
        ) : null}
      </QadiProvider>
    );

    const { rerender } = render(ui(true));
    await settle();
    rerender(ui(false));
    await settle();
    await turn(20);
    rerender(ui(true));
    await settle();

    expect(screen.getByText("denied")).toBeDefined();
  });

  it("SD5 a late seed is superseded by the client's answer and a stale allow never sticks", async () => {
    const atoms = atomsResolvingBy(() => Effect.flatMap(Effect.sleep("1 millis"), () => Effect.succeed("suspended")));
    const initialValues = seededAllow(atoms);
    const ui = (withGate: boolean) => (
      <QadiProvider atoms={atoms} subject={reader} initialValues={initialValues}>
        {withGate ? (
          <Can policy={standing} pending="pending" fallback="denied">
            allowed
          </Can>
        ) : null}
      </QadiProvider>
    );

    const { rerender } = render(ui(false));
    await settle();
    await turn(20);
    rerender(ui(true));
    await turn(200);

    expect(screen.getByText("denied")).toBeDefined();
  });
});

describe("a seed hydrated for one subject is never shown to another (ADR-QD-217)", () => {
  it("a provider whose subject is another renders pending, never the seed's allow", async () => {
    const atoms = atomsResolvingBy(() => Effect.never);
    const initialValues = seededAllow(atoms);

    render(
      <QadiProvider atoms={atoms} subject={another} initialValues={initialValues}>
        <Can policy={standing} pending="pending" fallback="denied">
          allowed
        </Can>
      </QadiProvider>,
    );
    await settle();

    expect(screen.queryByText("allowed")).toBeNull();
    expect(screen.getByText("pending")).toBeDefined();
    await turn(20);
    expect(screen.queryByText("allowed")).toBeNull();
  });

  it("a provider whose subject changes to another and back never shows the seed's allow again", async () => {
    const atoms = atomsResolvingBy(() => Effect.never);
    const initialValues = seededAllow(atoms);
    const ui = (subject: AuthSubject) => (
      <QadiProvider atoms={atoms} subject={subject} initialValues={initialValues}>
        <Can policy={standing} pending="pending" fallback="denied">
          allowed
        </Can>
      </QadiProvider>
    );

    const { rerender } = render(ui(reader));
    await settle();
    expect(screen.getByText("allowed")).toBeDefined();

    rerender(ui(another));
    await settle();
    expect(screen.queryByText("allowed")).toBeNull();

    rerender(ui(reader));
    await settle();
    expect(screen.queryByText("allowed")).toBeNull();
    expect(screen.getByText("pending")).toBeDefined();
  });
});

describe("a seed is spent by a sign-out, and once under StrictMode (ADR-QD-217)", () => {
  const gate = (
    <Can policy={standing} pending="pending" fallback="denied">
      allowed
    </Can>
  );

  it("a provider whose subject signs out never shows the seed again, not when its subject returns", async () => {
    const atoms = atomsResolvingBy(() => Effect.never);
    const initialValues = seededAllow(atoms);
    const ui = (subject: AuthSubject | undefined) => (
      <QadiProvider atoms={atoms} subject={subject} initialValues={initialValues}>
        {gate}
      </QadiProvider>
    );

    const { rerender } = render(ui(reader));
    await settle();
    expect(screen.getByText("allowed")).toBeDefined();

    rerender(ui(undefined));
    await settle();
    expect(screen.queryByText("allowed")).toBeNull();

    rerender(ui(reader));
    await settle();
    expect(screen.queryByText("allowed")).toBeNull();
    expect(screen.getByText("pending")).toBeDefined();
  });

  it("the seed shows for its own subject and not for another under StrictMode", async () => {
    const atoms = atomsResolvingBy(() => Effect.never);
    const initialValues = seededAllow(atoms);
    const ui = (subject: AuthSubject) => (
      <StrictMode>
        <QadiProvider atoms={atoms} subject={subject} initialValues={initialValues}>
          {gate}
        </QadiProvider>
      </StrictMode>
    );

    const { rerender } = render(ui(reader));
    await settle();
    expect(screen.getAllByText("allowed")).toHaveLength(1);

    rerender(ui(another));
    await settle();
    expect(screen.queryByText("allowed")).toBeNull();
    expect(screen.getByText("pending")).toBeDefined();
  });

  it("a disagreeing answer under StrictMode is announced once", async () => {
    const reports: Array<unknown> = [];
    const atoms = makeQadiAtoms(
      Layer.merge(
        Layer.merge(EvaluationServicesNone, Layer.succeed(AttributeResolver, { resolve: () => Effect.succeed("bad") })),
        EvaluationIdLive,
      ),
      { onHydrationMismatch: (mismatch) => reports.push(mismatch) },
    );
    const initialValues = seededAllow(atoms);

    render(
      <StrictMode>
        <QadiProvider atoms={atoms} subject={reader} initialValues={initialValues}>
          {gate}
        </QadiProvider>
      </StrictMode>,
    );
    await settle();
    await turn(20);

    expect(screen.getByText("denied")).toBeDefined();
    expect(reports).toHaveLength(1);
  });
});

describe("a seed is never shown again once its provider's subject has changed, whether or not a gate was reading it (ADR-QD-217)", () => {
  const gate = (
    <Can policy={standing} pending="pending" fallback="denied">
      allowed
    </Can>
  );

  /**
   * Mounts the gate on `reader`, unmounts only the gate and waits a real turn (the reader's node goes one macrotask
   * later), changes the provider's subject to `between` and back with no gate mounted, then mounts the gate again.
   */
  const changedWhileNoGateIsMounted = async (between: AuthSubject | undefined, strict: boolean) => {
    const atoms = atomsResolvingBy(() => Effect.never);
    const initialValues = seededAllow(atoms);
    const ui = (subject: AuthSubject | undefined, withGate: boolean) => {
      const provider = (
        <QadiProvider atoms={atoms} subject={subject} initialValues={initialValues}>
          {withGate ? gate : null}
        </QadiProvider>
      );
      return strict ? <StrictMode>{provider}</StrictMode> : provider;
    };

    const { rerender } = render(ui(reader, true));
    await settle();
    if (strict) expect(screen.getAllByText("allowed")).toHaveLength(1);
    else expect(screen.getByText("allowed")).toBeDefined();

    rerender(ui(reader, false));
    await settle();
    await turn(20);
    rerender(ui(between, false));
    await settle();
    rerender(ui(reader, false));
    await settle();
    rerender(ui(reader, true));
    await settle();

    expect(screen.queryByText("allowed")).toBeNull();
    expect(screen.getByText("pending")).toBeDefined();
  };

  it("a provider whose subject changes to another and back while no gate is mounted never shows the seed's allow again", () =>
    changedWhileNoGateIsMounted(another, false));

  it("a provider whose subject signs out and returns while no gate is mounted never shows the seed again", () =>
    changedWhileNoGateIsMounted(undefined, false));

  it("under StrictMode, a provider whose subject changes to another and back while no gate is mounted never shows the seed again", () =>
    changedWhileNoGateIsMounted(another, true));
});
