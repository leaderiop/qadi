/**
 * Steps for `devtools-screens.feature`.
 *
 * A dedicated `Context.Service` World, scoped to this Feature only — these
 * scenarios are about *catalogues and roles* rather than about one evaluation,
 * the same reasoning as `devtools.steps.test.ts`.
 */
import { describeFeature, loadFeature } from "@effect-cucumber/vitest";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Ref from "effect/Ref";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import {
  allOf,
  Allow,
  Decided,
  DecisionRecord,
  flattenPermissions,
  hasPermission,
  makeSubjectId,
  permission,
  role,
  StoredRecord,
} from "@qadi/core";
import type { AllowingTrace, Policy, Role } from "@qadi/core";
import {
  catalogueOf,
  emptyTimeline,
  ingest,
  inspect,
  flattenTree,
  portActivity,
  wiringReport,
  type Catalogue,
  type PolicySighting,
  type Timeline,
} from "@qadi/devtools";
import type { DevtoolsHandle, MountDevtoolsOptions } from "@qadi/devtools-ui";

// Registered before `react` and the island are imported: they read `document`
// at module scope. The role scenarios read the role panel through the dock a
// host mounts, since the role tree's mechanics are package-private (ARCH-40).
if (!GlobalRegistrator.isRegistered) GlobalRegistrator.register();

const { mountDevtools } = await import("@qadi/devtools-ui");
const { act } = await import("react");

// React reads this flag to decide whether an update outside `act` is worth a warning.
Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

/** A dock the island mounted: the handle that closes it and the open root its screens render into. */
interface Dock {
  readonly handle: DevtoolsHandle;
  readonly root: ShadowRoot;
  readonly container: HTMLElement;
}

const docks: Array<Dock> = [];

/** Runs `step`, then flushes the renders and effects it scheduled. */
const inAct = async <A>(step: () => A): Promise<Awaited<A>> => await act(async () => await step());

/** Unmounts every dock a scenario mounted, so the next one starts on a clean page. */
const closeDocks = () => {
  for (const { handle, container } of docks.splice(0)) {
    handle.unmount();
    container.remove();
  }
};

/** Mounts the island over `options` and opens it from its pill. */
const mountDock = async (options: MountDevtoolsOptions): Promise<Dock> => {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const handle = await inAct(() => mountDevtools(container, options));
  const root = container.firstElementChild?.shadowRoot;
  assert.ok(root !== null && root !== undefined, "the island attaches an open root");
  const dock: Dock = { handle, root, container };
  docks.push(dock);
  const pill = Array.from(root.querySelectorAll("button")).find((button) =>
    (button.getAttribute("aria-label") ?? button.textContent ?? "").startsWith("Open Qadi devtools"),
  );
  assert.ok(pill !== undefined, "the collapsed dock offers its pill");
  await inAct(() => pill.click());
  return dock;
};

/** The tab named `name`: a `tab` of the dock's tablist, whose name is its label without the count. */
const tabNamed = (dock: Dock, name: string): HTMLElement => {
  const tab = Array.from(dock.root.querySelectorAll<HTMLElement>('[role="tab"]')).find(
    (candidate) => (candidate.firstChild?.textContent ?? "").trim() === name,
  );
  assert.ok(tab !== undefined, `the dock offers a ${name} tab`);
  return tab;
};

const goTo = (dock: Dock, name: string) => inAct(() => tabNamed(dock, name).click());

const selectedTab = (dock: Dock): string =>
  dock.root.querySelector('[role="tab"][aria-selected="true"]')?.firstChild?.textContent?.trim() ?? "";

const allByTestId = (dock: Dock, id: string): ReadonlyArray<HTMLElement> =>
  Array.from(dock.root.querySelectorAll<HTMLElement>(`[data-testid="${id}"]`));

const feature = await loadFeature(
  fileURLToPath(new URL("./devtools-screens.feature", import.meta.url)),
);

const read = permission("doc", "read");
const write = permission("doc", "write");

const policies: Record<string, Policy> = {
  "doc:read": hasPermission(read),
  "doc:write": hasPermission(write),
  "all of doc:read": allOf([hasPermission(read)]),
};

const trace: AllowingTrace = {
  policyTag: "HasPermission",
  allowed: true,
  children: [],
  obligations: [],
};

