/**
 * Mounts the dock through the real renderer and answers queries scoped into its shadow root.
 *
 * `@testing-library/dom` is not in the catalog, so `within` is a small root-scoped reader by
 * role and accessible name: an explicit `role`, or the one role a native `button` has; a name
 * from `aria-label`, then `aria-labelledby` resolved in the same root, then the element's text
 * without anything `aria-hidden`. It reads what a reader of the accessibility tree would, which is
 * all a shell test needs.
 *
 * The mount goes through `mountIsland` with the real renderer so a test can reach the model and the
 * sessions; the one public binding, `mountDevtools`, is exercised by its own test. Every dock it
 * mounts is unmounted after the test, and its container removed.
 */
import { afterEach } from "vitest";
import type { DockModel } from "@qadi/devtools";
import { dockRenderer } from "../../src/dock/Renderer.tsx";
import { mountIsland } from "../../src/Mount.ts";
import type { IslandHandle, IslandInput, IslandOptions, IslandSessions } from "../../src/Mount.ts";
import { PINS_KEY } from "../../src/PinStorage.ts";
import { inAct } from "../dock/act.ts";

export { nameOf, within } from "./within.ts";
export type { NameMatcher, Within } from "./within.ts";
import type { Within } from "./within.ts";
import { within } from "./within.ts";

/** A mounted dock: the container the test owns, the open root, the handle and what the renderer was handed. */
export interface MountedDock {
  readonly container: HTMLElement;
  readonly root: ShadowRoot;
  readonly handle: IslandHandle;
  readonly model: DockModel;
  readonly sessions: IslandSessions;
  readonly within: Within;
}

const mounted: Array<{ readonly container: HTMLElement; readonly handle: IslandHandle }> = [];

// Unmounted inside `act`, as React's testing guide has it: an unmount outside it is an update the guard reports.
afterEach(async () => {
  for (const { container, handle } of mounted.splice(0)) {
    await inAct(() => handle.unmount());
    container.remove();
  }
  // The pins a test made are the tab's, so the next test starts with none.
  sessionStorage.removeItem(PINS_KEY);
});

const mountInto = (container: HTMLElement, options: IslandOptions, adapt: ModelAdapter) => {
  const seen: Array<IslandInput> = [];
  const handle = mountIsland(
    container,
    options,
    {
      render: (input) => {
        seen.push(input);
        return dockRenderer.render({ ...input, model: adapt(input.model) });
      },
    },
    "Tab",
  );
  const [input] = seen;
  if (input === undefined) throw new Error("the renderer was not handed its input");
  return { handle, input };
};

/** Changes what the renderer reads from the model: the one seam a panel test uses to hand a panel a view it wrote out. */
export type ModelAdapter = (model: DockModel) => DockModel;

/**
 * Mounts a dock into a fresh `div` of the page, with the real renderer.
 *
 * `remount` mounts, unmounts and mounts again on the one element before it answers, which is what
 * React's StrictMode does to an effect and what `mountIsland` allows (a StrictMode remount): the
 * island's renderer does not wrap its tree in `StrictMode`, so a ported `[StrictMode]` case runs
 * against the boundary where the double mount happens. `adapt` changes the model the renderer reads
 * (the dock's own `model` stays the real one).
 */
export const mountDock = (
  options: IslandOptions = {},
  remount = false,
  adapt: ModelAdapter = (model) => model,
): MountedDock => {
  const container = document.createElement("div");
  document.body.appendChild(container);
  if (remount) mountInto(container, options, adapt).handle.unmount();
  const { handle, input } = mountInto(container, options, adapt);
  mounted.push({ container, handle });
  return { container, root: input.root, handle, model: input.model, sessions: input.sessions, within: within(input.root) };
};
