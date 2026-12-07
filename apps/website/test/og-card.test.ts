import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ORIGIN, SITE_CARD_TITLE, cardFor, cardTitle, ogImageAlt, ogImageUrl, ogKey } from "../src/data/og-card.js";

describe("the site origin is written once", () => {
  it("is the origin Astro builds the sitemap and canonical URLs on", () => {
    const config = readFileSync(new URL("../astro.config.mjs", import.meta.url), "utf8");
    expect(config.match(/^\s*site:\s*"([^"]+)"/m)?.[1]).toBe(ORIGIN);
  });
});

describe("share card text (SUX-06)", () => {
  it("strips a trailing em-dash suffix", () => {
    expect(cardTitle("Compare — Qadi")).toBe("Compare");
  });

  it("strips a trailing pipe suffix", () => {
    expect(cardTitle("Getting Started | Qadi")).toBe("Getting Started");
  });

  it("strips a leading wordmark", () => {
    expect(cardTitle("Qadi — Effect-native authorization for TypeScript")).toBe(SITE_CARD_TITLE);
  });

  it("leaves a title with no suffix alone", () => {
    expect(cardTitle("Access-control models")).toBe("Access-control models");
  });

  it("gives the landing's title the site card", () => {
    expect(cardFor("Qadi — Effect-native authorization for TypeScript")).toEqual({ title: SITE_CARD_TITLE, site: false });
  });

  it("gives a title with a digit the site card", () => {
    expect(cardFor("Upgrading to 0.11")).toEqual({ title: SITE_CARD_TITLE, site: true });
  });

  it("throws on an empty title", () => {
    expect(() => cardTitle("")).toThrow("no title");
    expect(() => cardTitle(" — Qadi")).toThrow("no title");
  });

  it("keys a page by its path", () => {
    expect(ogKey("/")).toBe("index");
    expect(ogKey("/docs/")).toBe("docs");
    expect(ogKey("/docs/concepts/roles/")).toBe("docs/concepts/roles");
    expect(ogKey("/blog/introducing-qadi/")).toBe("blog/introducing-qadi");
    expect(ogKey("/404")).toBe("404");
    expect(ogKey("/404.html")).toBe("404");
  });

  it("points a page at its own card, absolute on the site", () => {
    expect(ogImageUrl("/compare/", "Compare — Qadi")).toBe("https://qadi.dev/og/compare.png");
    expect(ogImageUrl("/", "Qadi — Effect-native authorization for TypeScript")).toBe("https://qadi.dev/og/index.png");
  });

  it("points a title with a digit at the site card", () => {
    expect(ogImageUrl("/docs/reference/upgrading/", "Upgrading to 0.11")).toBe("https://qadi.dev/og/index.png");
  });

  it("never returns a card title with a digit", () => {
    for (const title of ["Upgrading to 0.11", "404", "Qadi 2 — Qadi", "v1 | Qadi"]) {
      expect(cardFor(title).title).not.toMatch(/\d/);
      expect(ogImageAlt(title)).not.toMatch(/\d/);
    }
  });

  it("words the alt text from the card title", () => {
    expect(ogImageAlt("Compare — Qadi")).toBe("Compare, with the Qadi wordmark");
  });
});
