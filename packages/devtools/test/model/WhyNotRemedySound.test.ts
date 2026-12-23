/**
 * A remedy reads "verified" or "does not suffice" only when it knows (BEH-QD-975, ADR-QD-246): a record names its
 * subject by id only, so an answer that rests on a field nothing supplied says so and names the field.
 *
 * The property compares each certain result with the real subject, the one the record was made for, after the same
 * edits are made in the host, whose roles and relationship store bring more than the edit's own name (INV-QD-488).
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as FastCheck from "fast-check";
import * as Layer from "effect/Layer";
import * as Match from "effect/Match";
import {
  action,
  allOf,
  AttributeResolver,
  attributeResolverPort,
  CustomPredicate,
  Decided,
  denyWhen,
  eq,
  fixturePortsLayer,
  fromRoles,
  hasAction,
  hasActed,
  hasAttribute,
  hasCustom,
  hasNotActed,
  hasPermission,
  hasRelationship,
  hasResourceAttribute,
  hasRole,
  hasSignature,
  isAllowed,
  literal,
  makeRoleName,
  not,
  permission,
  permitWhen,
  PortReply,
  portsLayer,
  resource,
  role,
  rules,
  scriptedPort,
  subject,
} from "@qadi/core";
import type { AuthSubject, Policy, Resource, Role } from "@qadi/core";
import { capturing } from "../../src/model/Capture.ts";
import { inspectEntry } from "../../src/model/Inspect.ts";
import { replayInput } from "../../src/model/Replay.ts";
import { simulate } from "../../src/model/Simulation.ts";
import type { SimulationEdit } from "../../src/model/SimulationEdit.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { fixtures, live, prepareSource, snapshot } from "../../src/model/SimulationSource.ts";
import type { PreparedSource, SimulationSource } from "../../src/model/SimulationSource.ts";
import { neverAskedLeaves, subPolicyAt, whyNot } from "../../src/model/WhyNot.ts";
import { evaluateAllBranches, verifyRemedies } from "../../src/model/WhyNotRun.ts";
import type { VerifiedRemedy } from "../../src/model/WhyNotRun.ts";
import { ARBITRARY_SEED, inputArb, policyArb } from "../agreement/arbitraries.ts";
import { decisionRecord, read } from "../helpers.ts";
import { entryOf } from "../simulationFixtures.ts";

const fixturesSource = prepareSource("Fixtures", { ports: undefined, capture: undefined });
const publish = permission("article", "publish");
const RESOURCE = { id: "doc-1", state: "draft" };

const readySource = (ports: ReturnType<typeof portsLayer>): PreparedSource => ({ _tag: "Ready", source: live(ports), captured: undefined });

/** A live custom predicate: a host's own logic, which reads the whole subject. */
const predicateSource = (answer: (who: AuthSubject) => boolean): PreparedSource =>
  readySource(
    portsLayer({
      CustomPredicate: Layer.succeed(CustomPredicate, { evaluate: (_name, who) => Effect.succeed(answer(who)) }),
    }),
  );

/**
 * The record of `real`'s denial, the reading of it, and the bare input its replay seeds, or `undefined` when `real`
 * is not denied or the record cannot be replayed.
 */
const recordOf = (policy: Policy, real: SimulationInput, source: PreparedSource = fixturesSource) =>
  Effect.gen(function* () {
    if (source._tag === "Refused") return undefined;
    const outcome = yield* simulate(policy, real, { source: source.source });
    if (outcome._tag !== "Decided" || isAllowed(outcome.decision)) return undefined;
    const entry = entryOf(
      decisionRecord({
        policy,
        ...(real.resource === undefined ? {} : { resource: real.resource }),
        ...(real.action === undefined ? {} : { action: real.action }),
        outcome: new Decided({ decision: outcome.decision }),
      }),
    );
    const reading = whyNot(entry);
    const replay = replayInput(entry);
    return reading._tag !== "Denied" || replay._tag !== "Replayable"
      ? undefined
      : { entry, reading, bare: replay.input };
  });

const resultKey = ({ result }: VerifiedRemedy): string =>
  result._tag === "RestsOnUnsupplied" ? `${result._tag} ${result.verdict}` : result._tag;

