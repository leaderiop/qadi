import { mountDevtools as mount } from "./mount/Eager.ts";
import type { DevtoolsHandle, MountDevtoolsOptions } from "./Options.ts";

/** Mounts the Qadi devtools dock into `element` and returns its handle. */
export const mountDevtools: (element: Element, options: MountDevtoolsOptions) => DevtoolsHandle = mount;
