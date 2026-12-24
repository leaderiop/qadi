import { readFileSync } from "node:fs";
import {
  AuthSubjectWire,
  EvaluationServicesNone,
  ResourceWire,
  currentSubjectLayer,
  decide,
  diffTraces,
  flippedAt,
  fromJsonValue,
  makeSubject,
  tracePathKey,
  untrustedDecoder,
  type Trace,
  type TraceDifference,
} from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { describe, expect, it } from "vitest";
import { makeDiffSession } from "../src/playground/engine.js";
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

const subject = { id: "u1", roles: ["editor"], permissions: ["doc:read"], attributes: {} };
const resource = { id: "doc-1" };
const role = (name: string) => ({ _tag: "HasRole", role: name });
const fieldsOf = (policy: unknown, action = "read") => ({
  policy: JSON.stringify(policy),
  subject: JSON.stringify(subject),
  resource: JSON.stringify(resource),
  action,
});

const run = <A>(effect: Effect.Effect<A>) => Effect.runPromise(effect);

/** The trace core makes for parsed values, with no playground code in between. */
const traceOf = (policyValue: unknown, subjectValue: unknown, resourceValue: unknown, action: string): Promise<Trace> =>
  Effect.runPromise(
    Effect.gen(function* () {
      const policy = yield* fromJsonValue(policyValue);
      const wire = yield* Effect.fromResult(subjectDecoder.decode(subjectValue));
      const decision = yield* decide(policy, {
        resource: yield* Effect.fromResult(resourceDecoder.decode(resourceValue)),
        ...(action === "" ? {} : { action }),
      }).pipe(Effect.provide(Layer.merge(EvaluationServicesNone, currentSubjectLayer(makeSubject(wire)))));
      return decision.trace;
    }),
  );

/**
 * A difference as the page reads it, written generically from the entries core's value holds so it shares no
 * per-kind code with the engine: the path as text, `undefined` as `null`, an obligation as `{ id, advisory }`.
 */
const projected = (difference: TraceDifference): Record<string, unknown> => {
  const optional: Record<string, null> =
    difference._tag === "VerdictChanged"
      ? { label: null, beforeReason: null, afterReason: null }
      : difference._tag === "ReasonChanged"
        ? { before: null, after: null }
        : {};
  const row: Record<string, unknown> = {
    kind: difference._tag,
    path: tracePathKey(difference.path),
    policyTag: difference.policyTag,
    ...optional,
  };
  for (const [key, value] of Object.entries(difference)) {
    if (key === "_tag" || key === "path" || key === "policyTag") continue;
    row[key] =
      value === undefined
        ? null
        : Array.isArray(value)
          ? value.map((item) =>
              typeof item === "object" && item !== null && "advisory" in item ? { id: item.id, advisory: item.advisory } : item,
            )
          : value;
  }
  return row;
};

const hasUndefined = (value: unknown): boolean =>
  value === undefined ||
  (typeof value === "object" && value !== null && Object.values(value).some((item) => hasUndefined(item)));

