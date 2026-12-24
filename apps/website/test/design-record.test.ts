import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (name: string): string => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");

/**
 * The written record of the Arabic wordmark exception (SUX-04, FACT-06's last clause, D-04): DESIGN.md and PRODUCT.md
 * are prose no gate reads, so a later edit that drops the exception or restores a removed claim would pass every build.
 */
describe("DESIGN.md and PRODUCT.md record the Plex Sans Arabic exception (SUX-04, D-04)", () => {
  it("DESIGN.md names the one exception, for the wordmark only, never a fourth text face, self-hosted", () => {
    const design = read("DESIGN.md");
    expect(design).toMatch(/three faces, three fixed jobs[^\n]*One exception[^\n]*IBM Plex Sans Arabic[^\n]*قاضي[^\n]*never a fourth text face/);
    expect(design).toMatch(/\*\*Wordmark exception:\*\*[^\n]*IBM Plex Sans Arabic 500[^\n]*قاضي only[^\n]*self-hosted/);
  });

  it("PRODUCT.md names the Plex Sans Arabic wordmark and self-hosted faces", () => {
    expect(read("PRODUCT.md")).toMatch(/IBM Plex Sans Arabic[^\n]*self-hosted from the site's own origin/);
  });

  it("neither document keeps a Google Fonts mention or the header's stale 'not reworked yet' claims", () => {
    for (const text of [read("DESIGN.md"), read("PRODUCT.md")]) {
      expect(text).not.toMatch(/google fonts|fonts\.googleapis|fonts\.gstatic/i);
      expect(text).not.toMatch(/until the header is reworked|no separate mobile nav pattern/i);
    }
  });
});
