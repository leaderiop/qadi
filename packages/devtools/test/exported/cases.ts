/**
 * The closed set of exported-test goldens: each row names a file beside this one and the source that
 * generates it (ADR-QD-247, BEH-QD-1001).
 *
 * `model/ExportTest.golden.test.ts` regenerates every row and compares byte for byte, and fails on a
 * `*.test.ts` here that no row names. A golden is the generator's output and is never edited by hand;
 * the committed files then run as ordinary `@effect/vitest` files and are type-checked with the rest.
 * The leaf rows are a `Record` over core's `LeafPolicy` tags, so a leaf kind added to core without a
 * golden does not compile. No row adds a house-style exception: the files hold no custom-leaf builder
 * call (a custom leaf is policy JSON), no cast and no hand-built port error.
 */
import * as Effect from "effect/Effect";
import {
  PortReply,
  ResourceRedaction,
  StoredRecord,
  allOf,
  attributeResolverPort,
  eq,
  fieldMatch,
  fixturePortsLayer,
  gte,
  hasAction,
  hasAttribute,
  hasResourceAttribute,
  hasRole,
  literal,
  not,
  obligation,
  obliged,
  redactRecord,
  redaction,
  scriptedPort,
  subjectId,
} from "@qadi/core";
import type { LeafPolicy, Policy } from "@qadi/core";
import { exportTest, ExportSource } from "../../src/model/ExportTest.ts";
import type { ExportedTest, ExportTestOptions } from "../../src/model/ExportTest.ts";
import { simulate } from "../../src/model/Simulation.ts";
import type { SimulationOptions } from "../../src/model/Simulation.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { live } from "../../src/model/SimulationSource.ts";
import { LEAF_QUESTIONS } from "../agreement/corpus.ts";
import { decisionRecord } from "../helpers.ts";
import { canRead, partsOf, pinOf } from "../pinSessionFixtures.ts";
import { entryOf } from "../simulationFixtures.ts";
import { newsroomCatalog, notSuspended } from "./catalog.ts";

/** One golden: its file here, the source it is exported from and whether the written question reproduces. */
export interface Golden {
  readonly file: string;
  readonly source: Effect.Effect<ExportSource>;
  readonly options?: ExportTestOptions;
  /** `false` is a case written `it.effect.skip`, on purpose: the record holds what a replay cannot give. */
  readonly reproduces: boolean;
}

/** Where the catalog golden's import points: the fixture beside the goldens. */
const CATALOG = { module: "./catalog.ts", exportName: "newsroomCatalog" };

/**
 * A logged decision of `policy`, as a sink delivery would hold it: the record carries the subject's id,
 * the action and the resource, and the outcome `simulate` gave the whole input.
 */
const logged = (
  evaluationId: string,
  policy: Policy,
  input: SimulationInput,
  options?: {
    readonly source?: SimulationOptions["source"];
    readonly policyRef?: string;
    /** What the evaluation was run over, when it held more than the record keeps. */
    readonly ran?: SimulationInput;
  },
) =>
  Effect.gen(function* () {
    const outcome = yield* simulate(policy, options?.ran ?? input, {
      clock: "deterministic",
      ...(options?.source === undefined ? {} : { source: options.source }),
    });
    return entryOf(
      decisionRecord({
        evaluationId,
        policy,
        subjectId: input.subject.id,
        ...(input.action === undefined ? {} : { action: input.action }),
        ...(input.resource === undefined ? {} : { resource: { ...input.resource } }),
        ...(options?.policyRef === undefined ? {} : { policyRef: options.policyRef }),
        outcome,
      }),
    );
  });

/** A decision source over a logged entry. */
const decision = (evaluationId: string, policy: Policy, input: SimulationInput, ran?: SimulationInput) =>
  Effect.map(logged(evaluationId, policy, input, ran === undefined ? undefined : { ran }), (entry) =>
    ExportSource.Decision({ entry }),
  );

/** What a log row of a corpus question keeps: no grants, no port data, only who asked what of which resource. */
const askedOf = (input: SimulationInput): SimulationInput => ({
  subject: { id: input.subject.id },
  ...(input.action === undefined ? {} : { action: input.action }),
  ...(input.resource === undefined ? {} : { resource: input.resource }),
});

