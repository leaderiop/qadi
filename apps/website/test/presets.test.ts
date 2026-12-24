import { readFileSync } from "node:fs";
import { allOf, hasPermission, hasRole, permission, toJsonValue } from "@qadi/core";
import * as Effect from "effect/Effect";
import { describe, expect, it } from "vitest";
import { mirrorRegions } from "../../../scripts/lib/landing-samples.mjs";
import { CHANGESET_FOLDER_URL, formatDocsBanner } from "../../../scripts/lib/website-facts.mjs";
import { runPlayground } from "../src/playground/engine.js";
import { presetTexts } from "../src/playground/view.js";
import { reference } from "./reference.ts";

interface Preset {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly policy: unknown;
  readonly subject: unknown;
  readonly resource: unknown;
  readonly action: string;
  readonly expect: "Allow" | "Deny";
}

const presets: ReadonlyArray<Preset> = JSON.parse(
  readFileSync(new URL("../src/data/playground-presets.json", import.meta.url), "utf8"),
);
const landingSource = readFileSync(new URL("../src/data/landing-samples.md", import.meta.url), "utf8");

const decide = (preset: Preset, overrides: Partial<Pick<Preset, "action">> = {}) =>
  Effect.runPromise(runPlayground({ ...presetTexts(preset), ...overrides }));

describe("the six presets (PLAY-03)", () => {
  it("are the six named presets, in order, with unique ids", () => {
    expect(presets.map((preset) => preset.id)).toStrictEqual([
      "editor-reads-title",
      "anonymous-denied",
      "unwired-resolver-denies",
      "suspended-editor-refused",
      "author-edits-own-draft",
      "publish-needs-action",
    ]);
    expect(new Set(presets.map((preset) => preset.id)).size).toBe(presets.length);
  });

  it("write their summaries as plain text: the page sets them through textContent, so a backtick would show", () => {
    expect(presets.filter((preset) => preset.summary.includes("`")).map((preset) => preset.id)).toStrictEqual([]);
  });

  it("hold both verdicts", () => {
    expect(new Set(presets.map((preset) => preset.expect))).toStrictEqual(new Set(["Allow", "Deny"]));
  });

  for (const preset of presets) {
    it(`${preset.id}: runPlayground equals the core reference and its expected verdict`, async () => {
      const outcome = await decide(preset);
      if (outcome._tag !== "Decided") throw new Error(`expected a decision, got ${JSON.stringify(outcome)}`);
      const expected = await Effect.runPromise(
        reference({
          policy: preset.policy,
          subject: preset.subject,
          resource: preset.resource,
          action: preset.action,
        }),
      );
      expect({
        verdict: outcome.verdict,
        trace: outcome.trace,
        explanation: outcome.explanation,
        visibleFields: outcome.visibleFields,
        reason: outcome.reason,
      }).toStrictEqual(expected);
      expect(outcome.verdict).toBe(preset.expect);
    });
  }

  it("publish-needs-action loads as a Deny, allows with `publish`, and fails (never denies) with no action", async () => {
    const preset = presets.find((candidate) => candidate.id === "publish-needs-action");
    if (preset === undefined) throw new Error("publish-needs-action is missing");
    expect(preset.action).toBe("edit");
    expect(await decide(preset)).toMatchObject({ _tag: "Decided", verdict: "Deny" });
    expect(await decide(preset, { action: "publish" })).toMatchObject({ _tag: "Decided", verdict: "Allow" });
    expect(await decide(preset, { action: "" })).toMatchObject({ _tag: "Failed", error: "MissingAction" });
  });
});

describe("the presets are tied to the landing page (PLAY-03)", () => {
  it("encodes the hero's builders to presets 1 and 2's policy", async () => {
    const { regions, problems } = mirrorRegions(landingSource);
    expect(problems).toStrictEqual([]);
    const hero = (regions.get("hero") ?? []).join("\n");
    expect(hero).toContain(`hasRole("editor"),`);
    expect(hero).toContain(`hasPermission(readDoc, { fields: ["id", "title"] }),`);
    expect(landingSource).toContain(`const readDoc = permission("doc", "read");`);

    const canReadTitle = allOf([
      hasRole("editor"),
      hasPermission(permission("doc", "read"), { fields: ["id", "title"] }),
    ]);
    const encoded = await Effect.runPromise(toJsonValue(canReadTitle));
    expect(presets[0]?.policy).toStrictEqual(encoded);
    expect(presets[1]?.policy).toStrictEqual(encoded);
  });
});

describe("the notes link to the docs banner's folder (PLAY-05)", () => {
  it("exports the one constant the banner and the page both link to", () => {
    expect(CHANGESET_FOLDER_URL).toBe("https://github.com/leaderiop/qadi/tree/main/.changeset");
    expect(formatDocsBanner({ version: "1.2.3", pendingChanges: 2 })).toContain(`href="${CHANGESET_FOLDER_URL}"`);
  });
});
