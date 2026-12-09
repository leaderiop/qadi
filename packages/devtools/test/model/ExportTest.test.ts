/**
 * What `exportTest` answers for each source: a text, or a named reason for none.
 *
 * Every refusal is a closed `NotExportableReason`, and every text is scanned for the tokens an
 * exported file never holds (INV-QD-492): the golden test proves a text runs, this one proves what a
 * source becomes, case by case, and what it refuses.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import {
  Decided,
  PortReply,
  ResourceRedaction,
  StoredRecord,
  attributeResolverPort,
  eq,
  fieldMatch,
  fixturePortsLayer,
  scriptedPort,
  hasAction,
  hasAttribute,
  hasResourceAttribute,
  hasRole,
  literal,
  not,
  obligation,
  obliged,
  gte,
  policyHashOf,
  redactRecord,
  redaction,
  subjectId,
  Withheld,
} from "@qadi/core";
import type { Policy } from "@qadi/core";
import { exportTest, ExportSource } from "../../src/model/ExportTest.ts";
import type { ExportedTest } from "../../src/model/ExportTest.ts";
import type { Pin } from "../../src/model/Pins.ts";
import { simulate } from "../../src/model/Simulation.ts";
import { live } from "../../src/model/SimulationSource.ts";
import type { SimulationField } from "../../src/model/SimulationFields.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { allow, decisionRecord, failedRecord, obligationRecord } from "../helpers.ts";
import { canRead, partsOf, pinOf } from "../pinSessionFixtures.ts";
import { GOLDENS, exportOf } from "../exported/cases.ts";
import { newsroomCatalog, notSuspended } from "../exported/catalog.ts";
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
const loggedOf = (
  policy: Policy,
  options?: { readonly resource?: Record<string, unknown>; readonly asks?: string; readonly ran?: SimulationInput },
) =>
  Effect.gen(function* () {
    const input: SimulationInput = {
      subject: { id: "alice" },
      ...(options?.asks === undefined ? {} : { action: options.asks }),
      ...(options?.resource === undefined ? {} : { resource: options.resource }),
    };
    const outcome = yield* simulate(policy, options?.ran ?? input, { clock: "deterministic" });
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

  it.effect("a failure a port raised is written as that port scripted to fail, and reproduces", () =>
    Effect.gen(function* () {
      const policy = hasAttribute("clearance", gte(1));
      const outcome = yield* simulate(policy, { subject: { id: "alice" } }, {
        clock: "deterministic",
        source: live(
          fixturePortsLayer({
            AttributeResolver: { layer: scriptedPort(attributeResolverPort, () => PortReply.fail("down")).layer },
          }),
        ),
      });
      const answer = yield* exportDecision(entryOf(decisionRecord({ policy, subjectId: "alice", outcome })));
      const text = textOf(answer);
      assert.include(text, 'AttributeResolver: scriptedPort(attributeResolverPort, () => PortReply.fail("the recorded port failure")).layer,');
      assert.include(text, 'expect(failure._tag).toBe("AttributeResolveError");');
      // The scripted port takes no data, so no stand-in is written for it.
      assert.notInclude(text, "ports.attributes");
      assert.isTrue(answer._tag === "Exported" && answer.reproduces);
      assert.deepStrictEqual(forbiddenIn(text), []);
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

  it.effect("an allow whose fields are the run's in another order does not reproduce: the text's toEqual is ordered", () =>
    Effect.gen(function* () {
      const policy = hasAction("read", { fields: ["title", "body"] });
      const entry = entryOf(
        decisionRecord({
          policy,
          subjectId: "alice",
          action: "read",
          outcome: new Decided({ decision: allow({ visibleFields: ["body", "title"] }) }),
        }),
      );
      const answer = yield* exportDecision(entry);
      assert.isTrue(answer._tag === "Exported" && !answer.reproduces);
      assert.include(textOf(answer), "it.effect.skip(");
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

  it.effect("a pin with no expectation whose question cannot run does not reproduce and is skipped", () =>
    Effect.gen(function* () {
      // No action: the badge reads `CannotRun`, and the written question fails with `MissingAction`.
      const pin = pinOf(5, partsOf(hasAction("read"), undefined, { subject: { id: "alice" } }));
      const answer = yield* exportTest(ExportSource.Pin({ pin }));
      const text = textOf(answer);
      assert.isTrue(answer._tag === "Exported" && !answer.reproduces);
      assert.include(text, "it.effect.skip(");
      assert.include(text, "did not end in a decision");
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

describe("exportTest catalog form", () => {
  const CATALOG = { module: "./catalog.ts", exportName: "newsroomCatalog" };
  const named = (policyRef: string | undefined) =>
    entryOf(decisionRecord({ policy: notSuspended, subjectId: "alice", ...(policyRef === undefined ? {} : { policyRef }) }));

  it.effect("a named policy is imported and resolved by name, with its hash in a comment and no body", () =>
    Effect.gen(function* () {
      const entry = named(newsroomCatalog.ref("notSuspended"));
      const answer = yield* exportTest(ExportSource.Decision({ entry }), { catalog: CATALOG });
      const text = textOf(answer);
      const hash = policyHashOf(notSuspended);
      assert.include(text, 'import { newsroomCatalog } from "./catalog.ts";');
      assert.include(text, 'newsroomCatalog.resolve(newsroomCatalog.ref("notSuspended"))');
      assert.include(text, `// Exported at policy hash ${hash._tag === "Some" ? hash.value : "none"}.`);
      assert.notInclude(text, "fromJsonValue");
      assert.notInclude(text, "suspended\"");
      assert.isTrue(answer._tag === "Exported" && answer.reproduces);
      assert.deepStrictEqual(forbiddenIn(text), []);
    }),
  );

  it.effect("an unnamed policy is embedded even when a catalog is given", () =>
    Effect.gen(function* () {
      const answer = yield* exportTest(ExportSource.Decision({ entry: named(undefined) }), { catalog: CATALOG });
      const text = textOf(answer);
      assert.include(text, "fromJsonValue(");
      assert.notInclude(text, "newsroomCatalog");
    }),
  );

  it.effect("a policy ref the catalog form cannot use is embedded, never half-imported", () =>
    Effect.gen(function* () {
      for (const ref of ["notSuspended", "#12345678", "notSuspended#xyz"]) {
        const answer = yield* exportTest(ExportSource.Decision({ entry: named(ref) }), { catalog: CATALOG });
        assert.include(textOf(answer), "fromJsonValue(");
      }
    }),
  );

  it.effect("no name any golden imports from core is usable as a catalog name: it would be imported twice", () =>
    Effect.gen(function* () {
      const imported = new Set<string>();
      for (const golden of GOLDENS) {
        for (const [, list = ""] of textOf(yield* exportOf(golden)).matchAll(/import (?:type )?\{([^}]*)\} from "@qadi\/core";/g)) {
          for (const name of list.split(",")) if (name.trim() !== "") imported.add(name.trim());
        }
      }
      // The port doubles and the five ports' own names come only with a failing port or a port's fixture.
      assert.isAbove(imported.size, 20);
      const pin = pinOf(1, partsOf(canRead, undefined));
      for (const exportName of imported) {
        const answer = yield* exportTest(ExportSource.Pin({ pin }), { catalog: { module: "./catalog.ts", exportName } });
        assert.deepStrictEqual(answer, { _tag: "NotExportable", reason: "CatalogNameNotIdentifier" }, exportName);
      }
    }),
  );

  it.effect("an export name that is not one usable identifier is refused for every source", () =>
    Effect.gen(function* () {
      const pin = pinOf(1, partsOf(canRead, undefined));
      for (const exportName of ["not an identifier", "class", "a-b", "", "1x", "evaluate", "policy", "a.b"]) {
        const catalog = { module: "./catalog.ts", exportName };
        const sources = [
          ExportSource.Decision({ entry: named(newsroomCatalog.ref("notSuspended")) }),
          ExportSource.Pin({ pin }),
          ExportSource.Pins({ pins: [pin] }),
        ];
        for (const source of sources) {
          const answer = yield* exportTest(source, { catalog });
          assert.deepStrictEqual(answer, { _tag: "NotExportable", reason: "CatalogNameNotIdentifier" });
        }
      }
    }),
  );

  it.effect("a module specifier with a quote, a backtick and a template opener is one string literal", () =>
    Effect.gen(function* () {
      const module = 'a"b`c${d}\\e';
      const answer = yield* exportTest(ExportSource.Decision({ entry: named(newsroomCatalog.ref("notSuspended")) }), {
        catalog: { module, exportName: "newsroomCatalog" },
      });
      assert.include(textOf(answer), `import { newsroomCatalog } from ${JSON.stringify(module)};`);
    }),
  );

  describe("a named pin resolved through the host's declared policies", () => {
    const publishArticle: Policy = hasRole("editor");
    const omar: SimulationInput = { subject: { id: "omar", roles: ["editor"] }, action: "publish" };
    const catalog = { module: "../src/domain/policies.ts", exportName: "newsroomCatalog" };
    const declared = { publishArticle };
    const namedPin = (expectation: "Allow" | "Deny"): Pin => {
      const pin = asserted(pinOf(1, partsOf(publishArticle, "publishArticle", omar)), expectation);
      assert.strictEqual(pin.policy._tag, "Named");
      return pin;
    };

    it.effect("is run like an inline pin: it reproduces, is a running it.effect and is imported by name at its hash", () =>
      Effect.gen(function* () {
        const answer = yield* exportTest(ExportSource.Pin({ pin: namedPin("Allow") }), { catalog, declared });
        const text = textOf(answer);
        assert.isTrue(answer._tag === "Exported" && answer.reproduces);
        assert.include(text, 'it.effect("');
        assert.notInclude(text, "it.effect.skip");
        assert.include(text, 'newsroomCatalog.resolve(newsroomCatalog.ref("publishArticle"))');
        assert.include(text, `// Exported at policy hash ${Option.getOrThrow(policyHashOf(publishArticle))}.`);
      }),
    );

    it.effect("whose expectation the run does not give is skipped, and says so without asking for placeholders", () =>
      Effect.gen(function* () {
        const answer = yield* exportTest(ExportSource.Pin({ pin: namedPin("Deny") }), { catalog, declared });
        const text = textOf(answer);
        assert.isTrue(answer._tag === "Exported" && !answer.reproduces);
        assert.include(text, "it.effect.skip(");
        assert.notInclude(text, "could not carry");
      }),
    );

    it.effect("with no catalogue embeds the resolved body, as an inline pin does", () =>
      Effect.gen(function* () {
        const answer = yield* exportTest(ExportSource.Pin({ pin: namedPin("Allow") }), { declared });
        const text = textOf(answer);
        assert.isTrue(answer._tag === "Exported" && answer.reproduces);
        assert.include(text, "fromJsonValue(");
        assert.notInclude(text, "newsroomCatalog");
      }),
    );

    it.effect("whose name the declared policies lack is PolicyUnresolved, with a catalogue or without", () =>
      Effect.gen(function* () {
        const pin = namedPin("Allow");
        for (const options of [{ catalog, declared: {} }, { declared: {} }, { catalog }]) {
          const answer = yield* exportTest(ExportSource.Pin({ pin }), options);
          assert.deepStrictEqual(answer, { _tag: "NotExportable", reason: "PolicyUnresolved" });
        }
      }),
    );
  });

  it.effect("a named pin with no declared policies cannot be written: its name resolves to nothing", () =>
    Effect.gen(function* () {
      const named = asserted(pinOf(4, partsOf(canRead, "canRead")), "Allow");
      assert.strictEqual(named.policy._tag, "Named");
      const answer = yield* exportTest(ExportSource.Pin({ pin: named }), {
        catalog: { module: "./catalog.ts", exportName: "newsroomCatalog" },
      });
      assert.deepStrictEqual(answer, { _tag: "NotExportable", reason: "PolicyUnresolved" });
    }),
  );
});

/**
 * A logged allow of `policy` over `resource`, as a sink with `kept` as its allowlist delivers it: the
 * record is projected by core's own `redactRecord`, so what the entry holds is what that audience sees.
 */
