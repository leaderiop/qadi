import {
  AttributeResolver,
  EvaluationIdLive,
  eq,
  gte,
  literal,
  hasAttribute,
  hasPermission,
  hasResourceAttribute,
  Allow,
  hasRole,
  decisionCacheLayer,
  makeSubject,
  makeSubjectId,
  obligation,
  obliged,
  permission,
  subjectId,
  portsLayer,
  scriptedPort,
  PortReply,
  attributeResolverPort,
} from "@qadi/core";
import type { AttributeResolveError } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { Suspense } from "react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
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
  useInvalidate,
  usePolicies,
  useProjected,
} from "../src/index.ts";
import { DecisionOutcome, currentDecision, outcomeOf } from "@qadi/core";

const canRead = hasPermission(permission("doc", "read"));
const isAdmin = hasRole("admin");
const needsClearance = hasAttribute("clearance", gte(1));

/**
 * A wider real-time budget than `waitFor`'s 1000ms default, for the one
 * assertion in this file (`useDecisionSuspense`'s "stays suspended…" test)
 * that observed a genuine CI-only timeout under a busy shared runner rather
 * than a wrong result — see that test's own comment.
 */
const GENEROUS_TIMEOUT = 5000;

const working = makeQadiAtoms(
  Layer.mergeAll(
    portsLayer({
      AttributeResolver: Layer.succeed(AttributeResolver, { resolve: () => Effect.succeed(undefined) }),
    }),
    EvaluationIdLive,
  ),
);

/** A context whose attribute lookups always fail. */
const broken = makeQadiAtoms(
  Layer.mergeAll(
    portsLayer({
      AttributeResolver: scriptedPort(attributeResolverPort, () => PortReply.fail("backend down")).layer,
    }),
    EvaluationIdLive,
  ),
);

const reader = makeSubject({ id: "u1", permissions: ["doc:read"] });

afterEach(() => {
  document.body.innerHTML = "";
});

describe("useDecision", () => {
  const Probe = () => {
    const result = useDecision(needsClearance);
    if (AsyncResult.isInitial(result)) return <span>pending</span>;
    if (AsyncResult.isFailure(result)) return <span>errored</span>;
    return <span>{`allowed=${result.value._tag === "Allow"}`}</span>;
  };

  it("surfaces an evaluation failure as a failure, not a denial", async () => {
    // A broken attribute backend must stay distinguishable from "not
    // permitted", otherwise an outage sends an engineer to audit permissions.
    render(
      <QadiProvider atoms={broken} subject={reader}>
        <Probe />
      </QadiProvider>,
    );
    await waitFor(() => expect(screen.getByText("errored")).toBeDefined());
  });

  it("reports a plain denial as a decision", async () => {
    render(
      <QadiProvider atoms={working} subject={reader}>
        <Probe />
      </QadiProvider>,
    );
    await waitFor(() => expect(screen.getByText("allowed=false")).toBeDefined());
  });

  it("stops reporting a decision when the subject becomes unavailable", async () => {
    // Logging out must not leave the previous allow on screen. The raw result
    // still carries it — that is what `waiting` means — so the assertion is on
    // `currentDecision`, which is the value every consumer here reads.
    const Decided = () => {
      const decision = currentDecision(useDecision(canRead));
      return <span>{decision?._tag ?? "pending"}</span>;
    };

    const { rerender } = render(
      <QadiProvider atoms={working} subject={reader}>
        <Decided />
      </QadiProvider>,
    );
    await waitFor(() => expect(screen.getByText("Allow")).toBeDefined());

    rerender(
      <QadiProvider atoms={working} subject={undefined}>
        <Decided />
      </QadiProvider>,
    );
    await waitFor(() => expect(screen.getByText("pending")).toBeDefined());
  });

  it("evaluates against a resource when one is given", async () => {
    // "the resource's owner is me" — a relational rule expressed with a ref.
    const ownsIt = hasResourceAttribute("owner", eq(subjectId()));
    const Probe2 = ({ owner }: { readonly owner: string }) => {
      const result = useDecision(ownsIt, { owner });
      return <span>{AsyncResult.isSuccess(result) ? result.value._tag : "pending"}</span>;
    };

    render(
      <QadiProvider atoms={working} subject={makeSubject({ id: "u1" })}>
        <Probe2 owner="u1" />
      </QadiProvider>,
    );
    await waitFor(() => expect(screen.getByText("Allow")).toBeDefined());
  });
});

