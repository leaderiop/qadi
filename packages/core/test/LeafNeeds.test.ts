/**
 * The table of what a leaf needs from the request (ARCH-97, ADR-QD-163; INV-QD-345,
 * INV-QD-346).
 *
 * The oracle and the fixtures are the characterisation's (`LeafFixtures.ts`),
 * written by hand from the D-05 rule and reading no table: a table that disagreed
 * with the rule would fail here rather than agree with itself.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Result from "effect/Result";
import * as Core from "../src/index.ts";
import { MissingAction, MissingResource, MissingResourceId } from "../src/Errors.ts";
import { holds } from "../src/Compare.ts";
import { actedOutcomeFromEvents } from "../src/DecisionHistory.ts";
import { evaluate } from "../src/Evaluate.ts";
import { makeSubjectId } from "../src/Identity.ts";
import {
  LEAF_JUDGEMENTS,
  LEAF_NEEDS,
  LEAF_VERDICTS,
  absenceOf,
  errorOf,
  holdsAction,
  holdsPermission,
  holdsRole,
  isHeld,
  judgementOf,
} from "../src/LeafNeeds.ts";
import type { LeafOutcome } from "../src/LeafNeeds.ts";
import * as M from "../src/Matcher.ts";
import type { MatcherContext, Verdict } from "../src/Matcher.ts";
import { permission } from "../src/Permission.ts";
import * as P from "../src/Policy.ts";
import type { LeafPolicy } from "../src/Policy.ts";
import type { Resource } from "../src/Resource.ts";
import { signatureOutcomeFromSignatures } from "../src/SignatureHistory.ts";
import type { Fixture } from "./LeafFixtures.ts";
import {
  FIXTURES,
  SHAPES,
  evaluateLabel,
  labelOf,
  leafLayer,
  leafSubject,
  oracle,
  predicateLabel,
} from "./LeafFixtures.ts";
import { leafOf, subjectWith, testLayer } from "./helpers.ts";

const ALL = Object.values(FIXTURES).flat();

describe("LEAF_NEEDS", () => {
  it("has one row per leaf tag (a missing row is TS2741, an extra one TS2353)", () => {
    assert.deepStrictEqual(
      Object.keys(LEAF_NEEDS).sort(),
      Object.keys(P.leafCases(() => 0)).sort(),
    );
    assert.strictEqual(Object.keys(LEAF_NEEDS).length, 10);
  });

  it("keeps rows equal in content as separate keyed rows", () => {
    assert.deepStrictEqual(LEAF_NEEDS.HasActed, LEAF_NEEDS.HasNotActed);
    assert.deepStrictEqual(LEAF_NEEDS.HasRole, LEAF_NEEDS.HasPermission);
    assert.deepStrictEqual(LEAF_NEEDS.HasRole, LEAF_NEEDS.HasCustom);
  });
});

describe("absenceOf", () => {
  it("says what the oracle says for every leaf, action and resource", () => {
    let cells = 0;
    for (const f of ALL) {
      for (const action of [false, true]) {
        for (const resource of [false, true]) {
          const absent = absenceOf(f.policy, { action, resource });
          const want = oracle({ ...f, scoped: false }, action, resource ? "id" : "none");
          if (absent === undefined) {
            assert.strictEqual(want, f.settled, `${f.label} action=${action} resource=${resource}`);
          } else {
            assert.strictEqual(
              labelOf(errorOf(absent)),
              want,
              `${f.label} action=${action} resource=${resource}`,
            );
          }
          cells++;
        }
      }
    }
    assert.strictEqual(cells, 4 * ALL.length);
  });

  it("gives no absence for a leaf that needs nothing, and none when both inputs are supplied", () => {
    for (const f of ALL) {
      assert.isUndefined(absenceOf(f.policy, { action: true, resource: true }), f.label);
      if (f.own === "Nothing" && f.refs === "none") {
        for (const action of [false, true]) {
          for (const resource of [false, true]) {
            assert.isUndefined(absenceOf(f.policy, { action, resource }), f.label);
          }
        }
      }
    }
  });

  it("never reports a Resource absence when the resource is supplied (toPredicate's view)", () => {
    for (const f of ALL) {
      const absent = absenceOf(f.policy, { action: false, resource: true });
      assert.isTrue(absent === undefined || absent._tag === "Action", f.label);
    }
  });

  it("reports the leaf's own input before what its matcher references", () => {
    const f = FIXTURES.HasResourceAttribute.find((x) => x.refs === "action");
    if (f === undefined) return assert.fail("no HasResourceAttribute fixture that references the action");
    assert.deepStrictEqual(absenceOf(f.policy, { action: false, resource: false }), {
      _tag: "Resource",
      attribute: "owner",
    });
  });

  it("asks for exactly the inputs its own read and its matcher reference", () => {
    for (const f of ALL) {
      const asked = new Set<string>();
      for (const action of [false, true]) {
        for (const resource of [false, true]) {
          const absent = absenceOf(f.policy, { action, resource });
          if (absent !== undefined) asked.add(absent._tag);
        }
      }
      const needed = new Set<string>();
      if (f.own === "Action" || f.refs === "action") needed.add("Action");
      if (f.own === "Resource" || f.refs === "resource") needed.add("Resource");
      assert.deepStrictEqual([...asked].sort(), [...needed].sort(), f.label);
    }
  });
});

describe("a scoped read requires an id exactly where its leaf's row says", () => {
  // One read of a fixture at a shape, through `evaluate`: whether it was refused for a
  // missing resource id. A request that an earlier absence refuses never reaches the id.
  const refusedByRead = (f: Fixture, resource: Resource | undefined) =>
    Effect.gen(function* () {
      if (absenceOf(f.policy, { action: true, resource: resource !== undefined }) !== undefined) {
        return undefined;
      }
      const exit = yield* Effect.exit(
        evaluate(f.policy, { action: "read", ...(resource === undefined ? {} : { resource }) }),
      ).pipe(Effect.provide(leafLayer));
      return Exit.isFailure(exit) && Cause.squash(exit.cause) instanceof MissingResourceId;
    });

  // A history leaf's judgement over empty data. `HasNotActed` asks the same request as
  // `HasActed`, so the `HasActed` leaf with its event and scope stands in for it.
  const judgementRefuses = (policy: LeafPolicy, resource: Resource | undefined) => {
    const site = { subject: leafSubject, resource };
    const refuses = (answer: Result.Result<unknown, unknown>) =>
      Result.isFailure(answer) && answer.failure instanceof MissingResourceId;
    if (policy._tag === "HasActed" || policy._tag === "HasNotActed") {
      return refuses(actedOutcomeFromEvents([], { ...policy, _tag: "HasActed" }, site));
    }
    if (policy._tag === "HasSignature") {
      return refuses(signatureOutcomeFromSignatures([], policy, site));
    }
    return undefined;
  };

  it.effect("a read is refused for a missing id exactly when its row and scope ask for one", () =>
    Effect.gen(function* () {
      for (const f of ALL) {
        const need = LEAF_NEEDS[f.policy._tag].resourceId;
        if (need === "Never") assert.isFalse(f.scoped, f.label);
        if (need === "Always") assert.isTrue(f.scoped, f.label);
        const claimed = need === "Always" || (need === "ByScope" && f.scoped);
        for (const { shape, resource } of SHAPES) {
          const refused = yield* refusedByRead(f, resource);
          if (refused === undefined) continue;
          assert.strictEqual(refused, claimed && shape !== "id", `${f.label} ${shape}`);
        }
      }
    }),
  );

  it.effect("a ByScope leaf's judgement refuses exactly when its read does", () =>
    Effect.gen(function* () {
      let judged = 0;
      for (const f of ALL) {
        if (LEAF_NEEDS[f.policy._tag].resourceId !== "ByScope") continue;
        for (const { shape, resource } of SHAPES) {
          const read = yield* refusedByRead(f, resource);
          assert.isDefined(read, `${f.label} ${shape}: the read was skipped`);
          const judgement = judgementRefuses(f.policy, resource);
          assert.isDefined(judgement, `${f.label}: no judgement for its port`);
          assert.strictEqual(judgement, read, `${f.label} ${shape}`);
          judged++;
        }
      }
      // Three leaf tags at both scopes, over three shapes.
      assert.strictEqual(judged, 6 * SHAPES.length);
    }),
  );

  it("the leaf tags that ask about one resource are exactly four", () => {
    assert.deepStrictEqual(
      Object.entries(LEAF_NEEDS)
        .filter(([, row]) => row.resourceId !== "Never")
        .map(([tag]) => tag)
        .sort(),
      ["HasActed", "HasNotActed", "HasRelationship", "HasSignature"],
    );
  });
});

describe("errorOf", () => {
  it("turns an absence into its error", () => {
    const bare = errorOf({ _tag: "Action" });
    assert.instanceOf(bare, MissingAction);
    assert.isFalse(Object.hasOwn(bare, "expected"));
    assert.strictEqual(errorOf({ _tag: "Action", expected: "read" }).expected, "read");
    const resource = errorOf({ _tag: "Resource", attribute: "owner" });
    assert.instanceOf(resource, MissingResource);
    assert.strictEqual(resource.attribute, "owner");
  });
});

describe("the port-free judgements", () => {
  it("holdsRole", () => {
    const held = P.hasRole("editor");
    const lacking = P.hasRole("admin");
    if (held._tag !== "HasRole" || lacking._tag !== "HasRole") return assert.fail("not HasRole");
    assert.isTrue(holdsRole(leafSubject, held));
    assert.isFalse(holdsRole(leafSubject, lacking));
  });

  it("holdsPermission", () => {
    const held = P.hasPermission(permission("doc", "read"));
    const lacking = P.hasPermission(permission("doc", "write"));
    if (held._tag !== "HasPermission" || lacking._tag !== "HasPermission") {
      return assert.fail("not HasPermission");
    }
    assert.isTrue(holdsPermission(leafSubject, held));
    assert.isFalse(holdsPermission(leafSubject, lacking));
  });

  it("holdsAction", () => {
    const leaf = P.hasAction("read");
    if (leaf._tag !== "HasAction") return assert.fail("not HasAction");
    assert.isTrue(holdsAction(leaf, "read"));
    assert.isFalse(holdsAction(leaf, "write"));
    assert.isFalse(holdsAction(leaf, undefined));
  });
});

describe("evaluate and toPredicate agree where both apply (D-11)", () => {
  const TRUE = 'PRED {"_tag":"True"}';
  const FALSE = 'PRED {"_tag":"False"}';

  it.effect("a HasAction deny keeps its reason, and compiles to False", () =>
    Effect.gen(function* () {
      const write = P.hasAction("write");
      assert.strictEqual(
        yield* evaluateLabel(write, true, "id"),
        "Deny: action is 'read', not 'write'",
      );
      assert.strictEqual(yield* predicateLabel(write, true), FALSE);
      assert.strictEqual(yield* evaluateLabel(write, false, "id"), "Action:write");
      assert.strictEqual(yield* predicateLabel(write, false), "Action:write");
    }),
  );

  it.effect("an allow is a True constant and a deny a False one, and an absence is the same", () =>
    Effect.gen(function* () {
      let constants = 0;
      for (const policy of [...ALL.map((f) => f.policy), P.hasAction("write")]) {
        for (const action of [false, true]) {
          const walked = yield* evaluateLabel(policy, action, "id");
          const compiled = yield* predicateLabel(policy, action);
          const where = `${policy._tag} action=${action ? "read" : "-"}: ${walked} / ${compiled}`;
          if (walked.startsWith("Action:") || compiled.startsWith("Action:")) {
            assert.strictEqual(compiled, walked, where);
          }
          if (compiled === TRUE || compiled === FALSE) {
            assert.strictEqual(walked === "Allow", compiled === TRUE, where);
            assert.isTrue(walked === "Allow" || walked.startsWith("Deny: "), where);
            constants++;
          }
        }
      }
      // The cells that compile to a constant, counted so that a fixture change
      // which drops them from the comparison is seen.
      assert.strictEqual(constants, 18);
    }),
  );
});

describe("LEAF_VERDICTS", () => {
  const context: MatcherContext = {
    subject: {},
    subjectId: makeSubjectId("u-1"),
    resource: { state: "open" },
    action: "read",
  };
  // One matcher and value per verdict, in the order the comparison reports them.
  const VERDICT_CELLS: ReadonlyArray<readonly [Verdict, M.Matcher, unknown]> = [
    ["Held", M.eq(M.literal("a")), "a"],
    ["NotHeld", M.eq(M.literal("a")), "b"],
    ["ValueAbsent", M.eq(M.literal("a")), undefined],
    ["ReferenceAbsent", M.eq(M.subject("missing")), "a"],
    ["Incomparable", M.gte(3), "5"],
  ];

  it("has one row per leaf tag (a missing row is TS2741, an extra one TS2353)", () => {
    assert.deepStrictEqual(Object.keys(LEAF_VERDICTS).sort(), Object.keys(LEAF_NEEDS).sort());
    assert.strictEqual(Object.keys(LEAF_VERDICTS).length, 10);
  });

  it("gives the two acted rows opposite polarities, and Unknown is never Held (ADR-QD-020)", () => {
    // All six cells, so a reordered check that moved any outcome is seen.
    assert.deepStrictEqual(LEAF_VERDICTS.HasActed("Acted"), { _tag: "Held", outcome: "Held" });
    assert.deepStrictEqual(LEAF_VERDICTS.HasActed("NotActed"), {
      _tag: "Refused",
      outcome: "NotPerformed",
    });
    assert.deepStrictEqual(LEAF_VERDICTS.HasActed("Unknown"), {
      _tag: "Undetermined",
      outcome: "Unknown",
    });
    assert.deepStrictEqual(LEAF_VERDICTS.HasNotActed("NotActed"), { _tag: "Held", outcome: "Held" });
    assert.deepStrictEqual(LEAF_VERDICTS.HasNotActed("Acted"), {
      _tag: "Refused",
      outcome: "Performed",
    });
    assert.deepStrictEqual(LEAF_VERDICTS.HasNotActed("Unknown"), {
      _tag: "Undetermined",
      outcome: "Unknown",
    });
  });

  it("answers a relationship, a custom predicate and a signature", () => {
    assert.deepStrictEqual(LEAF_VERDICTS.HasRelationship("Related"), { _tag: "Held", outcome: "Held" });
    assert.deepStrictEqual(LEAF_VERDICTS.HasRelationship("Unrelated"), {
      _tag: "Refused",
      outcome: "Unrelated",
    });
    assert.deepStrictEqual(LEAF_VERDICTS.HasRelationship("Unknown"), {
      _tag: "Undetermined",
      outcome: "Unknown",
    });
    assert.deepStrictEqual(LEAF_VERDICTS.HasCustom(true), { _tag: "Held", outcome: "Held" });
    assert.deepStrictEqual(LEAF_VERDICTS.HasCustom(false), { _tag: "Refused", outcome: "NotHeld" });
    const leaf = leafOf("HasSignature", P.hasSignature("approved"));
    const approved = { signerId: makeSubjectId("alice"), meaning: "approved", signedAt: 0 };
    const reviewed = { ...approved, meaning: "reviewed" };
    assert.deepStrictEqual(LEAF_VERDICTS.HasSignature(leaf, [approved]), { _tag: "Held", outcome: "Held" });
    assert.deepStrictEqual(LEAF_VERDICTS.HasSignature(leaf, []), {
      _tag: "Refused",
      outcome: "NoneOnFile",
    });
    assert.deepStrictEqual(LEAF_VERDICTS.HasSignature(leaf, [reviewed, reviewed]), {
      _tag: "Refused",
      outcome: "NoneMatching",
    });
  });

  it("answers a role, a permission and an action from the subject and the request", () => {
    const subject = subjectWith({ roles: ["editor"], permissions: ["doc:read"] });
    const role = P.hasRole("editor");
    const noRole = P.hasRole("admin");
    const perm = P.hasPermission(permission("doc", "read"));
    const noPerm = P.hasPermission(permission("doc", "write"));
    const act = P.hasAction("read");
    if (
      role._tag !== "HasRole" ||
      noRole._tag !== "HasRole" ||
      perm._tag !== "HasPermission" ||
      noPerm._tag !== "HasPermission" ||
      act._tag !== "HasAction"
    ) {
      return assert.fail("not the leaves built");
    }
    assert.deepStrictEqual(LEAF_VERDICTS.HasRole(role, subject), { _tag: "Held", outcome: "Held" });
    assert.deepStrictEqual(LEAF_VERDICTS.HasRole(noRole, subject), { _tag: "Refused", outcome: "NotHeld" });
    assert.deepStrictEqual(LEAF_VERDICTS.HasPermission(perm, subject), { _tag: "Held", outcome: "Held" });
    assert.deepStrictEqual(LEAF_VERDICTS.HasPermission(noPerm, subject), { _tag: "Refused", outcome: "NotHeld" });
    assert.deepStrictEqual(LEAF_VERDICTS.HasAction(act, "read"), { _tag: "Held", outcome: "Held" });
    assert.deepStrictEqual(LEAF_VERDICTS.HasAction(act, "write"), { _tag: "Refused", outcome: "NotHeld" });
    assert.deepStrictEqual(LEAF_VERDICTS.HasAction(act, undefined), { _tag: "Refused", outcome: "NotHeld" });
  });

  it("gives the two attribute rows the matcher's own verdict", () => {
    const kindOf: { readonly [V in Verdict]: "Held" | "Refused" | "Undetermined" } = {
      Held: "Held",
      NotHeld: "Refused",
      ValueAbsent: "Refused",
      ReferenceAbsent: "Undetermined",
      Incomparable: "Undetermined",
    };
    for (const [want, matcher, value] of VERDICT_CELLS) {
      const own = P.hasAttribute("department", matcher);
      const res = P.hasResourceAttribute("state", matcher);
      if (own._tag !== "HasAttribute" || res._tag !== "HasResourceAttribute") {
        return assert.fail("not the leaves built");
      }
      assert.deepStrictEqual(
        LEAF_VERDICTS.HasAttribute(own, value, context),
        { _tag: kindOf[want], outcome: want },
        `own ${want}`,
      );
      assert.deepStrictEqual(
        LEAF_VERDICTS.HasResourceAttribute(res, value, context),
        { _tag: kindOf[want], outcome: want },
        `resource ${want}`,
      );
      assert.strictEqual(
        LEAF_VERDICTS.HasAttribute(own, value, context).outcome,
        M.judgeMatcher(matcher, value, context),
        `judged ${want}`,
      );
    }
  });

  it("isHeld is true for Held only, and agrees with holds over the five verdicts", () => {
    const every: ReadonlyArray<LeafOutcome> = [
      "Held",
      "NotHeld",
      "ValueAbsent",
      "ReferenceAbsent",
      "Incomparable",
      "Unrelated",
      "Unknown",
      "Performed",
      "NotPerformed",
      "NoneOnFile",
      "NoneMatching",
    ];
    for (const outcome of every) assert.strictEqual(isHeld(outcome), outcome === "Held", outcome);
    for (const [verdict] of VERDICT_CELLS) assert.strictEqual(isHeld(verdict), holds(verdict), verdict);
  });
});

describe("judgementOf", () => {
  const OUTCOMES: ReadonlyArray<LeafOutcome> = [
    "Held",
    "NotHeld",
    "ValueAbsent",
    "ReferenceAbsent",
    "Incomparable",
    "Unrelated",
    "Unknown",
    "Performed",
    "NotPerformed",
    "NoneOnFile",
    "NoneMatching",
  ];

  it("answers the table's own constant, so every read of one outcome shares one value", () => {
    for (const outcome of OUTCOMES) {
      assert.strictEqual(judgementOf(outcome), LEAF_JUDGEMENTS[outcome], outcome);
    }
    assert.strictEqual(LEAF_VERDICTS.HasActed("Unknown"), LEAF_JUDGEMENTS.Unknown);
    assert.strictEqual(LEAF_VERDICTS.HasNotActed("Unknown"), LEAF_JUDGEMENTS.Unknown);
  });
});

describe("LEAF_JUDGEMENTS", () => {
  it("has one judgement per outcome, and exactly the three that leave a question open are Undetermined", () => {
    assert.deepStrictEqual(Object.keys(LEAF_JUDGEMENTS).sort(), [
      "Held",
      "Incomparable",
      "NoneMatching",
      "NoneOnFile",
      "NotHeld",
      "NotPerformed",
      "Performed",
      "ReferenceAbsent",
      "Unknown",
      "Unrelated",
      "ValueAbsent",
    ]);
    const kindsOf = (kind: string): ReadonlyArray<string> =>
      Object.values(LEAF_JUDGEMENTS)
        .filter((judgement) => judgement._tag === kind)
        .map((judgement) => judgement.outcome)
        .sort();
    assert.deepStrictEqual(kindsOf("Undetermined"), ["Incomparable", "ReferenceAbsent", "Unknown"]);
    assert.deepStrictEqual(kindsOf("Held"), ["Held"]);
    for (const [outcome, judgement] of Object.entries(LEAF_JUDGEMENTS)) {
      assert.strictEqual(judgement.outcome, outcome);
    }
  });

  it("reads a missing attribute and nothing on file as answers, not gaps (the owner rule)", () => {
    assert.deepStrictEqual(LEAF_JUDGEMENTS.ValueAbsent, { _tag: "Refused", outcome: "ValueAbsent" });
    assert.deepStrictEqual(LEAF_JUDGEMENTS.NoneOnFile, { _tag: "Refused", outcome: "NoneOnFile" });
  });
});

describe("a judgement's two translations", () => {
  const TRUE_FOLD: Core.Predicate = { _tag: "True" };
  const FALSE_FOLD: Core.Predicate = { _tag: "False" };
  const leaf = P.hasActed("approve", { scope: "Any" });
  // A field-restricting policy is refused by `toPredicate`, so the leaf's fields ride a twin of the leaf.
  const fielded = P.hasActed("approve", { scope: "Any", fields: ["title", "body"] });

  // The leaf and its negation, each through both interpreters, with the history port answering `answer`.
  const run = (answer: Core.ActedResult) =>
    Effect.gen(function* () {
      const ports = {
        DecisionHistory: Core.scriptedPort(Core.decisionHistoryPort, () => Core.PortReply.answer(answer))
          .layer,
      };
      const provide = Effect.provide(testLayer(subjectWith({}), ports));
      return {
        decision: yield* provide(Core.evaluate(leaf)),
        fieldedDecision: yield* provide(Core.evaluate(fielded)),
        folded: yield* provide(Core.toPredicate(leaf)),
        negated: yield* provide(Core.toPredicate(P.not(leaf))),
      };
    });

  it.effect("a held judgement allows with the leaf's fields and folds to True", () =>
    Effect.gen(function* () {
      const { decision, fieldedDecision, folded, negated } = yield* run("Acted");
      assert.isTrue(Core.isAllowed(decision));
      assert.strictEqual(decision.trace.policyTag, "HasActed");
      assert.isFalse(Object.hasOwn(decision.trace, "undetermined"));
      assert.deepStrictEqual(
        Core.isAllowed(fieldedDecision) ? fieldedDecision.visibleFields : undefined,
        ["title", "body"],
      );
      assert.deepStrictEqual(folded, TRUE_FOLD);
      assert.deepStrictEqual(negated, FALSE_FOLD);
    }),
  );

  it.effect("a refused judgement denies with its sentence, unmarked, and its negation folds to True", () =>
    Effect.gen(function* () {
      const { decision, folded, negated } = yield* run("NotActed");
      assert.isFalse(Core.isAllowed(decision));
      assert.strictEqual(decision.trace.policyTag, "HasActed");
      assert.strictEqual(decision.trace.reason, "subject 'u1' has not performed 'approve'");
      assert.isFalse(Object.hasOwn(decision.trace, "undetermined"));
      assert.deepStrictEqual(folded, FALSE_FOLD);
      assert.deepStrictEqual(negated, TRUE_FOLD);
    }),
  );

  it.effect("an undetermined judgement denies with its sentence, marked, and folds to False either way", () =>
    Effect.gen(function* () {
      const { decision, folded, negated } = yield* run("Unknown");
      assert.isFalse(Core.isAllowed(decision));
      assert.strictEqual(decision.trace.policyTag, "HasActed");
      assert.strictEqual(decision.trace.reason, "no history is available for 'approve'");
      assert.isTrue(Object.hasOwn(decision.trace, "undetermined"));
      assert.strictEqual(decision.trace.undetermined, true);
      assert.deepStrictEqual(folded, FALSE_FOLD);
      assert.deepStrictEqual(negated, FALSE_FOLD);
    }),
  );
});

describe("the barrel", () => {
  it("does not export the table, the check or the judgements (ADR-QD-099)", () => {
    for (const name of [
      "LEAF_NEEDS",
      "absenceOf",
      "errorOf",
      "holdsRole",
      "holdsPermission",
      "holdsAction",
      "LEAF_VERDICTS",
      "LEAF_UNDETERMINED",
      "LEAF_JUDGEMENTS",
      "judgementOf",
    ]) {
      assert.isFalse(Object.hasOwn(Core, name), name);
    }
  });
});
