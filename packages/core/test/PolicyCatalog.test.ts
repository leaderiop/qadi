/**
 * The policy catalog: a ref names a policy and resolves back to that policy only.
 */
import * as Hash from "effect/Hash";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as FastCheck from "fast-check";
import { describe, expect, it } from "vitest";
import { allOf, hasCustom, hasRole } from "../src/Policy.ts";
import { definePolicies } from "../src/PolicyCatalog.ts";
import { canonicalKey } from "../src/PortKey.ts";
import { policyArbitrary } from "./helpers.ts";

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

describe("definePolicies, edges", () => {
  const hashOf = (ref: string): string => ref.slice(ref.lastIndexOf("#") + 1);

  it("gives an unkeyable policy a ref ending `#00000000`, which never resolves", () => {
    const fn = hasCustom("fn", { run: () => true });
    const instance = hasCustom("instance", { at: new (class Box {})() });
    const cyclic: { self?: unknown } = {};
    cyclic.self = cyclic;
    const loop = hasCustom("loop", cyclic);
    const unkeyable = definePolicies({ fn, instance, loop });
    for (const name of ["fn", "instance", "loop"] as const) {
      const ref = unkeyable.ref(name);
      expect(ref).toBe(`${name}#00000000`);
      expect(Option.isNone(unkeyable.resolve(ref))).toBe(true);
      expect(Option.isNone(unkeyable.resolve(`${name}#0b874b05`))).toBe(true);
    }
  });

  it("resolves nothing for an inherited name", () => {
    const hash = hashOf(catalog.ref("admin"));
    for (const name of ["constructor", "__proto__", "toString", "hasOwnProperty"]) {
      expect(Option.isNone(catalog.resolve(`${name}#${hash}`))).toBe(true);
    }
  });

  it("refuses a hash of 7 or 9 digits or with an uppercase digit", () => {
    const hash = hashOf(catalog.ref("admin"));
    const upper = hash.replace(/[a-f]/, (c) => c.toUpperCase());
    const offered = [hash.slice(1), `${hash}0`, ...(upper === hash ? [] : [upper])];
    for (const bad of offered) {
      expect(Option.isNone(catalog.resolve(`admin#${bad}`))).toBe(true);
    }
  });

  it("resolves nothing from an empty catalog, and the empty name is a name", () => {
    expect(Option.isNone(definePolicies({}).resolve("a#00000000"))).toBe(true);
    const named = definePolicies({ "": admin });
    expect(named.ref("")).toMatch(/^#[0-9a-f]{8}$/);
    expect(Option.getOrThrow(named.resolve(named.ref("")))).toBe(admin);
  });

  it("compares names by code unit, and parses at the last `#`", () => {
    const composed = "\u00e9";
    const decomposed = "e\u0301";
    const names = definePolicies({ [composed]: admin, [decomposed]: both, "a#b": admin });
    expect(Option.getOrThrow(names.resolve(names.ref(composed)))).toBe(admin);
    expect(Option.getOrThrow(names.resolve(names.ref(decomposed)))).toBe(both);
    expect(Option.getOrThrow(names.resolve(names.ref("a#b")))).toBe(admin);
  });

  it("renders a negative Hash.string unsigned, padded to 8 digits", () => {
    for (let i = 0; i < 400; i++) {
      const policy = hasRole(`role-${i}`);
      const key = canonicalKey(policy);
      if (!Result.isSuccess(key) || Hash.string(key.success) >= 0) continue;
      const rendered = hashOf(definePolicies({ p: policy }).ref("p"));
      expect(rendered).toBe((Hash.string(key.success) >>> 0).toString(16).padStart(8, "0"));
      expect(rendered).toMatch(/^[0-9a-f]{8}$/);
      return;
    }
    throw new Error("no negative hash among 400 policies");
  });

  it("computes the key of one policy object once", () => {
    let reads = 0;
    const counted = hasCustom("counted", {
      get x() {
        reads += 1;
        return 1;
      },
    });
    const memo = definePolicies({ counted });
    const first = memo.ref("counted");
    expect(memo.ref("counted")).toBe(first);
    expect(Option.isSome(memo.resolve(first))).toBe(true);
    expect(definePolicies({ again: counted }).ref("again")).toMatch(/^again#[0-9a-f]{8}$/);
    expect(reads).toBe(1);
  });

  it("resolves every ref to the identical policy object", () => {
    FastCheck.assert(
      FastCheck.property(policyArbitrary(), FastCheck.string(), (policy, name) => {
        const named = definePolicies({ [name]: policy });
        const resolved = named.resolve(named.ref(name));
        return Option.isSome(resolved) && resolved.value === policy;
      }),
      { seed: 2026120301, numRuns: 300 },
    );
  });

  it("is not changed by a later edit of the record it was built from", () => {
    const record: Record<string, typeof admin> = { admin };
    const copy = definePolicies(record);
    record["late"] = both;
    expect(Option.isNone(copy.resolve(`late#${hashOf(catalog.ref("both"))}`))).toBe(true);
  });
});
