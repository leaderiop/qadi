/**
 * Type-level test: a catalog's `ref` names only the catalog's own policies.
 */
import { expect, test } from "tstyche";
import { hasRole } from "../src/Policy.ts";
import { definePolicies } from "../src/PolicyCatalog.ts";

const catalog = definePolicies({ present: hasRole("admin"), other: hasRole("editor") });

test("a ref is built for a name the catalog holds and for no other", () => {
  expect(catalog.ref).type.toBeCallableWith("present");
  expect(catalog.ref).type.not.toBeCallableWith("missing");
});
