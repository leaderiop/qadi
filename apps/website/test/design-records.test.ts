import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { githubSlug, readDecisions, recordsOf } from "../src/data/design-records.js";

const ROOT = new URL("../../../", import.meta.url).pathname;
const BASE = "https://github.com/leaderiop/qadi/blob/main/";

/** LEARN-06: a page's records are derived from `spec/`, so a row cannot name the wrong decision. */
describe("recordsOf", () => {
  it("LEARN-06: sorts by kind then number, with each spec's own title", () => {
    const rows = recordsOf(ROOT, ["INV-QD-001", "ADR-QD-099", "ADR-QD-002", "BEH-QD-002"]);
    expect(rows.map((r) => r.id)).toEqual(["ADR-QD-002", "ADR-QD-099", "INV-QD-001", "BEH-QD-002"]);
    expect(rows[0].title).toBe("Policy ADT is schema-derived");
    expect(rows[2].title).toBe("Permission key uniqueness");
    expect(rows[3].title).toBe("The runtime lookup key");
  });

  it("LEARN-06: links a decision to its file, an invariant and a behaviour to a heading anchor", () => {
    const [adr, inv, beh] = recordsOf(ROOT, ["ADR-QD-002", "INV-QD-001", "BEH-QD-002"]);
    expect(adr.href).toBe(`${BASE}spec/decisions/002-schema-derived-policy-adt.md`);
    expect(inv.href).toBe(`${BASE}spec/invariants.md#inv-qd-001-permission-key-uniqueness`);
    expect(beh.href).toBe(`${BASE}spec/behaviors/01-permissions.md#beh-qd-002-the-runtime-lookup-key`);
  });

  it("LEARN-06: an unknown id fails with `unknown record`, naming the page", () => {
    expect(() => recordsOf(ROOT, ["ADR-QD-999"], "docs/x")).toThrow('[design-records] docs/x: unknown record "ADR-QD-999"');
  });

  it("LEARN-06: a repeated id fails with `duplicate record`", () => {
    expect(() => recordsOf(ROOT, ["ADR-QD-002", "ADR-QD-002"])).toThrow('duplicate record "ADR-QD-002"');
  });

  it("LEARN-06: every id a docs page already names resolves", () => {
    const ids = new Set<string>();
    for (const name of ["services-resolvers", "decision-lifecycle"]) {
      const text = readFileSync(`${ROOT}apps/website/src/content/docs/docs/concepts/${name}.md`, "utf8");
      for (const [id] of text.matchAll(/(?:ADR|INV|BEH)-QD-\d{3}/g)) ids.add(id);
    }
    expect(recordsOf(ROOT, [...ids]).length).toBe(ids.size);
  });
});

describe("githubSlug", () => {
  it.each([
    ["INV-QD-003: Codec/type identity", "inv-qd-003-codectype-identity"],
    ["INV-QD-004: Field visibility is a lattice with `undefined` at the top", "inv-qd-004-field-visibility-is-a-lattice-with-undefined-at-the-top"],
    ["INV-QD-006: Failure is not denial", "inv-qd-006-failure-is-not-denial"],
    ["INV-QD-034: An endpoint's authorization is declared, not inferred", "inv-qd-034-an-endpoints-authorization-is-declared-not-inferred"],
  ])("matches GitHub on %s", (heading, anchor) => {
    expect(githubSlug(heading)).toBe(anchor);
  });
});

describe("readDecisions", () => {
  it("refuses an entry without a title", () => {
    expect(() => readDecisions('entries:\n  - id: "ADR-QD-001"\n    file: "001-x.md"\n')).toThrow("lacks a file or a title");
  });
});
