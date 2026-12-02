/**
 * A deny row whose condition cannot be established refuses, in every reader.
 *
 * A deny row is a refusal that applies, never one that could not be asked (ADR-QD-023: a
 * `Deny` rule denies because it applied, never because something under it was unavailable;
 * ADR-QD-214 states the rule for the answers a condition can fail to get). The walk used to
 * read every denied condition as "does not apply", so a later permit row won whenever the
 * deny row's relationship had no resolver, its history was unwired, its reference named an
 * attribute nobody had, or its cell was not comparable. Three readers meet such a row:
 * `evaluate`, `toPredicate` and `explain`, and each must read it the same way.
 *
 * What an established answer means does not move: a missing attribute and "nothing on file"
 * still mean "the rule does not apply" (the pins at the end), and a failing lookup is still a
 * failure and never a verdict. Every case runs sequentially and with `concurrency:
 * "unbounded"` and the two traces must be equal, because the deciding row is chosen by index.
 *
 * Only fields that exist before the mark does are read here (`isAllowed`, `trace.reason`, a
 * predicate, a rendered sentence), so the file compiles against any reading of the rule.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import type * as Layer from "effect/Layer";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as FastCheck from "fast-check";
import { attributeResolverFromRecord } from "../src/AttributeResolver.ts";
import type { Decision, Trace } from "../src/Decision.ts";
import { TraceSchema, isAllowed, renderTrace } from "../src/Decision.ts";
import { decisionHistoryPort } from "../src/DecisionHistory.ts";
import { evaluate } from "../src/Evaluate.ts";
import { explain, renderExplanation } from "../src/Explanation.ts";
import type { LeafJudgement, LeafOutcome } from "../src/LeafNeeds.ts";
import { LEAF_VERDICTS, judgementOf } from "../src/LeafNeeds.ts";
import * as M from "../src/Matcher.ts";
import { obligation } from "../src/Obligation.ts";
import { permission } from "../src/Permission.ts";
import * as P from "../src/Policy.ts";
import { PortReply } from "../src/PortDescription.ts";
import { scriptedPort } from "../src/PortDoubles.ts";
import { evaluatePredicate, toPredicate } from "../src/Predicate.ts";
import { relationshipResolverPort } from "../src/RelationshipResolver.ts";
import type { Resource } from "../src/Resource.ts";
import { diffTraces } from "../src/TraceDiff.ts";
import {
  answerWorldArbitrary,
  answerWorldLayer,
  answerWorldResource,
  policyArbitrary,
  sparseArray,
  subjectWith,
  testLayer,
} from "./helpers.ts";
import type { AnswerWorld, QadiServices } from "./helpers.ts";

const member = subjectWith({ id: "u-1", roles: ["member"] });

/** Applies to a member: the permit row every table here ends on. */
const memberPermit = P.permitWhen(P.hasRole("member"));

/** A deny row over `condition`, then the member permit: where a refusal that cannot be established shows. */
const memberTable = (condition: P.Policy, combining: P.Combining = "DenyOverrides") =>
  P.rules([P.denyWhen(condition), memberPermit], { combining });

const resourceAt = (level: unknown): Resource => ({ id: "r1", ownerId: "u-2", level });

/** A resource with no `level` key at all, which is not the same as `level: null`. */
const withoutLevel: Resource = { id: "r1", ownerId: "u-2" };

const COMBININGS: ReadonlyArray<P.Combining> = [
  "FirstApplicable",
  "DenyOverrides",
  "PermitOverrides",
];

/** The two algorithms a deny row at index 0 decides under, with a permit row after it. */
const OVERRIDING: ReadonlyArray<P.Combining> = ["DenyOverrides", "FirstApplicable"];

/**
 * Evaluates sequentially and concurrently, asserts the two traces are equal, and returns the
 * sequential decision. The default layer leaves every port at its fail-closed default.
 */
const decide = (
  policy: P.Policy,
  resource: Resource = resourceAt(4),
  layer: Layer.Layer<QadiServices> = testLayer(member),
  action?: string,
) =>
  Effect.gen(function* () {
    const asked = action === undefined ? { resource } : { resource, action };
    const sequential = yield* evaluate(policy, asked).pipe(Effect.provide(layer));
    const concurrent = yield* evaluate(policy, { ...asked, concurrency: "unbounded" }).pipe(
      Effect.provide(layer),
    );
    assert.deepStrictEqual(concurrent.trace, sequential.trace, "sequential and concurrent traces");
    return sequential;
  });

/** What a failing evaluation fails with, sequentially and concurrently, which must be one tag. */
const failureTag = (policy: P.Policy, layer: Layer.Layer<QadiServices>) =>
  Effect.gen(function* () {
    const tagOf = (result: Result.Result<unknown, { readonly _tag: string }>): string =>
      Result.isFailure(result) ? result.failure._tag : "answered";
    const sequential = yield* Effect.result(
      evaluate(policy, { resource: resourceAt(4) }).pipe(Effect.provide(layer)),
    );
    const concurrent = yield* Effect.result(
      evaluate(policy, { resource: resourceAt(4), concurrency: "unbounded" }).pipe(
        Effect.provide(layer),
      ),
    );
    assert.strictEqual(tagOf(concurrent), tagOf(sequential), "sequential and concurrent failures");
    return tagOf(sequential);
  });

/** One way a condition fails to get an answer, with a resource that makes it so. */
interface UndeterminedCell {
  readonly name: string;
  readonly condition: P.Policy;
  readonly resource: Resource;
}

const CELLS: ReadonlyArray<UndeterminedCell> = [
  {
    name: "a relationship no resolver could confirm",
    condition: P.hasRelationship("blocked"),
    resource: resourceAt(4),
  },
  {
    name: "a history that is not available",
    condition: P.hasActed("flagged", { scope: "Any" }),
    resource: resourceAt(4),
  },
  {
    // The subject has no `manager`, so the reference cannot be resolved.
    name: "a reference the subject does not carry",
    condition: P.hasResourceAttribute("ownerId", M.eq(M.subject("manager"))),
    resource: resourceAt(4),
  },
  {
    name: "a null cell in a comparison",
    condition: P.hasResourceAttribute("level", M.gte(3)),
    resource: resourceAt(null),
  },
  {
    name: "a text cell in a numeric comparison",
    condition: P.hasResourceAttribute("level", M.gte(3)),
    resource: resourceAt("3"),
  },
];

describe("an undetermined deny row refuses in evaluate (ADR-QD-214)", () => {
  for (const cell of CELLS) {
    for (const combining of OVERRIDING) {
      it.effect(`${cell.name} refuses under ${combining}`, () =>
        Effect.gen(function* () {
          const table = P.rules([P.denyWhen(cell.condition), memberPermit], { combining });
          const decision = yield* decide(table, cell.resource);
          assert.isFalse(isAllowed(decision), `${cell.name} under ${combining}`);
          assert.strictEqual(
            decision.trace.reason,
            "rules[0] could not be established",
            `${cell.name} under ${combining}`,
          );
        }),
      );
    }
  }

  it.effect("under FirstApplicable the first applicable row is the undetermined deny row", () =>
    Effect.gen(function* () {
      const table = P.rules(
        [
          P.permitWhen(P.hasRole("admin")),
          P.denyWhen(P.hasRelationship("blocked")),
          memberPermit,
        ],
        { combining: "FirstApplicable" },
      );
      const decision = yield* decide(table);
      assert.isFalse(isAllowed(decision));
      assert.strictEqual(decision.trace.reason, "rules[1] could not be established");
    }),
  );

  it.effect("under PermitOverrides an undetermined deny row names itself when no permit applies", () =>
    Effect.gen(function* () {
      const table = P.rules(
        [P.denyWhen(P.hasRelationship("blocked")), P.permitWhen(P.hasRole("admin"))],
        { combining: "PermitOverrides" },
      );
      const decision = yield* decide(table);
      assert.isFalse(isAllowed(decision));
      assert.strictEqual(decision.trace.reason, "rules[0] could not be established");
    }),
  );
});

