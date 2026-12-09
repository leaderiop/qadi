/**
 * A logged decision or a pin, written out as an `@effect/vitest` test a developer pastes into CI.
 *
 * `exportTest` takes an `ExportSource` and nothing else: a timeline entry, a pin or pins. A timeline's
 * records reached it through a sink delivery, which projected each by the sink's own redaction, so what
 * is held is what that audience may see; a core `Question` or a `SimulationQuestion` (which can hold a
 * `Snapshot`'s captured answers no sink projected) is not a source, and a value a redaction erased stays
 * erased (INV-QD-493). Before it answers, the written question runs through `simulate` under fixtures
 * with the deterministic clock, and `reproduces` says whether that run gave the outcome the case asserts
 * (ADR-QD-247, BEH-QD-1000 to BEH-QD-1002).
 *
 * **Every value reaches the text through one emitter.** `jsonLiteral` writes strings and numbers with
 * `JSON.stringify`, writes the key `__proto__` as the computed key `["__proto__"]` (so the literal
 * evaluates to the same own property and never to a prototype write), and escapes the two line
 * separators a `//` comment would end at. Identifiers are synthesised here from a closed alphabet, so
 * the text holds no cast, no non-null assertion, no `any`, no `// @ts-` directive, no `async` or
 * `await` and no `hasCustom(` call (INV-QD-492). The only record value in a comment is the evaluation
 * id, written through the same emitter.
 */
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import * as Result from "effect/Result";
import type { PortName, EvaluationOutcome } from "@qadi/core";
import { encodeResourceWire, isAllowed, sameVisibleFields, toJsonValue } from "@qadi/core";
import { FIXTURE_DATA, fixtureData } from "./SimulationFields.ts";
import type { Pin } from "./Pins.ts";
import { simulate } from "./Simulation.ts";
import type { SimulationInput } from "./SimulationInput.ts";
import { fixtures } from "./SimulationSource.ts";
import type { TimelineEntry } from "./Timeline.ts";

/** Where an export reads from: a timeline entry, one pin or several. Closed, so no question is a source. */
export type ExportSource = Data.TaggedEnum<{
  Decision: { readonly entry: TimelineEntry };
  Pin: { readonly pin: Pin };
  Pins: { readonly pins: ReadonlyArray<Pin> };
}>;
export const ExportSource = Data.taggedEnum<ExportSource>();

/** Why a source has no test to write. Closed, so a view maps each with `Match.tagsExhaustive`. */
export type NotExportableReason =
  | "Withheld"
  | "ObligationOnly"
  | "FailedWithoutTrace"
  | "PolicyUnresolved"
  | "CatalogNameNotIdentifier";

/** A value the text carries as a typed constant in place of one the record could not give. */
export interface ExportPlaceholder {
  readonly name: string;
  readonly path: string;
  readonly kind: "Erased" | "Unseeded";
  readonly json: unknown;
}

/** Where the host's policy catalog lives, so a named policy is imported and not embedded. */
export interface TestExportCatalog {
  readonly module: string;
  readonly exportName: string;
}

export interface ExportTestOptions {
  readonly catalog?: TestExportCatalog | undefined;
}

/** What an export answers: the text and how honest it is, or the reason there is none. */
export type ExportedTest = Data.TaggedEnum<{
  Exported: {
    readonly text: string;
    readonly placeholders: ReadonlyArray<ExportPlaceholder>;
    /** Pins left out of a `Pins` export, by cause. */
    readonly left: { readonly noExpectation: number; readonly unresolved: number };
    /** Whether the written question gave the outcome the text asserts. */
    readonly reproduces: boolean;
  };
  NotExportable: { readonly reason: NotExportableReason };
}>;
export const ExportedTest = Data.taggedEnum<ExportedTest>();

// ---------------------------------------------------------------------------
// The one emitter
// ---------------------------------------------------------------------------

const LINE_SEPARATORS = /[\u2028\u2029]/g;

/** A string as a literal: `JSON.stringify`, then the two separators JSON leaves raw, which end a `//` comment. */
const stringLiteral = (text: string): string =>
  JSON.stringify(text).replace(LINE_SEPARATORS, (separator) => `\\u${separator.charCodeAt(0).toString(16)}`);