describe("usePolicies", () => {
  const POLICIES = { read: canRead, admin: isAdmin };

  const Probe = () => {
    const results = usePolicies(POLICIES);
    const state = (key: string) => {
      const result = results[key];
      if (result === undefined || AsyncResult.isInitial(result)) return "?";
      return String(AsyncResult.isSuccess(result) && result.value._tag === "Allow");
    };
    return <span>{`read=${state("read")} admin=${state("admin")}`}</span>;
  };

  it("evaluates every named policy", async () => {
    render(
      <QadiProvider atoms={working} subject={reader}>
        <Probe />
      </QadiProvider>,
    );
    await waitFor(() => expect(screen.getByText("read=true admin=false")).toBeDefined());
  });

  it("stays pending while the subject is loading", () => {
    render(
      <QadiProvider atoms={working} subject={undefined}>
        <Probe />
      </QadiProvider>,
    );
    expect(screen.getByText("read=? admin=?")).toBeDefined();
  });

  it("shares its combined atom across components asking an equal but independently built policy set", async () => {
    // The combined atom used to be `Atom.make` inside a `useMemo` keyed on
    // `[atoms, policies]` — identity-keyed, so two components each building
    // their own structurally-equal `policies` record got two separate combined
    // atoms, defeating the structural family keying every other read path in
    // this package relies on (AGENTS.md §13). Proven here through the
    // registry's own referential-stability contract: reads of the same atom
    // return the same cached value reference, so two components sharing one
    // underlying atom must observe `Object.is`-equal results, not merely
    // deep-equal ones.
    let seenA: unknown;
    let seenB: unknown;

    const ProbeA = () => {
      seenA = usePolicies({ read: canRead, admin: isAdmin });
      return null;
    };
    const ProbeB = () => {
      seenB = usePolicies({ read: canRead, admin: isAdmin });
      return null;
    };

    render(
      <QadiProvider atoms={working} subject={reader}>
        <ProbeA />
        <ProbeB />
      </QadiProvider>,
    );

    await waitFor(() => expect(seenA).toBeDefined());
    expect(seenB).toBe(seenA);
  });
});

describe("useProjected", () => {
  const RECORD = { title: "Q3", salary: 120_000 };
  const titleOnly = hasPermission(permission("doc", "read"), { fields: ["title"] });

  const Probe = () => {
    const visible = useProjected(titleOnly, RECORD);
    return <span>{`fields=${Object.keys(visible).sort().join(",") || "none"}`}</span>;
  };

  it("narrows the record to the fields the policy exposes", async () => {
    render(
      <QadiProvider atoms={working} subject={reader}>
        <Probe />
      </QadiProvider>,
    );
    await waitFor(() => expect(screen.getByText("fields=title")).toBeDefined());
  });

  it("exposes nothing when the policy denies", async () => {
    render(
      <QadiProvider atoms={working} subject={makeSubject({ id: "u9" })}>
        <Probe />
      </QadiProvider>,
    );
    await waitFor(() => expect(screen.getByText("fields=none")).toBeDefined());
  });

  it("exposes nothing for an allow carrying a binding obligation (D-13b)", async () => {
    const Owed = () => {
      const visible = useProjected(obliged(obligation("audit"), titleOnly), RECORD);
      return <span>{`fields=${Object.keys(visible).sort().join(",") || "none"}`}</span>;
    };
    render(
      <QadiProvider atoms={working} subject={reader}>
        <Owed />
      </QadiProvider>,
    );
    await waitFor(() => expect(screen.getByText("fields=none")).toBeDefined());
    // Settled, not pending: an allow that is not shown must not flip to its fields afterwards.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.getByText("fields=none")).toBeDefined();
  });

  it("still narrows to the fields for an allow carrying only an advisory obligation", async () => {
    const Advised = () => {
      const visible = useProjected(obliged(obligation("note", {}, { advisory: true }), titleOnly), RECORD);
      return <span>{`fields=${Object.keys(visible).sort().join(",") || "none"}`}</span>;
    };
    render(
      <QadiProvider atoms={working} subject={reader}>
        <Advised />
      </QadiProvider>,
    );
    await waitFor(() => expect(screen.getByText("fields=title")).toBeDefined());
  });

  it("exposes nothing while the decision is still pending", () => {
    // No subject yet, so `useDecision` has nothing to resolve — `currentDecision`
    // reads `undefined` and `useProjected` must not call `project` on it.
    render(
      <QadiProvider atoms={working} subject={undefined}>
        <Probe />
      </QadiProvider>,
    );
    expect(screen.getByText("fields=none")).toBeDefined();
  });
});

