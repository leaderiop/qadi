/**
 * Type-level test: a catalog's `ref` names only the catalog's own policies.
 */
import { expect, test } from "tstyche";
import { hasRole } from "../src/Policy.ts";
import type { Policy } from "../src/Policy.ts";
import type { Option } from "effect/Option";
import { definePolicies } from "../src/PolicyCatalog.ts";
import type { PolicyRefOf, PolicyRefWire } from "../src/PolicyCatalog.ts";

const catalog = definePolicies({ present: hasRole("admin"), other: hasRole("editor") });

test("a ref is built for a name the catalog holds and for no other", () => {
  expect(catalog.ref).type.toBeCallableWith("present");
  expect(catalog.ref).type.not.toBeCallableWith("missing");
});

test("a ref's type names its policy", () => {
  expect(catalog.ref("present")).type.toBe<PolicyRefOf<"present">>();
  expect(catalog.ref("present")).type.toBeAssignableTo<PolicyRefWire>();
});

test("a ref for one policy is no ref for another, and a plain ref names none", () => {
  expect<PolicyRefOf<"present">>().type.not.toBeAssignableTo<PolicyRefOf<"other">>();
  expect<PolicyRefWire>().type.not.toBeAssignableTo<PolicyRefOf<"present">>();
  // The twins: the same ref for its own policy, and a named ref as the plain one.
  expect<PolicyRefOf<"present">>().type.toBeAssignableTo<PolicyRefOf<"present">>();
  expect<PolicyRefOf<"present">>().type.toBeAssignableTo<PolicyRefWire>();
});

test("refsOf answers every wire ref", () => {
  expect(catalog.refsOf).type.toBe<(policy: Policy) => ReadonlyArray<PolicyRefWire>>();
});

test("refOf answers an optional wire ref", () => {
  expect(catalog.refOf).type.toBe<(policy: Policy) => Option<PolicyRefWire>>();
});
