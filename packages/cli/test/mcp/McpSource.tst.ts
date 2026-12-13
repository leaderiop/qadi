import { describe, expect, test } from "tstyche";
import type { CapturedAnswers, WhoCanQuestion } from "@qadi/devtools";
import type { McpSource } from "../../src/mcp/McpSource.ts";

describe("McpSource", () => {
  test("names a fixture answer and a captured snapshot, and no live source (T-127-93)", () => {
    expect<McpSource["_tag"]>().type.toBe<"Fixtures" | "Snapshot">();
  });

  test("carries a snapshot's captured answers, and is a source whoCan and simulate take as it is", () => {
    expect<Extract<McpSource, { readonly _tag: "Snapshot" }>["answers"]>().type.toBe<CapturedAnswers>();
    expect<McpSource>().type.toBeAssignableTo<WhoCanQuestion["source"]>();
  });
});