describe("an allow carrying an obligation, read by useCan, Can and Cannot (D-13c)", () => {
  const owing = obliged(obligation("audit"), canRead);
  const advisory = obliged(obligation("note", {}, { advisory: true }), canRead);

  const Hook = ({ policy }: { readonly policy: typeof canRead }) => <span>{`can=${String(useCan(policy))}`}</span>;

  const mount = (ui: ReactNode) =>
    render(
      <QadiProvider atoms={working} subject={reader}>
        {ui}
      </QadiProvider>,
    );

  /** The decision has settled once the plain policy reads allowed; the obligated one shares its evaluation cost. */
  const settled = async () => {
    await waitFor(() => expect(screen.getAllByText("can=true").length).toBeGreaterThan(0));
    await new Promise((resolve) => setTimeout(resolve, 50));
  };

  it("useCan is false for a binding obligation and true for an advisory-only one", async () => {
    mount(
      <>
        <Hook policy={canRead} />
        <span data-testid="owing">
          <Hook policy={owing} />
        </span>
        <span data-testid="advisory">
          <Hook policy={advisory} />
        </span>
      </>,
    );
    await settled();
    expect(screen.getByTestId("owing").textContent).toBe("can=false");
    expect(screen.getByTestId("advisory").textContent).toBe("can=true");
  });

  it("Can renders its fallback and not its children for a binding obligation", async () => {
    mount(
      <>
        <Hook policy={canRead} />
        <Can policy={owing} fallback={<span>refused</span>}>
          <span>shown</span>
        </Can>
        <Can policy={advisory} fallback={<span>refused-advisory</span>}>
          <span>shown-advisory</span>
        </Can>
      </>,
    );
    await settled();
    expect(screen.queryByText("shown")).toBeNull();
    expect(screen.getByText("refused")).toBeDefined();
    expect(screen.getByText("shown-advisory")).toBeDefined();
  });

  it("Can renders nothing for a binding obligation when its fallback asks for a denial", async () => {
    mount(
      <>
        <Hook policy={canRead} />
        <span data-testid="out">
          <Can policy={owing} fallback={() => <span>denied-fn</span>}>
            <span>shown</span>
          </Can>
        </span>
      </>,
    );
    await settled();
    expect(screen.getByTestId("out").textContent).toBe("");
  });

  it("Cannot renders nothing for an allow, a binding obligation included", async () => {
    mount(
      <>
        <Hook policy={canRead} />
        <span data-testid="out">
          <Cannot policy={owing}>
            <span>nope</span>
          </Cannot>
        </span>
      </>,
    );
    await settled();
    expect(screen.getByTestId("out").textContent).toBe("");
  });
});

