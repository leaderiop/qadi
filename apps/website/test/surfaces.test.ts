import { readFileSync } from "node:fs";
import { allOf, eq, hasResourceAttribute, hasRole, subjectId, toJsonValue } from "@qadi/core";
import * as Effect from "effect/Effect";
import { describe, expect, it } from "vitest";
import { mirrorRegions, tokenText } from "../../../scripts/lib/landing-samples.mjs";
import { surfaceCan, surfacePolicy, surfacePresetId, surfaceRoute, surfaceSql } from "../src/data/landing-content.js";

interface Preset {
  readonly id: string;
  readonly policy: unknown;
}

const presets: ReadonlyArray<Preset> = JSON.parse(
  readFileSync(new URL("../src/data/playground-presets.json", import.meta.url), "utf8"),
);
const source = readFileSync(new URL("../src/data/landing-samples.md", import.meta.url), "utf8");
const { regions, problems } = mirrorRegions(source);

describe("the one-policy panel is tied to its playground preset (LAND-06)", () => {
  it("encodes the panel's builders to the preset's policy", async () => {
    expect(problems).toStrictEqual([]);
    const shown = (regions.get("surface-policy") ?? []).map((line: string) => line.trim());
    expect(shown).toContain(`hasRole("author"),`);
    expect(shown).toContain(`hasResourceAttribute("authorId", eq(subjectId())),`);

    const editOwnDraft = allOf([hasRole("author"), hasResourceAttribute("authorId", eq(subjectId()))]);
    const encoded = await Effect.runPromise(toJsonValue(editOwnDraft));
    const preset = presets.find((candidate) => candidate.id === surfacePresetId);
    expect(preset?.policy).toStrictEqual(encoded);
  });

  it("renders each surface's tokens as the text of its compiled region", () => {
    const rendered = [
      ["surface-policy", surfacePolicy],
      ["surface-route", surfaceRoute],
      ["surface-can", surfaceCan],
      ["surface-sql", surfaceSql],
    ] as const;
    for (const [name, lines] of rendered) {
      expect(lines.map(tokenText), name).toStrictEqual(regions.get(name));
    }
  });
});
