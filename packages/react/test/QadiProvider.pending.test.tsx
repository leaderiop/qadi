/**
 * No surface shows an outcome computed for a subject the provider no longer has.
 *
 * The provider writes a changed subject in its own effect, after commit (ticket 34
 * reverted the render-phase write), and a child's effect runs before it. A child
 * that mounts in the render that changes the subject therefore reads the previous
 * subject's answer from the registry and can act on it in its own `useEffect`. Each
 * row below reads what that child logged, in an effect with no dependency list, so
 * every committed render is seen. The steps wait real turns with `settle()` because
 * the registry's work is real macrotasks no test clock controls.
 */
import {
  Allow,
  AttributeResolver,
  EvaluationIdLive,
  EvaluationServicesNone,
  PortReply,
  attributeResolverPort,
  eq,
  hasAttribute,
  hasPermission,
  literal,
  makeSubject,
  makeSubjectId,
  permission,
  portsLayer,
  scriptedPort,
} from "@qadi/core";
import type { AuthSubject } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { Activity, StrictMode, Suspense, startTransition, useEffect, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  Can,
  Cannot,
  QadiProvider,
  dehydrateDecisions,
  hydrateDecisions,
  makeQadiAtoms,
  useCan,
  useDecision,
  useDecisionSuspense,
  usePolicies,
  useProjected,
  useQuestions,
} from "../src/index.ts";
import type { QadiAtoms } from "../src/index.ts";
import type { DecisionResult } from "@qadi/core";
import { outcomeOf } from "@qadi/core";
import { settle } from "./support/settle.ts";

const canRead = hasPermission(permission("doc", "read"));
const standing = hasAttribute("standing", eq(literal("good")));
const needsClearance = hasAttribute("clearance", eq(literal(1)));
const reader: AuthSubject = makeSubject({ id: "u1", permissions: ["doc:read"] });
const nobody: AuthSubject = makeSubject({ id: "u2" });
// The same id as `reader`, its grant gone: the answers change though the id does not.
const readerWithoutGrant: AuthSubject = makeSubject({ id: "u1" });
const item = { title: "t" };

const turn = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** Pushes `value` after every committed render of the caller: the child acting on what it read. */
const useLogged = <A,>(log: Array<A>, value: A): void => {
  useEffect(() => {
    log.push(value);
  });
};

/** Pushes its label when it mounts, or when its label changes. */
const Mark = ({ log, label }: { readonly log: Array<string>; readonly label: string }) => {
  useEffect(() => {
    log.push(label);
  }, [log, label]);
  return <span>{label}</span>;
};

const tagOf = (result: DecisionResult | undefined): string =>
  result === undefined ? "missing" : outcomeOf(result)._tag;

const CanLog = ({ log }: { readonly log: Array<boolean> }) => {
  useLogged(log, useCan(canRead));
  return null;
};

const DecisionLog = ({
  log,
  policy,
}: {
  readonly log: Array<string>;
  readonly policy: typeof canRead;
}) => {
  useLogged(log, outcomeOf(useDecision(policy))._tag);
  return null;
};

const ProjectedLog = ({ log }: { readonly log: Array<number> }) => {
  useLogged(log, Object.keys(useProjected(canRead, item)).length);
  return null;
};

const PoliciesLog = ({ log }: { readonly log: Array<string> }) => {
  useLogged(log, tagOf(usePolicies({ read: canRead }).read));
  return null;
};

const QuestionsLog = ({ log }: { readonly log: Array<string> }) => {
  useLogged(log, tagOf(useQuestions({ read: { policy: canRead } }).read));
  return null;
};

/** The provider over `atoms`, for a row that sets nothing else on it. */
const plain =
  (atoms: QadiAtoms) =>
  (subject: AuthSubject | undefined, kids: ReactNode): ReactElement => (
    <QadiProvider atoms={atoms} subject={subject}>
      {kids}
    </QadiProvider>
  );

/**
 * Mounts the provider with `from` and no child, then renders `to` with `child` in the
 * one render that changes the subject, and waits for the registry to settle.
 */
const changeSubject = async (
  ui: (subject: AuthSubject | undefined, kids: ReactNode) => ReactElement,
  from: AuthSubject | undefined,
  to: AuthSubject | undefined,
  child: ReactNode,
  strict = false,
): Promise<void> => {
  const wrap = (element: ReactElement): ReactElement =>
    strict ? <StrictMode>{element}</StrictMode> : element;
  const view = render(wrap(ui(from, null)));
  await settle();
  view.rerender(wrap(ui(to, child)));
  await settle();
};

