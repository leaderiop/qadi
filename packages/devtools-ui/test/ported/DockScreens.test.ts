/**
 * The dock around its screens: the tabs, the props every screen takes, the wiring between screens and the registry's
 * subscription across a hide.
 *
 * Ported from the part of `@qadi/devtools`'s `DevtoolsDock.test.tsx` that the shell map does not hold: the six screens'
 * tab ledger, the simulator's wiring, the tab round trips, the port-call and diagnostics readings that fill the Services
 * and Guards panels, and the Activity-hidden registry case. The properties these pin are the model's (ordering, pairing,
 * the join) and are proved in `@qadi/devtools`'s own tests without a DOM; what is here is that the island renders them.
 *
 * Owner row 2 mounts the island in place of rendering `DevtoolsDock` with props, and a re-render with new props is the
 * mounted dock's `configure`. Row 4 reaches a screen as a `tab` (selected is `aria-selected`, where the old button said
 * `aria-pressed`), and row 5 calls the old `React` tab `Guards`. The Log screen owns `qadi-counts` where the old screen
 * owned `qadi-log`, which the island's log does not carry. The simulator's Live source is `aria-disabled` where the old
 * button was `disabled` (plan 20's owner note), and the inspector's replay is reached from the selected row. Owner
 * decision C4 (2026-12-06): a hidden `Activity` is a dock mounted again, so the registry case unmounts the dock and
 * mounts it again, with the guard added in between. Every expected text and value is the old file's.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { vi } from "vitest";
import { allOf, AttributeResolver, hasPermission, permission, role } from "@qadi/core";
import type { Decision, Policy } from "@qadi/core";
import { Decided, currentSubjectLayer, evaluate, EvaluationServicesNone, fromRoles } from "@qadi/core";
import { WiringRead } from "@qadi/devtools";
import type { Catalogue, PortCallCollector, PortCallLog } from "@qadi/devtools";
import { inAct } from "../dock/act.ts";
import {
  bodyRows,
  click,
  decisionRecord,
  goTo,
  guard,
  makeGateRegistryDouble,
  mountOpen,
  obligationRecord,
  openDock,
  read,
  settle,
} from "../support/fixtures.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { all, maybe, one, run, typeInto } from "../support/simulation.ts";
import { questionsProp } from "../support/questionsInput.ts";

const write = permission("doc", "write");
const alice = fromRoles({ id: "alice", roles: [role({ name: "reader", permissions: [read] })] });

const decide = (policy: Policy): Promise<Decision> =>
  Effect.runPromise(evaluate(policy).pipe(Effect.provide(Layer.mergeAll(currentSubjectLayer(alice), EvaluationServicesNone))));

const text = (dock: MountedDock, id: string): string => maybe(dock, id)?.textContent ?? "";

const selected = (dock: MountedDock, tab: string): string | null => dock.within.getByRole("tab", tab).getAttribute("aria-selected");

/** The `index`th element with this test id, or a failure naming it. */
const nth = (dock: MountedDock, id: string, index: number): HTMLElement => {
  const found = all(dock, id)[index];
  if (found === undefined) throw new Error(`no ${id} at ${String(index)}`);
  return found;
};

const firstRow = (dock: MountedDock): HTMLElement => {
  const [row] = bodyRows(dock);
  if (row === undefined) throw new Error("no row");
  return row;
};

/** A dock handed `options`, mounted and settled, and opened. */
const openWith = async (options: NonNullable<Parameters<typeof mountDock>[0]> = {}): Promise<MountedDock> => {
  const dock = await inAct(() => mountDock(options));
  await settle();
  await openDock(dock);
  return dock;
};