const projectedEntry = (policy: Policy, resource: Record<string, unknown>, kept: ReadonlyArray<string>) => {
  const stored = decisionRecord({ policy, subjectId: "alice", action: "read", resource });
  const projected = redactRecord(redaction({ resource: ResourceRedaction.Paths({ paths: kept }) }), stored.record);
  return entryOf(new StoredRecord({ environment: "Server", record: projected }));
};

describe("exportTest placeholders", () => {
  const ownedBySubject = hasResourceAttribute("owner", eq(subjectId()));

  it.effect("an erased resource field is a named stand-in and the case that cannot reproduce is skipped", () =>
    Effect.gen(function* () {
      const answer = yield* exportDecision(projectedEntry(ownedBySubject, { owner: "ZQOWNER", title: "t" }, ["title"]));
      assert.strictEqual(answer._tag, "Exported");
      if (answer._tag !== "Exported") return;
      assert.include(answer.text, 'const stand_in_1: string = "";');
      assert.include(answer.text, '// "resource.owner" (Erased): replace with the real value.');
      assert.include(answer.text, "owner: stand_in_1,");
      assert.include(answer.text, "it.effect.skip(");
      assert.include(answer.text, "// fill in stand_in_1, stand_in_2");
      assert.isFalse(answer.reproduces);
      assert.notInclude(answer.text, "ZQOWNER");
      assert.deepStrictEqual(answer.placeholders[0], { name: "stand_in_1", path: "resource.owner", kind: "Erased", json: "" });
      assert.deepStrictEqual(forbiddenIn(answer.text), []);
    }),
  );

  it.effect("a resource field a nested-path redaction reduced is a stand-in too, and the case that cannot reproduce is skipped", () =>
    Effect.gen(function* () {
      const policy = hasResourceAttribute("meta", fieldMatch("secret", eq(literal("s"))));
      const answer = yield* exportDecision(
        projectedEntry(policy, { id: "doc-1", meta: { public: 1, secret: "s" } }, ["id", "meta.public"]),
      );
      assert.strictEqual(answer._tag, "Exported");
      if (answer._tag !== "Exported") return;
      assert.isFalse(answer.reproduces);
      assert.deepStrictEqual(
        answer.placeholders.filter(({ kind }) => kind === "Erased"),
        [{ name: "stand_in_1", path: "resource.meta", kind: "Erased", json: "" }],
      );
      assert.include(answer.text, "meta: stand_in_1,");
      assert.notInclude(answer.text, "public");
      assert.include(answer.text, "// fill in stand_in_1");
    }),
  );

  it.effect("a log row's unseeded fields follow the erased ones, each named in order and typed by its form", () =>
    Effect.gen(function* () {
      // The attribute read 1, below 5, but a seed holds no attributes, so no seed reproduces the record.
      const ran: SimulationInput = { subject: { id: "alice", attributes: { clearance: 1 } } };
      const answer = yield* exportDecision(yield* loggedOf(not(hasAttribute("clearance", gte(5))), { ran }));
      assert.strictEqual(answer._tag, "Exported");
      if (answer._tag !== "Exported") return;
      assert.deepStrictEqual(
        answer.placeholders.map(({ name, path, kind }) => `${name} ${path} ${kind}`),
        [
          "stand_in_1 subject.roles Unseeded",
          "stand_in_2 subject.permissions Unseeded",
          "stand_in_3 subject.attributes Unseeded",
          "stand_in_4 ports.attributes Unseeded",
          "stand_in_5 ports.relationships Unseeded",
          "stand_in_6 ports.history Unseeded",
          "stand_in_7 ports.signatures Unseeded",
        ],
      );
      assert.include(answer.text, "const stand_in_1: ReadonlyArray<string> = [];");
      assert.include(answer.text, "const stand_in_2: ReadonlyArray<PermissionKey> = [];");
      assert.include(answer.text, "roles: stand_in_1,");
      assert.include(answer.text, "AttributeResolver: attributeResolverFromRecord(stand_in_4),");
      assert.include(answer.text, "(Unseeded): replace with the real value.");
      assert.isTrue(answer.reproduces);
    }),
  );

  it.effect("a pin expecting a denial its question gives writes one case asserting it", () =>
    Effect.gen(function* () {
      const bare = pinOf(1, partsOf(canRead, undefined, { subject: { id: "alice" }, action: "read" }));
      const answer = yield* exportTest(ExportSource.Pin({ pin: asserted(bare, "Deny") }));
      const text = textOf(answer);
      assert.include(text, "expect(isAllowed(decision)).toBe(false);");
      assert.strictEqual(text.split("it.effect(").length - 1, 1);
      assert.isTrue(answer._tag === "Exported" && answer.reproduces);
    }),
  );

  it.effect("each pin's placeholders are named once across the file, in the order the cases are written", () =>
    Effect.gen(function* () {
      const unseeded: ReadonlyArray<SimulationField> = ["roles", "history"];
      const make = (id: number) => ({
        ...asserted(pinOf(id, partsOf(canRead, undefined, { subject: { id: "alice" }, action: "read" })), "Deny"),
        unseeded,
      });
      const answer = yield* exportTest(ExportSource.Pins({ pins: [make(1), make(2)] }));
      assert.strictEqual(answer._tag, "Exported");
      if (answer._tag !== "Exported") return;
      assert.deepStrictEqual(
        answer.placeholders.map(({ name, path }) => `${name} ${path}`),
        ["stand_in_1 subject.roles", "stand_in_2 ports.history", "stand_in_3 subject.roles", "stand_in_4 ports.history"],
      );
      assert.strictEqual(answer.text.split("const stand_in_").length - 1, 4);
      assert.include(answer.text, "roles: stand_in_3,");
      assert.deepStrictEqual(forbiddenIn(answer.text), []);
    }),
  );

  it.effect("a field the question already holds is seeded and gets no placeholder", () =>
    Effect.gen(function* () {
      const unseeded: ReadonlyArray<SimulationField> = ["permissions", "roles"];
      const held = pinOf(1, partsOf(canRead, undefined, { subject: { id: "alice", permissions: ["doc:read"] }, action: "read" }));
      const pin = { ...asserted(held, "Allow"), unseeded };
      const answer = yield* exportTest(ExportSource.Pin({ pin }));
      assert.strictEqual(answer._tag, "Exported");
      if (answer._tag !== "Exported") return;
      assert.deepStrictEqual(answer.placeholders.map(({ path }) => path), ["subject.roles"]);
      assert.include(answer.text, 'permissions: [\n          "doc:read",\n        ]');
    }),
  );
});
