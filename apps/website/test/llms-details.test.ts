import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { workspaceRoot } from "../../../scripts/lib/website-facts.mjs";
import { readDocsPages, renderLlmsDetails } from "../src/data/llms-details.js";

const pages = [
  { url: "/docs/", title: "Quickstart" },
  { url: "/docs/packages/core/", title: "@qadi/core" },
];
const pkg = (name: string, released: boolean) => ({ name, released });
const facts = (pendingChanges: number, packages = [pkg("@qadi/core", true)]) => ({ version: "1.2.3", pendingChanges, packages });

describe("llms.txt details (LEARN-09)", () => {
  it("lists one item per page with its title and absolute URL", () => {
    expect(renderLlmsDetails({ facts: facts(0), pages }).split("\n").filter((l) => l.startsWith("- "))).toEqual([
      "- [Quickstart](https://qadi.dev/docs/)",
      "- [@qadi/core](https://qadi.dev/docs/packages/core/)",
    ]);
  });

  it("lists every docs source except the 404 page, each with a title", () => {
    const root = workspaceRoot(process.cwd());
    const sources = readdirSync(`${root}/apps/website/src/content/docs/docs`, { recursive: true }).filter((f) =>
      /\.mdx?$/.test(String(f)),
    );
    const real = readDocsPages(root);
    expect(real).toHaveLength(sources.length);
    expect(real.every(({ title }) => title !== "")).toBe(true);
    expect(real.some(({ title }) => title === "Page not found")).toBe(false);
    expect(real[0]).toEqual({ url: "/docs/", title: "Quickstart" });
  });

  it("carries the docs-track-main line, as Markdown, exactly when changes are pending (NPMD-02)", () => {
    const pending = renderLlmsDetails({ facts: facts(2), pages });
    expect(pending).toContain("These docs track `main`. The last npm release is `1.2.3`;");
    expect(pending).toContain("[`2` pending changes](https://github.com/leaderiop/qadi/tree/main/.changeset)");
    expect(renderLlmsDetails({ facts: facts(0), pages })).not.toContain("track");
  });

  it("names exactly the unreleased packages", () => {
    const text = renderLlmsDetails({ facts: facts(0, [pkg("@qadi/core", true), pkg("@qadi/a", false), pkg("@qadi/b", false)]), pages });
    expect(text).toContain("Not on npm yet: `@qadi/a`, `@qadi/b`; their pages describe `main`.");
    expect(renderLlmsDetails({ facts: facts(0), pages })).not.toContain("Not on npm yet");
  });

  it("holds no heading, which the plugin refuses", () => {
    expect(renderLlmsDetails({ facts: facts(3, [pkg("@qadi/a", false)]), pages }).split("\n").some((l) => l.startsWith("#"))).toBe(false);
  });
});