/** Each remedy of `real`'s denial as `[label, result, fields]`. */
const remedies = (policy: Policy, real: SimulationInput, source: PreparedSource = fixturesSource, supplied = {}) =>
  Effect.gen(function* () {
    const recorded = yield* recordOf(policy, real, source);
    if (recorded === undefined) return assert.fail("expected a replayable denial");
    const input = { ...recorded.bare, subject: { ...recorded.bare.subject, ...supplied } };
    const report = yield* verifyRemedies(recorded.entry, recorded.reading, input, source);
    if (report._tag !== "Verified") return assert.fail(`expected Verified, got ${report._tag}`);
    return report.remedies.map((remedy) => [
      remedy.label,
      resultKey(remedy),
      ...(remedy.result._tag === "RestsOnUnsupplied" ? [remedy.result.fields] : []),
    ]);
  });

const who = (more: Omit<SimulationInput["subject"], "id">, request: Partial<SimulationInput> = {}): SimulationInput => ({
  subject: { id: "alice", ...more },
  resource: RESOURCE,
  action: "read",
  ...request,
});

const GRANT = "with permission article:publish";
/** A one-branch fix is listed twice: as the branch's combined fix and as the single remedy. */
const twice = <A>(row: A): Array<A> => [row, row];
const attributeFields = ["subject attributes", "resolver attributes"];
const predicateFields = ["roles", "permissions", "subject attributes"];

