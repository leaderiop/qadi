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
 *
 * **What a record cannot give is a named stand-in, never a guess.** A resource field the sink's
 * redaction erased (the record's `erased.paths`) and a field the replay leaves unseeded each become a
 * top-level `const` named `stand_in_1`, `stand_in_2`, ... in order, holding the empty value of its JSON
 * type and used where the value belongs. The written question, stand-ins filled, runs through
 * `simulate` first: a case that does not give the asserted outcome is `it.effect.skip`, so a pasted file
 * never asserts a guess (BEH-QD-1002, ADR-QD-247). A value an erasure removed is never read back from any
 * source (INV-QD-493).
 *
 * **A failure a port raised is a scripted port.** A record carries the failed outcome's error tag and no
 * port script, so a `Failed` record whose tag is one of the five port errors is written with that port as
 * `scriptedPort(<port description>, () => PortReply.fail(...))`, core's own double, and the other four ports
 * as fixtures; the written question runs the same way first. Any other failure the fixtures cannot give
 * back stays `FailedWithoutTrace`.
 */
import * as Arr from "effect/Array";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Equivalence from "effect/Equivalence";
import * as Layer from "effect/Layer";
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import type { PortName, PortServices, EvaluationOutcome, Policy } from "@qadi/core";
import {
  PORT_NAMES as PORT_ORDER,
  PortReply,
  attributeResolverPort,
  customPredicatePort,
  decisionHistoryPort,
  encodeResourceWire,
  isAllowed,
  policyHashOf,
  relationshipResolverPort,
  scriptedPort,
  signatureHistoryPort,
  toJsonValue,
} from "@qadi/core";
import { policyNamed } from "./Catalogue.ts";
import { unseededByReplay } from "./Replay.ts";
import { replaySeed } from "./ReplaySeed.ts";
import { FIELD_ORDER, FIXTURE_DATA, SIMULATION_FIELDS, fixtureData } from "./SimulationFields.ts";
import type { SimulationField } from "./SimulationFields.ts";
import type { Pin } from "./Pins.ts";
import { simulate } from "./Simulation.ts";
import type { SimulationInput } from "./SimulationInput.ts";
import { fixtures, live, portsOf } from "./SimulationSource.ts";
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
  /** The policies the host's catalogue declares, by name: what a named pin resolves through. */
  readonly declared?: Readonly<Record<string, Policy>> | undefined;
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
    /** How each case reaches its policy, in case order: the view words it from here and restates no rule. */
    readonly policies: ReadonlyArray<
      | { readonly _tag: "Embedded" }
      | { readonly _tag: "Declared"; readonly module: string; readonly name: string; readonly hash: string | undefined }
    >;
  };
  NotExportable: { readonly reason: NotExportableReason };
}>;
export const ExportedTest = Data.taggedEnum<ExportedTest>();

// ---------------------------------------------------------------------------
// The one emitter
// ---------------------------------------------------------------------------

const LINE_SEPARATORS = /[\u2028\u2029]/g;

/** A value written as the name of a stand-in `const`, not as a literal. Names come from a closed alphabet. */
class Reference extends Data.TaggedClass("Reference")<{ readonly name: string }> {}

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
  if (value instanceof Reference) return value.name;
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

/** The names the stand-in constants take; an import under one would shadow it. */
const STAND_IN_NAME = /^stand_in_\d+$/;

/** One identifier, and not a name the template or the language already uses. */
const usableExportName = (name: string): boolean =>
  BARE_KEY.test(name) && !UNUSABLE_NAMES.has(name) && !STAND_IN_NAME.test(name);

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

/** What the text's `toEqual` says of two lists of ids: the same members in the same order. */
const sameIds = Arr.makeEquivalence(Equivalence.String);

/** The text's `visibleFields` assertion: `toBeUndefined` for no fields, `toEqual` of the recorded list otherwise. */
const sameFields = (recorded: ReadonlyArray<string> | undefined, run: ReadonlyArray<string> | undefined): boolean =>
  recorded === undefined || run === undefined ? recorded === run : sameIds(recorded, run);

/**
 * Whether `outcome` is what `expected` asserts, by exactly the comparison the text's `expect` calls make: a
 * list of fields is equal as the text's `toEqual` is, in order, and not as the field lattice is (ADR-QD-247).
 */
