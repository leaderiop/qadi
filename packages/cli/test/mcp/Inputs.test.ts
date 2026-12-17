import { describe, expect, it } from "@effect/vitest";
import { MAX_DECODE_DEPTH } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Schema from "effect/Schema";
import { INPUT_TEXT_BOUND } from "../../src/Bounds.ts";
import { ToolRefusal } from "../../src/mcp/Answers.ts";
import { decodeInput, InputRefused, jsonTextParam } from "../../src/mcp/Inputs.ts";
import { HOSTILE_STRINGS } from "../support/HostileCorpus.ts";

const Subject = Schema.Struct({ id: Schema.String, roles: Schema.Array(Schema.String) });

/** Text of `depth` arrays inside one another: its innermost array sits at depth `depth - 1`, and the decoder refuses a value deeper than its bound. */
const nested = (depth: number): string => `${"[".repeat(depth)}${"]".repeat(depth)}`;

describe("decodeInput", () => {
  it.effect("decodes JSON text that is the schema's shape", () =>
    Effect.gen(function* () {
      expect(yield* decodeInput("subject", '{"id":"alice","roles":["admin"]}', Subject)).toEqual({ id: "alice", roles: ["admin"] });
    }),
  );

  it.effect("refuses text that is not JSON as NotJson", () =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(decodeInput("subject", "{", Subject))).toEqual({ _tag: "InputRefused", field: "subject", reason: "NotJson" });
    }),
  );

  it.effect("refuses nesting one level past the decoder's bound as TooDeep, and admits it at the bound", () =>
    Effect.gen(function* () {
      const Anything = Schema.Unknown;
      const past = yield* Effect.flip(decodeInput("resource", nested(MAX_DECODE_DEPTH + 2), Anything));
      expect(past).toEqual({ _tag: "InputRefused", field: "resource", reason: "TooDeep" });
      expect(Exit.isSuccess(yield* Effect.exit(decodeInput("resource", nested(MAX_DECODE_DEPTH + 1), Anything)))).toBe(true);
    }),
  );

  it.effect("refuses an extra key and a wrong shape as Malformed", () =>
    Effect.gen(function* () {
      const extra = yield* Effect.flip(decodeInput("subject", '{"id":"alice","roles":[],"admin":true}', Subject));
      const wrong = yield* Effect.flip(decodeInput("subject", '{"id":1,"roles":[]}', Subject));
      expect([extra.reason, wrong.reason]).toEqual(["Malformed", "Malformed"]);
      expect([extra.field, wrong.field]).toEqual(["subject", "subject"]);
    }),
  );

  it.effect("names no part of the input in a refusal, whatever the input says", () =>
    Effect.gen(function* () {
      for (const { name, text } of HOSTILE_STRINGS) {
        for (const input of [text, JSON.stringify({ id: text, roles: [], extra: text }), `{"id":"${text.slice(0, 50)}`]) {
          const refusal = yield* Effect.flip(decodeInput("subject", input, Subject));
          expect([name, JSON.stringify(refusal).includes(text.slice(0, 20))]).toEqual([name, false]);
          expect(Object.keys(refusal).sort()).toEqual(["_tag", "field", "reason"]);
        }
      }
    }),
  );

  it("is a refusal a tool may fail with, decoded by the shared failure schema", () => {
    const refusal: InputRefused = { _tag: "InputRefused", field: "subject", reason: "TooDeep" };
    expect(Schema.decodeUnknownSync(ToolRefusal)(refusal)).toEqual(refusal);
    expect(Schema.is(InputRefused)({ ...refusal, reason: "Other" })).toBe(false);
  });
});

describe("jsonTextParam", () => {
  const parameter = jsonTextParam("A subject as JSON text.");

  it("admits text of the bound and refuses one character more", () => {
    expect(Schema.is(parameter)("a".repeat(INPUT_TEXT_BOUND))).toBe(true);
    expect(Schema.is(parameter)("a".repeat(INPUT_TEXT_BOUND + 1))).toBe(false);
    expect(INPUT_TEXT_BOUND).toBe(100_000);
  });

  it("is a string of that bound with its description in the tool's JSON schema, and nothing recursive", () => {
    const document = Schema.toJsonSchemaDocument(parameter);
    expect(document.schema).toEqual({
      type: "string",
      maxLength: INPUT_TEXT_BOUND,
      description: "A subject as JSON text.",
    });
    expect(document.definitions).toEqual({});
  });

  it("refuses a value that is not text", () => {
    expect(Schema.is(parameter)({ id: "alice" })).toBe(false);
  });
});