/** An atom set whose attribute resolver answers by `resolve`, with a seed hydrated for `reader`. */
const seededAtoms = (resolve: () => Effect.Effect<unknown>) => {
  const atoms = makeQadiAtoms(
    Layer.merge(
      Layer.merge(EvaluationServicesNone, Layer.succeed(AttributeResolver, { resolve })),
      EvaluationIdLive,
    ),
    { onHydrationMismatch: () => {} },
  );
  const serverAllow = new Allow({
    evaluationId: "eval-allow",
    subjectId: makeSubjectId("u1"),
    durationMillis: 2,
    trace: { policyTag: "HasAttribute", allowed: true, children: [], obligations: [] },
  });
  const initialValues = hydrateDecisions(
    atoms,
    dehydrateDecisions([{ policy: standing, decision: serverAllow }]),
    reader,
  );
  return { atoms, initialValues };
};

describe("every surface reads Rechecking while a subject change is pending (ADR-QD-218)", () => {
  it("W1 useCan never reads the previous subject's allow", async () => {
    const log: Array<boolean> = [];
    await changeSubject(plain(makeQadiAtoms(EvaluationServicesNone)), reader, nobody, <CanLog log={log} />);

    expect(log).not.toContain(true);
    expect(log.at(-1)).toBe(false);
  });

  it("W2 <Can> never renders its children for the previous subject", async () => {
    const log: Array<string> = [];
    await changeSubject(
      plain(makeQadiAtoms(EvaluationServicesNone)),
      reader,
      nobody,
      <Can
        policy={canRead}
        pending={<Mark log={log} label="pending" />}
        fallback={<Mark log={log} label="denied" />}
      >
        <Mark log={log} label="allowed" />
      </Can>,
    );

    expect(log).not.toContain("allowed");
    expect(log.at(-1)).toBe("denied");
  });

  it("W3 <Cannot> never renders its children for the previous subject's denial", async () => {
    const log: Array<string> = [];
    await changeSubject(
      plain(makeQadiAtoms(EvaluationServicesNone)),
      nobody,
      reader,
      <Cannot policy={canRead} pending={<Mark log={log} label="pending" />}>
        <Mark log={log} label="refused" />
      </Cannot>,
    );

    expect(log).not.toContain("refused");
  });

  it("W4 useDecision read through outcomeOf is never Allowed for the previous subject", async () => {
    const log: Array<string> = [];
    await changeSubject(
      plain(makeQadiAtoms(EvaluationServicesNone)),
      reader,
      nobody,
      <DecisionLog log={log} policy={canRead} />,
    );

    expect(log).not.toContain("Allowed");
    expect(log.at(-1)).toBe("Denied");
  });

  it("W5 useProjected projects nothing for the previous subject", async () => {
    const control: Array<number> = [];
    const mounted = render(
      <QadiProvider atoms={makeQadiAtoms(EvaluationServicesNone)} subject={reader}>
        <ProjectedLog log={control} />
      </QadiProvider>,
    );
    await settle();
    expect(control.at(-1)).toBe(1);
    mounted.unmount();
    cleanup();

    const log: Array<number> = [];
    await changeSubject(plain(makeQadiAtoms(EvaluationServicesNone)), reader, nobody, <ProjectedLog log={log} />);

    expect(log.filter((keys) => keys > 0)).toEqual([]);
    expect(log.at(-1)).toBe(0);
  });

  it("W6 usePolicies is never Allowed for the previous subject", async () => {
    const log: Array<string> = [];
    await changeSubject(plain(makeQadiAtoms(EvaluationServicesNone)), reader, nobody, <PoliciesLog log={log} />);

    expect(log).not.toContain("Allowed");
    expect(log.at(-1)).toBe("Denied");
  });

  it("W7 useQuestions is never Allowed for the previous subject", async () => {
    const log: Array<string> = [];
    await changeSubject(plain(makeQadiAtoms(EvaluationServicesNone)), reader, nobody, <QuestionsLog log={log} />);

    expect(log).not.toContain("Allowed");
    expect(log.at(-1)).toBe("Denied");
  });

  it("W8 the gate registry never records Allowed for the previous subject", async () => {
    const atoms = makeQadiAtoms(EvaluationServicesNone);
    const ui = (subject: AuthSubject | undefined, kids: ReactNode) => (
      <QadiProvider atoms={atoms} subject={subject} instrument>
        {kids}
      </QadiProvider>
    );
    const view = render(ui(reader, null));
    await settle();

    const states: Array<string> = [];
    const stop = atoms.gates.subscribe(() => {
      for (const one of atoms.gates.instances()) states.push(one.state);
    });
    view.rerender(
      ui(
        nobody,
        <Can policy={canRead} pending="pending" fallback="denied">
          allowed
        </Can>,
      ),
    );
    await settle();
    stop();

    expect(states).not.toContain("Allowed");
    expect(states.at(-1)).toBe("Denied");
  });

  it("W9 a failure for the previous subject reads Rechecking first, never Failed", async () => {
    const atoms = makeQadiAtoms(
      Layer.mergeAll(
        portsLayer({
          AttributeResolver: scriptedPort(attributeResolverPort, () => PortReply.fail("down")).layer,
        }),
        EvaluationIdLive,
      ),
    );
    const held: Array<string> = [];
    const log: Array<string> = [];
    // A sibling holds the question open under the first subject, so its failure is in
    // the registry when the child that mounts in the changing render reads it.
    const ui = (subject: AuthSubject | undefined, kids: ReactNode) => (
      <QadiProvider atoms={atoms} subject={subject}>
        <DecisionLog log={held} policy={needsClearance} />
        {kids}
      </QadiProvider>
    );
    const view = render(ui(reader, null));
    await settle();
    expect(held.at(-1)).toBe("Failed");

    view.rerender(ui(nobody, <DecisionLog log={log} policy={needsClearance} />));
    await settle();

    expect(log[0]).toBe("Rechecking");
    expect(log.at(-1)).toBe("Failed");
  });

  it("W10 a same-id subject whose grants changed never reads the old allow", async () => {
    const log: Array<boolean> = [];
    await changeSubject(
      plain(makeQadiAtoms(EvaluationServicesNone)),
      reader,
      readerWithoutGrant,
      <CanLog log={log} />,
    );

    expect(log).not.toContain(true);
    expect(log.at(-1)).toBe(false);
  });

  it("W11 a sign-out never reads the signed-out subject's allow", async () => {
    const log: Array<boolean> = [];
    await changeSubject(plain(makeQadiAtoms(EvaluationServicesNone)), reader, undefined, <CanLog log={log} />);

    expect(log).not.toContain(true);
  });

  it("W12 a seed hydrated for the previous subject is not shown to the next one", async () => {
    const { atoms, initialValues } = seededAtoms(() => Effect.never);
    const log: Array<string> = [];
    const ui = (subject: AuthSubject | undefined, kids: ReactNode) => (
      <QadiProvider atoms={atoms} subject={subject} initialValues={initialValues}>
        {kids}
      </QadiProvider>
    );

    await changeSubject(
      ui,
      reader,
      nobody,
      <Can policy={standing} pending={<Mark log={log} label="pending" />}>
        <Mark log={log} label="allowed" />
      </Can>,
    );

    expect(log).not.toContain("allowed");
  });

  it("W13 under StrictMode useCan never reads the previous subject's allow", async () => {
    const log: Array<boolean> = [];
    await changeSubject(
      plain(makeQadiAtoms(EvaluationServicesNone)),
      reader,
      nobody,
      <CanLog log={log} />,
      true,
    );

    expect(log).not.toContain(true);
    expect(log.at(-1)).toBe(false);
  });

  it("W14 a reveal after a change made while hidden never reads the previous subject's allow", async () => {
    const atoms = makeQadiAtoms(EvaluationServicesNone);
    const log: Array<boolean> = [];
    const ui = (mode: "visible" | "hidden", subject: AuthSubject) => (
      <Activity mode={mode}>
        <QadiProvider atoms={atoms} subject={subject}>
          <CanLog log={log} />
        </QadiProvider>
      </Activity>
    );
    const view = render(ui("visible", reader));
    await settle();
    expect(log.at(-1)).toBe(true);

    view.rerender(ui("hidden", reader));
    await settle();
    view.rerender(ui("hidden", nobody));
    await settle();
    await turn(50);
    log.length = 0;
    view.rerender(ui("visible", nobody));
    await settle();

    expect(log).not.toContain(true);
    expect(log.at(-1)).toBe(false);
  });
});

