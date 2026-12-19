/**
 * An exported text is the template's code for any input (INV-QD-492, T-125-05).
 *
 * Hostile strings (quotes, backticks, `${`, `*` and `/`, both line separators, `</script>`, a
 * `__proto__` key) go through every value position of every source kind, and each text is parsed by
 * `typescript`'s own parser: it has no syntax error, its top-level statements are imports, the stand-in
 * constants and one `describe` call, every call is one the template writes, and it holds no cast, no
 * non-null assertion, no type assertion and no `any`. The batch is sampled, not shrunk: the parse runs
 * once over the whole batch, and a counterexample names its text.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as FastCheck from "fast-check";
import { SyntaxKind } from "typescript/unstable/ast";
import type { Policy } from "@qadi/core";
import { allOf, eq, hasAction, hasAttribute, hasResourceAttribute, hasRole, literal, not, obligation, obliged } from "@qadi/core";
import { exportTest, ExportSource } from "../../src/model/ExportTest.ts";
import type { ExportedTest } from "../../src/model/ExportTest.ts";
import { PinOrigin, makePin } from "../../src/model/Pins.ts";
import type { Pin } from "../../src/model/Pins.ts";
import { simulate } from "../../src/model/Simulation.ts";
import { FIELD_ORDER } from "../../src/model/SimulationFields.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { parseTexts } from "../exportedParse.ts";
import { decisionRecord } from "../helpers.ts";
import { entryOf } from "../simulationFixtures.ts";

/** The pieces a hostile string is made of: each one ends a string, a comment, a template or a script. */
const FRAGMENTS: ReadonlyArray<string> = [
  '"',
  "'",
  "`",
  "${",
  "}",
  "*/",
  "/*",
  "//",
  "\\",
  "\n",
  "\r",
  "\u2028",
  "\u2029",
  "</script>",
  "<!--",
  "__proto__",
  "constructor",
  "stand_in_1",
  " ",
  "a",
  "\u00e9",
  "\u0000",
  "\ud800",
];

const hostile = FastCheck.array(FastCheck.constantFrom(...FRAGMENTS), { minLength: 1, maxLength: 5 }).map((parts) => parts.join(""));
/** A key: any hostile string, or the one name an object literal must never write as a plain key. */
const key = FastCheck.oneof(hostile, FastCheck.constant("__proto__"));

/** An object whose keys are own properties, `__proto__` included. */
const record = (entries: ReadonlyArray<readonly [string, unknown]>): Record<string, unknown> => Object.fromEntries(entries);

interface Parts {
  readonly a: string;
  readonly b: string;
  readonly c: string;
  readonly k: string;
}

interface Question {
  readonly policy: Policy;
  readonly action: string;
  readonly resource: Record<string, unknown>;
}

/** Four questions over hostile parts: a field-carrying allow, an attribute match, a composite denial and the same match asked of a record whose key was erased. */
const QUESTIONS: ReadonlyArray<(parts: Parts) => Question> = [
  ({ a, b, c, k }) => ({
    policy: obliged(obligation(a, record([[k, c]])), hasAction(b, { fields: [a, c] })),
    action: b,
    resource: record([[k, c]]),
  }),
  ({ a, b, k }) => ({ policy: hasResourceAttribute(k, eq(literal(b))), action: a, resource: record([[k, b]]) }),
  ({ a, b, c, k }) => ({
    policy: allOf([hasRole(a), not(hasAttribute(k, eq(literal(c))))]),
    action: b,
    resource: record([[k, c]]),
  }),
];

interface Spec extends Parts {
  readonly question: (parts: Parts) => Question;
}

const spec = FastCheck.record({
  a: hostile,
  b: hostile,
  c: hostile,
  k: key,
  question: FastCheck.constantFrom(...QUESTIONS),
});

const questionOf = (s: Spec): Question => s.question(s);

const CATALOG_NAMES: ReadonlyArray<string> = ["newsroomCatalog", "__proto__", "constructor", "$x"];

