/**
 * Evaluate all branches never states a denial that rests on a field the record does not carry (BEH-QD-974,
 * INV-QD-486, ADR-QD-246): a record names its subject by id only, so a leaf whose run read a field nothing
 * supplied is not measured, whichever way the run came out.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import {
  allOf,
  anyOf,
  currentSubjectLayer,
  CustomPredicate,
  Decided,
  eq,
  evaluate,
  EvaluationServicesNone,
  hasActed,
  hasAction,
  hasAttribute,
  hasCustom,
  hasNotActed,
  hasPermission,
  hasRelationship,
  hasResourceAttribute,
  hasRole,
  hasSignature,
  labeled,
  literal,
  permission,
  makeRoleName,
  makeSubject,
  not,
  portsLayer,
  subject,
} from "@qadi/core";
import type { Policy } from "@qadi/core";
import { inspect } from "../../src/model/Inspect.ts";
import { replayInput } from "../../src/model/Replay.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { capturing } from "../../src/model/Capture.ts";
import { live, prepareSource, snapshot } from "../../src/model/SimulationSource.ts";
import type { PreparedSource } from "../../src/model/SimulationSource.ts";
import { WhyNot, WhyNotBlocker, whyNot } from "../../src/model/WhyNot.ts";
import type { WhyNotBranch } from "../../src/model/WhyNot.ts";
import { evaluateAllBranches, RemedyReport, RemedyResult } from "../../src/model/WhyNotRun.ts";
import type { Beyond } from "../../src/model/WhyNotSupply.ts";
import { whyNotText } from "../../src/model/WhyNotText.ts";
import { decisionRecord } from "../helpers.ts";
import { entryOf } from "../simulationFixtures.ts";

const fixturesSource = prepareSource("Fixtures", { ports: undefined, capture: undefined });
const liveSource: PreparedSource = { _tag: "Ready", source: live(portsLayer({})), captured: undefined };

const publish = permission("article", "publish");
const RESOURCE = { id: "doc-1", team: "news", state: "draft" };

/** `leaf` behind a gate the record's own action refuses, so the decision never asks it. */
const gated = (leaf: Policy): Policy => allOf([hasAction("publish"), leaf]);

/** The recorded denial of `policy` for a subject who holds the permission and no role, and the run over it. */
const run = (leaf: Policy, supplied: Omit<SimulationInput["subject"], "id"> = {}, rest: Partial<SimulationInput> = {}, source = fixturesSource) =>
  Effect.gen(function* () {
    const policy = gated(leaf);
    const decision = yield* evaluate(policy, { action: "read", resource: RESOURCE }).pipe(
      Effect.provide(
        Layer.mergeAll(
          currentSubjectLayer(makeSubject({ id: "alice", roles: [], permissions: ["article:publish"], attributes: {} })),
          EvaluationServicesNone,
        ),
      ),
    );
    const entry = entryOf(
      decisionRecord({ policy, action: "read", resource: RESOURCE, outcome: new Decided({ decision }) }),
    );
    const reading = whyNot(entry);
    const replay = replayInput(entry);
    if (reading._tag !== "Denied" || replay._tag !== "Replayable") return assert.fail("expected a replayable denial");
    const input: SimulationInput = {
      ...replay.input,
      ...rest,
      subject: { ...replay.input.subject, ...supplied },
    };
    const outcome = yield* evaluateAllBranches(entry, reading, input, source);
    if (outcome._tag !== "Evaluated") return assert.fail(`expected Evaluated, got ${outcome._tag}`);
    const [branch] = outcome.whyNot.branches;
    if (branch === undefined) return assert.fail("expected a branch");
    return { branch, unsupplied: outcome.unsupplied };
  });

const fieldsOf = (unsupplied: ReadonlyArray<{ readonly fields: ReadonlyArray<string> }>) =>
  unsupplied.map((one) => one.fields);

describe("a permission leaf a bare record cannot answer", () => {
  it.effect("is not measured, stays never asked and names the field", () =>
    Effect.gen(function* () {
      const { branch, unsupplied } = yield* run(hasPermission(publish));

      assert.deepStrictEqual(branch.denied.map((leaf) => leaf.path), ["$.0"]);
      assert.deepStrictEqual(branch.neverAsked.map((leaf) => leaf.path), ["$.1"]);
      assert.strictEqual(branch.measured, false);
      assert.strictEqual(branch.evaluatedOnRequest, true);
      assert.deepStrictEqual(unsupplied, [
        { path: "$.1", label: branch.neverAsked[0]?.label ?? "", fields: ["permissions"] },
      ]);
    }));

  it.effect("is measured as the run says once the field is supplied", () =>
    Effect.gen(function* () {
      const held = yield* run(hasPermission(publish), { permissions: ["article:publish"] });
      assert.deepStrictEqual(held.branch.denied.map((leaf) => leaf.path), ["$.0"]);
      assert.deepStrictEqual([held.branch.neverAsked, held.unsupplied], [[], []]);

      const none = yield* run(hasPermission(publish), { permissions: [] });
      assert.deepStrictEqual(none.branch.denied.map((leaf) => leaf.path), ["$.0", "$.1"]);
      assert.deepStrictEqual([none.branch.neverAsked, none.unsupplied], [[], []]);
    }));
});