describe("an undetermined deny row refuses in toPredicate (ADR-QD-214)", () => {
  const translate = (policy: P.Policy) => toPredicate(policy).pipe(Effect.provide(testLayer(member)));

  it.effect("a history that is not available folds the whole table to False under DenyOverrides", () =>
    Effect.gen(function* () {
      const predicate = yield* translate(
        P.rules([P.denyWhen(P.hasActed("flagged", { scope: "Any" })), memberPermit], {
          combining: "DenyOverrides",
        }),
      );
      assert.deepStrictEqual(predicate, { _tag: "False" });
    }),
  );

  it.effect("a reference the subject does not carry refuses every row that has the column under DenyOverrides", () =>
    Effect.gen(function* () {
      const table = P.rules(
        [P.denyWhen(P.hasResourceAttribute("ownerId", M.eq(M.subject("manager")))), memberPermit],
        { combining: "DenyOverrides" },
      );
      const predicate = yield* translate(table);
      const rows: ReadonlyArray<{ readonly name: string; readonly row: Resource; readonly admits: boolean }> = [
        { name: 'ownerId "u-2"', row: { id: "r1", ownerId: "u-2" }, admits: false },
        { name: "ownerId null", row: { id: "r1", ownerId: null }, admits: false },
        { name: "no ownerId key", row: { id: "r1" }, admits: true },
      ];
      for (const { name, row, admits } of rows) {
        assert.strictEqual(evaluatePredicate(predicate, row), admits, `predicate on ${name}`);
        const decision = yield* decide(table, row);
        assert.strictEqual(isAllowed(decision), admits, `evaluate on ${name}`);
      }
    }),
  );

  it.effect("a column that is not comparable admits no row, and the predicate agrees with evaluate", () =>
    Effect.gen(function* () {
      const table = P.rules([P.denyWhen(P.hasResourceAttribute("level", M.gte(3))), memberPermit], {
        combining: "DenyOverrides",
      });
      const predicate = yield* translate(table);
      const rows: ReadonlyArray<{ readonly name: string; readonly row: Resource; readonly admits: boolean }> = [
        { name: "level 4", row: resourceAt(4), admits: false },
        { name: "level 1", row: resourceAt(1), admits: true },
        { name: "level null", row: resourceAt(null), admits: false },
        { name: 'level "3"', row: resourceAt("3"), admits: false },
        { name: "no level key", row: withoutLevel, admits: true },
      ];
      for (const { name, row, admits } of rows) {
        assert.strictEqual(evaluatePredicate(predicate, row), admits, `predicate on ${name}`);
        const decision = yield* decide(table, row);
        assert.strictEqual(isAllowed(decision), admits, `evaluate on ${name}`);
      }
    }),
  );
});

describe("the explanation says an undetermined deny row applies (ADR-QD-214)", () => {
  const SENTENCE = ", and a deny row whose condition cannot be established applies:";
  const table = (combining: P.Combining) =>
    P.rules([P.denyWhen(P.hasRelationship("blocked")), memberPermit], { combining });

  it.effect("a table read under DenyOverrides states it", () =>
    Effect.sync(() => {
      assert.include(renderExplanation(explain(table("DenyOverrides"))), SENTENCE);
    }),
  );

  it.effect("a table read under FirstApplicable states it", () =>
    Effect.sync(() => {
      assert.include(renderExplanation(explain(table("FirstApplicable"))), SENTENCE);
    }),
  );

  it.effect("a table with a deny row states it, and a table with none does not", () =>
    Effect.sync(() => {
      assert.include(renderExplanation(explain(table("PermitOverrides"))), SENTENCE);
      const permitsOnly = renderExplanation(explain(P.rules([P.permitWhen(P.hasRole("a"))])));
      assert.notInclude(permitsOnly, "cannot be established");
    }),
  );
});

describe("what an established answer already meant is kept (ADR-QD-214)", () => {
  /** Every table here ends on the member permit, so "does not apply" shows as `rules[1] permitted`. */
  const permitsAtOne = (condition: P.Policy, resource?: Resource) =>
    Effect.gen(function* () {
      for (const combining of COMBININGS) {
        const decision = yield* decide(P.rules([P.denyWhen(condition), memberPermit], { combining }), resource);
        assert.isTrue(isAllowed(decision), `under ${combining}`);
        assert.strictEqual(decision.trace.reason, "rules[1] permitted", `under ${combining}`);
      }
    });

  it.effect("a subject attribute with no answer does not apply in a deny row", () =>
    permitsAtOne(P.hasAttribute("clearance", M.gte(3))),
  );

  it.effect("a resource with no such key does not apply in a deny row", () =>
    permitsAtOne(P.hasResourceAttribute("sealed", M.eq(M.literal(true)))),
  );

  it.effect("no signature on file does not apply in a deny row", () =>
    permitsAtOne(P.hasSignature("revoked", { scope: "Any" })),
  );

  it.effect("a composite matcher over an inner reference nobody carries refuses in a deny row, as the comparison written directly does", () =>
    Effect.gen(function* () {
      const nested: Resource = { id: "r1", ownerId: "u-2", meta: { ownerId: "u-2" } };
      const wrapped = P.hasResourceAttribute("meta", M.fieldMatch("ownerId", M.eq(M.subject("managerId"))));
      const unwrapped = P.hasResourceAttribute("ownerId", M.eq(M.subject("managerId")));
      for (const condition of [wrapped, unwrapped]) {
        for (const combining of OVERRIDING) {
          const decision = yield* decide(memberTable(condition, combining), nested);
          assert.isFalse(isAllowed(decision), `under ${combining}`);
          assert.strictEqual(decision.trace.reason, "rules[0] could not be established", `under ${combining}`);
          assert.isTrue(decision.trace.undetermined === true, `under ${combining}`);
        }
      }
      // Under `PermitOverrides` the member permit still wins over the refused deny row.
      const permitted = yield* decide(memberTable(wrapped, "PermitOverrides"), nested);
      assert.isTrue(isAllowed(permitted));
      assert.strictEqual(permitted.trace.reason, "rules[1] permitted");
    }),
  );

  it.effect("an undetermined permit row does not apply, so the next row decides", () =>
    Effect.gen(function* () {
      const decision = yield* decide(
        P.rules([P.permitWhen(P.hasRelationship("owner")), memberPermit], {
          combining: "FirstApplicable",
        }),
      );
      assert.isTrue(isAllowed(decision));
      assert.strictEqual(decision.trace.reason, "rules[1] permitted");
    }),
  );

  it.effect("an undetermined permit row alone leaves no rule applied", () =>
    Effect.gen(function* () {
      const decision = yield* decide(P.rules([P.permitWhen(P.hasRelationship("owner"))]));
      assert.isFalse(isAllowed(decision));
      assert.strictEqual(decision.trace.reason, "no rule applied");
    }),
  );

  it.effect("not over an unwired relationship in a permit row does not apply", () =>
    Effect.gen(function* () {
      const decision = yield* decide(P.rules([P.permitWhen(P.not(P.hasRelationship("banned")))]));
      assert.isFalse(isAllowed(decision));
      assert.strictEqual(decision.trace.reason, "no rule applied");
    }),
  );

  it.effect("not over an unwired relationship in a deny row refuses, marked", () =>
    Effect.gen(function* () {
      const decision = yield* decide(
        P.rules([P.denyWhen(P.not(P.hasRelationship("approved"))), memberPermit], {
          combining: "DenyOverrides",
        }),
      );
      assert.isFalse(isAllowed(decision));
      assert.strictEqual(decision.trace.reason, "rules[0] could not be established");
      assert.isTrue(decision.trace.undetermined === true);
    }),
  );

  it.effect("not over a table whose deny row cannot be established refuses, in evaluate and toPredicate alike", () =>
    Effect.gen(function* () {
      // The table refuses, marked, where its permit row used to win, and `not` keeps that
      // refusal instead of inverting it (ADR-QD-215). Under PermitOverrides the member permit
      // wins inside, so `not` denies it as an allow. Only a row whose deny condition is
      // established as held (level 4) still reads as an established denial `not` may allow.
      const allowsUnder: Record<P.Combining, boolean> = {
        DenyOverrides: true,
        FirstApplicable: true,
        PermitOverrides: false,
      };
      const negated = (condition: P.Policy, combining: P.Combining): P.Policy =>
        P.not(P.rules([P.denyWhen(condition), memberPermit], { combining }));
      const translate = (policy: P.Policy) => toPredicate(policy).pipe(Effect.provide(testLayer(member)));
      for (const combining of COMBININGS) {
        const unanswered = negated(P.hasActed("flagged", { scope: "Any" }), combining);
        const decision = yield* decide(unanswered);
        assert.isFalse(isAllowed(decision), `history, evaluate, ${combining}`);
        assert.strictEqual(
          decision.trace.undetermined === true,
          OVERRIDING.includes(combining),
          `history, root mark, ${combining}`,
        );
        assert.isFalse(
          evaluatePredicate(yield* translate(unanswered), resourceAt(4)),
          `history, predicate, ${combining}`,
        );

        const column = negated(P.hasResourceAttribute("level", M.gte(3)), combining);
        const predicate = yield* translate(column);
        const rows: ReadonlyArray<{ readonly name: string; readonly row: Resource; readonly admits: boolean }> = [
          { name: "level null", row: resourceAt(null), admits: false },
          { name: 'level "3"', row: resourceAt("3"), admits: false },
          { name: "level 4", row: resourceAt(4), admits: allowsUnder[combining] },
          { name: "level 1", row: resourceAt(1), admits: false },
          { name: "no level key", row: withoutLevel, admits: false },
        ];
        for (const { name, row, admits } of rows) {
          assert.strictEqual(isAllowed(yield* decide(column, row)), admits, `evaluate on ${name}, ${combining}`);
          assert.strictEqual(evaluatePredicate(predicate, row), admits, `predicate on ${name}, ${combining}`);
        }
      }
    }),
  );

  it.effect("a broken history lookup in a deny row fails the evaluation", () =>
    Effect.gen(function* () {
      const broken = testLayer(member, {
        DecisionHistory: scriptedPort(decisionHistoryPort, () => PortReply.fail("down")).layer,
      });
      const tag = yield* failureTag(
        P.rules([P.denyWhen(P.hasActed("flagged", { scope: "Any" })), memberPermit]),
        broken,
      );
      assert.strictEqual(tag, "DecisionHistoryUnavailable");
    }),
  );
});

