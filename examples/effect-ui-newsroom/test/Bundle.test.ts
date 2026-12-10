// @vitest-environment node
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("..", import.meta.url));

/** Every output chunk's code from one in-memory client build of the example in `mode`. */
const clientCode = async (mode: "production" | "e2e" | "development"): Promise<string> => {
  const built = await build({
    root,
    configFile: fileURLToPath(new URL("../vite.config.ts", import.meta.url)),
    mode,
    logLevel: "silent",
    // Vitest runs with NODE_ENV=test, so Vite's own `development|production` condition would resolve to `development` and
    // a production build would take the live sandbox. A shell build has no NODE_ENV and resolves the mode's own condition; say so.
    // The e2e build is the production one plus the test handle (`pnpm build:e2e`), so it resolves `production`.
    resolve: { conditions: ["module", "browser", mode === "e2e" ? "production" : mode] },
    build: { write: false },
  });
  const outputs = (Array.isArray(built) ? built : [built]).flatMap((result) => ("output" in result ? result.output : []));
  return outputs.flatMap((chunk) => (chunk.type === "chunk" ? [chunk.code] : [])).join("\n");
};

/** The build marker the live sandbox controller carries; no production build may hold it (ADR-QD-248, INV-QD-501). */
const SANDBOX_SENTINEL = "qadi-sandbox-live";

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

  it("the production bundle carries no live sandbox", async () => {
    expect(await clientCode("production")).not.toContain(SANDBOX_SENTINEL);
  });

  it("the e2e bundle, which the production end-to-end project serves, carries no live sandbox", async () => {
    expect(await clientCode("e2e")).not.toContain(SANDBOX_SENTINEL);
  });

  it("the production bundle holds the off controller", async () => {
    expect(await clientCode("production")).toContain("NotDevelopment");
  });

  it("the development bundle holds the sentinel the panel writes into the page, so the absence above can fail", async () => {
    const code = await clientCode("development");
    expect(code).toContain(SANDBOX_SENTINEL);
  });
});
