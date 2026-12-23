// @vitest-environment node
/** A published capture never shows personal or full-id text: each kind is planted here and must be named (DEVX-01). */
import { describe, expect, it } from "vitest";
import { forbiddenIn } from "../e2e/support/Forbidden.ts";

describe("what a capture may never hold", () => {
  it.each([
    ["a path", "at /Users/someone/app.ts"],
    ["a path", "at /home/someone/app.ts"],
    ["a path", "at C:\\app.ts"],
    ["an email address", "from someone@example.com"],
    ["a phone number", "call +33 6 12 34 56"],
    ["an evaluation id", "id 0f8fad5b-d9cb-469f-a165-70867728950e"],
    ["a trace id", "trace 4bf92f3577b34da6a3ce929d0e0e4736"],
    ["a span id", "span 00f067aa0ba902b7"],
  ])("names %s in %j", (what, text) => {
    expect(forbiddenIn(text)).toEqual([what]);
  });

  it("accepts what the dock draws: a short id, a duration and a policy path", () => {
    expect(forbiddenIn("Server yasmine the-tender DENY 0.6 ms 0f8fad5b at $.0.2.0")).toEqual([]);
  });
});
