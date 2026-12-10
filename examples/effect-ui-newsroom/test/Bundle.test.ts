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
    // Vitest runs with NODE_ENV=test, so Vite's own `development|production` condition would resolve to `development` and
    // a production build would take the live sandbox. A shell build has no NODE_ENV and resolves `production`; say so.
    resolve: mode === "production" ? { conditions: ["module", "browser", "production"] } : {},
    build: { write: false },
  });
  const outputs = (Array.isArray(built) ? built : [built]).flatMap((result) => ("output" in result ? result.output : []));
  return outputs.flatMap((chunk) => (chunk.type === "chunk" ? [chunk.code] : [])).join("\n");
};

/** The build marker the live sandbox controller carries; no production build may hold it (ADR-QD-248, INV-QD-501). */
const SANDBOX_SENTINEL = "qadi-sandbox-live";

/**
 * Every output chunk's code from an in-memory build of the island's sandbox entry under the given conditions.
 *
 * The entry is the one module that names `#sandbox`, so the build resolves it by the package's `imports` map the way a
 * host's bundler does: `development` gives the live controller and `production` the off one. The newsroom's own client
 * does not reach the sandbox until the Sandbox tab does, so this is the build that shows the condition working.
 */
const sandboxEntryCode = async (condition: "development" | "production"): Promise<string> => {
  const built = await build({
    configFile: false,
    root,
    mode: condition,
    logLevel: "silent",
    resolve: { conditions: ["module", "browser", condition] },
    build: {
      write: false,
      // A library build keeps the entry's exports, which an application build would drop as unused.
      lib: { entry: fileURLToPath(new URL("../../../packages/devtools-ui/src/sandbox/Sandbox.ts", import.meta.url)), formats: ["es"] },
    },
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

  it("the production bundle carries no live sandbox", async () => {
    expect(await clientCode("production")).not.toContain(SANDBOX_SENTINEL);
  });

  it("the sandbox entry built for production holds the off controller and not the sentinel", async () => {
    const code = await sandboxEntryCode("production");
    expect(code).toContain("NotDevelopment");
    expect(code).not.toContain(SANDBOX_SENTINEL);
  });

  it("the sandbox entry built under development holds the sentinel, so the absence above can fail", async () => {
    const code = await sandboxEntryCode("development");
    expect(code).toContain(SANDBOX_SENTINEL);
    expect(code).not.toContain("NotDevelopment");
  });
});