describe("a remedy the record cannot settle is not certain (BEH-QD-975)", () => {
  it.effect("a banned subject granted the permission is not verified", () =>
    Effect.gen(function* () {
      const policy = allOf([hasPermission(publish), not(hasRole("banned"))]);

      assert.deepStrictEqual(
        yield* remedies(policy, who({ roles: ["banned"] })),
        twice([GRANT, "RestsOnUnsupplied Allow", ["roles"]]),
      );
    }));

  it.effect("the permission is never called useless for the editor it would work for", () =>
    Effect.gen(function* () {
      const policy = allOf([hasPermission(publish), hasRole("editor")]);

      const list = yield* remedies(policy, who({ roles: ["editor"] }));

      assert.deepStrictEqual(list.find(([label]) => label === GRANT), [GRANT, "RestsOnUnsupplied Deny", ["roles"]]);
      // The whole fix supplies both facts itself, so it is certain, and listed first.
      assert.deepStrictEqual(list[0], [`${GRANT} + with role editor`, "VerifiedAllow"]);
    }));

  it.effect("the same over a subject attribute, either way", () =>
    Effect.gen(function* () {
      const suspended = allOf([hasPermission(publish), not(hasAttribute("suspended", eq(literal(true))))]);
      assert.deepStrictEqual(
        yield* remedies(suspended, who({ attributes: { suspended: true } })),
        twice([GRANT, "RestsOnUnsupplied Allow", attributeFields]),
      );

      const news = allOf([hasPermission(publish), hasAttribute("dept", eq(literal("news")))]);
      const list = yield* remedies(news, who({ attributes: { dept: "news" } }));
      assert.deepStrictEqual(list.find(([label]) => label === GRANT), [GRANT, "RestsOnUnsupplied Deny", attributeFields]);
    }));

  it.effect("a live custom predicate that reads roles is not measured over an empty subject", () =>
    Effect.gen(function* () {
      const policy = allOf([hasPermission(publish), hasCustom("x")]);

      assert.deepStrictEqual(
        yield* remedies(policy, who({ roles: ["editor"] }), predicateSource((s) => s.roles.has(makeRoleName("editor")))),
        twice([GRANT, "RestsOnUnsupplied Deny", predicateFields]),
      );
      assert.deepStrictEqual(
        yield* remedies(policy, who({ roles: ["banned"] }), predicateSource((s) => !s.roles.has(makeRoleName("banned")))),
        twice([GRANT, "RestsOnUnsupplied Allow", predicateFields]),
      );
    }));

  it.effect("a live answer is still the one read: it denies where the fixtures' default allows", () =>
    Effect.gen(function* () {
      const policy = allOf([hasRole("editor"), not(hasAttribute("banned", eq(literal(true))))]);
      const port = scriptedPort(attributeResolverPort, () => PortReply.answer(true));
      const layer: Layer.Layer<AttributeResolver> = port.layer;
      const real = who({});

      const over = yield* remedies(policy, real, readySource(portsLayer({ AttributeResolver: layer })));
      assert.deepStrictEqual(over.map(([, result]) => result), ["RestsOnUnsupplied Deny", "RestsOnUnsupplied Deny"]);
      const bare = yield* remedies(policy, real);
      assert.deepStrictEqual(bare.map(([, result]) => result), ["RestsOnUnsupplied Allow", "RestsOnUnsupplied Allow"]);
    }));

  // The record's own answer stands for a leaf only while the edit leaves what it reads alone.
  it.effect("an edit of the resource drops what the record answered about a leaf that reads it", () =>
    Effect.gen(function* () {
      // A host's predicate may read the request beside the subject; the bare subject answers it `false` either way.
      const editorsDoing = (asked: string) =>
        readySource(
          portsLayer({
            CustomPredicate: Layer.succeed(CustomPredicate, {
              evaluate: (_name, s, at) => Effect.succeed(s.roles.has(makeRoleName("editor")) && at?.["state"] === asked),
            }),
          }),
        );
      const policy = allOf([not(hasCustom("x")), hasResourceAttribute("state", eq(literal("final")))]);

      assert.deepStrictEqual(
        yield* remedies(policy, who({ roles: ["editor"] }), editorsDoing("final")),
        twice(["with resource attribute state = final", "RestsOnUnsupplied Allow", predicateFields]),
      );
    }));

  it.effect("a granted permission drops what the record answered about a predicate that reads the subject", () =>
    Effect.gen(function* () {
      const policy = allOf([not(hasCustom("x")), hasPermission(publish)]);
      const holders = predicateSource((s) => s.roles.has(makeRoleName("editor")) && s.permissions.size > 0);

      assert.deepStrictEqual(
        yield* remedies(policy, who({ roles: ["editor"] }), holders),
        twice([GRANT, "RestsOnUnsupplied Allow", predicateFields]),
      );
    }));

  // For a real admin with no history the deny row cannot be established, so the negation above it refuses too.
  it.effect("under a negation it is not enough that the part denied: whether it could be established counts", () =>
    Effect.gen(function* () {
      const policy = allOf([
        hasAction("publish"),
        not(rules([denyWhen(allOf([hasRole("admin"), hasNotActed("approved")]))])),
      ]);

      assert.deepStrictEqual(
        yield* remedies(policy, who({ roles: ["admin"] })),
        twice(["with action publish", "RestsOnUnsupplied Allow", ["roles"]]),
      );
    }));

  it.effect("and keeps it for a role or a permission, which no request changes", () =>
    Effect.gen(function* () {
      const policy = allOf([not(hasRole("banned")), hasAction("publish")]);

      assert.deepStrictEqual(yield* remedies(policy, who({})), twice(["with action publish", "VerifiedAllow"]));
    }));
});

describe("what the record or the form does settle stays certain (BEH-QD-975)", () => {
  it.effect("a deny row that matched on the record's own resource does not suffice", () =>
    Effect.gen(function* () {
      const policy = rules([denyWhen(hasResourceAttribute("state", eq(literal("draft")))), permitWhen(hasPermission(publish))]);

      assert.deepStrictEqual(yield* remedies(policy, who({})), [
        [GRANT, "DoesNotSuffice"],
        [GRANT, "DoesNotSuffice"],
      ]);
    }));

  it.effect("the one permission a denial lacks is verified with nothing supplied", () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(yield* remedies(hasPermission(publish), who({})), [
        [GRANT, "VerifiedAllow"],
        [GRANT, "VerifiedAllow"],
      ]);
    }));

  it.effect("a supplied field settles it", () =>
    Effect.gen(function* () {
      const policy = allOf([hasPermission(publish), not(hasRole("banned"))]);

      assert.deepStrictEqual(
        yield* remedies(policy, who({ roles: ["banned"] }), fixturesSource, { roles: ["banned"] }),
        twice([GRANT, "DoesNotSuffice"]),
      );
    }));

  it.effect("verified, then would allow, then still denied but uncertain, then does not suffice", () =>
    Effect.gen(function* () {
      const list = yield* remedies(allOf([hasPermission(publish), hasRole("editor"), hasAction("publish")]), who({}));
      const order = ["VerifiedAllow", "RestsOnUnsupplied Allow", "RestsOnUnsupplied Deny", "DoesNotSuffice"];
      const ranks = list.map(([, result]) => order.findIndex((one) => one === result));

      assert.deepStrictEqual(ranks, [...ranks].sort((a, b) => a - b));
    }));
});

