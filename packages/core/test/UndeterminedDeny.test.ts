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
import { TraceSchema, isAllowed } from "../src/Decision.ts";
import { decisionHistoryPort } from "../src/DecisionHistory.ts";
import { evaluate } from "../src/Evaluate.ts";
import { explain, renderExplanation } from "../src/Explanation.ts";
import * as M from "../src/Matcher.ts";
import { permission } from "../src/Permission.ts";
import * as P from "../src/Policy.ts";
import { PortReply } from "../src/PortDescription.ts";
import { scriptedPort } from "../src/PortDoubles.ts";
import { evaluatePredicate, toPredicate } from "../src/Predicate.ts";
import type { Resource } from "../src/Resource.ts";
import { subjectWith, testLayer } from "./helpers.ts";
import type { QadiServices } from "./helpers.ts";

const member = subjectWith({ id: "u-1", roles: ["member"] });

/** Applies to a member: the permit row every table here ends on. */
const memberPermit = P.permitWhen(P.hasRole("member"));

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
) =>
  Effect.gen(function* () {
    const sequential = yield* evaluate(policy, { resource }).pipe(Effect.provide(layer));
    const concurrent = yield* evaluate(policy, { resource, concurrency: "unbounded" }).pipe(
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

  it.effect("a reference the subject does not carry folds the whole table to False under DenyOverrides", () =>
    Effect.gen(function* () {
      const predicate = yield* translate(
        P.rules(
          [P.denyWhen(P.hasResourceAttribute("ownerId", M.eq(M.subject("manager")))), memberPermit],
          { combining: "DenyOverrides" },
        ),
      );
      assert.deepStrictEqual(predicate, { _tag: "False" });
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

  it.effect("not over an unwired relationship still permits", () =>
    Effect.gen(function* () {
      const decision = yield* decide(P.rules([P.permitWhen(P.not(P.hasRelationship("banned")))]));
      assert.isTrue(isAllowed(decision));
      assert.strictEqual(decision.trace.reason, "rules[0] permitted");
    }),
  );

  it.effect("not over an unwired relationship in a deny row still refuses", () =>
    Effect.gen(function* () {
      const decision = yield* decide(
        P.rules([P.denyWhen(P.not(P.hasRelationship("approved"))), memberPermit], {
          combining: "DenyOverrides",
        }),
      );
      assert.isFalse(isAllowed(decision));
      assert.strictEqual(decision.trace.reason, "rules[0] denied");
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