type Row = {
  readonly name: string;
  readonly leaf: Policy;
  readonly missing: ReadonlyArray<string>;
  readonly without?: { readonly subject?: Omit<SimulationInput["subject"], "id">; readonly rest?: Partial<SimulationInput> };
  readonly with: { readonly subject?: Omit<SimulationInput["subject"], "id">; readonly rest?: Partial<SimulationInput> };
};

const isNews = eq(literal("news"));

const rows: ReadonlyArray<Row> = [
  { name: "a role", leaf: hasRole("editor"), missing: ["roles"], with: { subject: { roles: [] } } },
  { name: "a subject attribute", leaf: hasAttribute("dept", isNews), missing: ["subject attributes", "resolver attributes"], with: { subject: { attributes: { dept: "news" } } } },
  { name: "a resolver attribute", leaf: hasAttribute("dept", isNews), missing: ["resolver attributes"], without: { subject: { attributes: {} } }, with: { subject: { attributes: {} }, rest: { attributes: {} } } },
  { name: "a resolver attribute matched against the subject", leaf: hasAttribute("dept", eq(subject("team"))), missing: ["subject attributes"], without: { rest: { attributes: { dept: "news" } } }, with: { subject: { attributes: {} }, rest: { attributes: { dept: "news" } } } },
  { name: "a resource attribute matched against the subject", leaf: hasResourceAttribute("team", eq(subject("team"))), missing: ["subject attributes"], with: { subject: { attributes: {} } } },
  { name: "a relationship", leaf: hasRelationship("owner"), missing: ["relationships"], with: { rest: { relationships: [] } } },
  { name: "an event that happened", leaf: hasActed("approved"), missing: ["history"], with: { rest: { history: [] } } },
  { name: "an event that did not happen", leaf: hasNotActed("approved"), missing: ["history"], with: { rest: { history: [] } } },
  { name: "a signature", leaf: hasSignature("approval"), missing: ["signatures"], with: { rest: { signatures: [] } } },
  { name: "two fields of one composite", leaf: anyOf([hasPermission(publish), hasRole("editor")]), missing: ["roles", "permissions"], with: { subject: { roles: [], permissions: [] } } },
];

describe("every kind of leaf says what it lacks, and is measured once supplied (an empty list counts)", () => {
  for (const row of rows) {
    it.effect(row.name, () =>
      Effect.gen(function* () {
        const bare = yield* run(row.leaf, row.without?.subject, row.without?.rest);
        assert.deepStrictEqual(fieldsOf(bare.unsupplied), [row.missing]);
        assert.strictEqual(bare.branch.measured, false);
        assert.deepStrictEqual(bare.branch.denied.map((leaf) => leaf.path), ["$.0"]);

        const full = yield* run(row.leaf, row.with.subject, row.with.rest);
        assert.deepStrictEqual(full.unsupplied, []);
        assert.deepStrictEqual(full.branch.neverAsked, []);
      }));
  }

  it.effect("a custom predicate has no field to supply it", () =>
    Effect.gen(function* () {
      const { branch, unsupplied } = yield* run(hasCustom("risk"));
      assert.deepStrictEqual(fieldsOf(unsupplied), [[]]);
      assert.strictEqual(branch.measured, false);
    }));

  it.effect("an action or a resource leaf with a literal reads the record's own values", () =>
    Effect.gen(function* () {
      for (const leaf of [hasAction("write"), hasResourceAttribute("state", eq(literal("draft")))]) {
        const { branch, unsupplied } = yield* run(leaf);
        assert.deepStrictEqual(unsupplied, []);
        assert.deepStrictEqual(branch.neverAsked, []);
      }
    }));

  it.effect("a part the run short-circuited past asked nothing", () =>
    Effect.gen(function* () {
      const { unsupplied } = yield* run(anyOf([hasRole("a"), hasPermission(publish)]), { roles: ["a"] });
      assert.deepStrictEqual(unsupplied, []);
    }));
});

