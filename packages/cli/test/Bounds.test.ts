import { readFileSync } from "node:fs";
import { describe, expect, it } from "@effect/vitest";
import { MAX_UPSTREAMS } from "../src/Bounds.ts";

describe("MAX_UPSTREAMS", () => {
  it("is the number of labels the dock's mount accepts", () => {
    // The CLI imports no `@qadi/devtools-ui` (AGENTS.md section 13c), so the dock's own constant is read where it is declared.
    const options = readFileSync(new URL("../../devtools-ui/src/Options.ts", import.meta.url), "utf8");
    const declared = /^export const MAX_UPSTREAMS = (\d+);$/m.exec(options);
    expect(declared).not.toBeNull();
    expect(MAX_UPSTREAMS).toBe(Number(declared?.[1]));
  });
});