describe("the diff session compares traces through core (PLAY-07)", () => {
  it("compare before any pin is NoBaseline", async () => {
    const session = makeDiffSession();
    expect(await run(session.compare(fieldsOf(role("editor"))))).toStrictEqual({ _tag: "NoBaseline" });
  });

  it("pinning a preset and comparing the same preset has no differences and no flip", async () => {
    const session = makeDiffSession();
    const texts = presetTexts(presets[0] as Preset);
    expect(await run(session.pin(texts))).toStrictEqual({ _tag: "Pinned", verdict: "Allow" });
    expect(await run(session.compare(texts))).toStrictEqual({ _tag: "Diffed", differences: [], flippedAt: null });
  });

  for (const [index, preset] of presets.entries()) {
    it(`pin preset 1 then compare ${preset.id}: exactly core's differences and flip`, async () => {
      const first = presets[0] as Preset;
      const session = makeDiffSession();
      await run(session.pin(presetTexts(first)));
      const outcome = await run(session.compare(presetTexts(preset)));
      const before = await traceOf(first.policy, first.subject, first.resource, first.action);
      const after = await traceOf(preset.policy, preset.subject, preset.resource, preset.action);
      const flipped = flippedAt(before, after);
      expect(outcome).toStrictEqual({
        _tag: "Diffed",
        differences: diffTraces(before, after).map(projected),
        flippedAt: flipped === undefined ? null : tracePathKey(flipped.path),
      });
      if (index === 1) expect(outcome).toMatchObject({ flippedAt: "$" });
    });
  }

  interface Case {
    readonly name: string;
    readonly pin: unknown;
    readonly compare: unknown;
    readonly kind: string;
  }
  const labelCase: Case = {
    name: "one child's label",
    pin: { _tag: "AllOf", policies: [{ _tag: "Labeled", label: "a", policy: role("editor") }], fieldStrategy: "Intersection" },
    compare: { _tag: "AllOf", policies: [{ _tag: "Labeled", label: "b", policy: role("editor") }], fieldStrategy: "Intersection" },
    kind: "LabelChanged",
  };
  const fieldsCase: Case = {
    name: "a field set from all fields to two",
    pin: { _tag: "HasPermission", permission: { resource: "doc", action: "read" } },
    compare: { _tag: "HasPermission", permission: { resource: "doc", action: "read" }, fields: ["id", "title"] },
    kind: "FieldsChanged",
  };
  const obligationsCase: Case = {
    name: "an obligation's advisory flag",
    pin: { _tag: "Obliged", obligation: { id: "audit-log", attributes: {}, advisory: true }, policy: role("editor") },
    compare: { _tag: "Obliged", obligation: { id: "audit-log", attributes: {}, advisory: false }, policy: role("editor") },
    kind: "ObligationsChanged",
  };
  const cases: ReadonlyArray<Case> = [
    labelCase,
    fieldsCase,
    obligationsCase,
    { name: "the kind of node", pin: role("editor"), compare: { _tag: "HasPermission", permission: { resource: "doc", action: "read" } }, kind: "PolicyTagChanged" },
    {
      name: "the number of children",
      pin: { _tag: "AllOf", policies: [role("editor")], fieldStrategy: "Intersection" },
      compare: { _tag: "AllOf", policies: [role("editor"), role("editor")], fieldStrategy: "Intersection" },
      kind: "ChildCountChanged",
    },
    { name: "a denial's reason", pin: role("admin"), compare: role("owner"), kind: "ReasonChanged" },
    { name: "a verdict", pin: role("editor"), compare: role("admin"), kind: "VerdictChanged" },
  ];

  for (const { name, pin, compare, kind } of cases) {
    it(`${name} gives a ${kind} row equal to core's`, async () => {
      const session = makeDiffSession();
      await run(session.pin(fieldsOf(pin)));
      const outcome = await run(session.compare(fieldsOf(compare)));
      const before = await traceOf(pin, subject, resource, "read");
      const after = await traceOf(compare, subject, resource, "read");
      const expected = diffTraces(before, after).map(projected);
      expect(outcome).toMatchObject({ _tag: "Diffed", differences: expected });
      expect(expected.map((row) => row.kind)).toContain(kind);
      expect(hasUndefined(outcome)).toBe(false);
    });
  }

  it("a label change is exactly one LabelChanged row", async () => {
    const session = makeDiffSession();
    await run(session.pin(fieldsOf(labelCase.pin)));
    expect(await run(session.compare(fieldsOf(labelCase.compare)))).toStrictEqual({
      _tag: "Diffed",
      differences: [{ kind: "LabelChanged", path: "$.0", policyTag: "Labeled", before: "a", after: "b" }],
      flippedAt: null,
    });
  });

  it("a field set whose side is core's undefined carries null, and an obligation side is a list of id and advisory", async () => {
    const session = makeDiffSession();
    await run(session.pin(fieldsOf(fieldsCase.pin)));
    expect(await run(session.compare(fieldsOf(fieldsCase.compare)))).toMatchObject({
      differences: [{ kind: "FieldsChanged", before: null, after: ["id", "title"] }],
    });
    await run(session.pin(fieldsOf(obligationsCase.pin)));
    expect(await run(session.compare(fieldsOf(obligationsCase.compare)))).toMatchObject({
      differences: [
        {
          kind: "ObligationsChanged",
          before: [{ id: "audit-log", advisory: true }],
          after: [{ id: "audit-log", advisory: false }],
        },
      ],
    });
  });

  it("pinning a refused run returns the refusal and keeps the earlier baseline", async () => {
    const session = makeDiffSession();
    await run(session.pin(fieldsOf(role("editor"))));
    expect(await run(session.pin({ ...fieldsOf(role("editor")), policy: "" }))).toMatchObject({
      _tag: "Refused",
      input: "policy",
      reason: "NotJson",
    });
    expect(await run(session.compare(fieldsOf(role("editor"))))).toStrictEqual({
      _tag: "Diffed",
      differences: [],
      flippedAt: null,
    });
  });

  it("pinning a run that fails returns Failed", async () => {
    const session = makeDiffSession();
    expect(await run(session.pin(fieldsOf({ _tag: "HasAction", action: "read" }, "")))).toMatchObject({
      _tag: "Failed",
      error: "MissingAction",
    });
    expect(await run(session.compare(fieldsOf(role("editor"))))).toStrictEqual({ _tag: "NoBaseline" });
  });

  it("clear empties the slot", async () => {
    const session = makeDiffSession();
    await run(session.pin(fieldsOf(role("editor"))));
    expect(await run(session.clear())).toStrictEqual({ _tag: "Cleared" });
    expect(await run(session.compare(fieldsOf(role("editor"))))).toStrictEqual({ _tag: "NoBaseline" });
  });

  it("two sessions do not share a baseline", async () => {
    const one = makeDiffSession();
    const other = makeDiffSession();
    await run(one.pin(fieldsOf(role("editor"))));
    expect(await run(other.compare(fieldsOf(role("editor"))))).toStrictEqual({ _tag: "NoBaseline" });
  });

  it("every outcome survives structuredClone unchanged", async () => {
    const session = makeDiffSession();
    for (const outcome of [
      await run(session.pin(fieldsOf(role("editor")))),
      await run(session.compare(fieldsOf(role("admin")))),
      await run(session.clear()),
      await run(session.compare(fieldsOf(role("admin")))),
      await run(session.pin({ ...fieldsOf(role("editor")), policy: "x" })),
    ]) {
      expect(structuredClone(outcome)).toStrictEqual(outcome);
      expect(hasUndefined(outcome)).toBe(false);
    }
  });
});