describe("an answer that read a missing field is not counted either way", () => {
  it.effect("an allow over no roles is a guess too", () =>
    Effect.gen(function* () {
      const { branch, unsupplied } = yield* run(not(hasRole("banned")));
      assert.deepStrictEqual(branch.neverAsked.map((leaf) => leaf.path), ["$.1"]);
      assert.strictEqual(branch.measured, false);
      assert.deepStrictEqual(fieldsOf(unsupplied), [["roles"]]);
    }));

  it.effect("a leaf the evaluator could not establish keeps that reading and names the field", () =>
    Effect.gen(function* () {
      const { branch, unsupplied } = yield* run(hasRelationship("owner"));
      assert.deepStrictEqual(branch.undetermined.map((leaf) => leaf.path), ["$.1"]);
      assert.deepStrictEqual(branch.neverAsked, []);
      assert.deepStrictEqual(unsupplied.map((one) => [one.path, one.fields]), [["$.1", ["relationships"]]]);
    }));
});

describe("a port the source answers itself needs no field in the form", () => {
  it.effect("under Live an attribute is measured only once the form lists the subject's own, which the walk reads first", () =>
    Effect.gen(function* () {
      const bare = yield* run(hasAttribute("dept", isNews), {}, {}, liveSource);
      assert.deepStrictEqual(fieldsOf(bare.unsupplied), [["subject attributes"]]);

      const listed = yield* run(hasAttribute("dept", isNews), { attributes: {} }, {}, liveSource);
      assert.deepStrictEqual(listed.unsupplied, []);
    }));

  it.effect("under Live a relationship leaf is measured and a role leaf is not", () =>
    Effect.gen(function* () {
      const relationship = yield* run(hasRelationship("owner"), {}, {}, liveSource);
      assert.deepStrictEqual(relationship.unsupplied, []);

      const role = yield* run(hasRole("editor"), {}, {}, liveSource);
      assert.deepStrictEqual(fieldsOf(role.unsupplied), [["roles"]]);
    }));
});

describe("a custom predicate under a live source reads the subject the record does not carry (BEH-QD-974)", () => {
  const editors: PreparedSource = {
    _tag: "Ready",
    source: live(
      portsLayer({
        CustomPredicate: Layer.succeed(CustomPredicate, {
          evaluate: (_name, who) => Effect.succeed(who.roles.has(makeRoleName("editor"))),
        }),
      }),
    ),
    captured: undefined,
  };

  it.effect("is not measured, and names the roles, permissions and subject attributes", () =>
    Effect.gen(function* () {
      const { branch, unsupplied } = yield* run(hasCustom("isEditor"), {}, {}, editors);

      assert.deepStrictEqual(fieldsOf(unsupplied), [["roles", "permissions", "subject attributes"]]);
      assert.deepStrictEqual(branch.neverAsked.map((leaf) => leaf.path), ["$.1"]);
      assert.strictEqual(branch.measured, false);
    }));

  it.effect("is not measured over a snapshot either, whose predicate answer read a subject the record does not carry", () =>
    Effect.gen(function* () {
      // A snapshot holds what a live run asked.
      const recorder = capturing(portsLayer({}));
      yield* run(hasCustom("isEditor"), {}, {}, { _tag: "Ready", source: live(recorder.layer), captured: undefined });
      const captured: PreparedSource = { _tag: "Ready", source: snapshot(yield* recorder.answers), captured: undefined };

      const { unsupplied } = yield* run(hasCustom("isEditor"), {}, {}, captured);

      assert.deepStrictEqual(fieldsOf(unsupplied), [["roles", "permissions", "subject attributes"]]);
    }));

  it.effect("is measured once the three are supplied", () =>
    Effect.gen(function* () {
      const { branch, unsupplied } = yield* run(
        hasCustom("isEditor"),
        { roles: ["editor"], permissions: [], attributes: {} },
        {},
        editors,
      );

      assert.deepStrictEqual([branch.neverAsked, unsupplied], [[], []]);
    }));
});