type LeafTag = Exclude<LeafPolicy["_tag"], "HasRole">;

/** One golden of the corpus question for a leaf kind, asked of a subject the log row keeps nothing about. */
const leaf = (tag: LeafTag, file: string): Golden => {
  const question = LEAF_QUESTIONS[tag];
  const asked = askedOf(question.input);
  // The ports held nothing the record keeps, so the evaluation ran over empty data, as the text's stand-ins are.
  const ran: SimulationInput = { ...asked, attributes: {}, relationships: [], history: [], signatures: [] };
  return { file, source: decision(`ev-${tag}`, question.policy, asked, ran), reproduces: true };
};

/** One golden per `LeafPolicy` tag but `HasRole`, which `decision-has-role.test.ts` is: a new leaf kind is TS2741 here. */
const LEAVES: { readonly [K in LeafTag]: Golden } = {
  HasPermission: leaf("HasPermission", "leaf-has-permission.test.ts"),
  HasAttribute: leaf("HasAttribute", "leaf-has-attribute.test.ts"),
  HasResourceAttribute: leaf("HasResourceAttribute", "leaf-has-resource-attribute.test.ts"),
  HasRelationship: leaf("HasRelationship", "leaf-has-relationship.test.ts"),
  HasAction: leaf("HasAction", "leaf-has-action.test.ts"),
  HasActed: leaf("HasActed", "leaf-has-acted.test.ts"),
  HasNotActed: leaf("HasNotActed", "leaf-has-not-acted.test.ts"),
  HasSignature: leaf("HasSignature", "leaf-has-signature.test.ts"),
  HasCustom: leaf("HasCustom", "leaf-has-custom.test.ts"),
};

/**
 * A logged allow whose seed reproduces it: a subject with no grants is allowed by this policy, so the
 * replay source calibrates (BEH-QD-1010) and the case is written on the seeded input and runs rather than skips.
 */
export const decisionHasRole = logged(
  "ev-has-role",
  not(hasRole("suspended")),
  { subject: { id: "alice" }, action: "read", resource: { id: "doc-1" } },
);

/** The logged decision of a policy a host's catalog names, so its record carries `name#hash`. */
export const decisionCatalogForm = logged(
  "ev-catalog",
  notSuspended,
  { subject: { id: "bob" }, action: "read" },
  { policyRef: newsroomCatalog.ref("notSuspended") },
);

/** A composite whose allow carries visible fields and an obligation, both of which the text asserts. */
const compositeFieldsObligation = decision(
  "ev-composite",
  allOf([hasAction("read", { fields: ["title", "body"] }), obliged(obligation("audit"), not(hasRole("suspended")))]),
  { subject: { id: "alice" }, action: "read" },
);

/** A failure a port raised: the attribute port is scripted down, so the text scripts it down too. */
const failingPort = Effect.map(
  logged(
    "ev-failing-port",
    hasAttribute("clearance", gte(1)),
    { subject: { id: "alice" } },
    {
      source: live(
        fixturePortsLayer({
          AttributeResolver: { layer: scriptedPort(attributeResolverPort, () => PortReply.fail("the store is down")).layer },
        }),
      ),
    },
  ),
  (entry) => ExportSource.Decision({ entry }),
);

/** A row whose redaction erased `owner`: its value is gone from the record, so the text holds a stand-in. */
const erasedResourceField = Effect.sync(() => {
  const stored = decisionRecord({
    evaluationId: "ev-erased",
    policy: hasResourceAttribute("owner", eq(subjectId())),
    subjectId: "alice",
    action: "read",
    resource: { owner: "an owner the redaction erased", title: "t" },
  });
  const projected = redactRecord(redaction({ resource: ResourceRedaction.Paths({ paths: ["title"] }) }), stored.record);
  return ExportSource.Decision({ entry: entryOf(new StoredRecord({ environment: "Server", record: projected })) });
});