const decisionSource = (s: Spec, extra: { readonly id: string; readonly erased: boolean; readonly ref: boolean }) =>
  Effect.gen(function* () {
    const { policy, action, resource } = questionOf(s);
    const subject = s.a;
    const outcome = yield* simulate(policy, { subject: { id: subject }, action, resource }, { clock: "deterministic" });
    // An erased key is one the delivered record no longer holds, and says so in `erased.paths`.
    const kept = extra.erased ? record([["other", s.b]]) : resource;
    return ExportSource.Decision({
      entry: entryOf(
        decisionRecord({
          evaluationId: extra.id,
          policy,
          subjectId: subject,
          action,
          resource: kept,
          outcome,
          ...(extra.erased ? { erased: { resourceFields: 1, paths: [s.k] } } : {}),
          ...(extra.ref ? { policyRef: `${s.c}#0123abcd` } : {}),
        }),
      ),
    });
  });

const decisions = FastCheck.tuple(spec, hostile, FastCheck.boolean(), FastCheck.boolean(), FastCheck.constantFrom(...CATALOG_NAMES), hostile);

const pinOf = (s: Spec, label: string, expectation: "Allow" | "Deny" | undefined, named: boolean, unseeded: boolean): Pin | undefined => {
  const { policy, action, resource } = questionOf(s);
  // A pin whose replay left the fields unseeded holds none of them, so each is a stand-in.
  const seeded: Partial<SimulationInput> = unseeded
    ? {}
    : {
        attributes: record([[s.k, s.c]]),
        relationships: [{ subjectId: s.a, relation: s.b, resourceId: s.c }],
        history: [{ subjectId: s.a, event: s.b, resourceId: s.c }],
        signatures: [{ subjectId: s.a, resourceId: s.c, meaning: s.b, signerRole: s.a, signedAt: 1, algorithm: s.b, keyId: s.c }],
      };
  const input: SimulationInput = {
    subject: unseeded
      ? { id: s.a }
      : { id: s.a, roles: [s.b], permissions: [`${s.a}:${s.b}`], attributes: record([[s.k, s.c]]) },
    action,
    resource,
    ...seeded,
  };
  const made = makePin(
    1,
    {
      policy,
      input,
      source: "Fixtures",
      name: named ? s.c : undefined,
      origin: PinOrigin.Simulator(),
      unseeded: unseeded ? FIELD_ORDER : undefined,
      label,
    },
    0,
  );
  return made._tag === "Pinned" ? { ...made.pin, ...(expectation === undefined ? {} : { expectation }) } : undefined;
};

const pins = FastCheck.tuple(
  spec,
  hostile,
  FastCheck.constantFrom<"Allow" | "Deny" | undefined>("Allow", "Deny", undefined),
  FastCheck.boolean(),
  FastCheck.boolean(),
  FastCheck.constantFrom(...CATALOG_NAMES),
  hostile,
);

/** The calls the template writes, by callee as `calleeName` reads it. */
const TEMPLATE_CALLEES: ReadonlySet<string> = new Set([
  "describe",
  "it.effect",
  "it.effect.skip",
  "Effect.gen",
  "Effect.fromOption",
  "Effect.flip",
  "Effect.provide",
  "Layer.merge",
  "TestClock.layer",
  "fromJsonValue",
  "mergePorts",
  "makeSubject",
  "evaluate",
  "evaluate().pipe",
  "currentSubjectLayer",
  "evaluationEnvironment",
  "isAllowed",
  "expect",
  "expect().toBe",
  "expect().toEqual",
  "expect().toBeUndefined",
  "decision.obligations.map",
  "attributeResolverFromRecord",
  "decisionHistoryFromEvents",
  "relationshipResolverFromEdges",
  "signatureHistoryFromSignatures",
  ...CATALOG_NAMES.flatMap((name) => [`${name}.resolve`, `${name}.ref`]),
]);

const TOP_LEVEL: ReadonlySet<SyntaxKind> = new Set([
  SyntaxKind.ImportDeclaration,
  SyntaxKind.VariableStatement,
  SyntaxKind.ExpressionStatement,
]);

const BODY: ReadonlySet<SyntaxKind> = new Set([
  SyntaxKind.VariableStatement,
  SyntaxKind.ExpressionStatement,
  SyntaxKind.IfStatement,
]);

const textsOf = (answers: ReadonlyArray<ExportedTest>): ReadonlyArray<string> =>
  answers.flatMap((answer) => (answer._tag === "Exported" ? [answer.text] : []));