describe("useDecisionSuspense", () => {
  const Probe = () => <span>{`decided:${useDecisionSuspense(canRead)._tag}`}</span>;

  it("suspends until the decision is known, then renders it", async () => {
    render(
      <QadiProvider atoms={working} subject={reader}>
        <Suspense fallback={<span>suspended</span>}>
          <Probe />
        </Suspense>
      </QadiProvider>,
    );
    await waitFor(() => expect(screen.getByText("decided:Allow")).toBeDefined());
  });

  it("evaluates against a resource when one is given", async () => {
    const ownsIt = hasResourceAttribute("owner", eq(subjectId()));
    const WithResource = () => (
      <span>{`decided:${useDecisionSuspense(ownsIt, { owner: "u1" })._tag}`}</span>
    );

    render(
      <QadiProvider atoms={working} subject={makeSubject({ id: "u1" })}>
        <Suspense fallback={<span>suspended</span>}>
          <WithResource />
        </Suspense>
      </QadiProvider>,
    );
    await waitFor(() => expect(screen.getByText("decided:Allow")).toBeDefined());
  });

  it(
    "stays suspended through an intermediate still-pending notification",
    async () => {
      // A resolver held open under the test's own control, rather than a real
      // timer, gives the registry a deterministic gap between "evaluation
      // started" and "evaluation resolved" — a real-clock delay hit this same
      // branch in isolation but was flaky under full-suite load, since it raced
      // wall-clock time against `waitFor`'s polling instead of an explicit
      // handoff. This exercises `settled`'s "still Initial/waiting, keep
      // waiting" branch, not just its "done" one, without timing dependence.
      //
      // The handoff itself is still deterministic — `resolveAttribute` only
      // becomes callable once the fiber has actually started, and resolving it
      // is the only thing that can make "decided:Allow" appear — but observing
      // that outcome still means `waitFor` polling real wall-clock time for the
      // Promise resolution to propagate through the Effect fiber, the atom, and
      // a React commit. `waitFor`'s 1000ms default was tight enough that a busy
      // CI runner (mutation testing and both Node matrix legs sharing one host)
      // once missed it — a genuine timeout under contention, not a wrong
      // result: the DOM read "suspended" a moment too early, never anything
      // else. `GENEROUS_TIMEOUT` below gives the same deterministic assertion
      // more real time to land without weakening what it checks.
      let resolveAttribute: (() => void) | undefined;
      const controlled = makeQadiAtoms(
        Layer.mergeAll(
          portsLayer({
            AttributeResolver: Layer.succeed(AttributeResolver, {
              resolve: () =>
                Effect.promise(
                  () =>
                    new Promise<number>((resolve) => {
                      resolveAttribute = () => resolve(1);
                    }),
                ),
            }),
          }),
          EvaluationIdLive,
        ),
      );
      const SlowProbe = () => (
        <span>{`decided:${useDecisionSuspense(needsClearance)._tag}`}</span>
      );

      render(
        <QadiProvider atoms={controlled} subject={reader}>
          <Suspense fallback={<span>suspended</span>}>
            <SlowProbe />
          </Suspense>
        </QadiProvider>,
      );
      await waitFor(() => expect(resolveAttribute).toBeDefined(), {
        timeout: GENEROUS_TIMEOUT,
      });
      expect(screen.getByText("suspended")).toBeDefined();

      act(() => resolveAttribute?.());
      await waitFor(() => expect(screen.getByText("decided:Allow")).toBeDefined(), {
        timeout: GENEROUS_TIMEOUT,
      });
    },
    // This test's own timeout, not just `waitFor`'s, needs raising: Vitest's
    // default per-test timeout (5000ms) was never widened when `GENEROUS_TIMEOUT`
    // was introduced, and the two `waitFor` calls above run sequentially, each
    // budgeted up to `GENEROUS_TIMEOUT` on its own. So the test could — and, a
    // second time, did — hit its own 5000ms ceiling ("Test timed out in 5000ms",
    // Vitest's message, not testing-library's "Timed out in waitFor") before
    // either `waitFor` call got to use the budget it was already claiming to
    // have. Sizing the test's own timeout past what both polls could need in
    // the worst case is what actually makes `GENEROUS_TIMEOUT` generous.
    GENEROUS_TIMEOUT * 2 + 5000,
  );
});

