import { mountDevtools as mount } from "#mount";
import type { IslandOptions } from "./IslandOptions.ts";
import type { DevtoolsHandle, MountDevtoolsOptions } from "./Options.ts";

/**
 * Mounts the Qadi devtools dock into `element` and returns its handle.
 *
 * The mount is resolved by this package's `imports` map, per condition (ADR-QD-245, DVPRE-03): the eager
 * mount (`mount/Eager.ts`) under `development`, which draws the pill at once, and the on-demand mount
 * (`mount/OnDemand.ts`) under every other, which draws nothing until the host's diagnostics route answers 200
 * and then loads the dock. A production bundle, Node without flags, a test runner that does not say `development`
 * and an unknown toolchain all get the on-demand one; Vite resolves `development` whenever `NODE_ENV` is not
 * `production`, so Vitest and the runners built on it get the eager one. The binding is annotated with the
 * public signature so no emitted declaration names the import's specifier. It decides nothing about who may
 * see the dock (INV-QD-479).
 */
export const mountDevtools: (element: Element, options: MountDevtoolsOptions) => DevtoolsHandle = mount;

/**
 * `mountDevtools` with the island's own inputs: the page's pause, which only the Effect UI wrapper hands it, and the
 * binding's sandbox seam, which both wrappers do.
 *
 * Package-private and out of the barrel (ADR-QD-246, ADR-QD-248, BEH-QD-992): the same `#mount` binding under a type that
 * admits `IslandOptions`, so `page` and `sandboxSeam` reach the island without becoming options a host can name.
 */
export const mountDevtoolsWith: (element: Element, options: IslandOptions) => DevtoolsHandle = mount;
