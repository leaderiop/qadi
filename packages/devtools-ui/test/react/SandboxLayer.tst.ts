/**
 * The layer `@qadi/devtools` builds for a sandbox is the layer the React provider's seam takes (ADR-QD-248,
 * BEH-QD-1033): `sandboxLayer`'s return type is assignable to the `layer` of the entry `enter` is handed, so a change
 * to either side that one reader would not notice fails here. A positive pin only, so no negative pin is counted.
 */
import { expect, test } from "tstyche";
import type { sandboxLayer } from "@qadi/devtools";
import type { ProvidedDevtoolsFeed } from "@qadi/react";

type Entry = Parameters<NonNullable<ProvidedDevtoolsFeed["sandbox"]>["enter"]>[0];

test("sandboxLayer's layer is the layer the React seam enters", () => {
  expect<ReturnType<typeof sandboxLayer>>().type.toBeAssignableTo<Entry["layer"]>();
});