/** A row whose redaction reduced `meta` to one nested path: the key is still held, but the policy's `secret` is gone, so it is a stand-in. */
const reducedResourceField = Effect.sync(() => {
  const stored = decisionRecord({
    evaluationId: "ev-reduced",
    policy: hasResourceAttribute("meta", fieldMatch("secret", eq(literal("s")))),
    subjectId: "alice",
    action: "read",
    resource: { id: "doc-1", meta: { public: 1, secret: "s" } },
  });
  const projected = redactRecord(redaction({ resource: ResourceRedaction.Paths({ paths: ["id", "meta.public"] }) }), stored.record);
  return ExportSource.Decision({ entry: entryOf(new StoredRecord({ environment: "Server", record: projected })) });
});

/** An allow the empty stand-ins cannot give back: the record says the subject held the role, the replay seeds none. */
const unseededGrants = Effect.sync(() =>
  ExportSource.Decision({
    entry: entryOf(decisionRecord({ evaluationId: "ev-unseeded", policy: hasRole("editor"), subjectId: "alice", action: "read" })),
  }),
);

/** Pins with an expectation each become a case, and the one without is left out of the file. */
const assertedPins = Effect.sync(() => {
  const reads = {
    ...partsOf(canRead, undefined, { subject: { id: "alice", permissions: ["doc:read"] }, action: "read" }),
    label: "alice may read",
  };
  const adminOnly = {
    ...partsOf(hasRole("admin"), undefined, { subject: { id: "alice", roles: ["editor"] }, action: "read" }),
    label: "an editor is not an admin",
  };
  return ExportSource.Pins({
    pins: [
      { ...pinOf(1, reads), expectation: "Allow" },
      { ...pinOf(2, adminOnly), expectation: "Deny" },
      pinOf(3, { ...reads, label: "no expectation yet" }),
    ],
  });
});

/** A pin with no expectation: its test only checks that the question can be evaluated, so it binds and asserts nothing. */
const unassertedPin = Effect.sync(() =>
  ExportSource.Pin({
    pin: pinOf(1, {
      ...partsOf(canRead, undefined, { subject: { id: "alice", permissions: ["doc:read"] }, action: "read" }),
      label: "alice's question runs",
    }),
  }),
);

/**
 * A pin named by the host's catalogue: it holds no body, so the export resolves it through the declared policies, runs it
 * and imports it by name at the resolved hash, as a logged decision of a declared policy is imported.
 */
const namedPin = Effect.sync(() =>
  ExportSource.Pin({
    pin: {
      ...pinOf(1, {
        ...partsOf(notSuspended, "notSuspended", { subject: { id: "bob" }, action: "read" }),
        label: "bob is not suspended",
      }),
      expectation: "Allow",
    },
  }),
);

/** Every golden, in the order the files are listed. */
export const GOLDENS: ReadonlyArray<Golden> = [
  { file: "decision-has-role.test.ts", source: Effect.map(decisionHasRole, (entry) => ExportSource.Decision({ entry })), reproduces: true },
  {
    file: "catalog-form.test.ts",
    source: Effect.map(decisionCatalogForm, (entry) => ExportSource.Decision({ entry })),
    options: { catalog: CATALOG },
    reproduces: true,
  },
  ...Object.values(LEAVES),
  { file: "composite-fields-obligation.test.ts", source: compositeFieldsObligation, reproduces: true },
  { file: "failing-port.test.ts", source: failingPort, reproduces: true },
  { file: "erased-resource-field.test.ts", source: erasedResourceField, reproduces: false },
  { file: "reduced-resource-field.test.ts", source: reducedResourceField, reproduces: false },
  { file: "unseeded-grants.test.ts", source: unseededGrants, reproduces: false },
  { file: "asserted-pins.test.ts", source: assertedPins, reproduces: true },
  { file: "unasserted-pin.test.ts", source: unassertedPin, reproduces: true },
  {
    file: "named-pin-catalog-form.test.ts",
    source: namedPin,
    options: { catalog: CATALOG, declared: { notSuspended } },
    reproduces: true,
  },
];

/** The export a golden is regenerated from. */
export const exportOf = (golden: Golden): Effect.Effect<ExportedTest> =>
  Effect.flatMap(golden.source, (source) => exportTest(source, golden.options));
