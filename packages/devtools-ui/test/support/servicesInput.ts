/**
 * The services panel's input seam, copied for the island from `@qadi/devtools`'s `servicesInput.ts`.
 *
 * The old panel tests spread `servicesInput(view)` onto a panel they rendered directly with props. The island has no
 * props to spread: a panel reads the dock model's `services` store, so a test hands the dock the reading the cards are
 * built from (`reading`, `diagnostics`) and mounts it. What this file keeps is the one thing the old seam was for, a
 * view written out by hand and not joined by `portCards`, so a defect in the join is a failure and not an input; the
 * imports are the public names.
 */
import { CallsView } from "@qadi/devtools";
import type { PortCardRow, ServicesView, WiredServiceName } from "@qadi/devtools";
import { inAct } from "../dock/act.ts";
import { goTo, openDock } from "./fixtures.ts";
import { mountDock } from "./mountDock.ts";
import type { MountedDock } from "./mountDock.ts";

export const servicesInput = (
  view: ServicesView,
): {
  readonly services: {
    readonly subscribe: (listener: () => void) => () => void;
    readonly getSnapshot: () => ServicesView;
  };
} => ({ services: { subscribe: () => () => {}, getSnapshot: () => view } });

/**
 * `ServicesView`'s four states, built by hand: the type is public and its constructors are not, and a view written out
 * here is what the panel is exercised with.
 */
export const View = {
  Withheld: (): ServicesView => ({ _tag: "Withheld" }),
  NotHanded: (): ServicesView => ({ _tag: "NotHanded" }),
  Failed: (fields: { readonly reason: string }): ServicesView => ({ _tag: "Failed", ...fields }),
  Read: (fields: { readonly rows: ReadonlyArray<PortCardRow>; readonly cache: string }): ServicesView => ({ _tag: "Read", ...fields }),
};

/** One card row with plain defaults, the fields a test cares about spread over them. */
export const cardRow = (
  port: WiredServiceName,
  fields?: Partial<Omit<PortCardRow, "port">>,
): PortCardRow => ({
  port,
  defaulted: "false",
  state: "wired, unnamed",
  activity: "never called",
  consequence: "",
  tone: "Plain",
  calls: CallsView.Hidden(),
  ...fields,
});

/**
 * Mounts a dock whose `services` store answers `view`, opened on the Services screen.
 *
 * The island's panel reads the model's store and has no props, so the one place a view written out by hand can enter is
 * the model the renderer is handed; the dock's own `model` stays the real one.
 */
export const mountServicesView = async (view: ServicesView): Promise<MountedDock> => {
  const dock = await inAct(() => mountDock({}, false, (model) => ({ ...model, ...servicesInput(view) })));
  await openDock(dock);
  await goTo(dock, "Services");
  return dock;
};
