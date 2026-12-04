// @vitest-environment node
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("..", import.meta.url));

/** Every output chunk's code from one in-memory client build of the example in `mode`. */
const clientCode = async (mode: "production" | "e2e"): Promise<string> => {
  const built = await build({
    root,
    configFile: fileURLToPath(new URL("../vite.config.ts", import.meta.url)),
    mode,
    logLevel: "silent",
    build: { write: false },
  });
  const outputs = (Array.isArray(built) ? built : [built]).flatMap((result) => ("output" in result ? result.output : []));
  return outputs.flatMap((chunk) => (chunk.type === "chunk" ? [chunk.code] : [])).join("\n");
};

describe("the shipped client bundle", () => {
  it("the production bundle carries no test handle", async () => {
    const code = await clientCode("production");
    expect(code.length).toBeGreaterThan(0);
    expect(code).not.toContain("newsroomE2e");
    expect(code).not.toContain("decisionFetches");
  });

  it("the e2e bundle carries the handle, so the first test can fail", async () => {
    const code = await clientCode("e2e");
    expect(code).toContain("newsroomE2e");
    expect(code).toContain("decisionFetches");
  });
});