const named = (name: string): Policy => policies[name] ?? hasPermission(read);
const keyed = (key: string) => (key === "doc:write" ? write : read);

interface DevtoolsScreensWorldState {
  readonly timeline: Timeline;
  readonly declared: Catalogue;
  readonly catalogue: ReadonlyArray<PolicySighting>;
  readonly roles: Record<string, Role>;
  readonly structural: ReturnType<typeof inspect> | undefined;
  /** The dock a scenario mounted, so a later step can leave a tab and come back. */
  readonly dock: Dock | undefined;
  readonly at: number;
}

const initialState: DevtoolsScreensWorldState = {
  timeline: emptyTimeline(),
  declared: {},
  catalogue: [],
  roles: {},
  structural: undefined,
  dock: undefined,
  at: 100,
};

export interface WorldShape {
  readonly state: Ref.Ref<DevtoolsScreensWorldState>;
}

export class World extends Context.Service<World, WorldShape>()(
  "features/devtools-screens/World",
) {
  static readonly layer = Layer.effect(
    this,
    Effect.gen(function* () {
      return World.of({ state: yield* Ref.make(initialState) });
    }),
  );
}

const readState = Effect.fn("devtools-screens.readState")(function* () {
  const { state } = yield* World;
  return yield* Ref.get(state);
});

const patch = Effect.fn("devtools-screens.patch")(function* (
  fn: (s: DevtoolsScreensWorldState) => Partial<DevtoolsScreensWorldState>,
) {
  const { state } = yield* World;
  yield* Ref.update(state, (s) => ({ ...s, ...fn(s) }));
});

const decisionFor = (at: number, policy: Policy): StoredRecord => {
  const evaluationId = `ev-${at}`;
  const record = new DecisionRecord({
    evaluationId,
    at,
    subjectId: makeSubjectId("alice"),
    policy,
    outcome: new Decided({
      decision: new Allow({
        evaluationId,
        subjectId: makeSubjectId("alice"),
        durationMillis: 1,
        trace,
      }),
    }),
  });
  return new StoredRecord({ environment: "Server", record });
};

/** Ingests one more decision against `policy`, refreshing the derived catalogue. */
const ingestDecision = Effect.fn("devtools-screens.ingestDecision")(function* (policy: Policy) {
  const s = yield* readState();
  const at = s.at + 1;
  const timeline = ingest(s.timeline, decisionFor(at, policy));
  yield* patch(() => ({ timeline, at, catalogue: catalogueOf(timeline, s.declared) }));
});

/**
 * What the dock's Roles tab shows for one role: each permission with the path text
 * beside it (`own`, or `via …`).
 *
 * The same rows a reviewer reads, rather than `roleSummary`'s return value, which
 * is a screen's mechanics and no part of the package's interface.
 */
const grantsShown = async (roles: ReadonlyArray<Role>, roleName: string): Promise<Map<string, string>> => {
  closeDocks();
  const dock = await mountDock({ catalogue: { roles } });
  await goTo(dock, "Roles");
  // With one role there is no chip row; with several, the chip picks the role.
  for (const chip of allByTestId(dock, "qadi-role-chip")) {
    if (chip.textContent === roleName) await inAct(() => chip.click());
  }
  const shown = new Map<string, string>();
  for (const row of allByTestId(dock, "qadi-grant")) {
    const [permissionText, pathText] = Array.from(
      row.querySelectorAll("span"),
      (span) => span.textContent ?? "",
    );
    if (permissionText !== undefined && pathText !== undefined) shown.set(permissionText, pathText);
  }
  return shown;
};