describe("the six screens", () => {
  const tabs = ["Log", "Inspector", "Policies", "Roles", "Services", "Guards"];

  // Every tab resolves to a screen, asserted by the testid each one owns.
  it("offers every tab, and each one renders its own screen", async () => {
    const dock = await mountOpen([decisionRecord({ evaluationId: "a", at: 100 })]);

    const owns: Record<string, string> = {
      Log: "qadi-counts",
      Inspector: "qadi-inspector-empty",
      Policies: "qadi-policies",
      Roles: "qadi-roles-empty",
      Services: "qadi-services",
      Guards: "qadi-questions",
    };

    for (const label of tabs) {
      await goTo(dock, label);
      assert.strictEqual(selected(dock, label), "true", label);
      assert.isNotNull(maybe(dock, owns[label] ?? ""), label);
    }
  });

  // A re-render must not send the reader back to the log.
  it("the selected tab survives a re-render", async () => {
    const dock = await openWith();

    await goTo(dock, "Services");
    assert.isNotNull(maybe(dock, "qadi-wiring-absent"));

    await inAct(() =>
      dock.handle.configure({
        reading: {
          activity: [{ port: "AttributeResolver", calls: 1, retries: 0, timeouts: 0, translationCalls: 0 }],
        },
      }),
    );
    await settle();

    // A dock that reset its tab whenever a prop changed would be unusable against a live feed, which changes props constantly.
    assert.strictEqual(selected(dock, "Services"), "true");
  });

  // The whole point of every new prop being optional.
  it("with no new props, all four new screens explain their own emptiness", async () => {
    const dock = await openWith();

    await goTo(dock, "Policies");
    assert.isNotNull(maybe(dock, "qadi-policies-empty"));

    await goTo(dock, "Roles");
    assert.isNotNull(maybe(dock, "qadi-roles-empty"));

    await goTo(dock, "Services");
    assert.isNotNull(maybe(dock, "qadi-wiring-absent"));

    await goTo(dock, "Guards");
    assert.isNotNull(maybe(dock, "qadi-questions-absent"));
  });

  it("threads wiring, activity, questions and the invalidate handler", async () => {
    let invalidated = 0;
    const dock = await openWith({
      reading: {
        wiring: WiringRead.Read({
          report: {
            ports: [
              {
                port: "AttributeResolver",
                name: "fromRecord",
                required: true,
                present: true,
                defaulted: undefined,
                consequence: "denies",
              },
            ],
            cache: { present: true, size: 3 },
          },
        }),
        activity: [{ port: "AttributeResolver", calls: 5, retries: 0, timeouts: 0, translationCalls: 0 }],
        questions: [{ policy: hasPermission(read) }],
      },
      onInvalidate: () => (invalidated += 1),
    });

    await goTo(dock, "Services");
    assert.include(text(dock, "qadi-port-state"), "fromRecord");
    assert.include(text(dock, "qadi-port-activity"), "5 calls");
    assert.strictEqual(text(dock, "qadi-cache-size"), "3 completed entries");

    await goTo(dock, "Guards");
    assert.strictEqual(all(dock, "qadi-question").length, 1);

    await click(one(dock, "qadi-invalidate"));
    assert.strictEqual(invalidated, 1);
  });

  it("surfaces a dropped parent name on the roles screen", async () => {
    const dock = await openWith({
      catalogue: { roles: [role({ name: "editor", permissions: [read] })] },
      unknownParents: ["reviewer"],
    });
    await goTo(dock, "Roles");

    assert.include(text(dock, "qadi-unknown-parents"), "reviewer");
  });

  // The extraction of the policy tree must not have changed the inspector.
  it("the inspector still shows verdicts where the explorer shows none", async () => {
    const policy = allOf([hasPermission(read), hasPermission(write)]);
    const decision = await decide(policy);
    const dock = await mountOpen([decisionRecord({ evaluationId: "a", at: 100, policy, outcome: new Decided({ decision }) })]);

    await click(firstRow(dock));
    assert.isTrue(all(dock, "qadi-node").every((n) => n.getAttribute("data-status") !== null));

    await goTo(dock, "Policies");
    assert.isTrue(all(dock, "qadi-node").every((n) => n.getAttribute("data-status") === null));
  });
});

