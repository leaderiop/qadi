import { expect, test } from "./fixtures.ts";

/**
 * The Arabic wordmark joins its letters in every engine (SUX-04). It runs in Chromium, Firefox and WebKit (the
 * `CROSS_ENGINE` match in `playwright.config.ts`), because joining is a shaping property of each engine.
 *
 * Joined means the run is narrower than the same letters forced into isolated forms with a zero-width non-joiner
 * between them, in the same face. Measured at 15px in all three engines: joined 32.95, isolated 44.77, a ratio of
 * 0.736. The system Arabic fallback measures 0.859 (Chromium) and 0.878 (Firefox, WebKit), so a ratio under 0.8
 * separates the brand face joined from anything else. The face itself is proved by a loaded `FontFace`, never by
 * `document.fonts.check`, which answers true for a family that does not exist.
 */
const PAGES = [
  { path: "/", runs: 2 },
  { path: "/docs/", runs: 1 },
  { path: "/blog/introducing-qadi/", runs: 1 },
  { path: "/compliance/", runs: 1 },
] as const;

test.use({ viewport: { width: 1440, height: 900 } });

for (const { path, runs } of PAGES) {
  test(`SUX-04: the Arabic wordmark on ${path} is joined, in IBM Plex Sans Arabic, lang="ar", with no letter-spacing`, async ({ page }) => {
    await page.goto(path, { waitUntil: "load" });
    const { loaded, found } = await page.locator(".wordmark-ar").evaluateAll(async (elements) => {
      await document.fonts.ready;
      const face = [...document.fonts].find((f) => f.family.replaceAll('"', "").startsWith("IBM Plex Sans Arabic") && f.status === "loaded");
      const found = elements.map((el) => {
        const probe = el.cloneNode() as HTMLElement; // same class, lang and dir
        probe.textContent = "ق\u200Cا\u200Cض\u200Cي"; // ZWNJ forces the isolated forms
        el.after(probe);
        const joined = el.getBoundingClientRect().width;
        const isolated = probe.getBoundingClientRect().width;
        probe.remove();

        const box = el.getBoundingClientRect();
        const holder = el.closest("a, footer");
        const holderBox = holder?.getBoundingClientRect();
        const inside =
          holderBox !== undefined &&
          box.left >= holderBox.left - 0.5 &&
          box.right <= holderBox.right + 0.5 &&
          box.top >= holderBox.top - 0.5 &&
          box.bottom <= holderBox.bottom + 0.5;

        // For a run in the header, no ancestor up to the header's root may clip.
        const header = el.closest("header");
        const clipping: Array<string> = [];
        if (header !== null) {
          for (let node = el.parentElement; node !== null; node = node === header ? null : node.parentElement) {
            const style = getComputedStyle(node);
            for (const value of [style.overflowX, style.overflowY]) {
              if (value === "clip" || value === "hidden") clipping.push(`${node.tagName.toLowerCase()}.${node.className} ${value}`);
            }
          }
        }

        return {
          text: el.textContent,
          lang: el.getAttribute("lang"),
          letterSpacing: getComputedStyle(el).letterSpacing,
          ratio: joined / isolated,
          inside,
          clipping,
        };
      });
      return { loaded: face !== undefined, found };
    });

    expect(loaded, "a loaded IBM Plex Sans Arabic FontFace").toBe(true);
    expect(found, `the wordmark runs on ${path}`).toHaveLength(runs);
    for (const run of found) {
      expect(run.text).toBe("قاضي");
      expect(run.lang).toBe("ar");
      expect(["0px", "normal"]).toContain(run.letterSpacing);
      expect(run.ratio, "joined width over the ZWNJ-separated control").toBeLessThan(0.8);
      expect(run.inside, "the run lies inside its link or footer").toBe(true);
      expect(run.clipping, "no ancestor of a header run clips").toEqual([]);
    }
  });
}
