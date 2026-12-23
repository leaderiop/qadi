/**
 * A remedy reads "verified" or "does not suffice" only when it knows (BEH-QD-975, ADR-QD-246): a record names its
 * subject by id only, so an answer that rests on a field nothing supplied says so and names the field.
 *
 * The property compares each certain result with the real subject, the one the record was made for, given the same
 * edits.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as FastCheck from "fast-check";
import * as Layer from "effect/Layer";
import {
  action,
  allOf,
  AttributeResolver,
  attributeResolverPort,
  CustomPredicate,
  Decided,
  denyWhen,
  eq,
  hasAction,
  hasAttribute,
  hasCustom,
  hasNotActed,
  hasPermission,
  hasResourceAttribute,
  hasRole,
  isAllowed,
  literal,
  makeRoleName,
  not,
  permission,
  permitWhen,
  PortReply,
  portsLayer,
  resource,
  rules,
  scriptedPort,
  subject,
} from "@qadi/core";
import type { AuthSubject, Policy } from "@qadi/core";
import { inspectEntry } from "../../src/model/Inspect.ts";
import { replayInput } from "../../src/model/Replay.ts";
import { simulate } from "../../src/model/Simulation.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { fixtures, live, prepareSource } from "../../src/model/SimulationSource.ts";
import type { PreparedSource } from "../../src/model/SimulationSource.ts";
import { neverAskedLeaves, subPolicyAt, whyNot } from "../../src/model/WhyNot.ts";
import { evaluateAllBranches, verifyRemedies } from "../../src/model/WhyNotRun.ts";
import type { VerifiedRemedy } from "../../src/model/WhyNotRun.ts";
import { ARBITRARY_SEED, inputArb, policyArb } from "../agreement/arbitraries.ts";
import { decisionRecord } from "../helpers.ts";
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

/** Leaves that compare with the request or the subject, which the corpus vocabulary lacks. */
const referring: FastCheck.Arbitrary<Policy> = FastCheck.constantFrom(
  hasAttribute("dept", eq(action())),
  hasAttribute("dept", eq(resource("status"))),
  hasResourceAttribute("status", eq(subject("dept"))),
);

/** Half the corpus' policies, and half behind a referring leaf beside a part a remedy edits the request for. */
const askedArb: FastCheck.Arbitrary<Policy> = FastCheck.oneof(
  policyArb,
  FastCheck.tuple(
    referring,
    FastCheck.constantFrom(hasAction("read"), hasResourceAttribute("status", eq(literal("open")))),
    policyArb,
  ).map(([leaf, edits, rest]) => allOf([not(leaf), edits, rest])),
);

const realArb: FastCheck.Arbitrary<SimulationInput> = FastCheck.tuple(
  inputArb,
  FastCheck.constantFrom<string | undefined>(undefined, "read", "write", "open", "closed"),
).map(([input, dept]) =>
  dept === undefined ? input : { ...input, subject: { ...input.subject, attributes: { dept } } },
);

describe("a certain result is never wrong about the real subject", () => {
  it("over generated policies and subjects, for remedies and for evaluate-all", () => {
    const seen = new Set<string>();
    FastCheck.assert(
      FastCheck.property(askedArb, realArb, (policy, real) =>
        Effect.runSync(
          Effect.gen(function* () {
            const recorded = yield* recordOf(policy, real);
            if (recorded === undefined) return;
            const { entry, reading, bare } = recorded;

            const report = yield* verifyRemedies(entry, reading, bare, fixturesSource);
            if (report._tag !== "Verified") return;
            for (const remedy of report.remedies) {
              seen.add(resultKey(remedy));
              const edited = remedy.edits.reduce((input, edit) => edit.apply(input), real);
              const truth = yield* simulate(policy, edited, { source: fixtures });
              if (truth._tag !== "Decided") continue;
              const at = `${remedy.label}: ${JSON.stringify([policy, real])}`;
              if (remedy.result._tag === "VerifiedAllow") assert.isTrue(isAllowed(truth.decision), at);
              if (remedy.result._tag === "DoesNotSuffice") assert.isFalse(isAllowed(truth.decision), at);
            }

            const run = yield* evaluateAllBranches(entry, reading, bare, fixturesSource);
            const root = inspectEntry(entry);
            if (run._tag !== "Evaluated" || root === undefined) return;
            for (const leaf of neverAskedLeaves(reading)) {
              if (run.unsupplied.some((one) => one.path === leaf.path)) continue;
              const part = subPolicyAt(policy, root, leaf);
              if (part === undefined) continue;
              const measured = yield* simulate(part, bare, { source: fixtures });
              const truth = yield* simulate(part, real, { source: fixtures });
              if (measured._tag !== "Decided" || truth._tag !== "Decided") continue;
              assert.strictEqual(isAllowed(measured.decision), isAllowed(truth.decision), JSON.stringify([part, real]));
            }
          }),
        ),
      ),
      { numRuns: 2000, seed: ARBITRARY_SEED },
    );
    assert.deepStrictEqual(
      [...seen].filter((one) => one !== "CouldNotVerify").sort(),
      ["DoesNotSuffice", "RestsOnUnsupplied Allow", "RestsOnUnsupplied Deny", "VerifiedAllow"],
    );
  });
});