describe("screen 5 — the simulator, and the dock around it", () => {
  it("shows seven tabs, and the simulator works with no new props at all", async () => {
    const dock = await mountOpen([decisionRecord({ evaluationId: "a", policy: hasPermission(read) })]);
    await goTo(dock, "Simulator");

    assert.isNotNull(maybe(dock, "qadi-simulator"));
    // Fixtures only: the host passed no ports, so `Live` is offered and unavailable rather than hidden. The island marks
    // it `aria-disabled` where the old button was `disabled`.
    assert.strictEqual(one(dock, "qadi-source-Live").getAttribute("aria-disabled"), "true");
  });

  // Switches tab and seeds. Doing only the first would leave the reviewer on a blank form wondering which row they came from.
  it("replaying from the inspector switches tab and seeds the form", async () => {
    const dock = await mountOpen([
      decisionRecord({ evaluationId: "ev-91", policy: hasPermission(read), action: "read" }),
    ]);

    await click(firstRow(dock));
    await click(one(dock, "qadi-replay"));

    assert.isNotNull(maybe(dock, "qadi-simulator"));
    assert.isNotNull(maybe(dock, "qadi-unseeded"));
    assert.strictEqual(one(dock, "qadi-action").getAttribute("value"), "read");
  });

  // A tab is unmounted when it is left; the session is the dock's, so the form, the capture and the result are not.
  it("keeps the simulator's form, capture and result across a tab round trip", async () => {
    const dock = await mountOpen([decisionRecord({ evaluationId: "a", policy: hasPermission(read) })]);
    await goTo(dock, "Simulator");

    await typeInto(one(dock, "qadi-subject-id"), "alice");
    await run(dock);
    assert.isNotNull(maybe(dock, "qadi-simulator-result"));

    await goTo(dock, "Log");
    assert.isNull(maybe(dock, "qadi-simulator"));
    await goTo(dock, "Simulator");

    assert.strictEqual(one(dock, "qadi-subject-id").getAttribute("value"), "alice");
    assert.isNotNull(maybe(dock, "qadi-simulator-result"));
  });

  // A screen is unmounted when its tab is left; what it shows is the dock's.
  describe("a tab round trip", () => {
    const mountCatalogue = async (catalogue: Catalogue): Promise<MountedDock> => mountOpen([], { catalogue });
    const tree = (dock: MountedDock) => all(dock, "qadi-node")[0]?.textContent ?? "";
    const leaveAndReturn = async (dock: MountedDock, tab: string) => {
      await goTo(dock, "Log");
      await goTo(dock, tab);
    };

    it("the explorer keeps its chosen policy", async () => {
      const dock = await mountCatalogue({ policies: { canRead: hasPermission(read), canWrite: hasPermission(write) } });
      await goTo(dock, /^Policies/);
      await click(nth(dock, "qadi-policy-rail-item", 1));
      const chosen = tree(dock);
      await leaveAndReturn(dock, "Policies");
      assert.strictEqual(tree(dock), chosen);
    });

    it("the explorer keeps a pasted draft, its view and an unloaded edit", async () => {
      const dock = await mountCatalogue({ policies: { canRead: hasPermission(read) } });
      await goTo(dock, /^Policies/);
      await click(dock.within.getByRole("button", "Tree"));
      await typeInto(one(dock, "qadi-policy-json"), '{"_tag":"HasRole","role":"editor"}');
      await click(one(dock, "qadi-policy-load"));
      await typeInto(one(dock, "qadi-policy-json"), "{");
      await leaveAndReturn(dock, "Policies");

      const box = one(dock, "qadi-policy-json");
      assert.strictEqual(box instanceof HTMLTextAreaElement ? box.value : undefined, "{");
      await click(dock.within.getByRole("button", "JSON"));
      assert.include(tree(dock), "editor");
    });

    it("the role viewer keeps its chosen role", async () => {
      const a = role({ name: "a", permissions: [read] });
      const b = role({ name: "b", permissions: [write] });
      const dock = await mountCatalogue({ roles: [a, b] });
      await goTo(dock, "Roles");
      await click(nth(dock, "qadi-role-chip", 1));
      await leaveAndReturn(dock, "Roles");
      assert.include(text(dock, "qadi-role-counts"), "b");
    });
  });

  // Absent rather than inert. A disabled button on an orphan invites a click that explains nothing.
  it("offers no replay action on an orphan, which carries no policy", async () => {
    const dock = await mountOpen([obligationRecord({ evaluationId: "ev-orphan" })]);

    await click(firstRow(dock));
    assert.isNotNull(maybe(dock, "qadi-orphan"));
    assert.isNull(maybe(dock, "qadi-replay"));
  });
});

