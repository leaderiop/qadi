import { describe, expect, it } from "vitest";
import { escapeRegExp } from "../../../scripts/lib/regexp-escape.mjs";

describe("the gates' one regular-expression escape (IN-05)", () => {
  it("makes every metacharacter match itself, so a name cannot widen a pattern", () => {
    const meta = ".*+?^${}()|[]\\";
    expect(new RegExp(`^${escapeRegExp(meta)}$`).test(meta)).toBe(true);
    expect(new RegExp(`^${escapeRegExp("a.c")}$`).test("abc")).toBe(false);
    expect(new RegExp(`^${escapeRegExp("@qadi/core")}$`).test("@qadi/core")).toBe(true);
  });

  it("leaves a plain word unchanged", () => {
    expect(escapeRegExp("effect-ui_9")).toBe("effect-ui_9");
  });
});