// ---------------------------------------------------------------------------
// The property
// ---------------------------------------------------------------------------

/**
 * The world the property asks over: a host whose roles grant permissions and inherit roles, a relationship store that
 * may read `viewer` off an `owner` edge, and custom predicates that read the subject, the resource and the stores.
 */
interface World {
  readonly roles: ReadonlyMap<string, Role>;
  readonly ownersView: boolean;
}

const NAMES = ["admin", "editor", "contractor", "banned"];

const rowArb = FastCheck.record({
  grants: FastCheck.subarray([read, publish]),
  inherits: FastCheck.subarray([0, 1, 2]),
});

const worldArb: FastCheck.Arbitrary<World> = FastCheck.tuple(
  FastCheck.tuple(...NAMES.map(() => rowArb)),
  FastCheck.boolean(),
).map(([rows, ownersView]) => {
  // A role inherits only the roles built before it, so the graph has no cycle.
  const built: Array<Role> = [];
  for (const [at, { grants, inherits }] of rows.entries()) {
    built.push(role({ name: NAMES[at] ?? "", permissions: grants, inherits: built.filter((_, i) => inherits.includes(i)) }));
  }
  return { roles: new Map(built.map((one) => [one.name, one])), ownersView };
});

const union = <A>(a: Iterable<A>, b: Iterable<A>): Array<A> => [...new Set([...a, ...b])];

/** `input` with each role named also bringing what the host's role brings. */
const granting = (world: World, input: SimulationInput, names: ReadonlyArray<string>): SimulationInput => {
  const brought = fromRoles({ id: "alice", roles: names.map((name) => world.roles.get(name) ?? role({ name })) });
  return {
    ...input,
    subject: {
      ...input.subject,
      roles: union<string>(input.subject.roles ?? [], brought.roles),
      permissions: union(input.subject.permissions ?? [], brought.permissions),
    },
  };
};

/** `input` with the relationships as the host's store would answer them. */
const storing = (world: World, input: SimulationInput): SimulationInput => ({
  ...input,
  relationships: (input.relationships ?? []).flatMap((edge) =>
    world.ownersView && edge.relation === "owner" ? [edge, { ...edge, relation: "viewer" }] : [edge],
  ),
});

/** The real person after the same edits are made in the host: a granted role brings its grants, a stored edge its own. */
const madeReal = (world: World, real: SimulationInput, edits: ReadonlyArray<SimulationEdit>): SimulationInput =>
  storing(
    world,
    edits.reduce((held, edit) => {
      const edited = edit.apply(held);
      const had = new Set(held.subject.roles ?? []);
      return granting(world, edited, (edited.subject.roles ?? []).filter((name) => !had.has(name)));
    }, real),
  );

const predicate = (held: SimulationInput, name: string, who: AuthSubject, at: Resource | undefined): boolean =>
  Match.value(name).pipe(
    Match.when("ledger", () => (held.history ?? []).length + (held.signatures ?? []).length > 1),
    Match.when("graph", () => (held.relationships ?? []).length > 0),
    Match.when("isEditor", () => who.roles.has(makeRoleName("editor"))),
    Match.when("publisher", () => who.permissions.has("doc:publish")),
    Match.orElse(() => at?.["status"] === "open" && who.attributes["dept"] === "read"),
  );

/** The host's own ports over `held`, served live. */
const stores = (held: SimulationInput) =>
  fixturePortsLayer({
    AttributeResolver: { answers: held.attributes ?? {} },
    RelationshipResolver: { answers: held.relationships ?? [] },
    DecisionHistory: { answers: held.history ?? [] },
    SignatureHistory: { answers: held.signatures ?? [] },
    CustomPredicate: {
      layer: Layer.succeed(CustomPredicate, {
        evaluate: (name, who, at) => Effect.succeed(predicate(held, name, who, at)),
      }),
    },
  });