describe("useInvalidate", () => {
  it("re-evaluates mounted decisions on demand", async () => {
    // The subject object never changes here. Only the resolver's answer does —
    // exactly what happens when a grant is edited by someone else.
    let clearance = 0;
    const shifting = makeQadiAtoms(
      Layer.mergeAll(
        portsLayer({
          AttributeResolver: Layer.succeed(AttributeResolver, { resolve: () => Effect.sync(() => clearance) }),
        }),
        EvaluationIdLive,
      ),
    );

    const Probe = () => {
      const result = useDecision(needsClearance);
      const invalidate = useInvalidate();
      return (
        <button type="button" onClick={invalidate}>
          {AsyncResult.isSuccess(result) ? result.value._tag : "pending"}
        </button>
      );
    };

    render(
      <QadiProvider atoms={shifting} subject={reader}>
        <Probe />
      </QadiProvider>,
    );
    await waitFor(() => expect(screen.getByText("Deny")).toBeDefined());

    clearance = 5;
    act(() => screen.getByRole("button").click());
    await waitFor(() => expect(screen.getByText("Allow")).toBeDefined());
  });
});

/**
 * The seam a browser actually reads through.
 *
 * `Hydration.test.ts` drives the same questions against a registry with
 * `registry.mount`, and every case there passes — including an asynchronous
 * re-check. These go through `QadiProvider` and `useDecision` instead, which is
 * what an application does, and it is the difference that matters: a mounted
 * atom and a subscribed one are not kept alive by the same mechanism.
 *
 * Both cases below were found by driving a Next.js application and neither had a
 * reproduction small enough to debug until now.
 */
