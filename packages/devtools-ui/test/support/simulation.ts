/**
 * The simulator tests' mount and driving steps, copied for the island from `@qadi/devtools`'s `simulationFixtures.ts`
 * and the old panel tests' own helpers.
 *
 * The old tests rendered `<Simulator session>` over a session each built with `makeSimulationSession(init)` in a scope it
 * owned. The island's panel reads `model.simulation`, so the same session reaches the renderer as that member of the
 * model it is handed (`mountDock`'s `adapt`), and a test still builds it from `{ sightings, seed, ports }`, still owns its
 * scope, and still closes it after the test: the session owns every run, so closing the scope is what stops one.
 * `report` stands in for the sweep's own where a case needs a row shape no fixture-backed sweep produces: the run is real
 * and only its report is the case's.
 */
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Scope from "effect/Scope";
import { afterEach } from "vitest";
import type { StoredRecord } from "@qadi/core";
import { emptyTimeline, ingestAll, makeSimulationSession, policyLabel } from "@qadi/devtools";
import type { PolicySighting, SimulationSession, SimulationSessionInit, WhatIfReport } from "@qadi/devtools";
import { inAct } from "../dock/act.ts";
import { goTo, openDock } from "./fixtures.ts";
import { mountDock } from "./mountDock.ts";
import type { MountedDock } from "./mountDock.ts";
import type { Policy } from "@qadi/core";

type TimelineEntry = NonNullable<SimulationSessionInit["seed"]>;

const scopes: Array<Scope.Closeable> = [];

afterEach(() => {
  for (const scope of scopes.splice(0)) Effect.runSync(Scope.close(scope, Exit.void));
});

export const sighting = (policy: Policy): PolicySighting => ({
  policy,
  label: policyLabel(policy),
  count: 1,
  allows: 1,
  denies: 0,
  errors: 0,
  lastAt: 100,
  firstAt: 100,
});

/** The timeline entry a record folds into, as the dock would hand it. */
export const entryOf = (record: StoredRecord): TimelineEntry => {
  const [entry] = ingestAll(emptyTimeline(), [record]).entries;
  if (entry === undefined) throw new Error("expected an entry");
  return entry;
};

/** `session` with the report of its landed runs replaced by `held.report` while that is set, the snapshot kept by identity. */
const reporting = (session: SimulationSession, held: { report: WhatIfReport | undefined }): SimulationSession => {
  let last: { readonly from: ReturnType<SimulationSession["getSnapshot"]>; readonly report: WhatIfReport | undefined; readonly out: ReturnType<SimulationSession["getSnapshot"]> } | undefined;
  return {
    ...session,
    getSnapshot: () => {
      const real = session.getSnapshot();
      const { report } = held;
      if (report === undefined || real.run._tag !== "Ran") return real;
      if (last?.from !== real || last.report !== report) last = { from: real, report, out: { ...real, run: { ...real.run, report } } };
      return last.out;
    },
  };
};

/** A mounted simulator: the dock, its tab open, the session it reads and the scope that session lives in. */
export interface MountedSimulator {
  readonly dock: MountedDock;
  readonly session: SimulationSession;
  readonly scope: Scope.Closeable;
}

/** Mounts the dock over a session built from `init`, open on the Simulator tab. */
export const mountSimulator = async (
  init: SimulationSessionInit,
  held: { report: WhatIfReport | undefined } = { report: undefined },
): Promise<MountedSimulator> => {
  const scope = Effect.runSync(Scope.make());
  scopes.push(scope);
  const session = Effect.runSync(Scope.provide(makeSimulationSession(init), scope));
  const dock = await inAct(() => mountDock({}, false, (model) => ({ ...model, simulation: reporting(session, held) })));
  await openDock(dock);
  await goTo(dock, "Simulator");
  return { dock, session, scope };
};

export const all = (dock: MountedDock, id: string): ReadonlyArray<HTMLElement> =>
  Array.from(dock.root.querySelectorAll<HTMLElement>(`[data-testid=${id}]`));

export const maybe = (dock: MountedDock, id: string): HTMLElement | null => all(dock, id)[0] ?? null;

export const one = (dock: MountedDock, id: string): HTMLElement => {
  const found = maybe(dock, id);
  if (found === null) throw new Error(`no ${id}`);
  return found;
};

/** Sets the value of a controlled field the way a browser does: through the native setter, then an `input` event. */
export const typeInto = (field: HTMLElement | null, text: string): Promise<boolean> =>
  inAct(() => {
    if (field instanceof HTMLInputElement) Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(field, text);
    else if (field instanceof HTMLTextAreaElement) Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set?.call(field, text);
    else throw new Error("expected a field");
    return field.dispatchEvent(new Event("input", { bubbles: true }));
  });

/** Adds a chip to the named editor and commits it with Enter. */
export const chip = async (dock: MountedDock, label: string, value: string): Promise<void> => {
  const field = dock.root.querySelector<HTMLElement>(`[aria-label="Add ${label}"]`);
  await typeInto(field, value);
  await inAct(() => field?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })));
};

/** Clicks a control and lets a real async tick pass: a run settles a few scheduler ticks after the click, on a detached fiber. */
export const run = (dock: MountedDock, testId = "qadi-simulator-run"): Promise<void> =>
  inAct(async () => {
    one(dock, testId).click();
    for (let tick = 0; tick < 5; tick++) await new Promise((resolve) => setTimeout(resolve, 0));
  });

export const click = (element: HTMLElement | null): Promise<void> =>
  inAct(() => {
    if (element === null) throw new Error("expected an element");
    element.click();
  });

/** Chooses the option at `value` of a `<select>`, as the reviewer does. */
export const choose = (select: HTMLElement | null, value: string): Promise<boolean> =>
  inAct(() => {
    if (!(select instanceof HTMLSelectElement)) throw new Error("expected a <select>");
    select.value = value;
    return select.dispatchEvent(new Event("change", { bubbles: true }));
  });