/** Leaves the corpus vocabulary lacks: every kind of port, both scopes, predicates, and matchers that refer. */
const extraArb: FastCheck.Arbitrary<Policy> = FastCheck.constantFrom<Policy>(
  hasPermission(publish),
  hasRelationship("viewer"),
  hasRelationship("owner", { depth: 2 }),
  hasCustom("isEditor"),
  hasCustom("publisher"),
  hasCustom("open"),
  hasCustom("ledger"),
  hasCustom("graph"),
  hasActed("approved", { scope: "Any" }),
  hasNotActed("approved", { scope: "Any" }),
  hasActed("raised", { scope: "Resource" }),
  hasSignature("approved", { scope: "Any" }),
  hasSignature("approved", { scope: "Resource", signerRole: "legal" }),
  hasSignature("reviewed", { scope: "Resource" }),
  hasAttribute("dept", eq(literal("read"))),
  hasAttribute("dept", eq(action())),
  hasAttribute("dept", eq(resource("status"))),
  hasResourceAttribute("status", eq(subject("dept"))),
);

/** Half the corpus' policies, and half behind such a leaf beside a part a remedy edits for. */
const askedArb: FastCheck.Arbitrary<Policy> = FastCheck.oneof(
  policyArb,
  FastCheck.tuple(
    extraArb,
    FastCheck.constantFrom<Policy>(
      hasAction("read"),
      hasResourceAttribute("status", eq(literal("open"))),
      hasRole("editor"),
      hasRole("admin"),
      hasRelationship("owner"),
      hasActed("approved", { scope: "Resource" }),
    ),
    policyArb,
    FastCheck.boolean(),
    FastCheck.boolean(),
  ).map(([leaf, edits, rest, negated, alone]) => allOf([negated ? not(leaf) : leaf, edits, ...(alone ? [] : [rest])])),
);

/** The corpus' questions, with attributes the subject owns beside resolver ones, and rows for other resources. */
const realArb = FastCheck.tuple(
  worldArb,
  inputArb,
  FastCheck.record({
    own: FastCheck.record(
      { dept: FastCheck.constantFrom("read", "open", "write"), clearance: FastCheck.constantFrom(1, 3) },
      { requiredKeys: [] },
    ),
    dept: FastCheck.constantFrom<string | undefined>(undefined, "read", "open"),
    viewer: FastCheck.boolean(),
    elsewhere: FastCheck.boolean(),
    legal: FastCheck.boolean(),
    anywhere: FastCheck.boolean(),
    publishes: FastCheck.boolean(),
  }),
).map(([world, input, more]) => {
  const base: SimulationInput = {
    ...input,
    subject: {
      ...input.subject,
      attributes: more.own,
      permissions: [...(input.subject.permissions ?? []), ...(more.publishes ? ["doc:publish" as const] : [])],
    },
    attributes: { ...input.attributes, ...(more.dept === undefined ? {} : { dept: more.dept }) },
    relationships: [
      ...(input.relationships ?? []),
      ...(more.viewer ? [{ subjectId: "alice", relation: "viewer", resourceId: "doc-1" }] : []),
    ],
    history: [
      ...(input.history ?? []),
      ...(more.elsewhere ? [{ subjectId: "alice", event: "approved", resourceId: "doc-9" }] : []),
    ],
    signatures: [
      ...(input.signatures ?? []),
      ...(more.legal ? [{ subjectId: "alice", resourceId: "doc-1", meaning: "approved", signerRole: "legal" }] : []),
      ...(more.anywhere ? [{ subjectId: "alice", meaning: "approved" }] : []),
    ],
  };
  return { world, real: granting(world, base, input.subject.roles ?? []) };
});

/** Which parts of the person a reader truthfully listed in the form: none, or some. */
const FIELDS = ["roles", "permissions", "own", "attributes", "relationships", "history", "signatures"] as const;
type Listed = (typeof FIELDS)[number];
const listedArb = FastCheck.oneof(FastCheck.constant<Array<Listed>>([]), FastCheck.subarray<Listed>([...FIELDS]));