describe("a subject that did not change never reads Rechecking (ADR-QD-218)", () => {
  const equalReader = (): AuthSubject => makeSubject({ id: "u1", permissions: ["doc:read"] });

  it("K1 an equal subject rebuilt on every provider render never reads Rechecking", async () => {
    const atoms = makeQadiAtoms(EvaluationServicesNone);
    const log: Array<string> = [];
    const RenderTag = () => {
      log.push(outcomeOf(useDecision(canRead))._tag);
      return null;
    };
    const ui = () => (
      <QadiProvider atoms={atoms} subject={equalReader()}>
        <RenderTag />
      </QadiProvider>
    );
    const view = render(ui());
    await settle();
    const before = log.length;

    for (let i = 0; i < 3; i++) {
      view.rerender(ui());
      await settle();
    }

    expect(log.length).toBeGreaterThan(before);
    expect(log.slice(before)).not.toContain("Rechecking");
    expect(log.at(-1)).toBe("Allowed");
  });

  it("K2 the same rebuild re-renders no hoisted gate", async () => {
    const atoms = makeQadiAtoms(EvaluationServicesNone);
    const renders = { count: 0 };
    const Counted = () => {
      renders.count += 1;
      return <span>{outcomeOf(useDecision(canRead))._tag}</span>;
    };
    const child = <Counted />;
    const ui = () => (
      <QadiProvider atoms={atoms} subject={equalReader()}>
        {child}
      </QadiProvider>
    );
    const view = render(ui());
    await settle();
    const before = renders.count;

    for (let i = 0; i < 3; i++) {
      view.rerender(ui());
      await settle();
    }

    expect(renders.count).toBe(before);
  });

  it("K3 renderToString of a seeded subject renders the allow", () => {
    // A resolver that cannot answer inside one pass, so the seed alone renders the text.
    const { atoms, initialValues } = seededAtoms(() => Effect.delay(Effect.succeed("good"), "1 millis"));
    const html = renderToString(
      <QadiProvider atoms={atoms} subject={reader} initialValues={initialValues}>
        <Can policy={standing} pending="pending">
          allowed
        </Can>
      </QadiProvider>,
    );

    expect(html).toContain("allowed");
    expect(html).not.toContain("pending");
  });

  it("K4 renderToString of a permission check renders its verdict", () => {
    const html = renderToString(
      <QadiProvider atoms={makeQadiAtoms(EvaluationServicesNone)} subject={reader}>
        <Can policy={canRead} pending="pending">
          allowed
        </Can>
      </QadiProvider>,
    );

    expect(html).toContain("allowed");
    expect(html).not.toContain("pending");
  });
});