/** One identifier: the pattern a bare object key and a catalog's export name both must match. */
const BARE_KEY = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

/** A key bare when it is a plain identifier name, computed for `__proto__` and a literal for anything else. */
const keyLiteral = (key: string): string =>
  key === "__proto__" ? '["__proto__"]' : BARE_KEY.test(key) ? key : stringLiteral(key);

/**
 * A JSON value as a TypeScript literal, indented for `depth`.
 *
 * Total over `unknown` and mimics `JSON.stringify`'s own choices for what JSON has no form for: an
 * `undefined` member is left out and anything else that is not JSON is `null`. Every caller passes a
 * value that is already JSON (an encoded policy, a pin's input, a record's resource after
 * `encodeResourceWire`), so those arms are a floor and no path.
 */
const jsonLiteral = (value: unknown, depth: number): string => {
  if (value === null) return "null";
  if (typeof value === "string") return stringLiteral(value);
  if (typeof value === "number") return Number.isFinite(value) ? JSON.stringify(value) : "null";
  if (typeof value === "boolean") return value ? "true" : "false";
  const inner = "  ".repeat(depth + 1);
  const outer = "  ".repeat(depth);
  if (Array.isArray(value)) {
    return value.length === 0
      ? "[]"
      : `[\n${value.map((item) => `${inner}${jsonLiteral(item, depth + 1)},`).join("\n")}\n${outer}]`;
  }
  if (typeof value === "object") {
    const entries = Object.entries(value).filter(([, member]) => member !== undefined);
    return entries.length === 0
      ? "{}"
      : `{\n${entries
          .map(([key, member]) => `${inner}${keyLiteral(key)}: ${jsonLiteral(member, depth + 1)},`)
          .join("\n")}\n${outer}}`;
  }
  return "null";
};

// ---------------------------------------------------------------------------
// The catalog name
// ---------------------------------------------------------------------------

/**
 * Names the text cannot import a catalog as: the reserved words, and every name the template itself
 * binds, because an import under one of those would shadow it and the file would not run.
 */
const UNUSABLE_NAMES: ReadonlySet<string> = new Set([
  "arguments", "await", "break", "case", "catch", "class", "const", "continue", "debugger", "default",
  "delete", "do", "else", "enum", "eval", "export", "extends", "false", "finally", "for", "function", "if",
  "implements", "import", "in", "instanceof", "interface", "let", "new", "null", "package", "private",
  "protected", "public", "return", "static", "super", "switch", "this", "throw", "true", "try", "typeof",
  "var", "void", "while", "with", "yield",
  // What the template binds.
  "Effect", "Layer", "TestClock", "describe", "expect", "it", "decision", "failure", "policy", "ports", "subject",
  "AttributeResolverNone", "CustomPredicateNone", "DecisionHistoryUnknown", "RelationshipResolverNever",
  "SignatureHistoryNone", "attributeResolverFromRecord", "decisionHistoryFromEvents",
  "relationshipResolverFromEdges", "signatureHistoryFromSignatures", "currentSubjectLayer", "evaluate",
  "evaluationEnvironment", "fromJsonValue", "isAllowed", "makeSubject", "mergePorts",
]);

/** One identifier, and not a name the template or the language already uses. */
const usableExportName = (name: string): boolean => BARE_KEY.test(name) && !UNUSABLE_NAMES.has(name);

// ---------------------------------------------------------------------------
// What a case asserts
// ---------------------------------------------------------------------------

/** What a case asserts, closed. `Nothing` is a pin with no expectation: the question only has to run. */
type Expected = Data.TaggedEnum<{
  Allow: {
    readonly detail: { readonly fields: ReadonlyArray<string> | undefined; readonly obligations: ReadonlyArray<string> } | undefined;
  };
  Deny: {};
  Fails: { readonly tag: string };
  Nothing: {};
}>;
const Expected = Data.taggedEnum<Expected>();