describe("through a provider, as an application reads it", () => {
  const standing = hasAttribute("standing", eq(literal("good")));

  /** Answers on a later turn, the way a resolver over HTTP does. */
  const slow = (read: () => string) =>
    Layer.succeed(AttributeResolver, {
      resolve: (_id, attribute) =>
        Effect.flatMap(
          Effect.sleep("1 millis"),
          () => Effect.succeed(attribute === "standing" ? read() : undefined),
        ),
    });

  const Verdict = () => {
    const result = useDecision(standing);
    const decision = currentDecision(result);
    const invalidate = useInvalidate();
    return (
      <button type="button" data-testid="verdict" onClick={invalidate}>
        {decision === undefined ? "none" : decision._tag}
      </button>
    );
  };

  it("re-evaluates when invalidated, so a changed attribute is picked up", async () => {
    let answer = "good";
    let calls = 0;
    const atoms = makeQadiAtoms(
      Layer.mergeAll(
        portsLayer({
          AttributeResolver: slow(() => {
            calls += 1;
            return answer;
          }),
        }),
        EvaluationIdLive,
        // The one thing an application layer has that the cases above do not.
        decisionCacheLayer(),
      ),
    );

    render(
      <QadiProvider atoms={atoms} subject={reader}>
        <Verdict />
      </QadiProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("verdict").textContent).toBe("Allow"));
    const before = calls;

    answer = "suspended";
    act(() => {
      screen.getByTestId("verdict").click();
    });

    // The whole point of the button: ask again, and notice. A condition poll,
    // not a fixed sleep racing the resolver's own real `Effect.sleep("1
    // millis")` — TestClock cannot reach this real-timer resolver, so the
    // headroom a fixed wait needs is a guess; `waitFor` polls until the count
    // actually moves instead.
    await waitFor(() => expect(calls).toBeGreaterThan(before));
    await waitFor(() => expect(screen.getByTestId("verdict").textContent).toBe("Deny"));
  });

  it("<Can> shows pending during a re-check, not the stale Allowed verdict (ticket 144)", async () => {
    // `outcomeOf`'s `Rechecking`, which `<Can>` renders as `pending`, is the
    // ADR-QD-017 rule at the component layer: a decision being re-checked is
    // not yet an answer, whichever answer it held before. This drives that
    // exact path through `<Can>` rather than through the atom graph directly.
    //
    // The resolver is held open by hand rather than timed, so the "waiting"
    // window is deterministic: `waitFor`'s real-time polling could otherwise
    // step over a re-check that settles in a millisecond, as it does with
    // `slow` above, and observe only the before and after.
    let release: ((value: string) => void) | undefined;
    const controlled = Layer.succeed(AttributeResolver, {
      resolve: (_id: unknown, attribute: string) =>
        attribute === "standing"
          ? Effect.promise(
              () => new Promise<string | undefined>((resolve) => (release = resolve)),
            )
          : Effect.succeed(undefined),
    });

    const atoms = makeQadiAtoms(
      Layer.mergeAll(
        portsLayer({ AttributeResolver: controlled }),
        EvaluationIdLive,
        decisionCacheLayer(),
      ),
    );

    const Invalidate = () => {
      const invalidate = useInvalidate();
      return <button type="button" data-testid="invalidate" onClick={invalidate} />;
    };

    render(
      <QadiProvider atoms={atoms} subject={reader}>
        <Can policy={standing} pending={<span>pending</span>} fallback={<span>denied</span>}>
          <span>allowed</span>
        </Can>
        <Invalidate />
      </QadiProvider>,
    );

    await waitFor(() => expect(release).toBeDefined());
    act(() => release?.("good"));
    await waitFor(() => expect(screen.getByText("allowed")).toBeDefined());

    // Reset the capture so the assertions below observe the RE-CHECK's own
    // resolver being registered, not the spent one from the initial decision.
    release = undefined;
    act(() => {
      screen.getByTestId("invalidate").click();
    });

    // The re-check is genuinely in flight — the resolver has not been released
    // yet — and this is the moment the stale "allowed" verdict must NOT still
    // be on screen.
    await waitFor(() => expect(screen.getByText("pending")).toBeDefined());
    expect(screen.queryByText("allowed")).toBeNull();

    await waitFor(() => expect(release).toBeDefined());
    act(() => release?.("suspended"));
    await waitFor(() => expect(screen.getByText("denied")).toBeDefined());
  });

  it("REPORTS a seeded allow this client denies, asynchronously", async () => {
    // `/edge/divergent`, reduced: the server said `good`, and by the time this
    // client asks it is `suspended`. `Hydration.test.ts` proves the same thing
    // through `registry.mount`; this is the seam an application reads through.
    const seen: Array<{ readonly seeded: string; readonly decided: string }> = [];
    const atoms = makeQadiAtoms(
      Layer.mergeAll(
        portsLayer({ AttributeResolver: slow(() => "suspended") }),
        EvaluationIdLive,
        decisionCacheLayer(),
      ),
      {
        onHydrationMismatch: (m) => seen.push({ seeded: m.seeded._tag, decided: m.decided._tag }),
      },
    );

    const payload = dehydrateDecisions([{
      policy: standing,
      decision: new Allow({
        evaluationId: "server-1",
        subjectId: makeSubjectId("u1"),
        durationMillis: 1,
        trace: { policyTag: "HasAttribute", allowed: true, children: [], obligations: [] },
      }),
    }]);

    render(
      <QadiProvider
        atoms={atoms}
        subject={reader}
        initialValues={Array.from(hydrateDecisions(atoms, payload, reader))}
      >
        <Verdict />
      </QadiProvider>,
    );

    // The client's own answer is what is in effect (INV-QD-028) …
    await waitFor(() => expect(screen.getByTestId("verdict").textContent).toBe("Deny"));
    // … and the disagreement is announced exactly once (BEH-QD-152).
    expect(seen).toEqual([{ seeded: "SeededAllow", decided: "Deny" }]);
  });
});

/**
 * The guide's "read the whole decision" example (`react-integration.md` §5, and
 * the website's `hooks.md`), driven through the states a re-check passes through.
 *
 * Both documents are compiled by a merge gate, which proves the example calls
 * real signatures and nothing about what it renders. What it rendered was the
 * editor while an allow was being re-checked: `Success, waiting: true` is neither
 * `Initial` nor `Failure`, so the old ladder fell through to the previous verdict
 * (ARCH-14 C5). The component below is the one the documents now carry: it
 * reads the result once, with `outcomeOf`, and says what each outcome renders.
 */
