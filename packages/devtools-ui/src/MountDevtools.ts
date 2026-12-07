import { mountDevtools as mount } from "#mount";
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