/** The wait for the new subject's decision, in real milliseconds. */
const BOUND = 3000;

const Verdict = ({ log }: { readonly log: Array<string> }) => {
  const tag = useDecisionSuspense(canRead)._tag;
  useLogged(log, tag);
  return <span>{`decided:${tag}`}</span>;
};

const decided = (tag: "Allow" | "Deny") =>
  waitFor(() => expect(screen.getByText(`decided:${tag}`)).toBeDefined(), { timeout: BOUND });

/**
 * The tests here wait on real time for the new subject's decision, so each carries its
 * own timeout past what two bounded waits could need, as `hooks.test.tsx` does for the
 * same reason.
 */
const TEST_TIMEOUT = BOUND * 2 + 5000;

describe("useDecisionSuspense never returns the previous subject's decision (ADR-QD-218)", () => {
  it(
    "S1 a reader already mounted under a boundary inside the provider, on a plain re-render",
    async () => {
      const atoms = makeQadiAtoms(EvaluationServicesNone);
      const log: Array<string> = [];
      const ui = (subject: AuthSubject) => (
        <QadiProvider atoms={atoms} subject={subject}>
          <Suspense fallback="suspended">
            <Verdict log={log} />
          </Suspense>
        </QadiProvider>
      );
      const view = render(ui(reader));
      await decided("Allow");
      log.length = 0;

      view.rerender(ui(nobody));
      await decided("Deny");

      expect(log).not.toContain("Allow");
    },
    TEST_TIMEOUT,
  );

  it(
    "S2 a reader mounted in the changing render, with its own boundary",
    async () => {
      const atoms = makeQadiAtoms(EvaluationServicesNone);
      const log: Array<string> = [];
      const ui = (subject: AuthSubject, kids: ReactNode) => (
        <QadiProvider atoms={atoms} subject={subject}>
          {kids}
        </QadiProvider>
      );
      const view = render(ui(reader, null));
      await settle();

      view.rerender(
        ui(
          nobody,
          <Suspense fallback="suspended">
            <Verdict log={log} />
          </Suspense>,
        ),
      );
      await decided("Deny");

      expect(log).not.toContain("Allow");
    },
    TEST_TIMEOUT,
  );

  it(
    "S3 a reader already mounted inside a revealed boundary, the change made in a transition",
    async () => {
      const atoms = makeQadiAtoms(EvaluationServicesNone);
      const log: Array<string> = [];
      const control = { set: (_subject: AuthSubject): void => {} };
      const Host = () => {
        const [subject, setSubject] = useState<AuthSubject>(reader);
        useEffect(() => {
          control.set = setSubject;
        }, []);
        return (
          <QadiProvider atoms={atoms} subject={subject}>
            <Suspense fallback="suspended">
              <Verdict log={log} />
            </Suspense>
          </QadiProvider>
        );
      };
      render(<Host />);
      await decided("Allow");
      log.length = 0;

      act(() => {
        startTransition(() => control.set(nobody));
      });
      await decided("Deny");

      expect(log).not.toContain("Allow");
    },
    TEST_TIMEOUT,
  );

  it(
    "S4 a reader under a boundary above the provider",
    async () => {
      const atoms = makeQadiAtoms(EvaluationServicesNone);
      const log: Array<string> = [];
      const ui = (subject: AuthSubject) => (
        <Suspense fallback="suspended">
          <QadiProvider atoms={atoms} subject={subject}>
            <Verdict log={log} />
          </QadiProvider>
        </Suspense>
      );
      const view = render(ui(reader));
      await decided("Allow");
      log.length = 0;

      view.rerender(ui(nobody));
      await decided("Deny");

      expect(log).not.toContain("Allow");
    },
    TEST_TIMEOUT,
  );
});