describe("the mark is set at the leaf and travels on the trace (ADR-QD-214)", () => {
  /** The strict decode every sink reader runs a trace through. */
  const decodeStrict = Schema.decodeUnknownSync(TraceSchema, { onExcessProperty: "error" });
  const encode = Schema.encodeUnknownSync(TraceSchema);

  it.effect("a relationship no resolver could confirm marks its denial", () =>
    Effect.gen(function* () {
      const decision = yield* decide(P.hasRelationship("blocked"));
      assert.isFalse(decision.trace.allowed);
      assert.isTrue(decision.trace.undetermined);
      assert.strictEqual(
        decision.trace.reason,
        "no relationship resolver could confirm the 'blocked' relation to 'r1'",
      );
    }),
  );

  it.effect("the mark survives the trace codec", () =>
    Effect.gen(function* () {
      const { trace } = yield* decide(P.hasRelationship("blocked"));
      const decoded = decodeStrict(encode(trace));
      assert.isTrue(decoded.undetermined);
    }),
  );

  it.effect("a subject attribute with no answer is established, so its trace has no mark key", () =>
    Effect.gen(function* () {
      const { trace } = yield* decide(P.hasAttribute("clearance", M.gte(3)));
      assert.isFalse(trace.allowed);
      assert.isFalse(Object.hasOwn(trace, "undetermined"));
    }),
  );

  /** Whether a leaf's denial carries the mark: `true`, or "absent" for no own key at all. */
  const markOf = (policy: P.Policy, resource?: Resource) =>
    decide(policy, resource).pipe(
      Effect.map(({ trace }) => {
        assert.isFalse(trace.allowed);
        return Object.hasOwn(trace, "undetermined") ? trace.undetermined : "absent";
      }),
    );

  it.effect("an acted history that is not available marks both polarities", () =>
    Effect.gen(function* () {
      assert.isTrue(yield* markOf(P.hasActed("flagged", { scope: "Any" })));
      assert.isTrue(yield* markOf(P.hasNotActed("flagged", { scope: "Any" })));
    }),
  );

  it.effect("a null, a text and a non-finite cell are incomparable and mark, a missing key does not", () =>
    Effect.gen(function* () {
      const gte = P.hasResourceAttribute("level", M.gte(3));
      assert.isTrue(yield* markOf(gte, resourceAt(null)));
      assert.isTrue(yield* markOf(gte, resourceAt("3")));
      assert.isTrue(yield* markOf(gte, resourceAt(Number.NaN)));
      assert.strictEqual(yield* markOf(gte, withoutLevel), "absent");
    }),
  );

  it.effect("a reference the subject does not carry marks, a cell that only differs does not", () =>
    Effect.gen(function* () {
      const owner = P.hasResourceAttribute("ownerId", M.eq(M.subject("manager")));
      assert.isTrue(yield* markOf(owner));
      const literal = P.hasResourceAttribute("ownerId", M.eq(M.literal("u-9")));
      assert.strictEqual(yield* markOf(literal), "absent");
    }),
  );

  it.effect("no signature on file is an answer and does not mark", () =>
    Effect.gen(function* () {
      assert.strictEqual(yield* markOf(P.hasSignature("approved", { scope: "Any" })), "absent");
    }),
  );

  it.effect("the binary leaves never mark", () =>
    Effect.gen(function* () {
      assert.strictEqual(yield* markOf(P.hasRole("admin")), "absent");
      assert.strictEqual(yield* markOf(P.hasPermission(permission("doc", "write"))), "absent");
    }),
  );

  it.effect("an empty composite or rule table carries no mark", () =>
    Effect.gen(function* () {
      assert.isTrue(isAllowed(yield* decide(P.allOf([]))));
      assert.strictEqual(yield* markOf(P.anyOf([])), "absent");
      assert.strictEqual(yield* markOf(P.rules([])), "absent");
    }),
  );

  it.effect("a marked and an unmarked trace encode, decode and encode again to the same text", () =>
    Effect.gen(function* () {
      const stringify = Schema.encodeUnknownSync(Schema.fromJsonString(TraceSchema));
      for (const policy of [P.hasRelationship("blocked"), P.hasRole("admin")]) {
        const { trace } = yield* decide(policy);
        const first = stringify(trace);
        const second = stringify(decodeStrict(JSON.parse(first)));
        assert.strictEqual(second, first);
      }
    }),
  );

  it.effect("an unmarked trace has no mark key on the wire, and a marked one has it", () =>
    Effect.gen(function* () {
      const unmarked = encode((yield* decide(P.hasRole("admin"))).trace);
      assert.isFalse(Object.hasOwn(unmarked, "undetermined"));
      const marked = encode((yield* decide(P.hasRelationship("blocked"))).trace);
      assert.isTrue(marked.undetermined);
    }),
  );

  it.effect("a decoded mark that is not true is refused", () =>
    Effect.gen(function* () {
      const { trace } = yield* decide(P.hasRelationship("blocked"));
      const wire = encode(trace);
      for (const bad of [false, "yes", null]) {
        assert.throws(() => decodeStrict({ ...wire, undetermined: bad }));
      }
    }),
  );
});

/** Every node of a trace carries the mark as `true` or not at all, never as `undefined` or `false`. */
const assertMarkShape = (trace: Trace): void => {
  if (Object.hasOwn(trace, "undetermined")) {
    assert.strictEqual(trace.undetermined, true, `${trace.policyTag} carries the mark as true`);
  }
  for (const child of trace.children) assertMarkShape(child);
};

type Kind = "undetermined" | "applies" | "inert";
type SecondRow = "applies" | "inert";

/** Condition under test: no resolver (undetermined), the member role (applies) or a guest role (inert). */
const conditionOf: Record<Kind, P.Policy> = {
  undetermined: P.hasRelationship("blocked"),
  applies: P.hasRole("member"),
  inert: P.hasRole("guest"),
};

const secondRowOf: Record<SecondRow, P.Rule> = {
  applies: P.permitWhen(P.hasRole("member")),
  inert: P.permitWhen(P.hasRole("admin")),
};

type MatrixCell = readonly [
  combining: P.Combining,
  effect: P.RuleEffect,
  kind: Kind,
  second: SecondRow,
  verdict: "allow" | "deny",
  reason: string,
  marked: boolean,
];

/**
 * Written out cell by cell, never computed: a two-row table, the row under test at index 0
 * and a permit row at index 1. Each cell is the verdict, the reason and whether the root
 * carries the mark.
 */
