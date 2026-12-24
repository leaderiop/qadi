import { describe, expect, it } from "vitest";
import { GITHUB_URL, NAV_LINKS, activeHref } from "../src/data/site-nav.js";
import { SITE_PAGES, pageFacts, pageTitle } from "../src/data/site-pages.js";

describe("one link list (SUX-05)", () => {
  it("holds the seven links in the one order", () => {
    expect(NAV_LINKS.map(({ href, label }) => [href, label])).toEqual([
      ["/", "Home"],
      ["/docs/", "Docs"],
      ["/playground/", "Playground"],
      ["/docs/devtools-showcase/", "Devtools"],
      ["/compare/", "Compare"],
      ["/blog/", "Blog"],
      ["/compliance/", "Compliance"],
    ]);
  });

  it("is frozen, and so is every link", () => {
    expect(Object.isFrozen(NAV_LINKS)).toBe(true);
    for (const link of NAV_LINKS) expect(Object.isFrozen(link)).toBe(true);
  });

  it("names the repository", () => {
    expect(GITHUB_URL).toBe("https://github.com/leaderiop/qadi");
  });

  it("marks the link a path is under", () => {
    const rows: Array<[string, string | undefined]> = [
      ["/", "/"],
      ["/docs/", "/docs/"],
      ["/docs/concepts/roles/", "/docs/"],
      ["/docs", "/docs/"],
      ["/docs/devtools-showcase/", "/docs/devtools-showcase/"],
      ["/docs/packages/devtools/", "/docs/"],
      ["/playground/", "/playground/"],
      ["/compare/", "/compare/"],
      ["/blog/", "/blog/"],
      ["/blog/introducing-qadi/", "/blog/"],
      ["/compliance/", "/compliance/"],
      ["/features/", undefined],
      ["/models/", undefined],
      ["/packages/", undefined],
      ["/404", undefined],
    ];
    for (const [path, expected] of rows) expect(activeHref(path), path).toBe(expected);
  });

  it("never marks a link for a path that only shares a prefix with it", () => {
    expect(activeHref("/documents/")).toBeUndefined();
    expect(activeHref("/blogger/")).toBeUndefined();
  });
});

describe("the page title registry (SUX-05)", () => {
  it("gives every registered path its title", () => {
    for (const { path, title } of SITE_PAGES) expect(pageTitle(path), path).toBe(title);
    expect(pageTitle("/")).toBe("Qadi — Effect-native authorization for TypeScript");
    expect(pageTitle("/features/")).toBe("Features — Qadi");
  });

  it("is frozen and names no path twice", () => {
    expect(Object.isFrozen(SITE_PAGES)).toBe(true);
    expect(new Set(SITE_PAGES.map(({ path }) => path)).size).toBe(SITE_PAGES.length);
  });

  it("throws on a path it does not know", () => {
    expect(() => pageTitle("/nowhere/")).toThrow(/no title is registered/);
  });
});

describe("the page facts registry (SUX-05, D-15)", () => {
  it("indexes the five content pages and every blog post, and no other", () => {
    const indexed = SITE_PAGES.filter(({ path }) => pageFacts(path).indexed).map(({ path }) => path);
    expect(indexed).toEqual(["/features/", "/models/", "/packages/", "/compare/", "/compliance/"]);
    expect(pageFacts("/blog/introducing-qadi/")).toEqual({ indexed: true, search: "dialog" });
    expect(pageFacts("/blog/2026/launch/")).toEqual({ indexed: true, search: "dialog" });
    expect(pageFacts("/blog/").indexed).toBe(false);
  });

  it("gives the playground a link to Search and every other page the dialog", () => {
    for (const { path } of SITE_PAGES) expect(pageFacts(path).search, path).toBe(path === "/playground/" ? "link" : "dialog");
  });

  it("throws on a path it does not know", () => {
    expect(() => pageFacts("/nowhere/")).toThrow(/no facts are registered/);
  });
});
