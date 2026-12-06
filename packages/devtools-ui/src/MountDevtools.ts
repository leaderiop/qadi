import { dockRenderer } from "./dock/Renderer.tsx";
import { mountIsland } from "./Mount.ts";
import type { DevtoolsHandle, MountDevtoolsOptions } from "./Options.ts";

/**
 * Mounts the Qadi devtools dock into `element` and returns its handle.
 *
 * `mountIsland` bound to the renderer the spike's verdict chose (ADR-QD-242, BEH-QD-933). It is
 * one call with no branch of its own, so it decides nothing about who may see the dock
 * (INV-QD-479): the host decides whether to mount it, and the dock reads only what the host hands it.
 */
export const mountDevtools = (element: Element, options: MountDevtoolsOptions): DevtoolsHandle =>
  mountIsland(element, options, dockRenderer);