const MATRIX: ReadonlyArray<MatrixCell> = [
  ["DenyOverrides", "Deny", "undetermined", "applies", "deny", "rules[0] could not be established", true],
  ["DenyOverrides", "Deny", "undetermined", "inert", "deny", "rules[0] could not be established", true],
  ["DenyOverrides", "Deny", "applies", "applies", "deny", "rules[0] denied", false],
  ["DenyOverrides", "Deny", "applies", "inert", "deny", "rules[0] denied", false],
  ["DenyOverrides", "Deny", "inert", "applies", "allow", "rules[1] permitted", false],
  ["DenyOverrides", "Deny", "inert", "inert", "deny", "no rule applied", false],
  ["DenyOverrides", "Permit", "undetermined", "applies", "allow", "rules[1] permitted", false],
  ["DenyOverrides", "Permit", "undetermined", "inert", "deny", "no rule applied", true],
  ["DenyOverrides", "Permit", "applies", "applies", "allow", "rules[0] permitted", false],
  ["DenyOverrides", "Permit", "applies", "inert", "allow", "rules[0] permitted", false],
  ["DenyOverrides", "Permit", "inert", "applies", "allow", "rules[1] permitted", false],
  ["DenyOverrides", "Permit", "inert", "inert", "deny", "no rule applied", false],
  ["FirstApplicable", "Deny", "undetermined", "applies", "deny", "rules[0] could not be established", true],
  ["FirstApplicable", "Deny", "undetermined", "inert", "deny", "rules[0] could not be established", true],
  ["FirstApplicable", "Deny", "applies", "applies", "deny", "rules[0] denied", false],
  ["FirstApplicable", "Deny", "applies", "inert", "deny", "rules[0] denied", false],
  ["FirstApplicable", "Deny", "inert", "applies", "allow", "rules[1] permitted", false],
  ["FirstApplicable", "Deny", "inert", "inert", "deny", "no rule applied", false],
  ["FirstApplicable", "Permit", "undetermined", "applies", "allow", "rules[1] permitted", false],
  ["FirstApplicable", "Permit", "undetermined", "inert", "deny", "no rule applied", true],
  ["FirstApplicable", "Permit", "applies", "applies", "allow", "rules[0] permitted", false],
  ["FirstApplicable", "Permit", "applies", "inert", "allow", "rules[0] permitted", false],
  ["FirstApplicable", "Permit", "inert", "applies", "allow", "rules[1] permitted", false],
  ["FirstApplicable", "Permit", "inert", "inert", "deny", "no rule applied", false],
  ["PermitOverrides", "Deny", "undetermined", "applies", "allow", "rules[1] permitted", false],
  ["PermitOverrides", "Deny", "undetermined", "inert", "deny", "rules[0] could not be established", true],
  ["PermitOverrides", "Deny", "applies", "applies", "allow", "rules[1] permitted", false],
  ["PermitOverrides", "Deny", "applies", "inert", "deny", "rules[0] denied", false],
  ["PermitOverrides", "Deny", "inert", "applies", "allow", "rules[1] permitted", false],
  ["PermitOverrides", "Deny", "inert", "inert", "deny", "no rule applied", false],
  ["PermitOverrides", "Permit", "undetermined", "applies", "allow", "rules[1] permitted", false],
  ["PermitOverrides", "Permit", "undetermined", "inert", "deny", "no rule applied", true],
  ["PermitOverrides", "Permit", "applies", "applies", "allow", "rules[0] permitted", false],
  ["PermitOverrides", "Permit", "applies", "inert", "allow", "rules[0] permitted", false],
  ["PermitOverrides", "Permit", "inert", "applies", "allow", "rules[1] permitted", false],
  ["PermitOverrides", "Permit", "inert", "inert", "deny", "no rule applied", false],
];

describe("the rules matrix: every combining, effect and condition (ADR-QD-214)", () => {
  for (const [combining, effect, kind, second, verdict, reason, marked] of MATRIX) {
    it.effect(
      `${combining}: a ${effect} row that is ${kind}, then a permit row that is ${second}`,
      () =>
        Effect.gen(function* () {
          const row = effect === "Deny" ? P.denyWhen(conditionOf[kind]) : P.permitWhen(conditionOf[kind]);
          const decision = yield* decide(P.rules([row, secondRowOf[second]], { combining }));
          assert.strictEqual(isAllowed(decision), verdict === "allow", "verdict");
          assert.strictEqual(decision.trace.reason, reason, "reason");
          assert.strictEqual(Object.hasOwn(decision.trace, "undetermined"), marked, "mark");
          assertMarkShape(decision.trace);
        }),
    );
  }
});

/** What a leaf's answer is to the reference: held, not held, or open. */
type Answer = "T" | "F" | "U";

/** A reading of a policy: leaf values at a polarity, optimistic or pessimistic about the open ones. */
type Reading = (positive: boolean, optimistic: boolean) => boolean;

const ANSWER_OF_KIND: { readonly [K in LeafJudgement<LeafOutcome>["_tag"]]: Answer } = {
  Held: "T",
  Refused: "F",
  Undetermined: "U",
};

const answerOf = (judgement: LeafJudgement<LeafOutcome>): Answer => ANSWER_OF_KIND[judgement._tag];

/** An open leaf reads true where truth helps the allow (positive polarity, optimistic), else false. */
const leafReading =
  (answer: Answer): Reading =>
  (positive, optimistic) =>
    answer === "U" ? optimistic === positive : answer === "T";

interface AppliedRow {
  readonly effect: P.RuleEffect;
  readonly applies: boolean;
}

/** Two-valued combining over rows that either apply or do not, as the walk read them before the mark. */
const permitsUnder: Record<P.Combining, (rows: ReadonlyArray<AppliedRow>) => boolean> = {
  DenyOverrides: (rows) =>
    !rows.some((r) => r.applies && r.effect === "Deny") &&
    rows.some((r) => r.applies && r.effect === "Permit"),
  PermitOverrides: (rows) => rows.some((r) => r.applies && r.effect === "Permit"),
  FirstApplicable: (rows) => rows.find((r) => r.applies)?.effect === "Permit",
};

/** The walk before ADR-QD-214: an open answer is false at every polarity, so nothing hangs on it. */
const openIsFalse = (answer: Answer): Reading => () => answer === "T";

/**
 * The polarity reference. Each leaf's answer is read from the world with the production leaf
 * table, and the combinators are folded two-valued with today's combining rules. Polarity
 * starts positive and flips inside a Deny row's condition and under `Not`, which is read
 * Kleene: the negation of an open answer is open (ADR-QD-215), so `Not` is monotone like every
 * other node. `reading` says how a leaf's answer is read, `leafReading` by default; passing
 * `openIsFalse` gives the walk before ADR-QD-214 for the same policy and world.
 */
const readingOf = (
  policy: P.Policy,
  world: AnswerWorld,
  leaf: (answer: Answer) => Reading = leafReading,
): Reading => {
  const subject = subjectWith({
    id: "u1",
    roles: ["member"],
    attributes: world.manager === undefined ? {} : { manager: world.manager },
  });
  const resource = answerWorldResource(world);
  const context: M.MatcherContext = {
    subject: subject.attributes,
    subjectId: subject.id,
    resource,
    action: "read",
  };
  return P.foldPolicyCases<Reading>(policy, {
    HasRole: (p) => leaf(answerOf(judgementOf(LEAF_VERDICTS.HasRole(p, subject)))),
    HasPermission: (p) => leaf(answerOf(judgementOf(LEAF_VERDICTS.HasPermission(p, subject)))),
    HasAttribute: (p) =>
      leaf(
        answerOf(
          judgementOf(
            LEAF_VERDICTS.HasAttribute(
              p,
              p.attribute === "clearance" ? world.clearance : undefined,
              context,
            ),
          ),
        ),
      ),
    HasResourceAttribute: (p) =>
      leaf(answerOf(judgementOf(LEAF_VERDICTS.HasResourceAttribute(p, resource[p.attribute], context)))),
    HasRelationship: () => leaf(answerOf(judgementOf(LEAF_VERDICTS.HasRelationship(world.related)))),
    HasAction: (p) => leaf(answerOf(judgementOf(LEAF_VERDICTS.HasAction(p, "read")))),
    HasActed: () => leaf(answerOf(LEAF_VERDICTS.HasActed(world.acted))),
    HasNotActed: () => leaf(answerOf(LEAF_VERDICTS.HasNotActed(world.acted))),
    HasCustom: () => leaf("F"),
    HasSignature: (p) => leaf(answerOf(judgementOf(LEAF_VERDICTS.HasSignature(p, [])))),
    AllOf: (_, children) => (positive, optimistic) => children.every((c) => c(positive, optimistic)),
    AnyOf: (_, children) => (positive, optimistic) => children.some((c) => c(positive, optimistic)),
    Rules: (p, rows) => (positive, optimistic) =>
      permitsUnder[p.combining](
        rows.map(({ rule, result }) => {
          const effect = P.effectiveEffect(rule.effect);
          return { effect, applies: result(effect === "Permit" ? positive : !positive, optimistic) };
        }),
      ),
    Not: (_, child) => (positive, optimistic) => !child(!positive, optimistic),
    Obliged: (_, child) => child,
    Labeled: (_, child) => child,
  });
};

