import * as Effect from "effect/Effect";
import { dockRenderer } from "../dock/Renderer.tsx";
import { mountIsland, nextFrame, SELECTED_TAB } from "../Mount.ts";
import type { IslandOptions } from "../IslandOptions.ts";
import type { OpenedMount } from "../MountRecord.ts";
import type { DevtoolsHandle } from "../Options.ts";

/**
 * Mounts the Qadi devtools dock into `element` and returns its handle: the eager mount.
 *
 * `mountIsland` bound to the renderer the spike's verdict chose (ADR-QD-242, BEH-QD-933). It is
 * one call with no branch of its own, so it decides nothing about who may see the dock
 * (INV-QD-479): the host decides whether to mount it, and the dock reads only what the host hands it.
 * `@qadi/devtools-ui` resolves it under the `development` condition (ADR-QD-245, DVPRE-03).
 */
export const mountDevtools = (element: Element, options: IslandOptions): DevtoolsHandle =>
  mountIsland(element, options, dockRenderer, "Browser");

// shortcut: a dock that has drawn no tab after this many frames is left unfocused; raise it if a slow first draw is measured.
const FOCUS_FRAMES = 10;

/**
 * Mounts the dock already Expanded, the entry the on-demand mount loads once the route has answered 200.
 *
 * The shell opens before the first render, so no pill is drawn and the shell's own arrival focus
 * (which a first render does not move) never fires. The selected tab takes focus once the dock is drawn,
 * and only if `focusIf()` still holds at that frame, so a viewer who moved on during the probe is not pulled back
 * (ADR-QD-245, DVPRE-03).
 */
export const mountOpened: OpenedMount = (element, options, focusIf) => {
  let root: ShadowRoot | undefined;
  // The tab only: a production-style mount keeps no pin past the tab (ADR-QD-247, T-125-35).
  const handle = mountIsland(
    element,
    options,
    {
      render: (input) => {
        root = input.root;
        return dockRenderer.render(input);
      },
    },
    "Tab",
  );
  handle.open();
  Effect.runFork(
    Effect.gen(function* () {
      // The first draw can land after the first frame, so the tab is waited for, a few frames at most.
      for (let frame = 0; frame < FOCUS_FRAMES; frame += 1) {
        yield* nextFrame;
        if (!focusIf()) return;
        const tab = root?.querySelector<HTMLElement>(SELECTED_TAB);
        if (tab !== null && tab !== undefined) return tab.focus();
      }
    }),
  );
  return handle;
};