describe("the guide's read-the-whole-decision example", () => {
  const canEditDoc = hasAttribute("standing", eq(literal("good")));

  /** What the resolver answers with, once released: a value, or an outage. */
  type Answer = Effect.Effect<string | undefined, AttributeResolveError>;

  const controlledAtoms = () => {
    const parked: { release: ((answer: Answer) => void) | undefined } = { release: undefined };
    const atoms = makeQadiAtoms(
      Layer.mergeAll(
        portsLayer({
          AttributeResolver: Layer.succeed(AttributeResolver, {
            resolve: (_id: unknown, attribute: string) =>
              attribute === "standing"
                ? Effect.flatten(
                    Effect.promise(
                      () => new Promise<Answer>((resolve) => (parked.release = resolve)),
                    ),
                  )
                : Effect.succeed(undefined),
          }),
        }),
        EvaluationIdLive,
        decisionCacheLayer(),
      ),
    );
    /** Answers the parked lookup, then forgets it so the next one can be awaited. */
    const answer = async (value: Answer) => {
      await waitFor(() => expect(parked.release).toBeDefined());
      const release = parked.release;
      parked.release = undefined;
      act(() => release?.(value));
    };
    return { atoms, answer };
  };

  const Editor = () => <textarea data-testid="editor" />;

  const EditPanel = () =>
    DecisionOutcome.$match(outcomeOf(useDecision(canEditDoc)), {
      Pending: () => <span>Checking…</span>,
      // A re-check carries no verdict: the result still holds the old answer,
      // and `outcomeOf` gives it nowhere to go.
      Rechecking: () => <span>Checking…</span>,
      // A failure is not a denial. An unreachable attribute store means we do not
      // know, and saying "you may not" would send the user — and whoever they
      // complain to — after the wrong problem entirely.
      Failed: () => <span>Could not check your permissions. Try again.</span>,
      // An evaluated or a server-seeded allow; `isSeeded` tells them apart.
      Allowed: () => <Editor />,
      Denied: () => <span>Read only</span>,
    });

  const Invalidate = () => {
    const invalidate = useInvalidate();
    return <button type="button" data-testid="invalidate" onClick={invalidate} />;
  };

  const mount = (atoms: ReturnType<typeof makeQadiAtoms>) =>
    render(
      <QadiProvider atoms={atoms} subject={reader}>
        <EditPanel />
        <Invalidate />
      </QadiProvider>,
    );

  const invalidate = () =>
    act(() => {
      screen.getByTestId("invalidate").click();
    });

  it("does not show the editor while an allow is being re-checked (ADR-QD-017)", async () => {
    const { atoms, answer } = controlledAtoms();
    mount(atoms);

    await answer(Effect.succeed("good"));
    await waitFor(() => expect(screen.getByTestId("editor")).toBeDefined());

    invalidate();
    // The re-check is parked: the previous allow is still in the result, marked
    // `waiting`, and it is not an answer.
    await waitFor(() => expect(screen.getByText("Checking…")).toBeDefined());
    expect(screen.queryByTestId("editor")).toBeNull();

    await answer(Effect.succeed("suspended"));
    await waitFor(() => expect(screen.getByText("Read only")).toBeDefined());
    expect(screen.queryByTestId("editor")).toBeNull();
  });

  it("shows 'could not check', never the editor, when a re-check after an allow fails", async () => {
    const { atoms, answer } = controlledAtoms();
    mount(atoms);

    await answer(Effect.succeed("good"));
    await waitFor(() => expect(screen.getByTestId("editor")).toBeDefined());

    invalidate();
    await waitFor(() => expect(screen.getByText("Checking…")).toBeDefined());
    expect(screen.queryByTestId("editor")).toBeNull();

    // `Failure` with the old allow kept as its `previousSuccess`, and not waiting.
    await answer(Effect.fail(attributeResolverPort.failure([makeSubjectId("u"), "standing"], "down")));
    await waitFor(() =>
      expect(screen.getByText("Could not check your permissions. Try again.")).toBeDefined(),
    );
    expect(screen.queryByTestId("editor")).toBeNull();

    // And a re-check after that failure is checking again, not still failed.
    invalidate();
    await waitFor(() => expect(screen.getByText("Checking…")).toBeDefined());
    expect(screen.queryByTestId("editor")).toBeNull();

    await answer(Effect.succeed("good"));
    await waitFor(() => expect(screen.getByTestId("editor")).toBeDefined());
  });
});