const expectedOf = (outcome: EvaluationOutcome): Expected =>
  outcome._tag === "Failed"
    ? Expected.Fails({ tag: outcome.error._tag })
    : isAllowed(outcome.decision)
      ? Expected.Allow({
          detail: {
            fields: outcome.decision.visibleFields,
            obligations: outcome.decision.obligations.map((duty) => duty.id),
          },
        })
      : Expected.Deny();

/** Whether `outcome` is what `expected` asserts; the same facts the text's `expect` calls read. */
const holds: (expected: Expected, outcome: EvaluationOutcome) => boolean = (expected, outcome) =>
  Match.value(expected).pipe(
    Match.tagsExhaustive({
      Allow: ({ detail }) =>
        outcome._tag === "Decided" &&
        isAllowed(outcome.decision) &&
        (detail === undefined ||
          (sameVisibleFields(detail.fields, outcome.decision.visibleFields) &&
            detail.obligations.join("\n") === outcome.decision.obligations.map((duty) => duty.id).join("\n"))),
      Deny: () => outcome._tag === "Decided" && !isAllowed(outcome.decision),
      Fails: ({ tag }) => outcome._tag === "Failed" && outcome.error._tag === tag,
      Nothing: () => true,
    }),
  );

/** How a case reaches its policy: the encoded body, or a name resolved from the host's catalog. */
type PolicyForm = Data.TaggedEnum<{
  Embedded: { readonly json: unknown };
  Declared: {
    readonly catalog: TestExportCatalog;
    readonly name: string;
    readonly hash: string | undefined;
  };
}>;
const PolicyForm = Data.taggedEnum<PolicyForm>();

/** One test, before it is written. Everything in it is a value the emitter writes or a word of the dock's. */
interface Case {
  readonly title: string;
  readonly note: string;
  readonly policy: PolicyForm;
  readonly input: SimulationInput;
  readonly expected: Expected;
  readonly reproduces: boolean;
}

// ---------------------------------------------------------------------------
// The template
// ---------------------------------------------------------------------------

/** The names a text imports, collected as it is written so no import is unused. */
interface Imports {
  readonly core: Set<string>;
  readonly expect: { used: boolean };
}

const PORT_NAMES: { readonly [K in PortName]: { readonly none: string; readonly fixture: string } } = {
  AttributeResolver: { none: "AttributeResolverNone", fixture: "attributeResolverFromRecord" },
  DecisionHistory: { none: "DecisionHistoryUnknown", fixture: "decisionHistoryFromEvents" },
  RelationshipResolver: { none: "RelationshipResolverNever", fixture: "relationshipResolverFromEdges" },
  CustomPredicate: { none: "CustomPredicateNone", fixture: "customPredicateFromRecord" },
  SignatureHistory: { none: "SignatureHistoryNone", fixture: "signatureHistoryFromSignatures" },
};

/**
 * One port's line of `mergePorts`: the port's own fixture builder over the input's data, or its
 * fail-closed default, which is what `simulate` under `Fixtures` answers for a port with no data.
 */
const portLine = (port: PortName, data: unknown, imports: Imports): string => {
  const names = PORT_NAMES[port];
  const name = data === undefined ? names.none : names.fixture;
  imports.core.add(name);
  return data === undefined ? `${port}: ${name},` : `${port}: ${name}(${jsonLiteral(data, 1)}),`;
};

const policyLines = (form: PolicyForm, imports: Imports): ReadonlyArray<string> =>
  Match.value(form).pipe(
    Match.tagsExhaustive({
      Embedded: ({ json }) => {
        imports.core.add("fromJsonValue");
        return [`const policy = yield* fromJsonValue(${jsonLiteral(json, 0)});`];
      },
      Declared: ({ catalog: { exportName }, name, hash }) => [
        ...(hash === undefined ? [] : [`// Exported at policy hash ${hash}.`]),
        `const policy = yield* Effect.fromOption(${exportName}.resolve(${exportName}.ref(${stringLiteral(name)})));`,
      ],
    }),
  );