/** A policy the reference cannot judge: one with a custom predicate, because none is registered here. */
const outsideReference = (policy: P.Policy): boolean =>
  P.foldPolicy(policy, (node, children) => node._tag === "HasCustom" || children.some((hit) => hit));

/** The operand of every `Not` in a policy. */
const operandsOfNot = (policy: P.Policy): ReadonlyArray<P.Policy> =>
  P.foldPolicy<ReadonlyArray<P.Policy>>(policy, (node, children) => [
    ...(node._tag === "Not" ? [node.policy] : []),
    ...children.flat(),
  ]);

describe("the mark over-approximates three-valued logic (ADR-QD-214)", () => {
  const base = policyArbitrary({ draws: "answers", maxDepth: 3 });
  /** The leaves whose answer a world can leave open, and two determined ones for contrast. */
  const leafPool = FastCheck.constantFrom(
    P.hasRelationship("blocked"),
    P.hasActed("flagged", { scope: "Any" }),
    P.hasNotActed("cleared", { scope: "Any" }),
    P.hasAttribute("clearance", M.gte(3)),
    P.hasResourceAttribute("level", M.gte(3)),
    P.hasResourceAttribute("level", M.lt(3)),
    P.hasResourceAttribute("ownerId", M.eq(M.subject("manager"))),
    P.hasRole("member"),
    P.hasRole("admin"),
  );
  /** A condition of one or two such leaves, so the open one is usually the one that matters. */
  const shallow = FastCheck.oneof(
    leafPool,
    FastCheck.tuple(leafPool, leafPool).map(([a, b]) => P.allOf([a, b])),
    FastCheck.tuple(leafPool, leafPool).map(([a, b]) => P.anyOf([a, b])),
    leafPool.map(P.not),
  );
  const underRow = (row: (condition: P.Policy) => P.Rule) =>
    shallow.chain((condition) =>
      FastCheck.constantFrom(...COMBININGS).map((combining) =>
        P.rules([row(condition), memberPermit], { combining }),
      ),
    );
  /**
   * Most samples sit in a table under a deny or a permit row, so open rows are common. A `Not`
   * is drawn over an open leaf and over such a table: the shapes that read a refusal as a yes.
   */
  const samples = FastCheck.oneof(
    { weight: 1, arbitrary: base },
    { weight: 3, arbitrary: underRow(P.denyWhen) },
    { weight: 2, arbitrary: underRow(P.permitWhen) },
    { weight: 1, arbitrary: leafPool.map(P.not) },
    { weight: 2, arbitrary: underRow(P.denyWhen).map(P.not) },
  ).filter((policy) => !outsideReference(policy));
  const asked = FastCheck.tuple(samples, answerWorldArbitrary);
  const isOpen = ([policy, world]: readonly [P.Policy, AnswerWorld]): boolean => {
    const reading = readingOf(policy, world);
    return reading(true, true) !== reading(true, false);
  };
  /** Half the draws are forced open, because a world rarely leaves the one leaf that matters open. */
  const draws = FastCheck.oneof(asked, asked.filter(isOpen));

  it.effect("an open question refuses, an allow survives the worst reading, an unmarked denial the best", () =>
    Effect.gen(function* () {
      const seen = { open: 0, negatedOpen: 0 };
      yield* Effect.promise(() =>
        FastCheck.assert(
          FastCheck.asyncProperty(draws, ([policy, world]) =>
            Effect.runPromise(
              Effect.gen(function* () {
                const decision = yield* decide(
                  policy,
                  answerWorldResource(world),
                  answerWorldLayer(world),
                  "read",
                );
                assertMarkShape(decision.trace);
                const reading = readingOf(policy, world);
                const optimistic = reading(true, true);
                const pessimistic = reading(true, false);
                if (
                  operandsOfNot(policy).some((operand) => {
                    const inner = readingOf(operand, world);
                    return inner(true, true) !== inner(true, false);
                  })
                ) {
                  seen.negatedOpen += 1;
                }
                if (isAllowed(decision)) {
                  assert.isTrue(
                    readingOf(policy, world, openIsFalse)(true, true),
                    "the walk never allows more than it did before an open answer refused",
                  );
                }
                if (optimistic !== pessimistic) {
                  seen.open += 1;
                  assert.isFalse(isAllowed(decision), "an open question never permits");
                  assert.isTrue(decision.trace.undetermined === true, "and the denial is marked");
                }
                if (isAllowed(decision)) {
                  assert.isTrue(pessimistic, "an allow holds even if every open answer is the worst");
                } else if (decision.trace.undetermined !== true) {
                  assert.isFalse(optimistic, "an unmarked denial holds even if every open answer is the best");
                }
              }),
            ),
          ),
          { seed: 7331, numRuns: 600 },
        ),
      );
      assert.isAtLeast(seen.open, 200, "the property saw at least 200 policies with an open question");
      assert.isAtLeast(seen.negatedOpen, 100, "the property saw at least 100 policies with a not over an open question");
    }),
  );
});