/** What every text of every source kind must satisfy; `label` names the batch in a failure. */
const check = (label: string, texts: ReadonlyArray<string>): void => {
  const parsed = parseTexts(texts);
  parsed.forEach((one, index) => {
    const where = `${label} #${String(index)}`;
    assert.deepStrictEqual(one.diagnostics, [], `${where}: syntax`);
    assert.deepStrictEqual(one.forbidden, [], `${where}: forbidden node`);
    assert.strictEqual(one.protoAssignments, 0, `${where}: a plain __proto__ key`);
    assert.isTrue(one.statements.every((kind) => TOP_LEVEL.has(kind)), `${where}: top-level statements`);
    assert.deepStrictEqual(one.topLevelCalls, ["describe"], `${where}: one describe call`);
    assert.strictEqual(one.statements.filter((kind) => kind === SyntaxKind.ExpressionStatement).length, 1, `${where}: one expression statement`);
    assert.strictEqual(one.statements[one.statements.length - 1], SyntaxKind.ExpressionStatement, `${where}: describe is last`);
    assert.isTrue(one.bodyStatements.every((kind) => BODY.has(kind)), `${where}: statements in a body`);
    assert.deepStrictEqual(
      one.callees.filter((callee) => !TEMPLATE_CALLEES.has(callee)),
      [],
      `${where}: a call the template does not write`,
    );
    assert.deepStrictEqual(
      one.declared,
      one.declared.map((_, at) => `stand_in_${String(at + 1)}`),
      `${where}: stand-ins are named in order`,
    );
    assert.notMatch(texts[index] ?? "", /[\u2028\u2029]/, `${where}: a raw line separator`);
  });
};

const RUNS = 200;
const SEED = 20_261_209;

describe("an exported text parses to the template for any input (INV-QD-492)", () => {
  it.effect("decisions, every value position hostile", () =>
    Effect.gen(function* () {
      const samples = FastCheck.sample(decisions, { numRuns: RUNS, seed: SEED });
      const answers = yield* Effect.forEach(samples, ([s, id, erased, ref, exportName, module]) =>
        Effect.flatMap(decisionSource(s, { id, erased, ref }), (source) =>
          exportTest(source, ref ? { catalog: { module, exportName } } : undefined),
        ),
      );
      const texts = textsOf(answers);
      assert.isAtLeast(texts.length, RUNS * 0.8, "most hostile decisions are exportable");
      check("decision", texts);
      assert.isTrue(texts.some((text) => text.includes('(Erased): replace with the real value.')), "an erased key is exercised");
      assert.isTrue(texts.some((text) => text.includes('["__proto__"]')), "a __proto__ key is written computed");
    }),
    // The sweep is CPU-bound; under coverage on a loaded host it can exceed the default five seconds.
    60_000,
  );

  it.effect("pins and pins lists, every value position hostile", () =>
    Effect.gen(function* () {
      const samples = FastCheck.sample(pins, { numRuns: RUNS, seed: SEED });
      const made = samples.flatMap(([s, label, expectation, named, unseeded, exportName, module]) => {
        const pin = pinOf(s, label, expectation, named, unseeded);
        // A named pin is resolved through the host's declared policies; the catalogue declares what the pin names.
        const declared: Record<string, Policy> = Object.fromEntries([[s.c, questionOf(s).policy]]);
        return pin === undefined ? [] : [{ pin, catalog: { module, exportName }, declared }];
      });
      assert.isAtLeast(made.length, RUNS * 0.8, "most hostile pins are pinnable");
      const single = yield* Effect.forEach(made, ({ pin, catalog, declared }) =>
        exportTest(ExportSource.Pin({ pin }), { catalog, declared }),
      );
      const lists = yield* Effect.forEach(
        [0, 1, 2, 3, 4].map((at) => made.slice(at * 8, at * 8 + 8)),
        (group) =>
          exportTest(ExportSource.Pins({ pins: group.map(({ pin }) => pin) }), {
            catalog: group[0]?.catalog ?? { module: "./c.ts", exportName: "c" },
            declared: Object.fromEntries(group.flatMap(({ declared }) => Object.entries(declared))),
          }),
      );
      const texts = textsOf([...single, ...lists]);
      assert.isAtLeast(texts.length, RUNS * 0.5, "most hostile pins are exportable");
      check("pin", texts);
      assert.isTrue(texts.some((text) => text.includes("(Unseeded): replace with the real value.")), "an unseeded field is exercised");
    }),
    // The sweep is CPU-bound; under coverage on a loaded host it can exceed the default five seconds.
    60_000,
  );
});
