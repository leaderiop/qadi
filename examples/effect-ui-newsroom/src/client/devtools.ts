/**
 * What the browser hands the dock's mount: where the server's devtools routes are, the gate registry the
 * client's decision layer registers its gates in, and the catalog that resolves each gate's policy reference.
 *
 * The routes are at the root, and the island trims the trailing `/` before it appends each route's name.
 * The base is the literal `"/"`, never read from the page's location. `devtoolsMount` derives the questions
 * the Guards tab lists from `gates` and `catalog` itself, and the subject key is the page's own, added where
 * the component reads it (`ui/Devtools.ts`).
 *
 * `gates` is absent in a production build: no gate registers there, and the dock's Guards tab says so.
 */
import type { GateRegistry } from "@qadi/core";
import { catalog } from "../domain/policies.ts";

/** The mount's held args for one page: held at module scope by the caller, because the model compares them by identity. */
export const devtoolsArgsOf = (gates: GateRegistry | undefined) =>
  ({ url: "/", catalog, ...(gates === undefined ? {} : { gates }) }) as const;

/** What `devtoolsArgsOf` holds. */
export type DevtoolsArgs = ReturnType<typeof devtoolsArgsOf>;
