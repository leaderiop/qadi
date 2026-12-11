/**
 * The configuration `/qadi-cli/config` answers the served page (DVCLI-03, ADR-QD-249): decoded strictly through core's untrusted
 * decoder, with the catalogue held to `decodeCatalogue`'s own rules.
 */
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import { describe, expect, it } from "vitest";
import { hasPermission, permission, Policy } from "@qadi/core";
import { decodeCatalogue } from "@qadi/devtools";
import { decodeIslandConfig } from "../../island/IslandConfig.ts";

const viewer = { name: "viewer", permissions: [{ resource: "doc", action: "read" }], inherits: [] };
const catalogue = {
  version: 1,
  policies: { "doc-read": Schema.encodeSync(Policy)(hasPermission(permission("doc", "read"))) },
  roles: [viewer],
};

const upstreams = [{ label: "https://api.example.test/__qadi" }, { label: "https://edge.example.test/__qadi" }];

const decode = (value: unknown) => decodeIslandConfig(JSON.stringify(value));

describe("decodeIslandConfig", () => {
  it("decodes two labels and a catalogue", () => {
    const read = decode({ upstreams, catalogue });
    if (Result.isFailure(read)) return expect.fail(`expected a decode, got ${read.failure._tag}`);
    expect(read.success.upstreams.map(({ label }) => label)).toEqual([
      "https://api.example.test/__qadi",
      "https://edge.example.test/__qadi",
    ]);
    expect(Object.keys(read.success.catalogue?.policies ?? {})).toEqual(["doc-read"]);
    expect(read.success.catalogue?.roles).toEqual([viewer]);
  });

  it("decodes a config with no catalogue, and with no upstream", () => {
    expect(Result.isSuccess(decode({ upstreams }))).toBe(true);
    expect(Result.isSuccess(decode({ upstreams: [] }))).toBe(true);
  });

  it("refuses a key it does not know, at the top and inside an upstream", () => {
    expect(Result.isFailure(decode({ upstreams, extra: 1 }))).toBe(true);
    expect(Result.isFailure(decode({ upstreams: [{ label: "a", url: "https://x.test" }] }))).toBe(true);
  });

  it("refuses a label that is not a string and a body that is not an object", () => {
    expect(Result.isFailure(decode({ upstreams: [{ label: 1 }] }))).toBe(true);
    expect(Result.isFailure(decode({}))).toBe(true);
    expect(Result.isFailure(decode([]))).toBe(true);
  });

  it("names NotJson for text that is no JSON, without throwing", () => {
    const read = decodeIslandConfig("not json");
    expect(Result.isFailure(read) && read.failure._tag).toBe("NotJson");
  });

  it("refuses every catalogue that decodeCatalogue refuses", () => {
    const refused: ReadonlyArray<unknown> = [
      { ...catalogue, version: 2 },
      { ...catalogue, extra: 1 },
      { version: 1, policies: {} },
      { ...catalogue, roles: [{ ...viewer, extra: 1 }] },
    ];
    for (const bad of refused) {
      expect(decodeCatalogue(JSON.stringify(bad))._tag).toBe("Refused");
      expect(Result.isFailure(decode({ upstreams, catalogue: bad }))).toBe(true);
    }
  });
});
