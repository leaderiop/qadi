import { describe, expect, it } from "vitest";
import config from "../playwright.config.ts";

const ignore = config.projects?.find((p) => p.name === "chromium-editor")?.testIgnore;

describe("the editor project's testIgnore (IN-04)", () => {
  it("is a pattern", () => {
    expect(ignore).toBeInstanceOf(RegExp);
  });

  it("skips each spec that edits no field, by file name, under a relative or an absolute path", () => {
    for (const name of ["cold-start", "nav", "editor", "landing", "landing-motion", "landing-budget", "index-pages", "compare", "compliance", "site", "wordmark", "header", "rail", "hero-code"]) {
      expect((ignore as RegExp).test(`${name}.spec.ts`), name).toBe(true);
      expect((ignore as RegExp).test(`/repo/apps/website/e2e/${name}.spec.ts`), name).toBe(true);
    }
  });

  it("does not swallow a spec that merely ends in a skipped name", () => {
    for (const name of ["website", "subnav", "xsite", "playground", "workbench"]) {
      expect((ignore as RegExp).test(`/repo/apps/website/e2e/${name}.spec.ts`), name).toBe(false);
    }
  });
});

describe("the editor project's testIgnore and the docs spec (LEARN-05)", () => {
  it("skips docs.spec.ts under a relative and an absolute path, and no spec that merely ends in docs", () => {
    expect((ignore as RegExp).test("docs.spec.ts")).toBe(true);
    expect((ignore as RegExp).test("/repo/apps/website/e2e/docs.spec.ts")).toBe(true);
    expect((ignore as RegExp).test("/repo/apps/website/e2e/subdocs.spec.ts")).toBe(false);
  });
});

describe("the cross-engine projects' testMatch (SUX-04)", () => {
  for (const project of ["firefox", "webkit"]) {
    const match = config.projects?.find((p) => p.name === project)?.testMatch;

    it(`${project} runs the wordmark, header, rail, hero-code, landing-motion and landing-budget specs under a relative or an absolute path`, () => {
      expect(match).toBeInstanceOf(RegExp);
      for (const name of ["wordmark", "header", "rail", "hero-code", "landing-motion", "landing-budget"]) {
        expect((match as RegExp).test(`${name}.spec.ts`), name).toBe(true);
        expect((match as RegExp).test(`/repo/apps/website/e2e/${name}.spec.ts`), name).toBe(true);
      }
    });

    it(`${project} runs none of the Chromium-only specs`, () => {
      for (const name of ["site", "playground", "editor", "landing"]) {
        expect((match as RegExp).test(`/repo/apps/website/e2e/${name}.spec.ts`), name).toBe(false);
      }
    });
  }
});
