/**
 * The record of every element that is mounted now, shared by the eager and the on-demand mount
 * (ADR-QD-245, DVPRE-03).
 *
 * One module-scope `const` `WeakMap`, so a second mount on one element is refused whichever mount
 * made the first, and `unmount` clears it so a StrictMode mount, unmount, mount works. The two
 * types below are what the on-demand mount knows of the eager one: it loads that module with a
 * dynamic `import()` and must name nothing of it statically.
 */
import type { IslandOptions } from "./IslandOptions.ts";
import type { DevtoolsHandle } from "./Options.ts";

/** The handle of every element that is mounted now. */
export const MOUNTED = new WeakMap<Element, DevtoolsHandle>();

/** A handle that can say whether its dock is open now. */
export interface OpenedHandle extends DevtoolsHandle {
  readonly isOpen: () => boolean;
}

/**
 * Mounts the dock Expanded; focuses the selected tab only when `focusIf()` is true once the dock is drawn.
 *
 * The one entry the on-demand mount loads (`Eager.ts`' `mountOpened`).
 */
export type OpenedMount = (element: Element, options: IslandOptions, focusIf: () => boolean) => OpenedHandle;
