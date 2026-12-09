/**
 * What the browser hands the dock's mount: where the server's devtools routes are, the gate registry the
 * client's decision layer registers its gates in, the catalog that resolves each gate's policy reference, the
 * policies' names, and where an exported test finds that catalog (ADR-QD-247).
 *
 * The routes are at the root, and the island trims the trailing `/` before it appends each route's name.
 * The base is the literal `"/"`, never read from the page's location. `devtoolsMount` derives the questions
 * the Guards tab lists from `gates` and `catalog` itself, and the subject key is the page's own, added where
 * the component reads it (`ui/Devtools.ts`).
 *
 * `gates` is absent in a production build: no gate registers there, and the dock's Guards tab says so.
 */
import type { GateRegistry } from "@qadi/core";
import { catalog, policies } from "../domain/policies.ts";

/** The mount's held args for one page: held at module scope by the caller, because the model compares them by identity. */
export const devtoolsArgsOf = (gates: GateRegistry | undefined) =>
  ({
    url: "/",
    catalog,
    // The names the dock gives the policies: a pin of a named policy exports as a catalog-form test.
    catalogue: { policies },
    // The module and export name the dock's `Copy as test` writes into a catalog-form test: this file's own catalog. The
    // specifier is written as given, so it is the path from where the exported text is saved (a file in `test/`, one
    // directory below the example root) to that module.
    testExport: { catalog: { module: "../src/domain/policies.ts", exportName: "catalog" } },
    ...(gates === undefined ? {} : { gates }),
  }) as const;

/** What `devtoolsArgsOf` holds. */
export type DevtoolsArgs = ReturnType<typeof devtoolsArgsOf>;
