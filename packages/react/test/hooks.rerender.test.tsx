/**
 * Pins what `usePolicies` does across equal re-renders (ARCH-49, D-07, GATE-04).
 *
 * `usePolicies` builds a fresh `questions` record on every render. ARCH-49 asked
 * whether that re-creates its group atom or its registrations. The atom keying
 * rule (AGENTS.md section 13, BEH-QD-071) predicts it does not: the atom set's
 * `decisions` family keys structurally, so an equal record is the same atom, and
 * the gate's per-entry identity is keyed on that atom. This file pins the answer
 * either way, so a later change to how a grouped hook memoises cannot start
 * re-creating atoms or registrations unnoticed.
 *
 * The consumer builds both policies inline on every render, which is stronger
 * than hoisting them to module constants: the objects are distinct, only
 * `Equal.equals`-equal. The atom set is a spread copy of a real one whose
 * `decision` and `decisions` properties record their calls. The real atom set's
 * own grouped atom calls its closure-local `decision`, not the property, so the
 * `decision` counter sees only hook-level lookups. `gates` is carried over from
 * the real set, so the spread copy writes to the same registry.
 *
 * The `decisions` call count is deliberately not asserted. It records the
 * per-render structural lookup of a fresh record (the hash walk AGENTS.md
 * section 13 advises hoisting to avoid), which is a cost and not a re-creation.
 */
import {
  EvaluationServicesNone,
  hasPermission,
  hasRole,
  makeSubject,
  permission,
} from "@qadi/core";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { useEffect, useMemo } from "react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import type { DecisionResult } from "../src/DecisionOutcome.ts";
import { outcomeOf } from "../src/DecisionOutcome.ts";
import { usePolicies } from "../src/hooks.ts";
import { makeQadiAtoms } from "../src/QadiAtoms.ts";
import type { QadiAtoms } from "../src/QadiAtoms.ts";
import { QadiProvider } from "../src/QadiProvider.tsx";
import { GateScopeContext, useGateScope } from "../src/useGate.ts";
import { notificationsOf } from "./support/gates.ts";

const alice = makeSubject({ id: "u1", permissions: ["doc:read"] });

afterEach(() => {
  cleanup();
  document.body.innerHTML = "";
});

/** An atom set that counts the lookups hooks make through it. */
const counting = () => {
  const real = makeQadiAtoms(EvaluationServicesNone);
  const groups = new Set<object>();
  const calls = { opened: 0, grouped: 0 };
  const copy: QadiAtoms = {
    ...real,
    decision: (policy, resource) => {
      calls.opened += 1;
      return real.decision(policy, resource);
    },
    decisions: (questions) => {
      const group = real.decisions(questions);
      groups.add(group);
      calls.grouped += 1;
      return group;
    },
  };
  return { real, copy, groups, calls };
};

/** Both policies are built inline, as fresh objects, on every render. */
const Consumer = ({ tick }: { readonly tick: number }) => {
  const results = usePolicies({
    read: hasPermission(permission("doc", "read")),
    admin: hasRole("admin"),
  });
  const states = Object.values(results)
    .map((result) => outcomeOf(result)._tag)
    .sort()
    .join(",");
  return (
    <>
      <span data-testid="tick">{tick}</span>
      <span data-testid="states">{states}</span>
    </>
  );
};

describe("usePolicies across equal re-renders (D-07)", () => {
  it("instrumented: no second group atom, no further decision lookup, no registry notification", async () => {
    const { real, copy, groups, calls } = counting();
    const told = notificationsOf(real.gates);
    const tree = (tick: number) => (
      <QadiProvider atoms={copy} subject={alice} instrument>
        <Consumer tick={tick} />
      </QadiProvider>
    );
    const view = render(tree(0));
    await waitFor(() =>
      expect(
        real.gates
          .instances()
          .map((one) => one.state)
          .sort(),
      ).toEqual(["Allowed", "Denied"]),
    );
    const opened = calls.opened;
    const settled = told();
    const ids = real.gates.instances().map((one) => one.id);

    for (const tick of [1, 2, 3]) {
      view.rerender(tree(tick));
      await waitFor(() => expect(screen.getByTestId("tick").textContent).toBe(String(tick)));
    }

    expect(groups.size).toBe(1);
    expect(calls.opened).toBe(opened);
    expect(told()).toBe(settled);
    expect(real.gates.instances().map((one) => one.id)).toEqual(ids);
  });

  it("uninstrumented: no second group atom and no further decision lookup", async () => {
    const { copy, groups, calls } = counting();
    const tree = (tick: number) => (
      <QadiProvider atoms={copy} subject={alice}>
        <Consumer tick={tick} />
      </QadiProvider>
    );
    const view = render(tree(0));
    await waitFor(() => expect(screen.getByTestId("states").textContent).toBe("Allowed,Denied"));
    const opened = calls.opened;

    for (const tick of [1, 2, 3]) {
      view.rerender(tree(tick));
      await waitFor(() => expect(screen.getByTestId("tick").textContent).toBe(String(tick)));
    }

    expect(groups.size).toBe(1);
    expect(calls.opened).toBe(opened);
  });
});

