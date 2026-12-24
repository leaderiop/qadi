import { describe, expect, it } from "vitest";
import { rows } from "../src/data/compare.js";

describe("the comparison's reviewed corrections (LAND-05)", () => {
  it("scores Cerbos partial on deciding in-process, because its embedded PDP decides locally through Cerbos Hub", () => {
    const cell = rows.find((r) => r.id === "in-process")?.cells["cerbos"];
    expect(cell?.value).toBe("partial");
    expect(cell?.note).toMatch(/embedded PDP/);
    expect(cell?.note).toMatch(/Cerbos Hub/);
    expect(cell?.source).toMatch(/^https:\/\/docs\.cerbos\.dev\//);
  });
});