const assertionLines = (expected: Expected, imports: Imports): ReadonlyArray<string> =>
  Match.value(expected).pipe(
    Match.tagsExhaustive({
      Allow: ({ detail }) => {
        imports.core.add("isAllowed");
        imports.expect.used = true;
        return [
          "expect(isAllowed(decision)).toBe(true);",
          ...(detail === undefined
            ? []
            : [
                "if (isAllowed(decision)) {",
                detail.fields === undefined
                  ? "  expect(decision.visibleFields).toBeUndefined();"
                  : `  expect(decision.visibleFields).toEqual(${jsonLiteral(detail.fields, 1)});`,
                `  expect(decision.obligations.map((duty) => duty.id)).toEqual(${jsonLiteral(detail.obligations, 1)});`,
                "}",
              ]),
        ];
      },
      Deny: () => {
        imports.core.add("isAllowed");
        imports.expect.used = true;
        return ["expect(isAllowed(decision)).toBe(false);"];
      },
      Fails: ({ tag }) => {
        imports.expect.used = true;
        return [`expect(failure._tag).toBe(${stringLiteral(tag)});`];
      },
      Nothing: () => [],
    }),
  );

/** One case as the lines of an `it.effect` at the `describe` body's indent. */
const caseLines = (self: Case, imports: Imports): ReadonlyArray<string> => {
  const input = self.input;
  const options = [
    ...(input.action === undefined ? [] : [`action: ${stringLiteral(input.action)},`]),
    ...(input.resource === undefined ? [] : [`resource: ${jsonLiteral(input.resource, 1)},`]),
  ];
  const evaluateText =
    options.length === 0 ? "evaluate(policy)" : `evaluate(policy, {\n${options.map((line) => `  ${line}`).join("\n")}\n})`;
  const ports = [
    portLine("AttributeResolver", fixtureData(FIXTURE_DATA.AttributeResolver, input), imports),
    portLine("DecisionHistory", fixtureData(FIXTURE_DATA.DecisionHistory, input), imports),
    portLine("RelationshipResolver", fixtureData(FIXTURE_DATA.RelationshipResolver, input), imports),
    portLine("CustomPredicate", fixtureData(FIXTURE_DATA.CustomPredicate, input), imports),
    portLine("SignatureHistory", fixtureData(FIXTURE_DATA.SignatureHistory, input), imports),
  ];
  for (const name of ["currentSubjectLayer", "evaluate", "evaluationEnvironment", "makeSubject", "mergePorts"]) {
    imports.core.add(name);
  }
  const run = `${evaluateText}.pipe(
  Effect.provide(
    Layer.merge(
      currentSubjectLayer(subject),
      evaluationEnvironment({ ports, idPrefix: "sim", clock: TestClock.layer(), shadow: "sinkAndCache" }),
    ),
  ),
)`;
  const binding =
    self.expected._tag === "Fails" ? `const failure = yield* Effect.flip(${run});` : `const decision = yield* ${run};`;
  const body = [
    ...policyLines(self.policy, imports),
    "const ports = mergePorts({",
    ...ports.map((line) => `  ${line}`),
    "});",
    "const subject = makeSubject({",
    `  id: ${stringLiteral(input.subject.id)},`,
    `  roles: ${jsonLiteral(input.subject.roles ?? [], 1)},`,
    `  permissions: ${jsonLiteral(input.subject.permissions ?? [], 1)},`,
    `  attributes: ${jsonLiteral(input.subject.attributes ?? {}, 1)},`,
    "});",
    binding,
    ...assertionLines(self.expected, imports),
  ];
  return [
    `  // ${self.note}`,
    ...(self.reproduces
      ? []
      : [
          "  // The dock's own run of this question did not give that outcome, so the case is skipped, never asserted:",
          "  // fill in what the record could not carry (the subject's grants and the ports' answers), then remove .skip.",
        ]),
    `  ${self.reproduces ? "it.effect" : "it.effect.skip"}(${stringLiteral(self.title)}, () =>`,
    "    Effect.gen(function* () {",
    ...body.flatMap((line) => line.split("\n").map((part) => `      ${part}`)),
    "    }),",
    "  );",
  ];
};

/** The `@qadi/core` import, one name to a line once it would pass a hundred columns. */
const coreImport = (names: ReadonlyArray<string>): string => {
  const one = `import { ${names.join(", ")} } from "@qadi/core";`;
  return one.length <= 100 ? one : `import {\n${names.map((name) => `  ${name},`).join("\n")}\n} from "@qadi/core";`;
};

