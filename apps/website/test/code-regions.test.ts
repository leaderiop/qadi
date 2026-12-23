import { describe, expect, it } from "vitest";
import { codeRegions, dedent } from "../../../scripts/lib/code-regions.mjs";
import { mirrorRegions, runLandingSamplesSelfCheck } from "../../../scripts/lib/landing-samples.mjs";

const excerpt = (...lines: Array<string>) => lines.join("\n");

describe("the named-region parser (LEARN-02)", () => {
  it("LEARN-02: a region returns its lines and the 1-based lines between its markers", () => {
    const { regions, problems } = codeRegions(
      excerpt("import x;", "// docs-excerpt: roles", "const a = 1;", "const b = 2;", "// docs-excerpt: end", "tail"),
      "docs-excerpt",
    );
    expect(problems).toStrictEqual([]);
    expect(regions.get("roles")).toStrictEqual({ first: 3, last: 4, lines: ["const a = 1;", "const b = 2;"] });
  });

  it("LEARN-02: a one-line region has first equal to last", () => {
    const { regions } = codeRegions(excerpt("// docs-excerpt: one", "x", "// docs-excerpt: end"), "docs-excerpt");
    expect(regions.get("one")).toStrictEqual({ first: 2, last: 2, lines: ["x"] });
  });

  it("LEARN-02: two regions of one name are a duplicate", () => {
    const region = ["// docs-excerpt: a", "x", "// docs-excerpt: end"];
    expect(codeRegions(excerpt(...region, ...region), "docs-excerpt").problems).toStrictEqual(["[duplicate-region] a"]);
  });

  it("LEARN-02: a start with no end is unterminated", () => {
    expect(codeRegions(excerpt("// docs-excerpt: a", "x"), "docs-excerpt").problems).toStrictEqual(["[unterminated] a"]);
  });

  it("LEARN-02: an end with no open region is reported, so a mistyped start is not read as no region", () => {
    const { problems } = codeRegions(excerpt("// docs-excerpts: a", "x", "// docs-excerpt: end"), "docs-excerpt");
    expect(problems).toStrictEqual(["[unopened-region] line 3"]);
  });

  it("LEARN-02: a start inside an open region is nested", () => {
    const { problems } = codeRegions(
      excerpt("// docs-excerpt: a", "x", "// docs-excerpt: b", "y", "// docs-excerpt: end"),
      "docs-excerpt",
    );
    expect(problems).toStrictEqual(["[nested-region] b"]);
  });

  it("LEARN-02: markers with nothing between them are empty", () => {
    expect(codeRegions(excerpt("// docs-excerpt: a", "// docs-excerpt: end"), "docs-excerpt").problems).toStrictEqual([
      "[empty-region] a",
    ]);
  });

  it("LEARN-02: the prefix is a parameter, so one grammar's marker is not the other's", () => {
    const text = excerpt("// landing-sample: a", "x", "// landing-sample: end");
    expect(codeRegions(text, "docs-excerpt").regions.size).toBe(0);
    expect(codeRegions(text, "landing-sample").regions.has("a")).toBe(true);
  });

  it("LEARN-02: an indented marker is found and its lines keep their indentation until dedent", () => {
    const { regions } = codeRegions(
      excerpt("function f() {", "  // docs-excerpt: in", "  const a = 1;", "    const b = 2;", "  // docs-excerpt: end", "}"),
      "docs-excerpt",
    );
    const lines = regions.get("in").lines;
    expect(lines).toStrictEqual(["  const a = 1;", "    const b = 2;"]);
    expect(dedent(lines)).toStrictEqual(["const a = 1;", "  const b = 2;"]);
  });

  it("LEARN-02: the landing mirror reads the same regions through the shared parser", () => {
    const { regions, problems } = mirrorRegions("```typescript\n// landing-sample: demo\nconst a = 1;  \n// landing-sample: end\n```\n");
    expect(problems).toStrictEqual([]);
    expect(regions.get("demo")).toStrictEqual(["const a = 1;"]);
    expect(runLandingSamplesSelfCheck()).toStrictEqual([]);
  });
});
