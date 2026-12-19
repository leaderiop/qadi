import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import { dockRenderer } from "../dock/Renderer.tsx";
import { focusSelectedTab, mountIsland } from "../Mount.ts";
import type { IslandInput } from "../Mount.ts";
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

/**
 * Mounts the dock already Expanded, the entry the on-demand mount loads once the route has answered 200.
 *
 * The shell opens before the first render, so no pill is drawn and the shell's own arrival focus
 * (which a first render does not move) never fires. The selected tab takes focus at the renderer's first commit,
 * whatever the backlog holds, and only if `focusIf()` still holds then, so a viewer who moved on during the probe is
 * not pulled back (ADR-QD-245, DVPRE-03, BEH-QD-1079). The wait is forked into the run's scope: a renderer that never
 * commits moves nothing, and its wait ends with the run. Only the first run's commit is an opening; a rebuilt run's
 * focus is the mount's carried focus.
 */
export const mountOpened: OpenedMount = (element, options, focusIf) => {
  let opening = true;
  // The tab only: a production-style mount keeps no pin past the tab (ADR-QD-247, T-125-35).
  const handle = mountIsland(
    element,
    options,
    {
      render: Effect.fn("qadi.devtoolsUi.renderOpened")(function* (input: IslandInput) {
        yield* dockRenderer.render(input);
        if (!opening) return;
        opening = false;
        yield* Effect.forkScoped(
          Deferred.await(input.committed).pipe(Effect.andThen(Effect.sync(() => (focusIf() ? focusSelectedTab(input.root) : undefined)))),
        );
      }),
    },
    "Tab",
  );
  handle.open();
  return handle;
};