const fileText = (label: string, cases: ReadonlyArray<Case>): string => {
  const imports: Imports = { core: new Set(), expect: { used: false } };
  const rendered = cases.flatMap((self, index) => [...(index === 0 ? [] : [""]), ...caseLines(self, imports)]);
  const catalogs = [
    ...new Set(
      cases.flatMap((self) =>
        self.policy._tag === "Declared"
          ? [`import { ${self.policy.catalog.exportName} } from ${stringLiteral(self.policy.catalog.module)};`]
          : [],
      ),
    ),
  ];
  const vitest = ["describe", ...(imports.expect.used ? ["expect"] : []), "it"].join(", ");
  const core = [...imports.core].sort();
  return [
    `import { ${vitest} } from "@effect/vitest";`,
    'import * as Effect from "effect/Effect";',
    'import * as Layer from "effect/Layer";',
    'import * as TestClock from "effect/testing/TestClock";',
    ...(core.length === 0 ? [] : [coreImport(core)]),
    ...catalogs,
    "",
    `describe(${stringLiteral(label)}, () => {`,
    ...rendered,
    "});",
    "",
  ].join("\n");
};

// ---------------------------------------------------------------------------
// Sources
// ---------------------------------------------------------------------------

const HASH = /^[0-9a-f]{8}$/;

/** The name and hash a record's `policyRef` carries, or `undefined` for a ref the catalog form cannot use. */
const declaredOf = (ref: string | undefined): { readonly name: string; readonly hash: string } | undefined => {
  if (ref === undefined) return undefined;
  const at = ref.lastIndexOf("#");
  const hash = ref.slice(at + 1);
  return at > 0 && HASH.test(hash) ? { name: ref.slice(0, at), hash } : undefined;
};

type Built = Result.Result<{ readonly self: Case }, NotExportableReason>;

const refuse = (reason: NotExportableReason): Built => Result.fail(reason);

const notExportable = (reason: NotExportableReason): ExportedTest => ExportedTest.NotExportable({ reason });

const exported = (
  label: string,
  cases: ReadonlyArray<Case>,
  left: { readonly noExpectation: number; readonly unresolved: number },
): ExportedTest =>
  ExportedTest.Exported({
    text: fileText(label, cases),
    placeholders: [],
    left,
    reproduces: cases.every((self) => self.reproduces),
  });

const verdictWord: (expected: Expected) => string = Match.type<Expected>().pipe(
  Match.tagsExhaustive({
    Allow: () => "Allow",
    Deny: () => "Deny",
    Fails: ({ tag }) => `a failure, ${tag}`,
    Nothing: () => "nothing",
  }),
);

/** A logged decision as a case, or the reason it has none. */
const decisionCase = Effect.fn("qadi.devtools.exportTest.decision")(function* (
  entry: TimelineEntry,
  catalog: TestExportCatalog | undefined,
) {
  if (entry._tag !== "TimelineDecision") return refuse("ObligationOnly");
  const record = entry.decision;
  const outcome = record.outcome;
  if (outcome._tag === "Withheld") return refuse("Withheld");
  const resource = record.resource === undefined ? undefined : encodeResourceWire(record.resource);
  if (resource !== undefined && Result.isFailure(resource)) return refuse("Withheld");
  const encoded = yield* Effect.result(toJsonValue(record.policy));
  if (Result.isFailure(encoded)) return refuse("PolicyUnresolved");
  const input: SimulationInput = {
    subject: { id: record.subjectId },
    ...(record.action === undefined ? {} : { action: record.action }),
    ...(resource === undefined ? {} : { resource: resource.success }),
  };
  const simulated = yield* simulate(record.policy, input, { source: fixtures, clock: "deterministic" });
  const expected = expectedOf(outcome);
  const reproduces = holds(expected, simulated);
  // A failure the fixtures cannot give back leaves nothing to show how it came about.
  if (outcome._tag === "Failed" && !reproduces) return refuse("FailedWithoutTrace");
  const declared = declaredOf(record.policyRef);
  const self: Case = {
    title: `${verdictWord(expected)} for ${record.subjectId}${record.action === undefined ? "" : `, ${record.action}`}`,
    note: `Recorded outcome: ${verdictWord(expected)}, from evaluation ${stringLiteral(record.evaluationId)}.`,
    policy:
      catalog === undefined || declared === undefined
        ? PolicyForm.Embedded({ json: encoded.success })
        : PolicyForm.Declared({ catalog, name: declared.name, hash: declared.hash }),
    input,
    expected,
    reproduces,
  };
  return Result.succeed({ self });
});