describe("what the mark means under not, null and order (ADR-QD-214)", () => {
  it.effect("not over a refusal that could not be established refuses and carries the mark", () =>
    Effect.gen(function* () {
      const decision = yield* decide(P.not(memberTable(P.hasRelationship("blocked"))));
      assert.isFalse(isAllowed(decision));
      assert.strictEqual(decision.trace.reason, "negated policy could not be established");
      assert.isTrue(decision.trace.undetermined === true);
      assert.isTrue(decision.trace.children[0]?.undetermined === true);
    }),
  );

  it.effect("a deny row whose first conjunct is open applies, and the same conjuncts reversed do not", () =>
    Effect.gen(function* () {
      const open = P.hasRelationship("blocked");
      const inert = P.hasRole("nobody");
      const applies = yield* decide(memberTable(P.allOf([open, inert])));
      assert.isFalse(isAllowed(applies));
      assert.strictEqual(applies.trace.reason, "rules[0] could not be established");

      const reversed = memberTable(P.allOf([inert, open]));
      const calls: Array<string> = [];
      const counting = testLayer(member, {
        RelationshipResolver: scriptedPort(relationshipResolverPort, () => {
          calls.push("asked");
          return PortReply.answer("Unknown");
        }).layer,
      });
      const sequential = yield* evaluate(reversed, { resource: resourceAt(4) }).pipe(
        Effect.provide(counting),
      );
      assert.isTrue(isAllowed(sequential));
      assert.strictEqual(sequential.trace.reason, "rules[1] permitted");
      assert.lengthOf(calls, 0, "the relationship port is never asked once a conjunct has denied");
      const both = yield* decide(reversed);
      assert.isTrue(isAllowed(both));
    }),
  );

  it.effect("a null level refuses in a deny row and a missing level does not", () =>
    Effect.gen(function* () {
      const row = memberTable(P.hasResourceAttribute("level", M.gte(3)));
      const incomparable = yield* decide(row, resourceAt(null));
      assert.isFalse(isAllowed(incomparable));
      assert.strictEqual(incomparable.trace.reason, "rules[0] could not be established");
      const absent = yield* decide(row, withoutLevel);
      assert.isTrue(isAllowed(absent));
      assert.strictEqual(absent.trace.reason, "rules[1] permitted");
    }),
  );

  it.effect("a deny row over an empty resource reading a missing key does not apply", () =>
    Effect.gen(function* () {
      const decision = yield* decide(
        memberTable(P.hasResourceAttribute("sealed", M.eq(M.literal(true)))),
        { id: "r1" },
      );
      assert.isTrue(isAllowed(decision));
      assert.strictEqual(decision.trace.reason, "rules[1] permitted");
    }),
  );

  it.effect("under FirstApplicable a deny row with an absent value does not decide before a permit", () =>
    Effect.gen(function* () {
      for (const condition of [
        P.hasAttribute("clearance", M.gte(3)),
        P.hasResourceAttribute("sealed", M.eq(M.literal(true))),
      ]) {
        const decision = yield* decide(memberTable(condition, "FirstApplicable"));
        assert.isTrue(isAllowed(decision));
        assert.strictEqual(decision.trace.reason, "rules[1] permitted");
      }
    }),
  );

  it.effect("an established answer gives the same trace on a second evaluation with the same layer", () =>
    Effect.gen(function* () {
      const layer = testLayer(member);
      const policies = [
        memberTable(P.hasAttribute("clearance", M.gte(3))),
        memberTable(P.hasResourceAttribute("sealed", M.eq(M.literal(true)))),
        memberTable(P.hasSignature("revoked", { scope: "Any" })),
        P.rules([P.permitWhen(P.hasRelationship("owner")), memberPermit], { combining: "FirstApplicable" }),
      ];
      for (const policy of policies) {
        const first = yield* evaluate(policy, { resource: resourceAt(4) }).pipe(Effect.provide(layer));
        const second = yield* evaluate(policy, { resource: resourceAt(4) }).pipe(Effect.provide(layer));
        assert.strictEqual(isAllowed(second), isAllowed(first));
        assert.deepStrictEqual(second.trace, first.trace);
      }
    }),
  );

  it.effect("an empty table denies with no mark, and a table of one open permit denies and is marked", () =>
    Effect.gen(function* () {
      const empty = yield* decide(P.rules([]));
      assert.isFalse(isAllowed(empty));
      assert.strictEqual(empty.trace.reason, "no rule applied");
      assert.isFalse(Object.hasOwn(empty.trace, "undetermined"));
      const open = yield* decide(P.rules([P.permitWhen(P.hasRelationship("owner"))]));
      assert.isFalse(isAllowed(open));
      assert.strictEqual(open.trace.reason, "no rule applied");
      assert.isTrue(open.trace.undetermined === true);
    }),
  );

  it.effect("the reason names the row and no cause", () =>
    Effect.gen(function* () {
      for (const cell of CELLS) {
        const decision = yield* decide(memberTable(cell.condition), cell.resource);
        assert.match(decision.trace.reason ?? "", /^rules\[\d+\] could not be established$/);
        assert.notMatch(decision.trace.reason ?? "", /wired|resolver|unavailable/);
        assertMarkShape(decision.trace);
      }
    }),
  );

  it.effect("a refusal that an open permit row before it could have beaten is marked, its reason unchanged", () =>
    Effect.gen(function* () {
      const openPermit = P.permitWhen(P.hasRelationship("owner"));
      const refusal = P.denyWhen(P.hasRole("member"));
      const marked = (combining: P.Combining) =>
        decide(P.rules([openPermit, refusal], { combining })).pipe(
          Effect.map((decision) => {
            assert.isFalse(isAllowed(decision));
            assert.strictEqual(decision.trace.reason, "rules[1] denied");
            return decision.trace.undetermined === true;
          }),
        );
      assert.isTrue(yield* marked("PermitOverrides"));
      assert.isTrue(yield* marked("FirstApplicable"));
      assert.isFalse(yield* marked("DenyOverrides"));

      const early = yield* decide(P.rules([refusal, openPermit], { combining: "FirstApplicable" }));
      assert.strictEqual(early.trace.reason, "rules[0] denied");
      assert.isFalse(Object.hasOwn(early.trace, "undetermined"));

      const later = yield* decide(
        P.rules([P.denyWhen(P.hasRole("guest")), openPermit, refusal], {
          combining: "FirstApplicable",
        }),
      );
      assert.strictEqual(later.trace.reason, "rules[2] denied");
      assert.isTrue(later.trace.undetermined === true);
    }),
  );

  it.effect("allOf marks at its first denying child only, anyOf when any denied child is open", () =>
    Effect.gen(function* () {
      const open = P.hasRelationship("blocked");
      const marks = (policy: P.Policy) =>
        decide(policy).pipe(
          Effect.map((decision) => {
            assert.isFalse(isAllowed(decision));
            assertMarkShape(decision.trace);
            return decision.trace.undetermined === true;
          }),
        );
      assert.isTrue(yield* marks(P.allOf([open, P.hasRole("nobody")])));
      assert.isFalse(yield* marks(P.allOf([P.hasRole("nobody"), open])));
      assert.isTrue(yield* marks(P.anyOf([open, P.hasRole("guest")])));
      assert.isTrue(yield* marks(P.anyOf([P.hasRole("guest"), open])));
      assert.isFalse(yield* marks(P.anyOf([P.hasRole("guest"), P.hasRole("nobody")])));
    }),
  );

  it.effect("labeled and obliged copy the mark of what they wrap", () =>
    Effect.gen(function* () {
      const open = P.hasRelationship("blocked");
      const inert = P.hasRole("guest");
      const cases: ReadonlyArray<readonly [P.Policy, boolean]> = [
        [P.labeled("x", open), true],
        [P.labeled("x", inert), false],
        [P.obliged(obligation("audit.log"), open), true],
        [P.obliged(obligation("audit.log"), inert), false],
      ];
      for (const [policy, marked] of cases) {
        const decision = yield* decide(policy);
        assert.isFalse(isAllowed(decision));
        assert.strictEqual(Object.hasOwn(decision.trace, "undetermined"), marked);
        assertMarkShape(decision.trace);
      }
    }),
  );
});

describe("a marked refusal keeps its node and its child's sentence (ADR-QD-214)", () => {
  const open = P.hasRelationship("blocked");

  it.effect("obliged and allOf name themselves and repeat what the open child said", () =>
    Effect.gen(function* () {
      const obliged = yield* decide(P.obliged(obligation("audit.log"), open));
      const required = yield* decide(P.allOf([open, P.hasRole("member")]));
      for (const [tag, decision] of [
        ["Obliged", obliged],
        ["AllOf", required],
      ] as const) {
        const child = decision.trace.children[0];
        assert.strictEqual(decision.trace.policyTag, tag);
        assert.isTrue(decision.trace.undetermined === true, `${tag} is marked`);
        assert.strictEqual(child?.undetermined, true, `${tag}'s child is marked`);
        assert.isString(child?.reason);
        assert.strictEqual(decision.trace.reason, child?.reason, `${tag} carries the child's reason`);
      }
    }),
  );

  it.effect("a marked table names itself whichever way it is marked", () =>
    Effect.gen(function* () {
      const noneApplied = yield* decide(P.rules([P.permitWhen(open)]));
      assert.strictEqual(noneApplied.trace.policyTag, "Rules");
      assert.isTrue(noneApplied.trace.undetermined === true);
      const beatable = yield* decide(
        P.rules([P.permitWhen(open), P.denyWhen(P.hasRole("member"))], { combining: "PermitOverrides" }),
      );
      assert.strictEqual(beatable.trace.policyTag, "Rules");
      assert.strictEqual(beatable.trace.reason, "rules[1] denied");
      assert.isTrue(beatable.trace.undetermined === true);
    }),
  );
});

const NEGATED = "negated policy could not be established";

/** A `Not` that refused: denied under the negation's own reason, marked at the root and on its operand. */
const assertNegatedRefusal = (decision: Decision, label: string): void => {
  assert.isFalse(isAllowed(decision), `${label}: verdict`);
  assert.strictEqual(decision.trace.reason, NEGATED, `${label}: reason`);
  assert.isTrue(decision.trace.undetermined === true, `${label}: root mark`);
  assert.isTrue(decision.trace.children[0]?.undetermined === true, `${label}: operand mark`);
  assertMarkShape(decision.trace);
};

/** The environment a test names: the member, with the ports it overrides. */
const answering = (overrides: Parameters<typeof testLayer>[1]) => testLayer(member, overrides);

const relatedAs = (answer: "Related" | "Unrelated" | "Unknown") =>
  answering({
    RelationshipResolver: scriptedPort(relationshipResolverPort, () => PortReply.answer(answer))
      .layer,
  });

const actedAs = (answer: "Acted" | "NotActed" | "Unknown") =>
  answering({
    DecisionHistory: scriptedPort(decisionHistoryPort, () => PortReply.answer(answer)).layer,
  });

