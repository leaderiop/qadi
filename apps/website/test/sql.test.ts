import { readFileSync } from "node:fs";
import {
  AuthSubjectWire,
  EvaluationServicesNone,
  currentSubjectLayer,
  fromJsonValue,
  makeSubject,
  toPredicate,
  untrustedDecoder,
} from "@qadi/core";
import { compileSql, type SqlDialect } from "@qadi/predicate-sql";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Result from "effect/Result";
import { describe, expect, it } from "vitest";
import { MAX_INPUT_LENGTH, runSql } from "../src/playground/engine.js";
import { presetTexts } from "../src/playground/view.js";

interface Preset {
  readonly id: string;
  readonly policy: unknown;
  readonly subject: unknown;
  readonly resource: unknown;
  readonly action: string;
}

const presets: ReadonlyArray<Preset> = JSON.parse(
  readFileSync(new URL("../src/data/playground-presets.json", import.meta.url), "utf8"),
);
const DIALECTS: ReadonlyArray<SqlDialect> = ["postgres", "mysql", "sqlite"];

const subjectDecoder = untrustedDecoder(AuthSubjectWire, { unknownKeys: "refuse" });

/** The text core's own error carries: `message`, or `reason` where `message` is empty. */
const textOfError = (error: object): string => {
  const message = "message" in error && typeof error.message === "string" ? error.message : "";
  return message !== "" ? message : "reason" in error && typeof error.reason === "string" ? error.reason : "";
};

/** The answer core and `@qadi/predicate-sql` give for parsed values, with no playground code in between. */
const reference = (policyValue: unknown, subjectValue: unknown, action: string, dialect: SqlDialect) =>
  Effect.runPromise(
    Effect.gen(function* () {
      const policy = yield* fromJsonValue(policyValue);
      const wire = yield* Effect.fromResult(subjectDecoder.decode(subjectValue));
      return yield* Effect.gen(function* () {
        const predicate = yield* toPredicate(policy, action === "" ? {} : { action });
        const fragment = yield* compileSql(predicate, { dialect });
        return { tag: predicate._tag, text: fragment.text, params: [...fragment.params] };
      }).pipe(Effect.provide(Layer.merge(EvaluationServicesNone, currentSubjectLayer(makeSubject(wire)))));
    }).pipe(Effect.result),
  );

const run = (input: { policy: string; subject: string; action: string; dialect: SqlDialect }) =>
  Effect.runPromise(runSql(input));

const editor = JSON.stringify({ id: "u1", roles: ["editor"], permissions: [], attributes: {} });
const base = { subject: editor, action: "read", dialect: "postgres" } as const;

describe("runSql equals core and predicate-sql (PLAY-09)", () => {
  for (const preset of presets) {
    for (const dialect of DIALECTS) {
      it(`${preset.id} on ${dialect} answers what toPredicate and compileSql answer`, async () => {
        const texts = presetTexts(preset);
        const outcome = await run({ policy: texts.policy, subject: texts.subject, action: texts.action, dialect });
        const expected = await reference(preset.policy, preset.subject, preset.action, dialect);
        if (Result.isSuccess(expected)) {
          expect(outcome).toStrictEqual({
            _tag: "Compiled",
            text: expected.success.text,
            params: expected.success.params,
            constant: expected.success.tag === "True" ? "true" : expected.success.tag === "False" ? "false" : null,
          });
        } else {
          expect(outcome).toStrictEqual({
            _tag: "NotCompilable",
            error: expected.failure._tag,
            message: textOfError(expected.failure),
          });
        }
      });
    }
  }

  it("a policy that restricts fields is not compilable, and says so in core's words", async () => {
    const texts = presetTexts(presets[0] as Preset);
    expect(await run({ ...base, policy: texts.policy, subject: texts.subject })).toStrictEqual({
      _tag: "NotCompilable",
      error: "PolicyNotTranslatable",
      message: "the policy restricts visible fields, and a predicate selects rows rather than columns",
    });
  });

  it("a constant false is FALSE with no parameters, a constant true is TRUE, a row filter has no constant", async () => {
    const denied = await run({ ...base, policy: `{"_tag":"HasRole","role":"admin"}` });
    expect(denied).toStrictEqual({ _tag: "Compiled", text: "FALSE", params: [], constant: "false" });
    const allowed = await run({ ...base, policy: `{"_tag":"HasRole","role":"editor"}` });
    expect(allowed).toStrictEqual({ _tag: "Compiled", text: "TRUE", params: [], constant: "true" });
    const texts = presetTexts(presets[4] as Preset);
    const filter = await run({ ...base, policy: texts.policy, subject: texts.subject, action: texts.action });
    expect(filter).toStrictEqual({ _tag: "Compiled", text: `"authorId" = $1`, params: ["u3"], constant: null });
  });

  it("a column that is not a safe identifier is refused by name, and no parameter value reaches the text", async () => {
    const column = `a"; DROP TABLE x;--`;
    const policy = JSON.stringify({
      _tag: "HasResourceAttribute",
      attribute: column,
      matcher: { _tag: "Eq", ref: { _tag: "SubjectIdRef" } },
    });
    const outcome = await run({ ...base, policy });
    expect(outcome).toMatchObject({ _tag: "NotCompilable", error: "PredicateNotRenderable" });
    expect(JSON.stringify(outcome)).toContain("is not a safe identifier");

    const value = "u1'; DROP TABLE y;--";
    const filter = await run({
      ...base,
      subject: JSON.stringify({ id: value, roles: [], permissions: [], attributes: {} }),
      policy: JSON.stringify({
        _tag: "HasResourceAttribute",
        attribute: "authorId",
        matcher: { _tag: "Eq", ref: { _tag: "SubjectIdRef" } },
      }),
    });
    if (filter._tag !== "Compiled") throw new Error(`expected a fragment, got ${JSON.stringify(filter)}`);
    expect(filter.params).toStrictEqual([value]);
    expect(filter.text).not.toContain(value);
  });

  it("a policy that needs an action and has none is not compilable, with an empty message", async () => {
    expect(await run({ ...base, policy: `{"_tag":"HasAction","action":"read"}`, action: "" })).toStrictEqual({
      _tag: "NotCompilable",
      error: "MissingAction",
      message: "",
    });
  });

  it("refuses an empty policy as NotJson on policy, and an oversized subject as TooLarge on subject", async () => {
    expect(await run({ ...base, policy: "" })).toMatchObject({ _tag: "Refused", input: "policy", reason: "NotJson" });
    expect(await run({ ...base, policy: `{"_tag":"HasRole","role":"editor"}`, subject: "a".repeat(MAX_INPUT_LENGTH + 1) })).toMatchObject({
      _tag: "Refused",
      input: "subject",
      reason: "TooLarge",
    });
  });

  it("every outcome survives structuredClone unchanged", async () => {
    for (const preset of presets) {
      const texts = presetTexts(preset);
      for (const dialect of DIALECTS) {
        const outcome = await run({ policy: texts.policy, subject: texts.subject, action: texts.action, dialect });
        expect(structuredClone(outcome)).toStrictEqual(outcome);
      }
    }
  });
});
