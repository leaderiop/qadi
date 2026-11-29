/**
 * The response a `MissingResourceId` without a `relation` gets: a 500 whose body is
 * its tag alone.
 *
 * A leaf whose name is not a string fails with a `MissingResourceId` that carries
 * no `relation`. Its body, encoded through the wire schema or projected for it,
 * holds no `relation` key, not even an `undefined` one, and the error answers the
 * status its wire schema states.
 */
import { MissingResourceId } from "@qadi/core";
import * as Schema from "effect/Schema";
import * as SchemaAST from "effect/SchemaAST";
import { describe, expect, it } from "vitest";
import { MissingResourceIdResponse, projectHttpEnforcementFailure, toResponse } from "../src/index.ts";

/** The `httpApiStatus` a schema states, on itself or on its key context, as `HttpApiBuilder`'s encoder reads it. */
const httpApiStatusOf = (schema: Schema.Top): number | undefined => {
  const own = SchemaAST.resolveAt<number>("httpApiStatus")(schema.ast);
  if (own !== undefined) return own;
  const keyed = schema.ast.context?.annotations?.["httpApiStatus"];
  return typeof keyed === "number" ? keyed : undefined;
};

describe("a MissingResourceId without a relation", () => {
  it("encodes and projects to a body of its tag alone, answered with a 500", () => {
    const error = new MissingResourceId({});
    const encoded = Schema.encodeSync(MissingResourceIdResponse)(error);
    const projected = projectHttpEnforcementFailure(error);
    expect(Object.keys(encoded)).toEqual(["_tag"]);
    expect(Object.keys(projected)).toEqual(["_tag"]);
    expect(encoded).toEqual({ _tag: "MissingResourceId" });
    expect(toResponse(error).status).toBe(500);
    expect(httpApiStatusOf(MissingResourceIdResponse)).toBe(500);
  });
});
