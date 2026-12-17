/**
 * The layer `@qadi/devtools` builds for a sandbox is the layer the Effect UI decision layer's seam takes (ADR-QD-248,
 * BEH-QD-1033): `sandboxLayer`'s return type is assignable to the `layer` of the entry `enter` is handed. A positive
 * pin only, so no negative pin is counted.
 */
import { expect, test } from "tstyche";
import type { sandboxLayer } from "@qadi/devtools";
import type { sandboxSeamOf } from "@qadi/effect-ui";

type Seam = NonNullable<ReturnType<typeof sandboxSeamOf>>;
type Entry = Parameters<Seam["enter"]>[0];

test("sandboxLayer's layer is the layer the Effect UI seam enters", () => {
  expect<ReturnType<typeof sandboxLayer>>().type.toBeAssignableTo<Entry["layer"]>();
});
