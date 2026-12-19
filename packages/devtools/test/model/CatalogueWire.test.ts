/**
 * The catalogue file's codec (ADR-QD-249, BEH-QD-1053): a file's text becomes the dock's `Catalogue`
 * through core's untrusted decoder, and a refusal names a stage and never the text.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Schema from "effect/Schema";
import { hasPermission, MAX_DECODE_DEPTH, permission, Policy } from "@qadi/core";
import { CATALOGUE_TEXT_BOUND, decodeCatalogue } from "../../src/model/CatalogueWire.ts";
import type { CatalogueWireRead } from "../../src/model/CatalogueWire.ts";

const docPolicy = hasPermission(permission("doc", "read"));

const viewer = { name: "viewer", permissions: [{ resource: "doc", action: "read" }], inherits: [] };
const editor = { name: "editor", permissions: [{ resource: "doc", action: "write" }], inherits: [viewer] };

const encodePolicy = Schema.encodeSync(Policy);

const textOf = (value: unknown): string => JSON.stringify(value);

const valid = { version: 1, policies: { "doc-policy": encodePolicy(docPolicy) }, roles: [editor] };

const stageOf = (read: CatalogueWireRead): string => (read._tag === "Refused" ? read.stage : read._tag);

/** A marker no refusal may repeat: it sits in every hostile text below. */
const MARKER = "marker-7f3a91c2";

describe("decodeCatalogue", () => {
  it("decodes one named policy and one inheriting role to the dock's catalogue", () => {
    const read = decodeCatalogue(textOf(valid));
    if (read._tag !== "Decoded") return assert.fail(`expected Decoded, got ${read._tag}`);
    assert.deepStrictEqual(read.catalogue.policies?.["doc-policy"], docPolicy);
    assert.deepStrictEqual(read.catalogue.roles, [editor]);
  });

  it("decodes an empty catalogue", () => {
    const read = decodeCatalogue(textOf({ version: 1, policies: {}, roles: [] }));
    if (read._tag !== "Decoded") return assert.fail(`expected Decoded, got ${read._tag}`);
    assert.deepStrictEqual(read.catalogue, { policies: {}, roles: [] });
  });

  it("reads text of exactly CATALOGUE_TEXT_BOUND characters and refuses one more as TooLong", () => {
    const body = textOf({ version: 1, policies: {}, roles: [] });
    const atBound = body + " ".repeat(CATALOGUE_TEXT_BOUND - body.length);
    assert.strictEqual(atBound.length, CATALOGUE_TEXT_BOUND);
    assert.strictEqual(stageOf(decodeCatalogue(atBound)), "Decoded");
    assert.strictEqual(stageOf(decodeCatalogue(atBound + " ")), "TooLong");
  });

  it("refuses text at the bound for its content, not its length", () => {
    const atBound = "x".repeat(CATALOGUE_TEXT_BOUND);
    assert.strictEqual(stageOf(decodeCatalogue(atBound)), "NotJson");
  });

  it("refuses text that is not JSON as NotJson", () => {
    assert.strictEqual(stageOf(decodeCatalogue("not json")), "NotJson");
  });

  it("refuses a nesting past MAX_DECODE_DEPTH as TooDeep", () => {
    const depth = MAX_DECODE_DEPTH + 2;
    const nested = "[".repeat(depth) + "]".repeat(depth);
    assert.strictEqual(
      stageOf(decodeCatalogue(`{"version":1,"policies":{},"roles":[${nested}]}`)),
      "TooDeep",
    );
  });

  it("refuses every shape the schema does not name as Malformed", () => {
    const refused: ReadonlyArray<readonly [string, unknown]> = [
      ["another version", { ...valid, version: 2 }],
      ["an unknown top-level key", { ...valid, extra: 1 }],
      ["an unknown policy key", { ...valid, policies: { p: { ...encodePolicy(docPolicy), extra: 1 } } }],
      ["a role without a name", { ...valid, roles: [{ permissions: [], inherits: [] }] }],
      ["an inherited role without a name", { ...valid, roles: [{ ...editor, inherits: [{ permissions: [], inherits: [] }] }] }],
      ["a permission with a colon in a segment", { ...valid, roles: [{ ...viewer, permissions: [{ resource: "a:b", action: "read" }] }] }],
      ["an unknown role key", { ...valid, roles: [{ ...viewer, extra: 1 }] }],
      ["a missing roles key", { version: 1, policies: {} }],
      ["a policy that is not a policy", { ...valid, policies: { p: { _tag: "Nope" } } }],
      ["a non-object", [1, 2]],
    ];
    for (const [name, value] of refused) {
      assert.strictEqual(stageOf(decodeCatalogue(textOf(value))), "Malformed", name);
    }
  });

  it("keeps a policy named __proto__ as an own key, not the catalogue's prototype", () => {
    const read = decodeCatalogue(
      `{"version":1,"policies":{"__proto__":${textOf(encodePolicy(docPolicy))}},"roles":[]}`,
    );
    if (read._tag !== "Decoded") return assert.fail(`expected Decoded, got ${read._tag}`);
    const policies = read.catalogue.policies ?? {};
    assert.strictEqual(Object.getPrototypeOf(policies), Object.prototype);
    assert.deepStrictEqual(Object.keys(policies), ["__proto__"]);
  });

  it("never carries the text: a refusal holds its stage alone", () => {
    const depth = MAX_DECODE_DEPTH + 2;
    const hostile: ReadonlyArray<string> = [
      `not json ${MARKER}`,
      `{"version":1,"policies":{},"roles":[${"[".repeat(depth)}"${MARKER}"${"]".repeat(depth)}]}`,
      textOf({ ...valid, version: 2, [MARKER]: MARKER }),
      textOf({ version: 1, policies: {}, roles: [{ name: 1, [MARKER]: MARKER }] }),
      `${MARKER}${" ".repeat(CATALOGUE_TEXT_BOUND)}`,
    ];
    for (const text of hostile) {
      const read = decodeCatalogue(text);
      assert.strictEqual(read._tag, "Refused");
      const shown = JSON.stringify(read);
      assert.isFalse(shown.includes(MARKER), shown);
      assert.deepStrictEqual(Object.keys(read).sort(), ["_tag", "stage"]);
    }
  });
});