const rechecking = (record: Readonly<Record<string, DecisionResult>>): boolean =>
  Object.values(record).every((result) => outcomeOf(result)._tag === "Rechecking");

const readPolicy = hasPermission(permission("doc", "read"));
const adminPolicy = hasRole("admin");
const grouped = { read: readPolicy, admin: adminPolicy };

describe("grouped results across a subject change", () => {
  it("keeps the very record it returned while an equal subject is rebuilt each render", async () => {
    const atoms = makeQadiAtoms(EvaluationServicesNone);
    const records: Array<Readonly<Record<string, DecisionResult>>> = [];
    const Collector = ({ tick }: { readonly tick: number }) => {
      const results = usePolicies(grouped);
      records.push(results);
      return (
        <>
          <span data-testid="tick">{tick}</span>
          <span data-testid="states">
            {Object.values(results)
              .map((result) => outcomeOf(result)._tag)
              .sort()
              .join(",")}
          </span>
        </>
      );
    };
    const tree = (tick: number) => (
      <QadiProvider
        atoms={atoms}
        subject={makeSubject({ id: "u1", permissions: ["doc:read"] })}
      >
        <Collector tick={tick} />
      </QadiProvider>
    );
    const view = render(tree(0));
    await waitFor(() => expect(screen.getByTestId("states").textContent).toBe("Allowed,Denied"));
    const settled = records[records.length - 1];
    records.length = 0;

    for (const tick of [1, 2, 3]) {
      view.rerender(tree(tick));
      await waitFor(() => expect(screen.getByTestId("tick").textContent).toBe(String(tick)));
    }

    expect(records.length).toBeGreaterThan(0);
    for (const record of records) expect(record).toBe(settled);
  });

  it("reads every entry as not yet decided, in the questions' order, where the subject changes", async () => {
    const atoms = makeQadiAtoms(EvaluationServicesNone);
    const logged: Array<{ readonly keys: string; readonly tags: ReadonlyArray<string> }> = [];
    const Child = () => {
      const results = usePolicies(grouped);
      const keys = Object.keys(results).join(",");
      const tags = Object.values(results).map((result) => outcomeOf(result)._tag);
      useEffect(() => {
        logged.push({ keys, tags });
      });
      return <span data-testid="states">{tags.join(",")}</span>;
    };
    const view = render(
      <QadiProvider atoms={atoms} subject={alice}>
        <span />
      </QadiProvider>,
    );
    view.rerender(
      <QadiProvider atoms={atoms} subject={makeSubject({ id: "u2" })}>
        <Child />
      </QadiProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("states").textContent).toBe("Denied,Denied"));

    expect(logged[0]?.keys).toBe("read,admin");
    for (const entry of logged) expect(entry.keys).toBe("read,admin");
    const tags = logged.flatMap((entry) => entry.tags);
    const beforeDenial = tags.slice(0, tags.indexOf("Denied"));
    expect(beforeDenial.length).toBeGreaterThan(0);
    for (const tag of beforeDenial) expect(["Pending", "Rechecking"]).toContain(tag);
  });
});

/**
 * Hands its children a gate scope whose asked subject is not the registry's, and keeps
 * it so: the provider's commit effect never gets to close the window a row looks at.
 */
const AskingAnother = ({ children }: { readonly children: ReactNode }) => {
  const scope = useGateScope("usePolicies");
  const value = useMemo(() => ({ ...scope, subject: makeSubject({ id: "u2" }) }), [scope]);
  return <GateScopeContext.Provider value={value}>{children}</GateScopeContext.Provider>;
};

describe("grouped results while a subject change is pending", () => {
  it("keeps the very record it returned across renders that change nothing", async () => {
    const atoms = makeQadiAtoms(EvaluationServicesNone);
    const records: Array<Readonly<Record<string, DecisionResult>>> = [];
    const Collector = ({ tick }: { readonly tick: number }) => {
      records.push(usePolicies(grouped));
      return <span data-testid="tick">{tick}</span>;
    };
    const tree = (tick: number) => (
      <QadiProvider atoms={atoms} subject={alice}>
        <AskingAnother>
          <Collector tick={tick} />
        </AskingAnother>
      </QadiProvider>
    );
    const view = render(tree(0));
    await waitFor(() => expect(rechecking(records[records.length - 1] ?? {})).toBe(true));
    await new Promise((resolve) => setTimeout(resolve, 50));
    const held = records[records.length - 1];
    const before = records.length;

    for (const tick of [1, 2, 3]) {
      view.rerender(tree(tick));
      await waitFor(() => expect(screen.getByTestId("tick").textContent).toBe(String(tick)));
    }

    expect(held).toBeDefined();
    expect(records.length).toBeGreaterThan(before);
    for (const record of records.slice(before)) expect(record).toBe(held);
  });
});