describeFeature(feature, World.layer, ({ AfterAllScenarios, Before, Given, When, Then }) => {
  Before(function* () {
    closeDocks();
    const { state } = yield* World;
    yield* Ref.set(state, initialState);
  });

  // `isolate: false` (features/vitest.config.ts): without this the happy-dom
  // globals stay installed for every file that runs after this one.
  // The last scenario's dock is still mounted: unmount it first, or the next
  // file's `closeDocks()` removes nodes from a document that no longer exists.
  AfterAllScenarios(function* () {
    closeDocks();
    // React's scheduler still holds work for the roots just unmounted; let it run while `window` exists.
    yield* Effect.promise(() => inAct(() => new Promise<void>((resolve) => setTimeout(resolve, 0))));
    yield* Effect.promise(() => GlobalRegistrator.unregister());
  });

  // -------------------------------------------------------------------------
  // Given
  // -------------------------------------------------------------------------

  Given("a decision against the {string} policy", function* (name: string) {
    yield* ingestDecision(named(name));
  });

  Given("another decision against the {string} policy", function* (name: string) {
    yield* ingestDecision(named(name));
  });

  Given("a decision against an {string} policy", function* (name: string) {
    yield* ingestDecision(named(name));
  });

  // Built separately on purpose: the grouping must be structural, not by
  // reference, or two components building one policy inline would be two rows.
  Given("a decision against a separately built {string} policy", function* (_name: string) {
    yield* ingestDecision(allOf([hasPermission(read)]));
  });

  Given("the application declares a policy {string} that has never run", function* (name: string) {
    const s = yield* readState();
    const declared = {
      ...s.declared,
      policies: { ...s.declared.policies, [name]: hasPermission(write) },
    };
    yield* patch(() => ({ declared, catalogue: catalogueOf(s.timeline, declared) }));
  });

  Given("the application declares that same policy as {string}", function* (name: string) {
    const s = yield* readState();
    const declared = {
      ...s.declared,
      policies: { ...s.declared.policies, [name]: allOf([hasPermission(read)]) },
    };
    yield* patch(() => ({ declared, catalogue: catalogueOf(s.timeline, declared) }));
  });

  Given(
    "the application declares {string} and {string} as the same policy that has never run",
    function* (first: string, second: string) {
      const s = yield* readState();
      const declared = {
        ...s.declared,
        policies: { [first]: hasPermission(write), [second]: hasPermission(write) },
      };
      yield* patch(() => ({ declared, catalogue: catalogueOf(s.timeline, declared) }));
    },
  );

  Given("the {string} policy", function* (name: string) {
    yield* patch(() => ({ structural: inspect(named(name), undefined) }));
  });

  Given("a role {string} granting {string}", function* (name: string, key: string) {
    const s = yield* readState();
    yield* patch(() => ({
      roles: { ...s.roles, [name]: role({ name, permissions: [keyed(key)] }) },
    }));
  });

  Given(
    "a role {string} granting {string} and inheriting {string}",
    function* (name: string, key: string, parent: string) {
      const s = yield* readState();
      const inherited = s.roles[parent];
      yield* patch(() => ({
        roles: {
          ...s.roles,
          [name]: role({
            name,
            permissions: [keyed(key)],
            inherits: inherited === undefined ? [] : [inherited],
          }),
        },
      }));
    },
  );

  Given("no application layer at all", function* () {
    // Nothing to do: `wiringReport` reads every port through `serviceOption`, so
    // it runs with no layer and reports what it found.
  });

  Given("a port that nothing ever calls", function* () {
    // `EvaluationId` is in `EvaluationServices` and is reached through the
    // service, never through the counted resolver path — so nothing increments a
    // metric for it, whatever else the process has run.
  });

  // -------------------------------------------------------------------------
  // When
  // -------------------------------------------------------------------------

  Given("the application declares {string} and {string}", function* (first: string, second: string) {
    yield* patch(() => ({ declared: { policies: { [first]: hasPermission(read), [second]: hasPermission(write) } } }));
  });

  When("the reviewer chooses {string} in the policy explorer", function* (label: string) {
    const s = yield* readState();
    const dock = yield* Effect.promise(() => mountDock({ catalogue: s.declared }));
    yield* Effect.promise(() => goTo(dock, "Policies"));
    const item = allByTestId(dock, "qadi-policy-rail-item").find((entry) =>
      (entry.textContent ?? "").startsWith(label),
    );
    assert.ok(item !== undefined);
    yield* Effect.promise(() => inAct(() => item.click()));
    yield* patch(() => ({ dock }));
  });

  When("the reviewer chooses the role {string}", function* (name: string) {
    const s = yield* readState();
    const dock = yield* Effect.promise(() =>
      mountDock({ catalogue: { roles: Object.values(s.roles) } }),
    );
    yield* Effect.promise(() => goTo(dock, "Roles"));
    const chip = allByTestId(dock, "qadi-role-chip").find((entry) => entry.textContent === name);
    assert.ok(chip !== undefined);
    yield* Effect.promise(() => inAct(() => chip.click()));
    yield* patch(() => ({ dock }));
  });

  When("opens the log and comes back", function* () {
    const s = yield* readState();
    assert.ok(s.dock !== undefined);
    const { dock } = s;
    const tab = selectedTab(dock);
    yield* Effect.promise(() => goTo(dock, "Log"));
    yield* Effect.promise(() => goTo(dock, tab));
  });

  When("it is viewed structurally", function* () {
    // `inspect(policy, undefined)` is what the explorer renders, and the screen
    // shows it with `showStatus={false}`.
  });

  // -------------------------------------------------------------------------
  // Then
  // -------------------------------------------------------------------------

  Then("the catalogue lists {int} policy/policies", function* (expected: number) {
    const s = yield* readState();
    assert.equal(s.catalogue.length, expected);
  });

  Then("that policy shows {int} decisions", function* (expected: number) {
    const s = yield* readState();
    assert.equal(s.catalogue[0]?.count, expected);
  });

  Then("{string} shows {int} decisions", function* (label: string, expected: number) {
    const s = yield* readState();
    assert.equal(s.catalogue.find((entry) => entry.label === label)?.count, expected);
  });

  Then("the catalogue names it {string}", function* (expected: string) {
    const s = yield* readState();
    assert.equal(s.catalogue[0]?.label, expected);
  });

  Then("the policy explorer still shows {string}", function* (label: string) {
    const s = yield* readState();
    assert.ok(s.dock !== undefined);
    // The tree's root names the requirement the chosen policy states.
    const root = allByTestId(s.dock, "qadi-node")[0]?.textContent ?? "";
    assert.ok(root.includes(label === "canWrite" ? "doc:write" : "doc:read"));
  });

  Then("the role viewer still shows {string}", function* (name: string) {
    const s = yield* readState();
    assert.ok(s.dock !== undefined);
    assert.ok((allByTestId(s.dock, "qadi-role-counts")[0]?.textContent ?? "").startsWith(name));
  });

  Then("no node carries a verdict", function* () {
    const s = yield* readState();
    assert.ok(s.structural !== undefined);
    // Every node is `NeverResolved` in the model — which is why the screen is
    // rendered with `showStatus={false}` rather than trusting the value to read
    // correctly in both places.
    assert.ok(flattenTree(s.structural).every((node) => node.status === "NeverResolved"));
  });

  Then("{string} shows {string} as own", function* (roleName: string, key: string) {
    const s = yield* readState();
    assert.equal((yield* Effect.promise(() => grantsShown(Object.values(s.roles), roleName))).get(key), "own");
  });

  Then(
    "{string} shows {string} via {string}",
    function* (roleName: string, key: string, parent: string) {
      const s = yield* readState();
      assert.equal((yield* Effect.promise(() => grantsShown(Object.values(s.roles), roleName))).get(key), `via ${parent}`);
    },
  );

  Then(
    "the permissions shown for {string} are exactly the set that decides",
    function* (roleName: string) {
      const s = yield* readState();
      const subject = s.roles[roleName];
      assert.ok(subject !== undefined);
      assert.deepEqual(
        new Set((yield* Effect.promise(() => grantsShown(Object.values(s.roles), roleName))).keys()),
        flattenPermissions(subject),
      );
    },
  );

  Then("the wiring report marks {string} as required", function* (port: string) {
    const report = yield* wiringReport;
    assert.equal(report.ports.find((entry) => entry.port === port)?.required, true);
  });

  Then("the wiring report marks {string} as optional", function* (port: string) {
    const report = yield* wiringReport;
    assert.equal(report.ports.find((entry) => entry.port === port)?.required, false);
  });

  Then("it does not appear in the port activity", function* () {
    const activity = yield* portActivity;
    // Asserted as an absence rather than as an empty list: the metric registry is
    // process-wide, which is exactly what the panel tells a reader, so other
    // scenarios in this suite have already counted calls into it. A test that
    // assumed an empty registry would be asserting the opposite of the
    // documented behaviour.
    const ports: ReadonlyArray<string> = activity.map((entry) => entry.port);
    assert.equal(ports.includes("EvaluationId"), false);
  });
});