// Fails at the phase base, where the reader returned the previous subject's allow in the
// changing render; after a change to no subject it stays suspended and logs no allow.
describe("useDecisionSuspense across a sign-out (ADR-QD-218)", () => {
  it(
    "a reader never logs the previous subject's allow after the subject becomes undefined",
    async () => {
      const atoms = makeQadiAtoms(EvaluationServicesNone);
      const log: Array<string> = [];
      const ui = (subject: AuthSubject | undefined) => (
        <QadiProvider atoms={atoms} subject={subject}>
          <Suspense fallback="suspended">
            <Verdict log={log} />
          </Suspense>
        </QadiProvider>
      );
      const view = render(ui(reader));
      await decided("Allow");
      log.length = 0;

      view.rerender(ui(undefined));
      await waitFor(() => expect(screen.getByText("suspended")).toBeDefined(), {
        timeout: BOUND,
      });
      await settle();

      // React keeps the suspended content in the DOM, hidden; the fallback is what shows.
      expect(screen.getByText("suspended")).toBeDefined();
      expect(log).not.toContain("Allow");
    },
    TEST_TIMEOUT,
  );
});

describe("useDecisionSuspense reads in the runtime of the atom set it is given (ADR-QD-218)", () => {
  const atomsAnswering = (answer: string, asked: Array<string>) =>
    makeQadiAtoms(
      Layer.merge(
        Layer.merge(
          EvaluationServicesNone,
          Layer.succeed(AttributeResolver, {
            resolve: () =>
              Effect.sync(() => {
                asked.push(answer);
                return answer;
              }),
          }),
        ),
        EvaluationIdLive,
      ),
    );

  const StandingVerdict = ({ log }: { readonly log: Array<string> }) => {
    const tag = useDecisionSuspense(standing)._tag;
    useLogged(log, tag);
    return <span>{`decided:${tag}`}</span>;
  };

  it(
    "a swap of the atom set and a change of subject is answered by the new atom set's services",
    async () => {
      const askedA: Array<string> = [];
      const askedB: Array<string> = [];
      const atomsA = atomsAnswering("good", askedA);
      const atomsB = atomsAnswering("bad", askedB);
      const log: Array<string> = [];
      const ui = (atoms: QadiAtoms, subject: AuthSubject) => (
        <QadiProvider atoms={atoms} subject={subject}>
          <Suspense fallback="suspended">
            <StandingVerdict log={log} />
          </Suspense>
        </QadiProvider>
      );
      const view = render(ui(atomsA, reader));
      await decided("Allow");
      log.length = 0;

      view.rerender(ui(atomsB, nobody));
      await decided("Deny");

      expect(log).not.toContain("Allow");
      expect(askedB.length).toBeGreaterThan(0);
      expect(askedB.every((answer) => answer === "bad")).toBe(true);
    },
    TEST_TIMEOUT,
  );
});
