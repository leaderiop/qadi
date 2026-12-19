import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, expect, it } from "@effect/vitest";

const manifest = (path: string): { readonly engines?: { readonly node?: string } } => JSON.parse(readFileSync(path, "utf8"));

const cli = manifest(new URL("../package.json", import.meta.url).pathname);
const platformNode = manifest(createRequire(import.meta.url).resolve("@effect/platform-node/package.json"));

/**
 * Gate 14 requires some `>=major.minor.patch` floor and skips the bin's runs below it, but reads no value, so a lowered floor
 * would pass it. This pins the floor DVCLI-04 states and ties it to the one the bin's server layers need (ADR-QD-250).
 */
describe("the Node floor @qadi/cli declares", () => {
  it("is >=22.19.0, the floor of @effect/platform-node its bin runs on", () => {
    expect(cli.engines?.node).toBe(">=22.19.0");
    expect(cli.engines?.node).toBe(platformNode.engines?.node);
  });
});
