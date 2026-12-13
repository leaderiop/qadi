import { describe, expect, test } from "tstyche";
import type { McpSource } from "../../src/mcp/McpSource.ts";

describe("McpSource", () => {
  test("names a fixture answer and a captured snapshot, and no live source (T-127-93)", () => {
    expect<McpSource["_tag"]>().type.toBe<"Fixtures" | "Snapshot">();
  });

  test("carries the instant a snapshot was captured", () => {
    expect<Extract<McpSource, { readonly _tag: "Snapshot" }>["capturedAt"]>().type.toBe<number>();
  });
});