describe("a negation of a condition that cannot be established refuses (ADR-QD-215)", () => {
  const translate = (policy: P.Policy, layer: Layer.Layer<QadiServices> = testLayer(member)) =>
    toPredicate(policy).pipe(Effect.provide(layer));

  for (const cell of CELLS) {
    for (const combining of OVERRIDING) {
      it.effect(`not over a table whose deny row is ${cell.name} refuses under ${combining}`, () =>
        Effect.gen(function* () {
          const decision = yield* decide(P.not(memberTable(cell.condition, combining)), cell.resource);
          assertNegatedRefusal(decision, `${cell.name} under ${combining}`);
        }),
      );
    }

    it.effect(`not over ${cell.name} refuses`, () =>
      Effect.gen(function* () {
        const decision = yield* decide(P.not(cell.condition), cell.resource);
        assertNegatedRefusal(decision, cell.name);
      }),
    );
  }

  it.effect("a permit row over a negation of an open condition does not apply", () =>
    Effect.gen(function* () {
      const open = P.not(P.hasRelationship("banned"));
      const alone = yield* decide(P.rules([P.permitWhen(open)]));
      assert.isFalse(isAllowed(alone));
      assert.strictEqual(alone.trace.reason, "no rule applied");
      assert.isTrue(alone.trace.undetermined === true, "root mark");

      const next = yield* decide(P.rules([P.permitWhen(open), memberPermit], { combining: "FirstApplicable" }));
      assert.isTrue(isAllowed(next));
      assert.strictEqual(next.trace.reason, "rules[1] permitted");
    }),
  );

  it.effect("a deny row over a negation of an open condition applies, and is marked", () =>
    Effect.gen(function* () {
      const decision = yield* decide(
        P.rules([P.denyWhen(P.not(P.hasRelationship("approved"))), memberPermit], {
          combining: "DenyOverrides",
        }),
      );
      assert.isFalse(isAllowed(decision));
      assert.strictEqual(decision.trace.reason, "rules[0] could not be established");
      assert.isTrue(decision.trace.undetermined === true, "root mark");
      assertMarkShape(decision.trace);
    }),
  );

  it.effect("not over not over an open condition refuses, marked at the root", () =>
    Effect.gen(function* () {
      const decision = yield* decide(P.not(P.not(P.hasRelationship("blocked"))));
      assertNegatedRefusal(decision, "not(not(blocked))");
    }),
  );

  it.effect("a negation over a history that is not available folds to False", () =>
    Effect.gen(function* () {
      const predicate = yield* translate(P.not(P.hasActed("flagged", { scope: "Any" })));
      assert.deepStrictEqual(predicate, { _tag: "False" });
    }),
  );

  it.effect("a negation over a column that is not comparable admits no such row, and agrees with evaluate", () =>
    Effect.gen(function* () {
      const policy = P.not(P.hasResourceAttribute("level", M.gte(3)));
      const predicate = yield* translate(policy);
      const rows: ReadonlyArray<{ readonly name: string; readonly row: Resource; readonly admits: boolean }> = [
        { name: "level null", row: resourceAt(null), admits: false },
        { name: 'level "3"', row: resourceAt("3"), admits: false },
        { name: "level NaN", row: resourceAt(Number.NaN), admits: false },
        { name: "level 4", row: resourceAt(4), admits: false },
        { name: "level 1", row: resourceAt(1), admits: true },
        { name: "no level key", row: withoutLevel, admits: true },
      ];
      for (const { name, row, admits } of rows) {
        assert.strictEqual(evaluatePredicate(predicate, row), admits, `predicate on ${name}`);
        assert.strictEqual(isAllowed(yield* decide(policy, row)), admits, `evaluate on ${name}`);
      }
    }),
  );

  it.effect("the explanation says a negation does not allow when its operand cannot be established", () =>
    Effect.sync(() => {
      assert.strictEqual(
        renderExplanation(explain(P.not(P.hasRole("a")))),
        "does not hold that requires role `a`, and does not allow when that cannot be established",
      );
    }),
  );

  it.effect("a rendered trace names the refusal on the negation's own line", () =>
    Effect.gen(function* () {
      const decision = yield* decide(P.not(P.hasRelationship("blocked")));
      assert.strictEqual(
        renderTrace(decision.trace).split("\n")[0],
        `✗ Not (could not be established) — ${NEGATED}`,
      );
    }),
  );

  it.effect("a diff reports the mark moving at a negation's root once the question is answered", () =>
    Effect.gen(function* () {
      const policy = P.not(P.not(P.hasRelationship("blocked")));
      const before = (yield* decide(policy)).trace;
      const after = (yield* decide(policy, resourceAt(4), relatedAs("Unrelated"))).trace;
      assert.isTrue(
        diffTraces(before, after).some(
          (change) =>
            change._tag === "UndeterminedChanged" &&
            change.path.length === 0 &&
            change.before &&
            !change.after,
        ),
      );
    }),
  );
});

describe("a composite matcher carries out an answer it cannot get (ADR-QD-215)", () => {
  interface Composite {
    readonly name: string;
    readonly condition: P.Policy;
    readonly resource: Resource;
  }
  const carried = (key: string, matcher: M.Matcher, value: unknown): Omit<Composite, "name"> => ({
    condition: P.hasResourceAttribute(key, matcher),
    resource: { id: "r1", ownerId: "u-2", [key]: value },
  });
  const manager = M.eq(M.subject("manager"));
  const COMPOSITES: ReadonlyArray<Composite> = [
    { name: "fieldMatch over a reference the subject does not carry", ...carried("meta", M.fieldMatch("ownerId", manager), { ownerId: "u-2" }) },
    { name: "fieldMatch over a null field", ...carried("meta", M.fieldMatch("level", M.gte(3)), { level: null }) },
    { name: "someMatch over a reference the subject does not carry", ...carried("tags", M.someMatch(manager), ["a"]) },
    { name: "everyMatch over a reference the subject does not carry", ...carried("tags", M.everyMatch(manager), ["a"]) },
    { name: "size over a reference the subject does not carry", ...carried("tags", M.size(manager), ["a"]) },
    { name: "someMatch over an array with a null and no holding element", ...carried("levels", M.someMatch(M.gte(3)), [1, null]) },
    { name: "everyMatch over an array with a text element after a holding one", ...carried("levels", M.everyMatch(M.gte(3)), [4, "3"]) },
    { name: "size against a bound that is not a number", ...carried("tags", M.size(M.gte(Number.NaN)), ["a"]) },
  ];

  for (const composite of COMPOSITES) {
    for (const combining of OVERRIDING) {
      it.effect(`${composite.name} refuses in a deny row under ${combining}`, () =>
        Effect.gen(function* () {
          const decision = yield* decide(memberTable(composite.condition, combining), composite.resource);
          assert.isFalse(isAllowed(decision), "verdict");
          assert.strictEqual(decision.trace.reason, "rules[0] could not be established", "reason");
          assert.isTrue(decision.trace.undetermined === true, "root mark");
          assertMarkShape(decision.trace);
        }),
      );
    }
  }

  const subjectWithTags = (attributes: Readonly<Record<string, unknown>>) =>
    answering({ AttributeResolver: attributeResolverFromRecord(attributes) });

  it.effect("a subject-side composite names the reference it could not read", () =>
    Effect.gen(function* () {
      const decision = yield* decide(
        P.hasAttribute("tags", M.someMatch(M.eq(M.subject("missing")))),
        resourceAt(4),
        subjectWithTags({ tags: ["a", "b"] }),
      );
      assert.isFalse(isAllowed(decision));
      assert.strictEqual(
        decision.trace.reason,
        "subject attribute 'tags' has no reference value to compare against",
      );
      assert.isTrue(decision.trace.undetermined === true, "root mark");
    }),
  );

  it.effect("a subject-side composite names the element it could not compare", () =>
    Effect.gen(function* () {
      const decision = yield* decide(
        P.hasAttribute("scores", M.someMatch(M.gte(3))),
        resourceAt(4),
        subjectWithTags({ scores: [1, "x"] }),
      );
      assert.isFalse(isAllowed(decision));
      assert.strictEqual(
        decision.trace.reason,
        "subject attribute 'scores' is not a value this matcher can compare",
      );
      assert.isTrue(decision.trace.undetermined === true, "root mark");
    }),
  );

  it.effect("the first open element in order decides which reason is read", () =>
    Effect.gen(function* () {
      const policy = P.hasResourceAttribute("items", M.someMatch(M.fieldMatch("x", manager)));
      const reasonOf = (items: ReadonlyArray<unknown>) =>
        decide(policy, { id: "r1", ownerId: "u-2", items }).pipe(
          Effect.map((decision) => {
            assert.isFalse(isAllowed(decision));
            assert.isTrue(decision.trace.undetermined === true, "root mark");
            return decision.trace.reason;
          }),
        );
      assert.strictEqual(
        yield* reasonOf(["a", { x: 1 }]),
        "resource attribute 'items' is not a value this matcher can compare",
      );
      assert.strictEqual(
        yield* reasonOf([{ x: 1 }, "a"]),
        "resource attribute 'items' has no reference value to compare against",
      );
    }),
  );

  it.effect("a subject-side composite in a deny row folds a table to False in toPredicate", () =>
    Effect.gen(function* () {
      const table = P.rules(
        [P.denyWhen(P.hasAttribute("tags", M.someMatch(M.eq(M.subject("missing"))))), memberPermit],
        { combining: "DenyOverrides" },
      );
      const predicate = yield* toPredicate(table).pipe(
        Effect.provide(subjectWithTags({ tags: ["a", "b"] })),
      );
      assert.deepStrictEqual(predicate, { _tag: "False" });
    }),
  );

  // A hole in a sparse array is not an element: `Array.prototype.some` and `.every` skip it, so a
  // deny row over `everyMatch` keeps denying. An explicit `undefined` is an element, and a missing one.
  it.effect("a hole in a sparse array is skipped, so a deny row over everyMatch still denies in both readers", () =>
    Effect.gen(function* () {
      const table = memberTable(P.hasAttribute("xs", M.everyMatch(M.gte(3))));
      const cases: ReadonlyArray<{ readonly name: string; readonly xs: ReadonlyArray<unknown>; readonly denies: boolean }> = [
        { name: "[4]", xs: [4], denies: true },
        { name: "a hole then 4", xs: sparseArray(2, [[1, 4]]), denies: true },
        { name: "two holes", xs: sparseArray(2), denies: true },
        { name: "[undefined, 4]", xs: [undefined, 4], denies: false },
      ];
      for (const { name, xs, denies } of cases) {
        const layer = subjectWithTags({ xs });
        assert.strictEqual(isAllowed(yield* decide(table, resourceAt(4), layer)), !denies, `evaluate on ${name}`);
        const predicate = yield* toPredicate(table).pipe(Effect.provide(layer));
        assert.strictEqual(evaluatePredicate(predicate, resourceAt(4)), !denies, `predicate on ${name}`);
      }
    }),
  );
});

