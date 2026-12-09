/**
 * What `exportTest` answers for each source: a text, or a named reason for none.
 *
 * Every refusal is a closed `NotExportableReason`, and every text is scanned for the tokens an
 * exported file never holds (INV-QD-492): the golden test proves a text runs, this one proves what a
 * source becomes, case by case, and what it refuses.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import {
  eq,
  hasAction,
  hasAttribute,
  hasResourceAttribute,
  hasRole,
  literal,
  not,
  obligation,
  obliged,
  gte,
  Withheld,
} from "@qadi/core";
import type { Policy } from "@qadi/core";
import { exportTest, ExportSource } from "../../src/model/ExportTest.ts";
import type { ExportedTest } from "../../src/model/ExportTest.ts";
import type { Pin } from "../../src/model/Pins.ts";
import { simulate } from "../../src/model/Simulation.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { decisionRecord, failedRecord, obligationRecord } from "../helpers.ts";
import { canRead, partsOf, pinOf } from "../pinSessionFixtures.ts";
import { entryOf } from "../simulationFixtures.ts";

/** The tokens no exported text holds; `import * as` is the house namespace import, not a cast. */
const FORBIDDEN = /\bas\b [A-Z]|!\.|!\)|\bany\b|@ts-|\basync\b|\bawait\b|hasCustom\(/;
const forbiddenIn = (text: string): ReadonlyArray<string> =>
  text
    .split("\n")
    .filter((line) => !line.startsWith("import * as ") && FORBIDDEN.test(line));

const textOf = (answer: ExportedTest): string => {
  if (answer._tag !== "Exported") throw new Error(`expected Exported: ${answer.reason}`);
  return answer.text;
};

/** A logged row of `policy` asked of a subject holding nothing, as the replay seeds it. */
const loggedOf = (policy: Policy, options?: { readonly resource?: Record<string, unknown>; readonly asks?: string }) =>
  Effect.gen(function* () {
    const input: SimulationInput = {
      subject: { id: "alice" },
      ...(options?.asks === undefined ? {} : { action: options.asks }),
      ...(options?.resource === undefined ? {} : { resource: options.resource }),
    };
    const outcome = yield* simulate(policy, input, { clock: "deterministic" });
    return entryOf(
      decisionRecord({
        evaluationId: "ev-1",
        policy,
        subjectId: "alice",
        ...(options?.asks === undefined ? {} : { action: options.asks }),
        ...(options?.resource === undefined ? {} : { resource: options.resource }),
        outcome,
      }),
    );
  });

const exportDecision = (entry: ReturnType<typeof entryOf>) => exportTest(ExportSource.Decision({ entry }));

const asserted = (pin: Pin, expectation: "Allow" | "Deny"): Pin => ({ ...pin, expectation });

describe("exportTest refusals", () => {
  it.effect("a record whose redaction withheld its outcome is Withheld", () =>
    Effect.gen(function* () {
      const answer = yield* exportDecision(entryOf(decisionRecord({ outcome: new Withheld({ kept: "Allow" }) })));
      assert.deepStrictEqual(answer, { _tag: "NotExportable", reason: "Withheld" });
    }),
  );

  it.effect("a resource with no JSON form is Withheld too: the dock cannot write the input", () =>
    Effect.gen(function* () {
      const answer = yield* exportDecision(entryOf(decisionRecord({ resource: { open: () => 1 } })));
      assert.deepStrictEqual(answer, { _tag: "NotExportable", reason: "Withheld" });
    }),
  );

  it.effect("an obligation outcome with no decision is ObligationOnly", () =>
    Effect.gen(function* () {
      const answer = yield* exportDecision(entryOf(obligationRecord({ evaluationId: "ev-orphan" })));
      assert.deepStrictEqual(answer, { _tag: "NotExportable", reason: "ObligationOnly" });
    }),
  );

  it.effect("a failure the fixtures cannot give back is FailedWithoutTrace", () =>
    Effect.gen(function* () {
      const answer = yield* exportDecision(entryOf(failedRecord()));
      assert.deepStrictEqual(answer, { _tag: "NotExportable", reason: "FailedWithoutTrace" });
    }),
  );

  it.effect("a named pin with no catalog to resolve it is PolicyUnresolved", () =>
    Effect.gen(function* () {
      const pin = pinOf(1, partsOf(canRead, "canRead"));
      assert.strictEqual(pin.policy._tag, "Named");
      const answer = yield* exportTest(ExportSource.Pin({ pin }));
      assert.deepStrictEqual(answer, { _tag: "NotExportable", reason: "PolicyUnresolved" });
    }),
  );
});

describe("exportTest decisions", () => {
  it.effect("a denial asserts that the verdict is not an allow", () =>
    Effect.gen(function* () {
      const answer = yield* exportDecision(yield* loggedOf(hasRole("editor")));
      const text = textOf(answer);
      assert.include(text, "expect(isAllowed(decision)).toBe(false);");
      assert.notInclude(text, "visibleFields");
      assert.isTrue(answer._tag === "Exported" && answer.reproduces);
      assert.deepStrictEqual(forbiddenIn(text), []);
    }),
  );

  it.effect("an allow asserts its visible fields and its obligations", () =>
    Effect.gen(function* () {
      const policy = obliged(obligation("audit"), hasAction("read", { fields: ["title", "body"] }));
      const answer = yield* exportDecision(yield* loggedOf(policy, { asks: "read" }));
      const text = textOf(answer);
      assert.include(text, "expect(isAllowed(decision)).toBe(true);");
      assert.include(text, 'expect(decision.visibleFields).toEqual([\n          "title",\n          "body",\n        ]);');
      assert.include(text, 'expect(decision.obligations.map((duty) => duty.id)).toEqual([\n          "audit",\n        ]);');
      assert.isTrue(answer._tag === "Exported" && answer.reproduces);
      assert.deepStrictEqual(forbiddenIn(text), []);
    }),
  );

  it.effect("a failure the question reproduces asserts the recorded error tag, not a denial", () =>
    Effect.gen(function* () {
      const answer = yield* exportDecision(yield* loggedOf(hasResourceAttribute("status", eq(literal("open")))));
      const text = textOf(answer);
      assert.include(text, "const failure = yield* Effect.flip(evaluate(policy).pipe(");
      assert.include(text, 'expect(failure._tag).toBe("MissingResource");');
      assert.notInclude(text, "isAllowed");
      assert.isTrue(answer._tag === "Exported" && answer.reproduces);
      assert.deepStrictEqual(forbiddenIn(text), []);
    }),
  );

  it.effect("an allow the replay cannot give back is written skipped, never asserted", () =>
    Effect.gen(function* () {
      // The record says the subject held the role; the replay seeds no grants.
      const held = decisionRecord({ policy: hasRole("editor"), subjectId: "alice" });
      const answer = yield* exportDecision(entryOf(held));
      const text = textOf(answer);
      assert.include(text, "it.effect.skip(");
      assert.isTrue(answer._tag === "Exported" && !answer.reproduces);
      assert.deepStrictEqual(forbiddenIn(text), []);
    }),
  );

  it.effect("the text holds the evaluation id only as a literal in one comment line", () =>
    Effect.gen(function* () {
      const answer = yield* exportDecision(yield* loggedOf(not(hasRole("suspended"))));
      assert.include(textOf(answer), '// Recorded outcome: Allow, from evaluation "ev-1".');
    }),
  );
});

describe("exportTest pins", () => {
  const inline = pinOf(1, partsOf(canRead, undefined, { subject: { id: "alice", permissions: ["doc:read"] }, action: "read" }));

  it.effect("a pin with an expectation is one case asserting it", () =>
    Effect.gen(function* () {
      const answer = yield* exportTest(ExportSource.Pin({ pin: asserted(inline, "Allow") }));
      const text = textOf(answer);
      assert.include(text, "expect(isAllowed(decision)).toBe(true);");
      assert.include(text, "// Pinned expectation: Allow.");
      assert.include(text, 'permissions: [\n          "doc:read",\n        ]');
      assert.isTrue(answer._tag === "Exported" && answer.reproduces);
    }),
  );

  it.effect("a pin whose expectation its question does not give is skipped and says so", () =>
    Effect.gen(function* () {
      const answer = yield* exportTest(ExportSource.Pin({ pin: asserted(inline, "Deny") }));
      assert.include(textOf(answer), "it.effect.skip(");
      assert.isTrue(answer._tag === "Exported" && !answer.reproduces);
    }),
  );

  it.effect("a pin with no expectation asserts nothing: the question only has to run", () =>
    Effect.gen(function* () {
      const answer = yield* exportTest(ExportSource.Pin({ pin: inline }));
      const text = textOf(answer);
      assert.notInclude(text, "expect(");
      assert.notInclude(text, "isAllowed");
      assert.isTrue(answer._tag === "Exported" && answer.reproduces);
    }),
  );

  it.effect("a pin's fixtures are the port's own fixture builder over the pin's data", () =>
    Effect.gen(function* () {
      const policy = hasAttribute("clearance", gte(1));
      const pin = asserted(pinOf(2, partsOf(policy, undefined, { subject: { id: "alice" }, attributes: { clearance: 3 } })), "Allow");
      const answer = yield* exportTest(ExportSource.Pin({ pin }));
      const text = textOf(answer);
      assert.include(text, "AttributeResolver: attributeResolverFromRecord({\n          clearance: 3,\n        }),");
      assert.include(text, "DecisionHistory: DecisionHistoryUnknown,");
      assert.isTrue(answer._tag === "Exported" && answer.reproduces);
      assert.deepStrictEqual(forbiddenIn(text), []);
    }),
  );

  it.effect("Pins writes one case for each asserted pin and counts the rest by cause", () =>
    Effect.gen(function* () {
      const named = asserted(pinOf(3, partsOf(canRead, "canRead")), "Deny");
      const answer = yield* exportTest(
        ExportSource.Pins({ pins: [asserted(inline, "Allow"), inline, named, asserted(inline, "Allow")] }),
      );
      assert.strictEqual(answer._tag, "Exported");
      if (answer._tag !== "Exported") return;
      assert.deepStrictEqual(answer.left, { noExpectation: 1, unresolved: 1 });
      assert.strictEqual(answer.text.split("it.effect(").length - 1, 2);
      assert.include(answer.text, 'describe("exported pins"');
      assert.deepStrictEqual(forbiddenIn(answer.text), []);
    }),
  );
});
