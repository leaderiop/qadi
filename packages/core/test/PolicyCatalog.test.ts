/**
 * The policy catalog: a ref names a policy and resolves back to that policy only.
 */
import * as Option from "effect/Option";
import { describe, expect, it } from "vitest";
import { allOf, hasRole } from "../src/Policy.ts";
import { definePolicies } from "../src/PolicyCatalog.ts";

const admin = hasRole("admin");
const both = allOf([hasRole("admin"), hasRole("editor")]);
const catalog = definePolicies({ admin, both });

describe("definePolicies", () => {
  it("resolves a ref back to the same policy object", () => {
    expect(catalog.resolve(catalog.ref("admin"))).toStrictEqual(Option.some(admin));
    expect(Option.getOrThrow(catalog.resolve(catalog.ref("both")))).toBe(both);
  });

  it("names a policy as its name, a `#` and eight lowercase hex digits", () => {
    expect(catalog.ref("admin")).toMatch(/^admin#[0-9a-f]{8}$/);
  });

  it("resolves nothing for a tampered hash", () => {
    const ref = catalog.ref("admin");
    const last = ref.slice(-1);
    const flipped = `${ref.slice(0, -1)}${last === "0" ? "1" : "0"}`;
    expect(Option.isNone(catalog.resolve(flipped))).toBe(true);
  });

  it("resolves nothing for an unknown name", () => {
    const ref = catalog.ref("admin");
    expect(Option.isNone(catalog.resolve(ref.replace("admin", "other")))).toBe(true);
  });

  it("resolves nothing for a ref with no `#`", () => {
    expect(Option.isNone(catalog.resolve("admin"))).toBe(true);
  });
});