const expectationOf = (pin: Pin): Expected =>
  pin.expectation === undefined ? Expected.Nothing() : pin.expectation === "Allow" ? Expected.Allow({ detail: undefined }) : Expected.Deny();

/** A pin as a case, or the reason it has none. A named pin holds no body, so it needs the host's catalog. */
const pinCase = Effect.fn("qadi.devtools.exportTest.pin")(function* (
  pin: Pin,
  catalog: TestExportCatalog | undefined,
) {
  const expected = expectationOf(pin);
  const title = pin.label;
  const note =
    expected._tag === "Nothing"
      ? "This pin has no expectation, so the test only checks that its question can be evaluated."
      : `Pinned expectation: ${verdictWord(expected)}.`;
  if (pin.policy._tag === "Named") {
    if (catalog === undefined) return refuse("PolicyUnresolved");
    // A named pin holds no body, so the dock cannot run it here and cannot say it reproduces.
    return Result.succeed({
      self: {
        title,
        note,
        policy: PolicyForm.Declared({ catalog, name: pin.policy.name, hash: HASH.test(pin.policy.pinnedAt) ? pin.policy.pinnedAt : undefined }),
        input: pin.input,
        expected,
        reproduces: false,
      },
    });
  }
  const encoded = yield* Effect.result(toJsonValue(pin.policy.policy));
  if (Result.isFailure(encoded)) return refuse("PolicyUnresolved");
  const simulated = yield* simulate(pin.policy.policy, pin.input, { source: fixtures, clock: "deterministic" });
  return Result.succeed({
    self: {
      title,
      note,
      policy: PolicyForm.Embedded({ json: encoded.success }),
      input: pin.input,
      expected,
      reproduces: holds(expected, simulated),
    },
  });
});

const NOTHING_LEFT = { noExpectation: 0, unresolved: 0 };

/**
 * The test a source becomes, or why it has none.
 *
 * A pure function of its source and the host's catalog, run through `simulate` once per case so
 * `reproduces` states what the dock's own run gave. A single decision or pin is one `it.effect`; `Pins`
 * writes one for each pin with an expectation, in the order given, and counts the rest in `left`.
 */
export const exportTest = Effect.fn("qadi.devtools.exportTest")(function* (
  source: ExportSource,
  options?: ExportTestOptions,
) {
  const catalog = options?.catalog;
  if (catalog !== undefined && !usableExportName(catalog.exportName)) return notExportable("CatalogNameNotIdentifier");
  return yield* ExportSource.$match(source, {
    Decision: ({ entry }) =>
      Effect.map(decisionCase(entry, catalog), (built) =>
        Result.match(built, {
          onFailure: notExportable,
          onSuccess: ({ self }) => exported("exported decision", [self], NOTHING_LEFT),
        }),
      ),
    Pin: ({ pin }) =>
      Effect.map(pinCase(pin, catalog), (built) =>
        Result.match(built, {
          onFailure: notExportable,
          onSuccess: ({ self }) => exported("exported pin", [self], NOTHING_LEFT),
        }),
      ),
    Pins: ({ pins }) =>
      Effect.gen(function* () {
        const asserted = pins.filter((pin) => pin.expectation !== undefined);
        const built = yield* Effect.forEach(asserted, (pin) => pinCase(pin, catalog));
        const cases = built.flatMap((one) => (Result.isSuccess(one) ? [one.success.self] : []));
        return exported("exported pins", cases, {
          noExpectation: pins.length - asserted.length,
          unresolved: built.length - cases.length,
        });
      }),
  });
});
