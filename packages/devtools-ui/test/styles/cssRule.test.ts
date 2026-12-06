import { describe, expect, it } from "vitest";
import { declarationsOf } from "./cssRule.ts";

const CSS = `
/* a comment with .a { color: red; } in it */
.a, .b:hover, :is(.c, .d) { color: red; margin: 0 }
.a { color: blue; padding: 1px }
@media (forced-colors: active) { .a { color: CanvasText; } .z { outline-style: dashed; } }
@keyframes pulse { from { color: red; } to { color: blue; } }
.nested { background: linear-gradient(to right, red 10%, blue); }
`;

describe("declarationsOf (the helper every pinned lens rule reads through)", () => {
  it("finds a selector inside a selector list, one with a pseudo-class and one inside a function", () => {
    expect(declarationsOf(CSS, ".b:hover").get("margin")).toBe("0");
    expect(declarationsOf(CSS, ":is(.c, .d)").get("margin")).toBe("0");
    expect(declarationsOf(CSS, ".c").size).toBe(0);
  });

  it("lets a later declaration of the same property win and keeps the others", () => {
    const found = declarationsOf(CSS, ".a");
    expect(found.get("color")).toBe("blue");
    expect(found.get("margin")).toBe("0");
    expect(found.get("padding")).toBe("1px");
  });

  it("finds a rule inside the named media block only with that media option, and top-level rules only without it", () => {
    expect(declarationsOf(CSS, ".z").size).toBe(0);
    expect(declarationsOf(CSS, ".z", { media: "(forced-colors: active)" }).get("outline-style")).toBe("dashed");
    expect(declarationsOf(CSS, ".a", { media: "(forced-colors: active)" }).get("color")).toBe("CanvasText");
    expect(declarationsOf(CSS, ".a", { media: "(prefers-reduced-motion: reduce)" }).size).toBe(0);
  });

  it("ignores a comment and an at-rule that is not a media block", () => {
    expect(declarationsOf(CSS, "from").size).toBe(0);
    expect(declarationsOf(CSS, ".a").get("color")).not.toBe("red");
  });

  it("keeps a value that holds a comma inside a function whole", () => {
    expect(declarationsOf(CSS, ".nested").get("background")).toBe("linear-gradient(to right, red 10%, blue)");
  });

  it("answers an empty map for an absent selector", () => {
    expect(declarationsOf(CSS, ".absent").size).toBe(0);
    expect(declarationsOf("", ".a").size).toBe(0);
  });
});
