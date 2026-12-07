import { describe, expect, it } from "vitest";
import config from "../playwright.config.ts";

const ignore = config.projects?.find((p) => p.name === "chromium-editor")?.testIgnore;

describe("the editor project's testIgnore (IN-04)", () => {
  it("is a pattern", () => {
    expect(ignore).toBeInstanceOf(RegExp);
  });

  it("skips each spec that edits no field, by file name, under a relative or an absolute path", () => {
    for (const name of ["cold-start", "nav", "editor", "landing", "landing-motion", "landing-budget", "index-pages", "compare", "compliance", "site"]) {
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
