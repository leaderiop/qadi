/**
 * The catalogue file's codec (ADR-QD-249, BEH-QD-1053): a file's text becomes the dock's `Catalogue`
 * through core's untrusted decoder, and a refusal names a stage and never the text.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Schema from "effect/Schema";
import { hasPermission, permission, Policy } from "@qadi/core";
import { decodeCatalogue } from "../../src/model/CatalogueWire.ts";

const docPolicy = hasPermission(permission("doc", "read"));

const viewer = { name: "viewer", permissions: [{ resource: "doc", action: "read" }], inherits: [] };
const editor = { name: "editor", permissions: [{ resource: "doc", action: "write" }], inherits: [viewer] };

const encodePolicy = Schema.encodeSync(Policy);

const textOf = (value: unknown): string => JSON.stringify(value);

describe("decodeCatalogue", () => {
  it("decodes one named policy and one inheriting role to the dock's catalogue", () => {
    const read = decodeCatalogue(
      textOf({ version: 1, policies: { "doc-policy": encodePolicy(docPolicy) }, roles: [editor] }),
    );
    if (read._tag !== "Decoded") return assert.fail(`expected Decoded, got ${read._tag}`);
    assert.deepStrictEqual(read.catalogue.policies?.["doc-policy"], docPolicy);
    assert.deepStrictEqual(read.catalogue.roles, [editor]);
  });
});
