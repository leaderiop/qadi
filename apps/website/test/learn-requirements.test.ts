import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

describe("the clauses of the LEARN requirements no gate reads", () => {
  it("LEARN-02: the walkthrough's last section is the step on to examples/http-advanced, and links it", () => {
    const last = read("../src/content/docs/docs/walkthrough.mdx").split(/^## /m).at(-1) ?? "";
    expect(last.split("\n")[0]).toBe("Next: `examples/http-advanced`");
    expect(last).toContain("](https://github.com/leaderiop/qadi/tree/main/examples/http-advanced)");
  });

  it("LEARN-08: one script under scripts/ packs a package, the shared pack-sandbox library", () => {
    const scripts = fileURLToPath(new URL("../../../scripts", import.meta.url));
    const packing = readdirSync(scripts, { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith(".mjs") && /\[\s*"pack"/.test(read(`../../../scripts/${file}`)))
      .sort();
    expect(packing).toEqual(["lib/pack-sandbox.mjs"]);
  });
});