describe("the heading leads with what blocks (BEH-QD-972)", () => {
  const embargo = WhyNotBlocker.DenyRowMatched({ path: "$.0", label: "embargo" });
  const banned = WhyNotBlocker.NegatedHeld({ path: "$.1", label: "banned" });

  const branch = (denied: number, measured = true, blockedBy: ReadonlyArray<WhyNotBlocker> = [embargo]): WhyNotBranch => ({
    rank: 1,
    path: "$",
    label: "editors",
    measured,
    blockedBy,
    denied: Array.from({ length: denied }, () => inspect(hasRole("editor"), undefined)),
    neverAsked: [],
    undetermined: [],
    evaluatedOnRequest: false,
  });

  const summaryOf = (blockers: ReadonlyArray<WhyNotBlocker>, ...branches: ReadonlyArray<WhyNotBranch>) => {
    const reading = WhyNot.Denied({ branches, blockers, omitted: 0, bound: 50 });
    return WhyNot.$is("Denied")(reading) ? whyNotText.summary(reading) : assert.fail("expected a denial");
  };

  it("names the deny row that holds every branch, and states no distance beside it", () => {
    assert.strictEqual(
      summaryOf([embargo], branch(1)),
      "Denied. A deny row matched: embargo. Without it, 1 branch could have allowed.",
    );
    assert.strictEqual(
      summaryOf([embargo], branch(2), branch(3)),
      "Denied. A deny row matched: embargo. Without it, 2 branches could have allowed.",
    );
    assert.strictEqual(
      summaryOf([embargo, banned], branch(1, false, [embargo, banned])),
      "Denied. A deny row matched: embargo. Without the blockers, 1 branch could have allowed; none was fully measured by this decision.",
    );
  });

  it("never reads nought requirements away", () => {
    assert.strictEqual(
      summaryOf([], branch(0, true, [])),
      "Denied. 1 branch could have allowed; nothing in it was denied.",
    );
    assert.strictEqual(
      summaryOf([], branch(0, true, []), branch(1, true, [])),
      "Denied. 2 branches could have allowed; nothing in the closest was denied.",
    );
    assert.strictEqual(whyNotText.branchLine(branch(0)), "1. nothing denied: editors");
  });
});

describe("an uncertain remedy says so, and is counted apart (BEH-QD-975)", () => {
  const allow = (fields: ReadonlyArray<string>) => RemedyResult.RestsOnUnsupplied({ verdict: "Allow", fields, beyond: [] });
  const deny = (fields: ReadonlyArray<string>, beyond: ReadonlyArray<Beyond> = []) =>
    RemedyResult.RestsOnUnsupplied({ verdict: "Deny", fields, beyond });

  it("words both verdicts with the fields, and a custom predicate's inputs when no field names them", () => {
    assert.strictEqual(
      whyNotText.remedyResult(allow(["roles", "permissions"])),
      "○ not certain: would allow if nothing in roles, permissions refuses. The record does not carry roles, permissions.",
    );
    assert.strictEqual(
      whyNotText.remedyResult(deny(["roles"])),
      "○ not certain: still Deny, but the record does not carry roles.",
    );
    assert.strictEqual(
      whyNotText.remedyResult(deny([], ["PredicateInputs"])),
      "○ not certain: still Deny, but what a custom predicate reads is not known here.",
    );
  });

  it("is counted between the verified and the insufficient", () => {
    const results = [
      RemedyResult.VerifiedAllow(),
      allow(["roles"]),
      RemedyResult.VerifiedAllow(),
      RemedyResult.DoesNotSuffice({ verdict: "Deny" }),
      RemedyResult.DoesNotSuffice({ verdict: "Deny" }),
      RemedyResult.DoesNotSuffice({ verdict: "Deny" }),
    ];
    const report = RemedyReport.Verified({
      remedies: results.map((result) => ({ kind: "single" as const, branchRank: undefined, label: "x", edits: [], result })),
      skipped: [],
    });

    assert.strictEqual(whyNotText.remediesAnnouncement(report), "2 verified, 1 not certain, 3 do not suffice.");
  });
});

describe("a negation is named with what it negates (BEH-QD-972)", () => {
  const banned = not(labeled("banned", hasRole("banned")));

  it.effect("on the never-asked line and on the not-supplied one", () =>
    Effect.gen(function* () {
      const { branch, unsupplied } = yield* run(banned);
      const [leaf] = branch.neverAsked;
      if (leaf === undefined) return assert.fail("expected the negation to stay never asked");

      assert.strictEqual(whyNotText.part(leaf), "not banned");
      assert.strictEqual(whyNotText.neverAsked(leaf), "○ never asked: not banned");
      assert.strictEqual(
        whyNotText.notSupplied(leaf, ["roles"]),
        "○ not measured: not banned. The record does not carry roles: yours to supply.",
      );
      assert.deepStrictEqual(unsupplied.map((one) => one.label), ["not banned"]);
    }));

  it.effect("and one inside another", () =>
    Effect.gen(function* () {
      const { branch } = yield* run(not(banned));
      const [leaf] = branch.neverAsked;
      if (leaf === undefined) return assert.fail("expected the negation to stay never asked");

      assert.strictEqual(whyNotText.neverAsked(leaf), "○ never asked: not not banned");
    }));
});