describe("screen 6 — the port calls the dock threads through", () => {
  const onePort = WiringRead.Read({
    report: {
      ports: [
        {
          port: "AttributeResolver",
          name: "record",
          required: true,
          present: true,
          defaulted: undefined,
          consequence: "an unanswered attribute denies",
        },
      ],
      cache: { present: false, size: undefined },
    },
  });

  const callOf = (attribute: string): PortCallLog["calls"][number] => ({
    _tag: "AttributeResolver",
    span: "qadi.attribute",
    traceId: "trace-1",
    spanId: "span-1",
    interpreter: undefined,
    at: 1_000,
    durationMillis: 0.4,
    subjectId: "alice",
    attribute,
    resolved: true,
  });

  it("names what the detail would take when no collector was wired", async () => {
    const dock = await openWith({ reading: { wiring: onePort } });
    await goTo(dock, "Services");

    // Counts only, and the card says what would be needed, rather than looking exactly like a port nothing ever asked.
    assert.isNotEmpty(all(dock, "qadi-calls-uncollected"));
    assert.isEmpty(all(dock, "qadi-port-call"));
  });

  it("renders the calls when the host wired a collector", async () => {
    const dock = await openWith({
      reading: { wiring: onePort, portCalls: { calls: [callOf("clearance")], dropped: 0, capacity: 200 } },
    });
    await goTo(dock, "Services");

    assert.include(text(dock, "qadi-port-call"), "clearance");
    assert.isEmpty(all(dock, "qadi-calls-uncollected"));
  });

  describe("diagnostics", () => {
    const collector: PortCallCollector = {
      layer: Layer.empty,
      snapshot: Effect.succeed({ calls: [], dropped: 0, capacity: 10 }),
    };
    const attribute = Layer.succeed(AttributeResolver, {
      name: "sampled-resolver",
      resolve: () => Effect.succeed(undefined),
    });
    const eventually = (dock: MountedDock, id: string) =>
      inAct(() =>
        vi.waitFor(() => {
          assert.isNotEmpty(all(dock, id));
        }),
      );

    it("fills the Services and Guards panels from the sampled reading alone", async () => {
      const dock = await openWith({ diagnostics: { layer: attribute, collector } });

      await goTo(dock, "Services");
      await eventually(dock, "qadi-port");
      assert.isEmpty(all(dock, "qadi-wiring-absent"));
      assert.isEmpty(all(dock, "qadi-calls-uncollected"));
      assert.include(all(dock, "qadi-port-state").map((node) => node.textContent ?? "").join("|"), "sampled-resolver");

      await goTo(dock, "Guards");
      assert.isNotNull(maybe(dock, "qadi-hydration-seeded"));
      assert.isEmpty(all(dock, "qadi-hydration-unwired"));
    });

    it("reads the questions thunk, so the Guards panel needs no value prop", async () => {
      const dock = await openWith(questionsProp({ diagnostics: {} }, () => [{ policy: hasPermission(read) }]));
      await goTo(dock, "Guards");
      await eventually(dock, "qadi-question");
    });

    it("an explicit activity prop wins over the sampled one", async () => {
      const dock = await openWith({
        diagnostics: { layer: attribute },
        reading: { activity: [{ port: "AttributeResolver", calls: 42, retries: 0, timeouts: 0, translationCalls: 0 }] },
      });
      await goTo(dock, "Services");
      await eventually(dock, "qadi-port");
      assert.include(all(dock, "qadi-port-activity").map((node) => node.textContent ?? "").join("|"), "42 calls");
    });

    it("a supplied reading can state a failed wiring read", async () => {
      const dock = await openWith({ reading: { wiring: WiringRead.Failed({ reason: "from the server" }) } });
      await goTo(dock, "Services");
      await eventually(dock, "qadi-wiring-failed");
      assert.include(text(dock, "qadi-wiring-failed"), "from the server");
    });

    it("an explicit wiring prop wins over a sampled layer, field by field", async () => {
      const dock = await openWith({
        diagnostics: { layer: attribute },
        reading: { wiring: WiringRead.Read({ report: { ports: [], cache: { present: true, size: 9 } } }) },
      });
      await goTo(dock, "Services");
      assert.strictEqual(text(dock, "qadi-cache-size"), "9 completed entries");
      assert.isEmpty(all(dock, "qadi-port"));
    });

    it("an explicit portCalls prop wins over the sampled collector", async () => {
      const sampling: PortCallCollector = {
        layer: Layer.empty,
        snapshot: Effect.succeed({ calls: [callOf("sampled-attr")], dropped: 0, capacity: 10 }),
      };
      const dock = await openWith({
        diagnostics: { layer: attribute, collector: sampling },
        reading: { portCalls: { calls: [callOf("supplied-attr")], dropped: 0, capacity: 10 } },
      });
      await goTo(dock, "Services");
      await eventually(dock, "qadi-port-call");
      const shown = all(dock, "qadi-port-call").map((node) => node.textContent ?? "");
      assert.include(shown.join("|"), "supplied-attr");
      assert.notInclude(shown.join("|"), "sampled-attr");
    });

    it("a supplied reading's questions win over the thunk", async () => {
      const dock = await openWith(
        questionsProp({ diagnostics: {}, reading: { questions: [{ policy: hasPermission(write) }] } }, () => [
          { policy: hasPermission(read) },
        ]),
      );
      await goTo(dock, "Guards");
      await eventually(dock, "qadi-question");
      const shown = all(dock, "qadi-question");
      assert.strictEqual(shown.length, 1);
      assert.include(shown[0]?.textContent ?? "", "write");
      assert.notInclude(shown[0]?.textContent ?? "", "read");
    });

    it("an explicit hydration prop wins over the sampled counts", async () => {
      const dock = await openWith({
        diagnostics: {},
        reading: { hydration: { dehydrated: 0, seeded: 7, rechecked: 0, mismatched: 0, drops: [] } },
      });
      await goTo(dock, "Guards");
      assert.include(text(dock, "qadi-hydration-seeded"), "7");
    });

    it("states a layer that failed to build instead of showing a blank panel", async () => {
      const dock = await openWith({ diagnostics: { layer: Layer.effect(AttributeResolver, Effect.fail("boom")) } });
      await goTo(dock, "Services");
      await eventually(dock, "qadi-wiring-failed");
      assert.include(text(dock, "qadi-wiring-failed"), "boom");
      // The metrics still read: the failure is the wiring's, not the panel's.
      assert.isNotNull(maybe(dock, "qadi-activity-scope"));
    });

    it("samples nothing without the prop", async () => {
      const dock = await openWith();
      await goTo(dock, "Services");
      assert.isNotNull(maybe(dock, "qadi-wiring-absent"));
    });
  });
});

describe("the gate registry lives as long as the dock", () => {
  const asked = [{ policy: hasPermission(read) }];
  const guardIds = (dock: MountedDock) => all(dock, "qadi-instance").length;
  const withGuards = (double: ReturnType<typeof makeGateRegistryDouble>) => ({ gates: double.registry, reading: { questions: asked } });

  // C4 (owner decision 2026-12-06): a hidden `Activity` is a dock mounted again, so the hide is an unmount and the show a new mount.
  it("holds one subscription while mounted, none once unmounted, and lists a guard added meanwhile on mounting again", async () => {
    const double = makeGateRegistryDouble([guard("a")]);
    const first = await openWith(withGuards(double));
    assert.strictEqual(double.listeners(), 1);

    await inAct(() => first.handle.unmount());
    assert.strictEqual(double.listeners(), 0);

    double.add(guard("b"));
    const second = await openWith(withGuards(double));
    assert.strictEqual(double.listeners(), 1);
    await goTo(second, "Guards");
    assert.strictEqual(guardIds(second), 2);
  });
});
