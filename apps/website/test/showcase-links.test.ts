/** The example-app walkthrough sends its reader on to the devtools showcase, which debugs that app (DEVX-01). */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const walkthrough = readFileSync(fileURLToPath(new URL("../src/content/docs/docs/walkthrough.mdx", import.meta.url)), "utf8");

describe("the walkthrough", () => {
  it("links to the devtools showcase", () => {
    expect(walkthrough).toContain("](/docs/devtools-showcase/)");
  });
});
