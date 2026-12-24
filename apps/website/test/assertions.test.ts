import { readFileSync } from "node:fs";
import {
  AuthSubjectWire,
  EvaluationServicesNone,
  ResourceWire,
  decideSubject,
  fromJsonValue,
  makeSubject,
  untrustedDecoder,
} from "@qadi/core";
import * as Effect from "effect/Effect";
import { describe, expect, it } from "vitest";
import { MAX_INPUT_LENGTH, runAssertions } from "../src/playground/engine.js";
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

const subjectDecoder = untrustedDecoder(AuthSubjectWire, { unknownKeys: "refuse" });
const resourceDecoder = untrustedDecoder(ResourceWire, { unknownKeys: "refuse" });

const anonymous = JSON.stringify({ id: "anonymous", roles: [], permissions: [], attributes: {} });
const editor = JSON.stringify({ id: "u1", roles: ["editor"], permissions: ["doc:read"], attributes: {} });
const roleEditor = `{"_tag":"HasRole","role":"editor"}`;
const resource = `{"id":"doc-1"}`;

const assertions = (input: { policy: string; resource: string; action: string; subjects: ReadonlyArray<string> }) =>
  Effect.runPromise(
    runAssertions({
      policy: input.policy,
      resource: input.resource,
      action: input.action,
      rows: input.subjects.map((subject) => ({ subject })),
    }),
  );

/** What core's `decideSubject` says of one subject, with no playground code in between. */
const referenceRow = (policyValue: unknown, subjectText: string, resourceValue: unknown, action: string, index: number) =>
  Effect.runPromise(
    Effect.gen(function* () {
      const policy = yield* fromJsonValue(policyValue);
      const wire = yield* Effect.fromResult(subjectDecoder.decodeText(subjectText));
      const outcome = yield* decideSubject(policy, makeSubject(wire), {
        resource: yield* Effect.fromResult(resourceDecoder.decode(resourceValue)),
        ...(action === "" ? {} : { action }),
      });
      return outcome._tag === "SubjectDecided"
        ? { _tag: "RowDecided", index, verdict: outcome.decision._tag, reason: outcome.decision._tag === "Deny" ? outcome.decision.reason : null }
        : { _tag: "RowFailed", index, error: outcome.error._tag, message: "" };
    }).pipe(Effect.provide(EvaluationServicesNone)),
  );

describe("runAssertions decides each row with core's decideSubject (PLAY-06)", () => {
  for (const preset of presets) {
    it(`${preset.id}: its subject and an anonymous one each get core's verdict and reason`, async () => {
      const texts = presetTexts(preset);
      const outcome = await assertions({ ...texts, subjects: [texts.subject, anonymous] });
      expect(outcome).toStrictEqual({
        _tag: "Asserted",
        rows: [
          await referenceRow(preset.policy, texts.subject, preset.resource, preset.action, 0),
          await referenceRow(preset.policy, anonymous, preset.resource, preset.action, 1),
        ],
      });
    });
  }

  it("two identical rows are two rows", async () => {
    const outcome = await assertions({ policy: roleEditor, resource, action: "read", subjects: [editor, editor] });
    expect(outcome).toStrictEqual({
      _tag: "Asserted",
      rows: [
        { _tag: "RowDecided", index: 0, verdict: "Allow", reason: null },
        { _tag: "RowDecided", index: 1, verdict: "Allow", reason: null },
      ],
    });
  });

  it("holds one row and twenty rows, and refuses twenty-one as TooMany on rows", async () => {
    const run = (count: number) =>
      assertions({ policy: roleEditor, resource, action: "read", subjects: Array.from({ length: count }, () => editor) });
    expect(await run(1)).toMatchObject({ _tag: "Asserted", rows: [{ index: 0 }] });
    const twenty = await run(20);
    expect(twenty._tag === "Asserted" && twenty.rows.map((row) => row.index)).toStrictEqual([...Array(20).keys()]);
    expect(await run(21)).toStrictEqual({
      _tag: "Refused",
      input: "rows",
      reason: "TooMany",
      message: "Assertions hold 21 rows; the limit is 20.",
    });
  });

  it("an empty row subject is that row's refusal and the other rows are still decided", async () => {
    const outcome = await assertions({ policy: roleEditor, resource, action: "read", subjects: [editor, "", anonymous] });
    expect(outcome).toMatchObject({
      _tag: "Asserted",
      rows: [
        { _tag: "RowDecided", index: 0, verdict: "Allow" },
        { _tag: "RowRefused", index: 1, input: "subject", reason: "NotJson" },
        { _tag: "RowDecided", index: 2, verdict: "Deny" },
      ],
    });
  });

  it("a row over the length bound is that row's TooLarge, not the request's", async () => {
    const outcome = await assertions({
      policy: roleEditor,
      resource,
      action: "read",
      subjects: [editor, "a".repeat(70_000)],
    });
    expect(outcome).toMatchObject({
      _tag: "Asserted",
      rows: [{ _tag: "RowDecided", index: 0 }, { _tag: "RowRefused", index: 1, input: "subject", reason: "TooLarge" }],
    });
  });

  it("a policy that needs an action and has none gives a failed row with an empty message, never a Deny", async () => {
    const outcome = await assertions({ policy: `{"_tag":"HasAction","action":"read"}`, resource, action: "", subjects: [editor] });
    expect(outcome).toStrictEqual({
      _tag: "Asserted",
      rows: [{ _tag: "RowFailed", index: 0, error: "MissingAction", message: "" }],
    });
  });

  it("an empty or malformed policy, resource or action refuses the whole request and decides no row", async () => {
    const base = { policy: roleEditor, resource, action: "read", subjects: [editor] };
    expect(await assertions({ ...base, policy: "" })).toMatchObject({ _tag: "Refused", input: "policy", reason: "NotJson" });
    expect(await assertions({ ...base, resource: "" })).toMatchObject({ _tag: "Refused", input: "resource", reason: "NotJson" });
    expect(await assertions({ ...base, resource: "[]" })).toMatchObject({
      _tag: "Refused",
      input: "resource",
      reason: "Malformed",
    });
    expect(await assertions({ ...base, action: "a".repeat(MAX_INPUT_LENGTH + 1) })).toMatchObject({
      _tag: "Refused",
      input: "action",
      reason: "TooLarge",
    });
  });

  it("every outcome survives structuredClone unchanged and holds no undefined", async () => {
    const hasUndefined = (value: unknown): boolean =>
      value === undefined ||
      (typeof value === "object" && value !== null && Object.values(value).some((item) => hasUndefined(item)));
    for (const subjects of [[editor, anonymous, ""], [editor]]) {
      const outcome = await assertions({ policy: roleEditor, resource, action: "read", subjects });
      expect(structuredClone(outcome)).toStrictEqual(outcome);
      expect(hasUndefined(outcome)).toBe(false);
    }
  });
});