const holds: (expected: Expected, outcome: EvaluationOutcome) => boolean = (expected, outcome) =>
  Match.value(expected).pipe(
    Match.tagsExhaustive({
      Allow: ({ detail }) =>
        outcome._tag === "Decided" &&
        isAllowed(outcome.decision) &&
        (detail === undefined ||
          (sameFields(detail.fields, outcome.decision.visibleFields) &&
            sameIds(detail.obligations, outcome.decision.obligations.map((duty) => duty.id)))),
      Deny: () => outcome._tag === "Decided" && !isAllowed(outcome.decision),
      Fails: ({ tag }) => outcome._tag === "Failed" && outcome.error._tag === tag,
      // An unasserted case asserts that its question can be evaluated, so a failed run does not reproduce it.
      Nothing: () => outcome._tag === "Decided",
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

/**
 * A value a case could not be given, before it has a name: a resource field the redaction erased, or a
 * field the replay leaves unseeded. `json` is the stand-in the dock's own run used.
 */
type Hole = {
  readonly path: string;
  readonly json: unknown;
  /** The TypeScript type the constant is declared with, and the `@qadi/core` types that names. */
  readonly type: string;
  readonly types: ReadonlyArray<string>;
} & (
  | { readonly kind: "Erased"; readonly key: string }
  | { readonly kind: "Unseeded"; readonly field: SimulationField }
);

type NamedHole = Hole & { readonly name: string };

/** One test, before it is written. Everything in it is a value the emitter writes or a word of the dock's. */
interface Case {
  readonly title: string;
  readonly note: string;
  readonly policy: PolicyForm;
  /** The input the case runs: the record's, with a stand-in in each hole. */
  readonly input: SimulationInput;
  readonly holes: ReadonlyArray<Hole>;
  readonly expected: Expected;
  /** The port a recorded failure came from, written as a scripted port that fails. */
  readonly failing: PortName | undefined;
  readonly reproduces: boolean;
}

/** What a stand-in for each field is: its path in the text, its type and its empty value. Closed over the fields. */
const STAND_INS: {
  readonly [K in SimulationField]: {
    readonly path: string;
    readonly type: string;
    readonly types: ReadonlyArray<string>;
    readonly json: unknown;
  };
} = {
  roles: { path: "subject.roles", type: "ReadonlyArray<string>", types: [], json: [] },
  permissions: { path: "subject.permissions", type: "ReadonlyArray<PermissionKey>", types: ["PermissionKey"], json: [] },
  subjectAttributes: { path: "subject.attributes", type: "Readonly<Record<string, unknown>>", types: [], json: {} },
  attributes: { path: "ports.attributes", type: "Readonly<Record<string, unknown>>", types: [], json: {} },
  relationships: {
    path: "ports.relationships",
    type: "ReadonlyArray<RelationshipEdgeInput>",
    types: ["RelationshipEdgeInput"],
    json: [],
  },
  history: { path: "ports.history", type: "ReadonlyArray<ActedEventInput>", types: ["ActedEventInput"], json: [] },
  signatures: { path: "ports.signatures", type: "ReadonlyArray<SignatureInput>", types: ["SignatureInput"], json: [] },
};

/** What an erased resource field stands in as: its form is gone with its value, so the empty string. */
const ERASED_STAND_IN = "";

/**
 * The input a case runs, and the holes it has.
 *
 * Every key of `erasedKeys` is a hole, and so is each field of `unseeded` the input does not list; each
 * takes its empty stand-in in the input, so the run the dock makes and the text it writes are the same
 * question. A key the redaction removed is gone from the resource and one it reduced (a nested path kept
 * in part) is still held, but what the record holds of either is not the value the policy read, so a
 * reduced key is replaced by its stand-in as a removed one is. Erased keys come first, in code-unit
 * order, then the fields in the form's order.
 */
const filled = (
  input: SimulationInput,
  erasedKeys: ReadonlyArray<string>,
  unseeded: ReadonlyArray<SimulationField>,
): { readonly input: SimulationInput; readonly holes: ReadonlyArray<Hole> } => {
  const resource = input.resource;
  const keys = resource === undefined ? [] : [...new Set(erasedKeys)].sort();
  const withErased: SimulationInput =
    resource === undefined || keys.length === 0
      ? input
      : {
          ...input,
          resource: Object.fromEntries([...Object.entries(resource), ...keys.map((key) => [key, ERASED_STAND_IN])]),
        };
  const fields = FIELD_ORDER.filter((field) => unseeded.includes(field) && SIMULATION_FIELDS[field].read(input) === undefined);
  return {
    input: fields.reduce((next, field) => SIMULATION_FIELDS[field].write(next, []), withErased),
    holes: [
      ...keys.map(
        (key): Hole => ({
          kind: "Erased",
          key,
          path: `resource.${key}`,
          json: ERASED_STAND_IN,
          type: "string",
          types: [],
        }),
      ),
      ...fields.map((field): Hole => ({ kind: "Unseeded", field, ...STAND_INS[field] })),
    ],
  };
};

/** Each hole of each case named in order, `stand_in_1` first, so a name is unique in the file. */
const nameHoles = (cases: ReadonlyArray<Case>): ReadonlyArray<ReadonlyArray<NamedHole>> => {
  let next = 0;
  return cases.map((self) => self.holes.map((hole) => ({ ...hole, name: `stand_in_${String((next += 1))}` })));
};

// ---------------------------------------------------------------------------
// The template
// ---------------------------------------------------------------------------

/** The names a text imports, collected as it is written so no import is unused. */
interface Imports {
  readonly core: Set<string>;
  /** `@qadi/core` names the stand-in constants are typed with. */
  readonly types: Set<string>;
  readonly expect: { used: boolean };
}

const PORT_NAMES: { readonly [K in PortName]: { readonly none: string; readonly fixture: string } } = {
  AttributeResolver: { none: "AttributeResolverNone", fixture: "attributeResolverFromRecord" },
  DecisionHistory: { none: "DecisionHistoryUnknown", fixture: "decisionHistoryFromEvents" },
  RelationshipResolver: { none: "RelationshipResolverNever", fixture: "relationshipResolverFromEdges" },
  CustomPredicate: { none: "CustomPredicateNone", fixture: "customPredicateFromRecord" },
  SignatureHistory: { none: "SignatureHistoryNone", fixture: "signatureHistoryFromSignatures" },
};

/** The cause a scripted port fails with: the record's own cause is host text a redaction may have erased. */
const FAILURE_CAUSE = "the recorded port failure";

/**
 * What a record's failure becomes for each port: the error tag a failing port raises, the name of the
 * port's description (the one `scriptedPort` takes), and how to replace it by a failing double. Closed over `PortName`,
 * so a port added to core's registry is a missing key here (TS2741). A double is built per use, not once:
 * `scriptedPort` logs every request it receives.
 */
const PORT_FAILURES: {
  readonly [K in PortName]: {
    readonly error: string;
    readonly description: string;
    /** The unseeded field the port's own data would fill: the scripted port takes none, so it has no stand-in. */
    readonly field: SimulationField | undefined;
    /** The ports with this one replaced by a scripted double that fails. */
    readonly failingIn: (rest: Layer.Layer<PortServices>) => Layer.Layer<PortServices>;
  };
} = {
  AttributeResolver: {
    error: "AttributeResolveError",
    description: "attributeResolverPort",
    field: "attributes",
    failingIn: (rest) => Layer.merge(rest, scriptedPort(attributeResolverPort, () => PortReply.fail(FAILURE_CAUSE)).layer),
  },
  DecisionHistory: {
    error: "DecisionHistoryUnavailable",
    description: "decisionHistoryPort",
    field: "history",
    failingIn: (rest) => Layer.merge(rest, scriptedPort(decisionHistoryPort, () => PortReply.fail(FAILURE_CAUSE)).layer),
  },
  RelationshipResolver: {
    error: "RelationshipResolveError",
    description: "relationshipResolverPort",
    field: "relationships",
    failingIn: (rest) => Layer.merge(rest, scriptedPort(relationshipResolverPort, () => PortReply.fail(FAILURE_CAUSE)).layer),
  },
  CustomPredicate: {
    error: "CustomPredicateError",
    description: "customPredicatePort",
    field: undefined,
    failingIn: (rest) => Layer.merge(rest, scriptedPort(customPredicatePort, () => PortReply.fail(FAILURE_CAUSE)).layer),
  },
  SignatureHistory: {
    error: "SignatureHistoryUnavailable",
    description: "signatureHistoryPort",
    field: "signatures",
    failingIn: (rest) => Layer.merge(rest, scriptedPort(signatureHistoryPort, () => PortReply.fail(FAILURE_CAUSE)).layer),
  },
};

/** The port whose failure raises `tag`, if it is one of the five port errors. */
const failingPortOf = (tag: string): PortName | undefined => PORT_ORDER.find((port) => PORT_FAILURES[port].error === tag);

/** The input's fixtures with one port scripted to fail: what the written text builds, run by the dock first. */
const failingSource = (port: PortName, input: SimulationInput) =>
  live(PORT_FAILURES[port].failingIn(portsOf(fixtures, input)));

/**
 * One port's line of `mergePorts`: the port's own fixture builder over the input's data, or its
 * fail-closed default, which is what `simulate` under `Fixtures` answers for a port with no data; or,
 * for the port a recorded failure came from, a scripted port that fails.
 */
const portLine = (
  port: PortName,
  data: unknown,
  stand: string | undefined,
  failing: PortName | undefined,
  imports: Imports,
): string => {
  if (failing === port) {
    const { description } = PORT_FAILURES[port];
    for (const name of ["PortReply", "scriptedPort", description]) imports.core.add(name);
    return `${port}: scriptedPort(${description}, () => PortReply.fail(${stringLiteral(FAILURE_CAUSE)})).layer,`;
  }
  const names = PORT_NAMES[port];
  const name = data === undefined ? names.none : names.fixture;
  imports.core.add(name);
  return data === undefined ? `${port}: ${name},` : `${port}: ${name}(${stand ?? jsonLiteral(data, 1)}),`;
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
const caseLines = (self: Case, holes: ReadonlyArray<NamedHole>, imports: Imports): ReadonlyArray<string> => {
  const input = self.input;
  const standIn = (field: SimulationField): string | undefined =>
    holes.flatMap((hole) => (hole.kind === "Unseeded" && hole.field === field ? [hole.name] : []))[0];
  const erasedKeys: ReadonlyArray<readonly [string, Reference]> = holes.flatMap((hole) =>
    hole.kind === "Erased" ? [[hole.key, new Reference({ name: hole.name })] as const] : [],
  );
  const resource =
    input.resource === undefined || erasedKeys.length === 0
      ? input.resource
      : Object.fromEntries([
          ...Object.entries(input.resource).filter(([key]) => !erasedKeys.some(([erased]) => erased === key)),
          ...erasedKeys,
        ]);
  const options = [
    ...(input.action === undefined ? [] : [`action: ${stringLiteral(input.action)},`]),
    ...(resource === undefined ? [] : [`resource: ${jsonLiteral(resource, 1)},`]),
  ];
  const evaluateText =
    options.length === 0 ? "evaluate(policy)" : `evaluate(policy, {\n${options.map((line) => `  ${line}`).join("\n")}\n})`;
  const ports = [
    portLine("AttributeResolver", fixtureData(FIXTURE_DATA.AttributeResolver, input), standIn("attributes"), self.failing, imports),
    portLine("DecisionHistory", fixtureData(FIXTURE_DATA.DecisionHistory, input), standIn("history"), self.failing, imports),
    portLine("RelationshipResolver", fixtureData(FIXTURE_DATA.RelationshipResolver, input), standIn("relationships"), self.failing, imports),
    portLine("CustomPredicate", fixtureData(FIXTURE_DATA.CustomPredicate, input), undefined, self.failing, imports),
    portLine("SignatureHistory", fixtureData(FIXTURE_DATA.SignatureHistory, input), standIn("signatures"), self.failing, imports),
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
  // An unasserted case binds nothing: no line would read it, and `noUnusedLocals` refuses a binding nothing reads.
  const binding =
    self.expected._tag === "Fails"
      ? `const failure = yield* Effect.flip(${run});`
      : self.expected._tag === "Nothing"
        ? `yield* ${run};`
        : `const decision = yield* ${run};`;
  const body = [
    ...policyLines(self.policy, imports),
    "const ports = mergePorts({",
    ...ports.map((line) => `  ${line}`),
    "});",
    "const subject = makeSubject({",
    `  id: ${stringLiteral(input.subject.id)},`,
    `  roles: ${standIn("roles") ?? jsonLiteral(input.subject.roles ?? [], 1)},`,
    `  permissions: ${standIn("permissions") ?? jsonLiteral(input.subject.permissions ?? [], 1)},`,
    `  attributes: ${standIn("subjectAttributes") ?? jsonLiteral(input.subject.attributes ?? {}, 1)},`,
    "});",
    binding,
    ...assertionLines(self.expected, imports),
  ];
  return [
    `  // ${self.note}`,
    ...(self.reproduces
      ? []
      : holes.length === 0
        ? [
            // Nothing is missing from the question: the expectation is what does not hold.
            self.expected._tag === "Nothing"
              ? "  // The dock's own run of this exact question did not end in a decision, so the case is skipped, never asserted:"
              : "  // The dock's own run of this exact question did not give the outcome asserted here, so the case is skipped, never asserted:",
            self.expected._tag === "Nothing"
              ? "  // check what the question lacks (its action, for one), then remove .skip."
              : "  // check the expectation against the policy, then remove .skip.",
          ]
        : [
            "  // The dock's own run of this question did not give that outcome, so the case is skipped, never asserted:",
            `  // fill in ${holes.map((hole) => hole.name).join(", ")} (the placeholders above), then remove .skip.`,
          ]),
    `  ${self.reproduces ? "it.effect" : "it.effect.skip"}(${stringLiteral(self.title)}, () =>`,
    "    Effect.gen(function* () {",
    ...body.flatMap((line) => line.split("\n").map((part) => `      ${part}`)),
    "    }),",
    "  );",
  ];
};

/** One stand-in constant: a comment saying what it stands for, then its declaration. */
const standInLines = (hole: NamedHole, imports: Imports): ReadonlyArray<string> => {
  for (const name of hole.types) imports.types.add(name);
  return [
    `// ${stringLiteral(hole.path)} (${hole.kind}): replace with the real value.`,
    `const ${hole.name}: ${hole.type} = ${jsonLiteral(hole.json, 0)};`,
  ];
};

/** A `@qadi/core` import, one name to a line once it would pass a hundred columns. */
const coreImport = (keyword: "import" | "import type", names: ReadonlyArray<string>): string => {
  const one = `${keyword} { ${names.join(", ")} } from "@qadi/core";`;
  return one.length <= 100 ? one : `${keyword} {\n${names.map((name) => `  ${name},`).join("\n")}\n} from "@qadi/core";`;
};

const fileText = (label: string, cases: ReadonlyArray<Case>, named: ReadonlyArray<ReadonlyArray<NamedHole>>): string => {
  const imports: Imports = { core: new Set(), types: new Set(), expect: { used: false } };
  const constants = named.flat().flatMap((hole) => [...standInLines(hole, imports), ""]);
  const rendered = cases.flatMap((self, index) => [
    ...(index === 0 ? [] : [""]),
    ...caseLines(self, named[index] ?? [], imports),
  ]);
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
  const types = [...imports.types].sort();
  return [
    `import { ${vitest} } from "@effect/vitest";`,
    'import * as Effect from "effect/Effect";',
    'import * as Layer from "effect/Layer";',
    'import * as TestClock from "effect/testing/TestClock";',
    ...(core.length === 0 ? [] : [coreImport("import", core)]),
    ...(types.length === 0 ? [] : [coreImport("import type", types)]),
    ...catalogs,
    "",
    ...constants,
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
): ExportedTest => {
  const named = nameHoles(cases);
  return ExportedTest.Exported({
    text: fileText(label, cases, named),
    placeholders: named.flat().map(({ name, path, kind, json }) => ({ name, path, kind, json })),
    left,
    reproduces: cases.every((self) => self.reproduces),
    policies: cases.map(({ policy }) =>
      policy._tag === "Embedded"
        ? { _tag: "Embedded" }
        : { _tag: "Declared", module: policy.catalog.module, name: policy.name, hash: policy.hash },
    ),
  });
};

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
  const recorded: SimulationInput = {
    subject: { id: record.subjectId },
    ...(record.action === undefined ? {} : { action: record.action }),
    ...(resource === undefined ? {} : { resource: resource.success }),
  };
  const failing = outcome._tag === "Failed" ? failingPortOf(outcome.error._tag) : undefined;
  const scriptedField = failing === undefined ? undefined : PORT_FAILURES[failing].field;
  // A seed that reproduces the record gives the input it was answered on, so nothing is left unseeded; the
  // record's own resource stays the encoded one, and an erased value is still a stand-in (INV-QD-493).
  const seed = yield* replaySeed(entry);
  // What the record cannot give is a stand-in the run and the text share (ADR-QD-247).
  const { input, holes } =
    seed._tag === "Calibrated"
      ? filled(
          { ...seed.input, ...(resource === undefined ? {} : { resource: resource.success }) },
          record.erased?.paths ?? [],
          [],
        )
      : filled(
          recorded,
          record.erased?.paths ?? [],
          unseededByReplay.map(({ key }) => key).filter((key) => key !== scriptedField),
        );
  const simulated = yield* simulate(record.policy, input, {
    source: failing === undefined ? fixtures : failingSource(failing, input),
    clock: "deterministic",
  });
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
    holes,
    expected,
    failing,
    reproduces,
  };
  return Result.succeed({ self });
});

const expectationOf = (pin: Pin): Expected =>
  pin.expectation === undefined ? Expected.Nothing() : pin.expectation === "Allow" ? Expected.Allow({ detail: undefined }) : Expected.Deny();

/**
 * A pin as a case, or the reason it has none.
 *
 * A named pin holds no body, so it is resolved through the host's declared policies, the resolution its badge
 * takes (`policyNamed`), and from there is an inline pin: it runs through `simulate` and states whether it
 * reproduces. A name the declared policies lack has no policy to run and is `PolicyUnresolved`, with a catalogue
 * or without one. With a catalogue the case imports the policy by name at the resolved body's hash.
 */
const pinCase = Effect.fn("qadi.devtools.exportTest.pin")(function* (
  pin: Pin,
  catalog: TestExportCatalog | undefined,
  declared: Readonly<Record<string, Policy>> | undefined,
) {
  const expected = expectationOf(pin);
  const title = pin.label;
  const note =
    expected._tag === "Nothing"
      ? "This pin has no expectation, so the test only checks that its question can be evaluated."
      : `Pinned expectation: ${verdictWord(expected)}.`;
  const { input, holes } = filled(pin.input, [], pin.unseeded ?? []);
  const resolved = pin.policy._tag === "Named" ? policyNamed(declared, pin.policy.name) : pin.policy.policy;
  if (resolved === undefined) return refuse("PolicyUnresolved");
  const encoded = yield* Effect.result(toJsonValue(resolved));
  if (Result.isFailure(encoded)) return refuse("PolicyUnresolved");
  const simulated = yield* simulate(resolved, input, { source: fixtures, clock: "deterministic" });
  return Result.succeed({
    self: {
      title,
      note,
      policy:
        pin.policy._tag === "Named" && catalog !== undefined
          ? PolicyForm.Declared({ catalog, name: pin.policy.name, hash: Option.getOrUndefined(policyHashOf(resolved)) })
          : PolicyForm.Embedded({ json: encoded.success }),
      input,
      holes,
      expected,
      failing: undefined,
      reproduces: holds(expected, simulated),
    },
  });
});

const NOTHING_LEFT = { noExpectation: 0, unresolved: 0 };

/**
 * The test a source becomes, or why it has none.
 *
 * A pure function of its source, the host's catalog and its declared policies, run through `simulate` once per case so
 * `reproduces` states what the dock's own run gave. A single decision or pin is one `it.effect`; `Pins`
 * writes one for each pin with an expectation, in the order given, and counts the rest in `left`.
 */
export const exportTest = Effect.fn("qadi.devtools.exportTest")(function* (
  source: ExportSource,
  options?: ExportTestOptions,
) {
  const catalog = options?.catalog;
  const declared = options?.declared;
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
      Effect.map(pinCase(pin, catalog, declared), (built) =>
        Result.match(built, {
          onFailure: notExportable,
          onSuccess: ({ self }) => exported("exported pin", [self], NOTHING_LEFT),
        }),
      ),
    Pins: ({ pins }) =>
      Effect.gen(function* () {
        const asserted = pins.filter((pin) => pin.expectation !== undefined);
        const built = yield* Effect.forEach(asserted, (pin) => pinCase(pin, catalog, declared));
        const cases = built.flatMap((one) => (Result.isSuccess(one) ? [one.success.self] : []));
        return exported("exported pins", cases, {
          noExpectation: pins.length - asserted.length,
          unresolved: built.length - cases.length,
        });
      }),
  });
});