describe("what an answer under a negation or inside a composite already meant is kept (ADR-QD-215)", () => {
  it.effect("not over a condition that does not hold allows", () =>
    Effect.gen(function* () {
      assert.isTrue(isAllowed(yield* decide(P.not(P.hasRole("admin")))));
      assert.isTrue(isAllowed(yield* decide(P.not(P.rules([P.denyWhen(P.hasRole("member"))])))));
    }),
  );

  it.effect("not over an allow denies, and the denial is established", () =>
    Effect.gen(function* () {
      const decision = yield* decide(P.not(memberTable(P.hasRole("guest"))));
      assert.isFalse(isAllowed(decision));
      assert.strictEqual(decision.trace.reason, "negated policy allowed");
      assert.isFalse(Object.hasOwn(decision.trace, "undetermined"));
    }),
  );

  it.effect("not over a relationship answered unrelated allows", () =>
    Effect.gen(function* () {
      const decision = yield* decide(P.not(P.hasRelationship("blocked")), resourceAt(4), relatedAs("Unrelated"));
      assert.isTrue(isAllowed(decision));
    }),
  );

  it.effect("hasNotActed refuses while no history is wired and allows once it answers not acted", () =>
    Effect.gen(function* () {
      const policy = P.hasNotActed("cleared", { scope: "Any" });
      const unwired = yield* decide(policy);
      assert.isFalse(isAllowed(unwired));
      assert.strictEqual(unwired.trace.reason, "no history is available for 'cleared'");
      assert.isTrue(unwired.trace.undetermined === true);
      assert.isTrue(isAllowed(yield* decide(policy, resourceAt(4), actedAs("NotActed"))));
    }),
  );

  /** Under every combining a deny row over `condition` does not apply, so the member permit decides. */
  const doesNotApply = (condition: P.Policy, resource: Resource) =>
    Effect.gen(function* () {
      for (const combining of COMBININGS) {
        const decision = yield* decide(memberTable(condition, combining), resource);
        assert.isTrue(isAllowed(decision), `under ${combining}`);
        assert.strictEqual(decision.trace.reason, "rules[1] permitted", `under ${combining}`);
      }
    });

  /** A deny row over `condition` applies, established: refusing where it decides, and no permit beats it. */
  const appliesEstablished = (condition: P.Policy, resource: Resource) =>
    Effect.gen(function* () {
      for (const combining of OVERRIDING) {
        const decision = yield* decide(memberTable(condition, combining), resource);
        assert.isFalse(isAllowed(decision), `under ${combining}`);
        assert.strictEqual(decision.trace.reason, "rules[0] denied", `under ${combining}`);
        assert.isFalse(Object.hasOwn(decision.trace, "undetermined"), `under ${combining}`);
      }
      const permit = yield* decide(memberTable(condition, "PermitOverrides"), resource);
      assert.isTrue(isAllowed(permit), "under PermitOverrides");
      assert.strictEqual(permit.trace.reason, "rules[1] permitted", "under PermitOverrides");
    });

  const at = (key: string, value: unknown): Resource => ({ id: "r1", ownerId: "u-2", [key]: value });
  const one = M.eq(M.literal(1));

  it.effect("a value that is missing inside a composite does not apply", () =>
    Effect.gen(function* () {
      yield* doesNotApply(
        P.hasResourceAttribute("meta", M.fieldMatch("missing", one)),
        at("meta", { ownerId: "u-2" }),
      );
      yield* doesNotApply(
        P.hasResourceAttribute("items", M.someMatch(M.fieldMatch("x", one))),
        at("items", [{ y: 1 }]),
      );
    }),
  );

  it.effect("a composite whose own attribute is missing does not apply", () =>
    Effect.gen(function* () {
      for (const matcher of [M.fieldMatch("x", one), M.someMatch(one), M.everyMatch(one), M.size(one)]) {
        yield* doesNotApply(P.hasResourceAttribute("absent", matcher), withoutLevel);
      }
    }),
  );

  it.effect("a composite over a value of the wrong shape keeps refusing", () =>
    Effect.gen(function* () {
      for (const combining of OVERRIDING) {
        const decision = yield* decide(
          memberTable(P.hasResourceAttribute("tags", M.someMatch(one)), combining),
          at("tags", 42),
        );
        assert.isFalse(isAllowed(decision), `under ${combining}`);
        assert.strictEqual(decision.trace.reason, "rules[0] could not be established", `under ${combining}`);
        assert.isTrue(decision.trace.undetermined === true, `under ${combining}`);
      }
    }),
  );

  it.effect("someMatch over no element does not apply, and everyMatch over none applies", () =>
    Effect.gen(function* () {
      yield* doesNotApply(P.hasResourceAttribute("levels", M.someMatch(M.gte(3))), at("levels", []));
      yield* appliesEstablished(P.hasResourceAttribute("levels", M.everyMatch(M.gte(3))), at("levels", []));
    }),
  );

  it.effect("an element that cannot be compared does not move an answer the others already gave", () =>
    Effect.gen(function* () {
      yield* doesNotApply(P.hasResourceAttribute("levels", M.everyMatch(M.gte(3))), at("levels", [1, null]));
      yield* appliesEstablished(P.hasResourceAttribute("levels", M.someMatch(M.gte(3))), at("levels", [4, null]));
    }),
  );

  /** What `toPredicate` says of `policy` for this subject, which must agree with `evaluate` on `resource`. */
  const agrees = (policy: P.Policy, expected: boolean, layer: Layer.Layer<QadiServices> = testLayer(member)) =>
    Effect.gen(function* () {
      const predicate = yield* toPredicate(policy).pipe(Effect.provide(layer));
      assert.deepStrictEqual(predicate, { _tag: expected ? "True" : "False" });
      assert.strictEqual(isAllowed(yield* decide(policy, resourceAt(4), layer)), expected);
    });

  it.effect("not over an empty allOf denies established, and over an empty anyOf allows, in both readers", () =>
    Effect.gen(function* () {
      yield* agrees(P.not(P.allOf([])), false);
      yield* agrees(P.not(P.anyOf([])), true);
      const denied = yield* decide(P.not(P.allOf([])));
      assert.strictEqual(denied.trace.reason, "negated policy allowed");
      assert.isFalse(Object.hasOwn(denied.trace, "undetermined"));
    }),
  );

  it.effect("not over a subject-side someMatch over no element allows, in both readers", () =>
    Effect.gen(function* () {
      const withNoTags = testLayer(subjectWith({ id: "u-1", roles: ["member"], attributes: { tags: [] } }));
      yield* agrees(P.not(P.hasAttribute("tags", M.someMatch(M.eq(M.literal("a"))))), true, withNoTags);
    }),
  );

  it.effect("not over a not over a question that cannot be answered refuses, marked at the root", () =>
    Effect.gen(function* () {
      const policy = P.not(P.not(P.hasActed("flagged", { scope: "Any" })));
      yield* agrees(policy, false);
      const decision = yield* decide(policy);
      assert.strictEqual(decision.trace.reason, "negated policy could not be established");
      assert.isTrue(decision.trace.undetermined === true);
    }),
  );
});