const listing = (bare: SimulationInput, truth: SimulationInput, fields: ReadonlyArray<Listed>): SimulationInput => {
  const has = (field: Listed) => fields.includes(field);
  return {
    ...bare,
    subject: {
      ...bare.subject,
      ...(has("roles") ? { roles: truth.subject.roles ?? [] } : {}),
      ...(has("permissions") ? { permissions: truth.subject.permissions ?? [] } : {}),
      ...(has("own") ? { attributes: truth.subject.attributes ?? {} } : {}),
    },
    ...(has("attributes") ? { attributes: truth.attributes ?? {} } : {}),
    ...(has("relationships") ? { relationships: truth.relationships ?? [] } : {}),
    ...(has("history") ? { history: truth.history ?? [] } : {}),
    ...(has("signatures") ? { signatures: truth.signatures ?? [] } : {}),
  };
};

describe("a certain result is never wrong about the real subject", () => {
  it.effect("over generated hosts, subjects and forms, under all three sources", () =>
    Effect.sync(() => {
      const seen = new Set<string>();
      FastCheck.assert(
        FastCheck.property(askedArb, realArb, listedArb, (policy, { world, real }, fields) =>
          Effect.runSync(
            Effect.gen(function* () {
              const truth = storing(world, real);
              const recorded = yield* recordOf(policy, truth, readySource(stores(truth)));
              if (recorded === undefined) return;
              const { entry, reading } = recorded;
              const root = inspectEntry(entry);
              if (root === undefined) return;
              const input = listing(recorded.bare, truth, fields);
              const at = (label: string) =>
                `${label}: ${JSON.stringify([policy, real, fields, [...world.roles.values()], world.ownersView])}`;

              const check = (mode: string, source: SimulationSource) =>
                Effect.gen(function* () {
                  const ready: PreparedSource = { _tag: "Ready", source, captured: undefined };
                  const report = yield* verifyRemedies(entry, reading, input, ready);
                  if (report._tag !== "Verified") return;
                  for (const remedy of report.remedies) {
                    seen.add(`${mode} ${resultKey(remedy)}`);
                    const { result } = remedy;
                    if (result._tag !== "VerifiedAllow" && result._tag !== "DoesNotSuffice") continue;
                    const after = madeReal(world, real, remedy.edits);
                    const then = yield* simulate(policy, after, { source: live(stores(after)) });
                    if (then._tag !== "Decided") continue;
                    assert.strictEqual(
                      isAllowed(then.decision),
                      result._tag === "VerifiedAllow",
                      at(`${mode} ${remedy.label}`),
                    );
                  }

                  const run = yield* evaluateAllBranches(entry, reading, input, ready);
                  if (run._tag !== "Evaluated") return;
                  for (const leaf of neverAskedLeaves(reading)) {
                    if (run.unsupplied.some((one) => one.path === leaf.path)) continue;
                    const part = subPolicyAt(policy, root, leaf);
                    if (part === undefined) continue;
                    const measured = yield* simulate(part, input, { source });
                    const then = yield* simulate(part, truth, { source: live(stores(truth)) });
                    if (measured._tag !== "Decided" || then._tag !== "Decided") continue;
                    seen.add(`${mode} all certain`);
                    assert.strictEqual(isAllowed(measured.decision), isAllowed(then.decision), at(`${mode} all`));
                  }
                });

              const recorder = capturing(stores(truth));
              yield* check("fixtures", fixtures);
              yield* check("live", live(recorder.layer));
              yield* check("snapshot", snapshot(yield* recorder.answers));
            }),
          ),
        ),
        { numRuns: 3000, seed: ARBITRARY_SEED },
      );
      const classes = [
        "CouldNotVerify",
        "DoesNotSuffice",
        "RestsOnUnsupplied Allow",
        "RestsOnUnsupplied Deny",
        "VerifiedAllow",
        "all certain",
      ];
      assert.deepStrictEqual(
        [...seen].sort(),
        ["fixtures", "live", "snapshot"].flatMap((mode) => classes.map((one) => `${mode} ${one}`)),
      );
    }), { timeout: 60_000 });
});
